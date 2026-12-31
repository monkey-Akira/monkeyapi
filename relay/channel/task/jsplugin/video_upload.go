package jsplugin

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"mime/multipart"
	"net"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/logger"
	"github.com/QuantumNous/new-api/pluginkit"
	relaycommon "github.com/QuantumNous/new-api/relay/common"
	"github.com/gin-gonic/gin"
	"golang.org/x/sync/errgroup"
)

func uploadLimit(key string, fallback, max int) int {
	n, err := strconv.Atoi(os.Getenv(key))
	if err != nil || n <= 0 || n > max {
		return fallback
	}
	return n
}

var videoUploads = make(chan struct{}, uploadLimit("VIDEO_AUTO_UPLOAD_CONCURRENCY", 2, 64))

// Use the configured channel URL, since the plugin strips /mv-files before submission.
// Existing channel IDs remain an independent opt-in for unmarked configurations.
func videoUploadEnabled(id int, channelBase string) bool {
	base, err := url.Parse(strings.TrimSpace(channelBase))
	if err == nil && base.Scheme == "https" && base.Host != "" && base.User == nil && base.RawQuery == "" && base.Fragment == "" {
		path := strings.TrimRight(base.EscapedPath(), "/")
		if strings.EqualFold(path[strings.LastIndexByte(path, '/')+1:], "mv-files") {
			return true
		}
	}
	return videoUploadListed(id)
}

func videoUploadListed(id int) bool {
	for _, item := range strings.Split(os.Getenv("VIDEO_AUTO_UPLOAD_CHANNELS"), ",") {
		if strings.TrimSpace(item) == strconv.Itoa(id) {
			return true
		}
	}
	return false
}

// Only the final hop produces /with-references/{model}. The relay hop
// posts to /v1/videos and must keep the original multipart files.
func videoUploadTarget(id int, channelBase string, d *requestDescriptor) (string, string, bool) {
	if id <= 0 || d.Method != "POST" || d.BodyType != "multipart" || !videoUploadEnabled(id, channelBase) {
		return "", "", false
	}
	u, err := url.Parse(d.URL)
	if err != nil || u.Host == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" {
		return "", "", false
	}
	prefix, suffix, ok := strings.Cut(u.EscapedPath(), "/v1/videos/with-references/")
	model, err := url.PathUnescape(suffix)
	if !ok || err != nil || model == "" || strings.Contains(suffix, "/") {
		return "", "", false
	}
	return u.Scheme + "://" + u.Host + prefix + "/v1/videos", model, true
}

type videoSlot struct {
	URL     string            `json:"upload_url"`
	Method  string            `json:"method"`
	Headers map[string]string `json:"headers"`
	ID      string            `json:"file_id"`
}

type videoFile struct {
	Name string                `json:"name"`
	File *multipart.FileHeader `json:"-"`
}

// Dial the checked IP itself. Never use environment proxies, redirects or
// channel credentials for an upload URL received from a remote server.
func dialVideoUpload(ctx context.Context, network, address string) (net.Conn, error) {
	host, port, err := net.SplitHostPort(address)
	if err != nil || port != "443" {
		return nil, errors.New("invalid video upload port")
	}
	ips, err := net.DefaultResolver.LookupIPAddr(ctx, host)
	if err != nil {
		return nil, errors.New("video upload DNS lookup failed")
	}
	policy := common.SSRFProtection{}
	dialer := net.Dialer{Timeout: 10 * time.Second}
	for _, ip := range ips {
		if ip.Zone != "" || !ip.IP.IsGlobalUnicast() || !policy.IsIPAccessAllowed(ip.IP) {
			continue
		}
		conn, err := dialer.DialContext(ctx, network, net.JoinHostPort(ip.IP.String(), port))
		if err == nil {
			return conn, nil
		}
	}
	return nil, errors.New("video upload destination blocked or unreachable")
}

var videoUploadClient = &http.Client{
	Transport: &http.Transport{
		DialContext: dialVideoUpload, TLSHandshakeTimeout: 10 * time.Second,
		IdleConnTimeout: 30 * time.Second, MaxResponseHeaderBytes: 64 << 10,
	},
	CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
}

var uploadTraceID = regexp.MustCompile(`^[a-fA-F0-9]{12,40}(-[A-Z]{3})?$|^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$`)

