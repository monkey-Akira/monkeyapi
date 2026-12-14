package service

import (
	"errors"
	"fmt"
	"html"
	"net"
	"net/http"
	"net/mail"
	"net/netip"
	"os"
	"regexp"
	"strings"
	"time"
	"unicode"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"gorm.io/gorm"
)

var browserCountryCode = regexp.MustCompile(`^[A-Z]{2}$`)

// The explicitly configured proxy must overwrite both location headers using
// its GeoIP data for the same client address used by the application.
func BrowserLoginLocation(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return ""
	}
	peer, err := netip.ParseAddr(host)
	if err != nil {
		return ""
	}
	for _, entry := range strings.Split(os.Getenv("LOGIN_LOCATION_TRUSTED_PROXIES"), ",") {
		prefix, err := netip.ParsePrefix(strings.TrimSpace(entry))
		if err == nil && prefix.Contains(peer.Unmap()) {
			country := strings.ToUpper(strings.TrimSpace(r.Header.Get("X-Login-Country")))
			city := browserDetail(r.Header.Get("X-Login-City"), 80)
			if browserCountryCode.MatchString(country) && country != "XX" && city != "" && !strings.EqualFold(city, "unknown") {
				return country + ", " + city
			}
		}
	}
	return ""
}

func BrowserDeviceName(r *http.Request) string {
	if model := browserDetail(strings.Trim(r.Header.Get("X-Browser-Model"), `"`), 80); model != "" {
		return model
	}
	agent := r.UserAgent()
	platform, browser := "", ""
	for _, candidate := range []struct{ fragment, label string }{
		{"Android", "Android"}, {"iPhone", "iPhone"}, {"iPad", "iPad"}, {"Windows", "Windows"}, {"Mac OS X", "macOS"}, {"Linux", "Linux"},
	} {
		if strings.Contains(agent, candidate.fragment) {
			platform = candidate.label
			break
		}
	}
	for _, candidate := range []struct{ fragment, label string }{
		{"Edg", "Edge"}, {"OPR/", "Opera"}, {"Firefox/", "Firefox"}, {"FxiOS/", "Firefox"},
		{"Chrome/", "Chrome"}, {"CriOS/", "Chrome"}, {"Safari/", "Safari"},
	} {
		if strings.Contains(agent, candidate.fragment) {
			browser = candidate.label
			break
		}
	}
	if platform == "" && browser == "" {
		return browserDetail(agent, 150)
	}
	if platform == "" {
		return browser
	}
	if browser == "" {
		return platform
	}
	return platform + " / " + browser
}

func browserDetail(value string, length int) string {
	value = strings.TrimSpace(strings.Map(func(r rune) rune {
		if unicode.IsControl(r) {
			return -1
		}
		return r
	}, value))
	if runes := []rune(value); len(runes) > length {
		return string(runes[:length])
	}
	return value
}

func QueueBrowserSecurityMail(tx *gorm.DB, user *model.User, device, ip, location string, bound, newLocation bool, now time.Time) error {
	if (!bound && !newLocation) || user.Email == "" || user.Email != user.BrowserVerifiedEmail {
		return nil
	}
	addr, err := mail.ParseAddress(user.Email)
	if err != nil || addr.Address != user.Email || strings.ContainsAny(user.Email, ";\r\n") {
		return nil
	}
	subject, event := "你的账号从新地点登录", "登录时间"
	if bound {
		subject, event = "你的账号已绑定新设备", "绑定时间"
	}
	body := fmt.Sprintf("<p>%s</p><p>设备：%s<br>IP：%s<br>%s：%s（北京时间）</p>", subject,
		html.EscapeString(device), html.EscapeString(ip), event,
		now.In(time.FixedZone("UTC+8", 8*3600)).Format("2006-01-02 15:04:05"))
	if newLocation {
		body += "<p>新登录地点：" + html.EscapeString(location) + "</p>"
	}
	body += "<p>如非你本人操作，请及时修改密码，并清理不认识的绑定设备，防止账号被盗用。</p>"
	return tx.Create(&model.BrowserSecurityMail{UserID: user.Id, Recipient: user.Email, Subject: subject, Body: body, NextAttempt: now.Unix()}).Error
}

func RunBrowserSecurityJobs() {
	ticker := time.NewTicker(time.Minute)
	defer ticker.Stop()
	for {
		now := time.Now()
		if err := model.CleanBrowserSecurityRecords(now); err != nil {
			common.SysLog("failed to clean browser security records: " + err.Error())
		}
		if err := sendBrowserSecurityMail(now); err != nil {
			common.SysLog("failed to process browser security mail queue: " + err.Error())
		}
		<-ticker.C
	}
}

func sendBrowserSecurityMail(now time.Time) error {
	var messages []model.BrowserSecurityMail
	if err := model.DB.Where("next_attempt <= ?", now.Unix()).Order("id").Limit(50).Find(&messages).Error; err != nil {
		return err
	}
	for _, message := range messages {
		claim := model.DB.Model(&model.BrowserSecurityMail{}).Where("id = ? AND next_attempt = ?", message.ID, message.NextAttempt).
			UpdateColumn("next_attempt", time.Now().Add(15*time.Minute).Unix())
		if claim.Error != nil {
			return claim.Error
		}
		if claim.RowsAffected == 0 {
			continue
		}
		user, err := model.GetUserById(message.UserID, true)
		if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
			return err
		}
		if err == nil && user.Email == message.Recipient && user.BrowserVerifiedEmail == message.Recipient {
			if err := common.SendEmail(message.Subject, message.Recipient, message.Body); err != nil {
				common.SysLog(fmt.Sprintf("browser security mail %d could not be sent", message.ID))
				delay := time.Duration(1<<min(message.Attempts, 6)) * time.Minute
				if err := model.DB.Model(&message).Updates(map[string]any{"next_attempt": time.Now().Add(delay).Unix(), "attempts": message.Attempts + 1}).Error; err != nil {
					return err
				}
				continue
			}
		}
		if err := model.DB.Delete(&message).Error; err != nil {
			return err
		}
	}
	return nil
}
