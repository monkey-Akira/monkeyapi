package service

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"math/big"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"gorm.io/gorm"
)

var ErrBrowserProof = errors.New("device proof is missing or invalid")
var browserProofNonce = regexp.MustCompile(`^[0-9a-f]{32}$`)

// VerifyBrowserDevice accepts only a recent, single-use signature from the
// browser key. The request carries the public key, never the private key.
func VerifyBrowserDevice(r *http.Request, expectedID string) (string, error) {
	encodedKey := r.Header.Get("X-Browser-Public-Key")
	if len(encodedKey) != 87 {
		return "", ErrBrowserProof
	}
	deviceID := model.BrowserSessionHash(encodedKey)
	if expectedID != "" && deviceID != expectedID {
		return "", ErrBrowserProof
	}
	parts := strings.Split(r.Header.Get("X-Browser-Proof"), ".")
	if len(parts) != 3 || !browserProofNonce.MatchString(parts[1]) || len(parts[2]) != 86 {
		return "", ErrBrowserProof
	}
	now := time.Now().Unix()
	issuedAt, err := strconv.ParseInt(parts[0], 10, 64)
	if err != nil || issuedAt < now-120 || issuedAt > now+30 {
		return "", ErrBrowserProof
	}
	key, err := base64.RawURLEncoding.Strict().DecodeString(encodedKey)
	if err != nil {
		return "", ErrBrowserProof
	}
	x, y := elliptic.Unmarshal(elliptic.P256(), key)
	if x == nil {
		return "", ErrBrowserProof
	}
	sig, err := base64.RawURLEncoding.Strict().DecodeString(parts[2])
	if err != nil || len(sig) != 64 {
		return "", ErrBrowserProof
	}
	digest := sha256.Sum256([]byte(strings.Join([]string{
		"new-api browser device v1", r.Method, r.URL.RequestURI(), parts[0], parts[1],
	}, "\n")))
	publicKey := &ecdsa.PublicKey{Curve: elliptic.P256(), X: x, Y: y}
	if !ecdsa.Verify(publicKey, digest[:], new(big.Int).SetBytes(sig[:32]), new(big.Int).SetBytes(sig[32:])) {
		return "", ErrBrowserProof
	}
	nonceID := model.BrowserSessionHash(deviceID + ":" + parts[1])
	var used bool
	if common.RedisEnabled && common.RDB != nil {
		used, err = common.RDB.SetNX(r.Context(), "browser_proof:"+nonceID, "1", time.Duration(issuedAt+121-now)*time.Second).Result()
	} else {
		used, err = model.ConsumeBrowserNonce(nonceID, issuedAt+121)
	}
	if err != nil {
		return "", err
	}
	if !used {
		return "", ErrBrowserProof
	}
	return deviceID, nil
}

type BrowserLogin struct {
	DeviceID string
	Name     string
	Location string
}

func ReadBrowserLogin(r *http.Request) BrowserLogin {
	id, _ := VerifyBrowserDevice(r, "")
	return BrowserLogin{DeviceID: id, Name: BrowserDeviceName(r), Location: BrowserLoginLocation(r)}
}

func prepareBrowserLogin(tx *gorm.DB, session *model.UserSession, login BrowserLogin, factor string) error {
	user, err := model.LockBrowserAccount(tx, session.UserID)
	if err != nil {
		return err
	}
	if user.Status != common.UserStatusEnabled || user.AuthVersion != session.UserAuthVersion {
		return model.ErrUserSessionInactive
	}
	var enrolled int64
	if err := tx.Model(&model.TwoFA{}).Where("user_id = ? AND is_enabled = ?", user.Id, true).Count(&enrolled).Error; err != nil {
		return err
	}
	if enrolled > 0 && factor != VerificationMethodTwoFA {
		return ErrVerificationFailed
	}
	hours := user.BrowserSessionHours
	if !model.ValidSessionHours(hours) {
		hours = 4
	}
	session.ExpiresAt = session.CreatedAt + int64(hours)*3600
	deviceID := ""
	bound := false
	if user.Role >= common.RoleAdminUser || user.BrowserBinding {
		deviceID = login.DeviceID
		if deviceID == "" {
			return ErrBrowserProof
		}
		var known int64
		if err := tx.Model(&model.BrowserDevice{}).Where("user_id = ? AND id = ?", user.Id, deviceID).Count(&known).Error; err != nil {
			return err
		}
		if known == 0 {
			if session.LoginMethod != "password" {
				return ErrBrowserPassword
			}
			device := model.BrowserDevice{UserID: user.Id, ID: deviceID, Name: login.Name, IP: session.IP}
			if err := tx.Create(&device).Error; err != nil {
				return err
			}
			bound = true
		}
	}
	newPlace, err := model.RecordBrowserLoginLocation(tx, user.Id, login.Location)
	if err != nil {
		return err
	}
	if err := QueueBrowserSecurityMail(tx, user, login.Name, session.IP, login.Location, bound, newPlace, time.Now()); err != nil {
		return err
	}
	return model.ReplaceBrowserSession(tx, session, deviceID)
}

var ErrBrowserPassword = errors.New("请先使用账号密码登录以绑定新设备")

func checkBrowserSession(userID int, sid string, requests []*http.Request) error {
	current, err := model.CurrentBrowserSession(userID, sid)
	if errors.Is(err, model.ErrUserSessionInactive) {
		return ErrLoginSessionRevoked
	}
	if err != nil {
		return err
	}
	if current.DeviceID != "" && len(requests) > 0 {
		// A rejected request proof does not revoke the underlying session.
		_, err := VerifyBrowserDevice(requests[0], current.DeviceID)
		return err
	}
	return nil
}