// Keep upstream metadata out of Error(), which can be returned to clients.
type UploadAuthorizationDenied struct {
	Kind, Code, Ray, RequestID string
}

func (*UploadAuthorizationDenied) Error() string {
	return "video upload authorization returned HTTP 403"
}

func uploadDenial(resp *http.Response) *UploadAuthorizationDenied {
	d := &UploadAuthorizationDenied{Kind: "unknown"}
	for name, dst := range map[string]*string{"CF-Ray": &d.Ray, "X-Request-ID": &d.RequestID} {
		if v := resp.Header.Get(name); uploadTraceID.MatchString(v) {
			*dst = v
		}
	}
	if resp.Header.Get("CF-Mitigated") == "challenge" {
		d.Kind = "challenge"
		return d
	}
	switch strings.ToLower(strings.TrimSpace(strings.SplitN(resp.Header.Get("Content-Type"), ";", 2)[0])) {
	case "text/html":
		d.Kind = "html"
	case "application/json", "application/problem+json":
		d.Kind = "json"
		var data struct {
			Code  string
			Error struct{ Code string }
		}
		raw, err := io.ReadAll(io.LimitReader(resp.Body, 8193))
		if err == nil && len(raw) <= 8192 && common.Unmarshal(raw, &data) == nil {
			for _, code := range []string{data.Error.Code, data.Code} {
				switch strings.ToUpper(code) {
				case "FORBIDDEN", "ACCESS_DENIED", "PERMISSION_DENIED", "INVALID_API_KEY",
					"INSUFFICIENT_PERMISSIONS", "IP_NOT_ALLOWED", "RATE_LIMIT_EXCEEDED",
					"VIDEO_UPLOAD_DISABLED", "INSUFFICIENT_QUOTA", "ACCOUNT_DISABLED":
					d.Code = strings.ToUpper(code)
					return d
				}
			}
		}
	}
	return d
}

func videoUploadResponse(client *http.Client, req *http.Request, stage string) ([]byte, error) {
	resp, err := client.Do(req)
	if err != nil {
		// Transport errors can contain the signed query string.
		return nil, fmt.Errorf("video %s connection failed or timed out", stage)
	}
	defer resp.Body.Close()
	if stage == "upload authorization" && resp.StatusCode == http.StatusForbidden {
		return nil, uploadDenial(resp)
	}
	if resp.StatusCode/100 != 2 {
		return nil, fmt.Errorf("video %s returned HTTP %d", stage, resp.StatusCode)
	}
	const limit = 1 << 20
	raw, err := io.ReadAll(io.LimitReader(resp.Body, limit+1))
	if err != nil || len(raw) > limit {
		return nil, fmt.Errorf("invalid video %s response", stage)
	}
	return raw, nil
}

func requestUploadSlots(ctx context.Context, client *http.Client, target, auth string, files []videoFile) ([]videoSlot, error) {
	raw, err := common.Marshal(map[string]any{"files": files})
	if err != nil {
		return nil, err
	}
	req, err := http.NewRequestWithContext(ctx, "POST", target+"/uploads", bytes.NewReader(raw))
	if err != nil || auth == "" {
		return nil, errors.New("invalid video upload configuration")
	}
	req.Header.Set("Authorization", auth)
	req.Header.Set("Content-Type", "application/json")
	raw, err = videoUploadResponse(client, req, "upload authorization")
	if err != nil {
		return nil, err
	}
	var result struct {
		Files   []videoSlot       `json:"files"`
		Uploads []videoSlot       `json:"uploads"`
		Data    common.RawMessage `json:"data"`
	}
	if common.Unmarshal(raw, &result) == nil && len(result.Data) > 0 && len(result.Files)+len(result.Uploads) == 0 {
		raw = result.Data
		_ = common.Unmarshal(raw, &result)
	}
	slots := result.Files
	if len(slots) == 0 {
		slots = result.Uploads
	}
	if len(slots) == 0 {
		if common.Unmarshal(raw, &slots) != nil {
			return nil, errors.New("missing video upload slots")
		}
	}
	if len(slots) != len(files) {
		return nil, errors.New("unexpected video upload slot count")
	}
	return slots, nil
}

