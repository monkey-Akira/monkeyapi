package jsplugin

import (
	"bytes"
	"context"
	"io"
	"mime/multipart"
	"net/http"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/QuantumNous/new-api/pluginkit"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

type uploadRoundTrip func(*http.Request) (*http.Response, error)

func (f uploadRoundTrip) RoundTrip(r *http.Request) (*http.Response, error) {
	return f(r)
}

func TestUploadAuthorizationDenied(t *testing.T) {
	client := &http.Client{Transport: uploadRoundTrip(func(r *http.Request) (*http.Response, error) {
		return &http.Response{
			StatusCode: http.StatusForbidden,
			Header: http.Header{
				"Content-Type": {"application/json; charset=utf-8"},
				"Cf-Ray":       {"0123456789abcdef-HKG"},
				"X-Request-Id": {"private?signature=hidden"},
			},
			Body: io.NopCloser(strings.NewReader(`{"error":{"code":"permission_denied","message":"private"}}`)),
		}, nil
	})}
	_, err := requestUploadSlots(context.Background(), client, "https://example.org/v1/videos", "Bearer mock", []videoFile{{Name: "media-1.png"}})
	var denied *UploadAuthorizationDenied
	require.ErrorAs(t, err, &denied)
	assert.Equal(t, "PERMISSION_DENIED", denied.Code)
	assert.Equal(t, "0123456789abcdef-HKG", denied.Ray)
	assert.Empty(t, denied.RequestID)
	assert.EqualError(t, err, "video upload authorization returned HTTP 403")
	req, err := http.NewRequest(http.MethodPut, "https://example.org/file", nil)
	require.NoError(t, err)
	_, err = videoUploadResponse(client, req, "file upload")
	assert.EqualError(t, err, "video file upload returned HTTP 403")
}

func TestVideoUploadTarget(t *testing.T) {
	const base = "https://example.org/root/v1/videos"
	d := requestDescriptor{URL: base + "/with-references/team%2Fmodel", Method: "POST", BodyType: "multipart"}
	t.Setenv("VIDEO_AUTO_UPLOAD_CHANNELS", "")
	_, _, ok := videoUploadTarget(12, "https://example.org/root", &d)
	assert.False(t, ok)
	t.Setenv("VIDEO_AUTO_UPLOAD_CHANNELS", "11, 12")
	_, _, ok = videoUploadTarget(1, "https://example.org/root", &d)
	assert.False(t, ok)
	target, model, ok := videoUploadTarget(12, "https://example.org/root", &d)
	require.True(t, ok)
	assert.Equal(t, base, target)
	assert.Equal(t, "team/model", model)
	d.URL = base
	_, _, ok = videoUploadTarget(12, "https://example.org/root", &d)
	assert.False(t, ok)
}

func TestVideoUploadChannelMarker(t *testing.T) {
	const root = "https://example.org/root"
	const endpoint = root + "/v1/videos"
	d := requestDescriptor{URL: endpoint + "/with-references/team%2Fmodel", Method: "POST", BodyType: "multipart"}
	for _, ids := range []string{"", "11,12"} {
		t.Setenv("VIDEO_AUTO_UPLOAD_CHANNELS", ids)
		for _, suffix := range []string{"/mv-files", "/MV-FILES/"} {
			target, model, ok := videoUploadTarget(99, root+suffix, &d)
			require.True(t, ok)
			assert.Equal(t, endpoint, target)
			assert.Equal(t, "team/model", model)
		}
		for _, suffix := range []string{"", "/mv-relay", "/mv-arrays", "/mv-content", "/mv-files/other", "/other-mv-files", "?x=/mv-files"} {
			_, _, ok := videoUploadTarget(99, root+suffix, &d)
			assert.False(t, ok, suffix)
		}
	}
	const marked = root + "/mv-files"
	_, _, ok := videoUploadTarget(0, marked, &d)
	assert.False(t, ok)
	d.BodyType = "json"
	_, _, ok = videoUploadTarget(99, marked, &d)
	assert.False(t, ok)
	d.BodyType = "multipart"
	d.URL = endpoint
	_, _, ok = videoUploadTarget(99, marked, &d)
	assert.False(t, ok)
}

func TestVideoUploadReferences(t *testing.T) {
	t.Setenv("VIDEO_AUTO_UPLOAD_FILE_CONCURRENCY", "3")
	t.Setenv("VIDEO_AUTO_UPLOAD_MAX_MB", "1")
	var buf bytes.Buffer
	writer := multipart.NewWriter(&buf)
	for _, content := range []string{"one", "two"} {
		part, err := writer.CreateFormFile("images", "image.png")
		require.NoError(t, err)
		_, err = io.WriteString(part, content)
		require.NoError(t, err)
	}
	require.NoError(t, writer.Close())
	form, err := multipart.NewReader(&buf, writer.Boundary()).ReadForm(1)
	require.NoError(t, err)
	defer form.RemoveAll()
	const target = "https://example.org/v1/videos"
	for _, fail := range []bool{false, true} {
		d := requestDescriptor{
			URL: target + "/with-references/model", BodyType: "multipart",
			Headers: map[string]string{"Idempotency-Key": "task", "Authorization": "Bearer key"},
			Parts: []pluginkit.RequestPart{
				{Name: "seconds", Value: "10"},
				{Name: "billing_mode", Value: "per_video"},
				{Name: "files[]", FileRef: pluginkit.FileReference("images", 1), Filename: "b.png"},
				{Name: "files[]", FileRef: pluginkit.FileReference("images", 0), Filename: "a.png"},
			},
		}
		var calls atomic.Int32
		both := make(chan struct{}, 2)
		started := make(chan struct{})
		client := &http.Client{Transport: uploadRoundTrip(func(r *http.Request) (*http.Response, error) {
			calls.Add(1)
			raw, err := io.ReadAll(r.Body)
			assert.NoError(t, err)
			status := 200
			var response string
			switch r.Method {
			case "POST":
				assert.Equal(t, "POST", r.Method)
				assert.Equal(t, target+"/uploads", r.URL.String())
				assert.Equal(t, "Bearer key", r.Header.Get("Authorization"))
				assert.JSONEq(t, `{"files":[{"name":"b.png"},{"name":"a.png"}]}`, string(raw))
				response = `{"uploads":[{"upload_url":"https://upload.example.org/b","method":"PUT","headers":{"X-Test":"ok"}},{"upload_url":"https://upload.example.org/a?secret=private"}]}`
			case "PUT":
				assert.Equal(t, "PUT", r.Method)
				assert.Empty(t, r.Header.Get("Authorization"))
				assert.Equal(t, int64(3), r.ContentLength)
				if r.URL.Path == "/b" {
					close(started)
					select {
					case <-both:
					case <-time.After(3 * time.Second):
						t.Error("expected overlapping reference uploads")
					}
					assert.Equal(t, "ok", r.Header.Get("X-Test"))
					assert.Equal(t, "two", string(raw))
					response = `{"file_id":"second"}`
				} else {
					select {
					case <-started:
					case <-time.After(3 * time.Second):
						t.Error("second worker missing")
					}
					both <- struct{}{}
					assert.Equal(t, "one", string(raw))
					response = `{"file_id":"first"}`
					if fail {
						status, response = 403, "private"
					}
				}
			default:
				t.Error("unexpected additional request")
			}
			return &http.Response{StatusCode: status, Body: io.NopCloser(strings.NewReader(response))}, nil
		})}
		body, err := prepareVideoUpload(context.Background(), client, &d, form, target, "model", "Bearer key")
		require.Equal(t, int32(3), calls.Load())
		if fail {
			require.ErrorContains(t, err, "403")
			assert.NotContains(t, err.Error(), "private")
			assert.Nil(t, body)
			assert.Equal(t, "multipart", d.BodyType)
			assert.Equal(t, target+"/with-references/model", d.URL)
			continue
		}
		require.NoError(t, err)
		assert.JSONEq(t, `{"model":"model","billing_mode":"per_video","seconds":10,"files":[{"file_id":"second"},{"file_id":"first"}]}`, string(body))
		assert.Equal(t, target, d.URL)
		assert.Equal(t, "application/json", d.Headers["Content-Type"])
		assert.Equal(t, "task", d.Headers["Idempotency-Key"])
		assert.Equal(t, "Bearer key", d.Headers["Authorization"])
	}
}

func TestVideoUploadBlocksPrivateDestinations(t *testing.T) {
	for _, addr := range []string{"127.0.0.1:443", "169.254.169.254:443", "10.0.0.1:443", "[::1]:443", "127.0.0.1:80"} {
		_, err := dialVideoUpload(context.Background(), "tcp", addr)
		require.Error(t, err)
	}
}