func uploadVideoFile(ctx context.Context, client *http.Client, slot videoSlot, file videoFile) (string, error) {
	u, err := url.Parse(slot.URL)
	if err != nil || u.Scheme != "https" || u.Hostname() == "" || u.User != nil || u.Fragment != "" ||
		(u.Port() != "" && u.Port() != "443") || (slot.Method != "" && !strings.EqualFold(slot.Method, "PUT")) {
		return "", errors.New("invalid video upload URL or method")
	}
	src, err := file.File.Open()
	if err != nil {
		return "", errors.New("cannot open video reference")
	}
	defer src.Close()
	req, err := http.NewRequestWithContext(ctx, "PUT", slot.URL, io.LimitReader(src, file.File.Size))
	if err != nil {
		return "", errors.New("invalid video upload request")
	}
	req.ContentLength = file.File.Size
	req.Header.Set("Content-Type", "application/octet-stream")
	for key, value := range slot.Headers {
		switch http.CanonicalHeaderKey(key) {
		case "Host", "Authorization", "Cookie", "Proxy-Authorization", "Content-Length", "Transfer-Encoding", "Connection":
			continue
		}
		req.Header.Set(key, value)
	}
	raw, err := videoUploadResponse(client, req, "file upload")
	if err != nil {
		return "", err
	}
	var result struct {
		ID   string    `json:"file_id"`
		Data videoSlot `json:"data"`
	}
	if len(raw) > 0 && common.Unmarshal(raw, &result) != nil {
		return "", errors.New("invalid video upload receipt")
	}
	id := result.ID
	if id == "" {
		id = result.Data.ID
	}
	if id == "" {
		id = slot.ID
	}
	if strings.TrimSpace(id) == "" {
		return "", errors.New("video upload did not return file_id")
	}
	return id, nil
}

func (a *TaskAdaptor) buildUploadedVideoRequest(c *gin.Context, info *relaycommon.RelayInfo, d *requestDescriptor, target, model string) (io.Reader, error) {
	// The upload API must be on the configured channel itself, even if
	// the plugin has permission to contact additional hosts.
	base, err := url.Parse(info.ChannelBaseUrl)
	dest, parseErr := url.Parse(target)
	if err != nil || parseErr != nil || dest.Scheme != "https" || !strings.EqualFold(base.Host, dest.Host) || base.Scheme != dest.Scheme {
		return nil, errors.New("video upload requires an HTTPS channel on the same host")
	}
	if info.ChannelSetting.Proxy != "" {
		return nil, errors.New("video auto upload requires a direct channel connection")
	}
	if err := pluginkit.ValidateRequestURL(target+"/uploads", info.ChannelBaseUrl, a.plugin.Meta.AllowedHosts); err != nil {
		return nil, errors.New("video upload endpoint rejected")
	}
	auth := ""
	for k, v := range d.Headers {
		if strings.EqualFold(k, "Authorization") {
			auth = v
		}
	}
	started := time.Now()
	ctx, cancel := context.WithTimeout(c.Request.Context(), time.Duration(uploadLimit("VIDEO_AUTO_UPLOAD_TIMEOUT", 600, 3600))*time.Second)
	defer cancel()
	select {
	case videoUploads <- struct{}{}:
		defer func() { <-videoUploads }()
	case <-ctx.Done():
		logger.LogWarn(c, common.LogText("video upload queue stopped after %d ms: %v", time.Since(started).Milliseconds(), ctx.Err()))
		return nil, fmt.Errorf("video upload queue stopped: %w", ctx.Err())
	}
	queued := time.Since(started).Milliseconds()
	form, err := common.ParseMultipartFormReusable(c)
	if err != nil {
		logger.LogWarn(c, common.LogText("cannot read video reference form"))
		return nil, errors.New("cannot read video reference form")
	}
	defer form.RemoveAll()
	// Distinguish previously enabled channels from those added by /mv-files.
	source := "marker_only"
	if videoUploadListed(info.GetChannelID()) {
		source = "channel_list"
	}
	logger.LogInfo(c, common.LogText("video upload start channel=%d attempt=%d source=%s active_tasks=%d queue_ms=%d",
		info.GetChannelID(), info.RetryIndex+1, source, len(videoUploads), queued))
	body, err := prepareVideoUpload(ctx, videoUploadClient, d, form, target, model, auth)
	if err != nil {
		var denied *UploadAuthorizationDenied
		if errors.As(err, &denied) {
			logger.LogWarn(c, common.LogText("video upload authorization HTTP 403 channel=%d attempt=%d source=%s elapsed_ms=%d queue_ms=%d kind=%s code=%s cf_ray=%s upstream_request_id=%s",
				info.GetChannelID(), info.RetryIndex+1, source, time.Since(started).Milliseconds(), queued, denied.Kind, denied.Code, denied.Ray, denied.RequestID))
			return nil, err
		}
		if ctx.Err() != nil {
			err = fmt.Errorf("video upload stopped: %v: %w", err, ctx.Err())
		}
		logger.LogWarn(c, common.LogText("video upload failed after %d ms (queue %d ms): %v", time.Since(started).Milliseconds(), queued, err))
		return nil, err
	}
	logger.LogInfo(c, common.LogText("video upload completed in %d ms (queue %d ms) channel=%d attempt=%d source=%s", time.Since(started).Milliseconds(), queued, info.GetChannelID(), info.RetryIndex+1, source))
	a.multipartContentType = ""
	return bytes.NewReader(body), nil
}

func prepareVideoUpload(ctx context.Context, client *http.Client, d *requestDescriptor, form *multipart.Form, target, model, auth string) ([]byte, error) {
	payload := map[string]any{"model": model}
	var files []videoFile
	remaining := int64(uploadLimit("VIDEO_AUTO_UPLOAD_MAX_MB", 100, 3072)) << 20
	for _, part := range d.Parts {
		if part.FileRef == "" {
			switch part.Name {
			case "seconds":
				n, err := strconv.Atoi(fmt.Sprint(part.Value))
				if err != nil || n <= 0 {
					return nil, errors.New("invalid video duration")
				}
				payload["seconds"] = n
			case "prompt", "ratio", "size", "resolution", "billing_mode":
				payload[part.Name] = part.Value
			default:
				return nil, errors.New("unsupported video upload field")
			}
			continue
		}
		field, index, valid := pluginkit.ParseFileReference(part.FileRef)
		items := form.File[field]
		if !valid || index < 0 || index >= len(items) || part.Name != "files[]" || part.Filename == "" {
			return nil, errors.New("invalid video file reference")
		}
		file := items[index]
		if file.Size <= 0 || file.Size > remaining || len(files) >= 54 {
			return nil, errors.New("empty video reference or upload limit exceeded")
		}
		remaining -= file.Size
		files = append(files, videoFile{Name: part.Filename, File: file})
	}
	if len(files) == 0 {
		return nil, errors.New("missing video references")
	}
	slots, err := requestUploadSlots(ctx, client, target, auth, files)
	if err != nil {
		return nil, fmt.Errorf("video upload slots: %w", err)
	}
	// Each worker writes its original index. Join before releasing multipart files.
	refs := make([]map[string]string, len(files))
	group, uploadCtx := errgroup.WithContext(ctx)
	// VIDEO_AUTO_UPLOAD_CONCURRENCY limits tasks. This limit applies per task.
	group.SetLimit(uploadLimit("VIDEO_AUTO_UPLOAD_FILE_CONCURRENCY", 3, 10))
	for i, file := range files {
		if uploadCtx.Err() != nil {
			break
		}
		group.Go(func() error {
			if err := uploadCtx.Err(); err != nil {
				return err
			}
			id, err := uploadVideoFile(uploadCtx, client, slots[i], file)
			if err != nil {
				return fmt.Errorf("reference %d: %w", i+1, err)
			}
			refs[i] = map[string]string{"file_id": id}
			return nil
		})
	}
	if err := group.Wait(); err != nil {
		return nil, err
	}
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	payload["files"] = refs
	raw, err := common.Marshal(payload)
	if err != nil {
		return nil, err
	}
	// Commit only after every receipt has arrived. Preserve the plugin's
	// authorization and idempotency headers for the normal submission.
	d.URL, d.BodyType, d.Body, d.Parts, d.BodyText = target, "json", payload, nil, nil
	for key := range d.Headers {
		if strings.EqualFold(key, "Content-Type") {
			delete(d.Headers, key)
		}
	}
	d.Headers["Content-Type"] = "application/json"
	return raw, nil
}
