package model

import (
	"crypto/sha256"
	"encoding/hex"
	"time"

	"github.com/QuantumNous/new-api/common"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// One row per user makes a successful login replace the preceding session atomically.
type BrowserSession struct {
	UserID       int    `gorm:"primaryKey;autoIncrement:false"`
	SID          string `gorm:"column:sid;size:64;not null"`
	DeviceID     string `gorm:"size:64"`
	ExpiresAt    int64  `gorm:"index"`
}

func BrowserSessionHash(value string) string {
	sum := sha256.Sum256([]byte(value))
	return hex.EncodeToString(sum[:])
}

func ValidSessionHours(hours int) bool {
	switch hours {
	case 1, 2, 4, 8, 12:
		return true
	}
	return false
}

type BrowserDevice struct {
	UserID    int    `json:"-" gorm:"primaryKey;autoIncrement:false"`
	ID        string `json:"id" gorm:"size:64;primaryKey"`
	Name      string `json:"name" gorm:"size:200"`
	IP        string `json:"ip" gorm:"size:64"`
	CreatedAt int64  `json:"created_at"`
}

type BrowserProofNonce struct {
	ID        string `gorm:"size:64;primaryKey"`
	Claim     string `gorm:"size:32;not null"`
	ExpiresAt int64  `gorm:"index"`
}

func ConsumeBrowserNonce(id string, expiresAt int64) (bool, error) {
	claim, err := common.GenerateRandomCharsKey(32)
	if err != nil {
		return false, err
	}
	return claimBrowserNonce(id, claim, expiresAt)
}

func claimBrowserNonce(id, claim string, expiresAt int64) (bool, error) {
	var claimed bool
	err := DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&BrowserProofNonce{ID: id, Claim: claim, ExpiresAt: expiresAt}).Error; err != nil {
			return err
		}
		var match int64
		if err := tx.Model(&BrowserProofNonce{}).Where("id = ? AND claim = ?", id, claim).Count(&match).Error; err != nil {
			return err
		}
		claimed = match == 1
		return nil
	})
	return claimed, err
}

// Lock the user row before applying device or login changes. A write lock also
// serializes the operation on SQLite, where SELECT FOR UPDATE is unavailable.
func LockBrowserAccount(tx *gorm.DB, userID int) (*User, error) {
	if err := tx.Model(&User{}).Where("id = ?", userID).
		UpdateColumn("browser_session_hours", gorm.Expr("browser_session_hours")).Error; err != nil {
		return nil, err
	}
	var user User
	return &user, tx.First(&user, userID).Error
}

func CleanBrowserSecurityRecords(now time.Time) error {
	if err := DB.Where("expires_at <= ?", now.Unix()).Delete(&BrowserProofNonce{}).Error; err != nil {
		return err
	}
	return DB.Where("expires_at <= ?", now.Unix()).Delete(&BrowserSession{}).Error
}

// CurrentBrowserSession is authoritative even when an older SID is cached.
// Sessions issued before the rollout have no matching row.
func CurrentBrowserSession(userID int, sid string) (*BrowserSession, error) {
	var current BrowserSession
	err := DB.Where("user_id = ? AND sid = ? AND expires_at > ?", userID, sid, time.Now().Unix()).Take(&current).Error
	if err == gorm.ErrRecordNotFound {
		return nil, ErrUserSessionInactive
	}
	return &current, err
}

func ReplaceBrowserSession(tx *gorm.DB, session *UserSession, deviceID string) error {
	now := time.Now().Unix()
	var issued int64
	if err := tx.Model(&UserSession{}).Where("user_id = ? AND created_at > ?", session.UserID,
		now-common.UserSessionIssuanceWindowSeconds).Count(&issued).Error; err != nil {
		return err
	}
	if issued >= int64(common.UserSessionIssuanceLimit) {
		return ErrUserSessionIssuanceLimit
	}
	if err := tx.Model(&UserSession{}).Where("user_id = ? AND status = ?", session.UserID, UserSessionStatusActive).
		Updates(map[string]any{"status": UserSessionStatusRevoked, "revoked_at": now,
			"revoked_reason": "new_login", "version": gorm.Expr("version + 1")}).Error; err != nil {
		return err
	}
	return tx.Clauses(clause.OnConflict{
		Columns: []clause.Column{{Name: "user_id"}},
		DoUpdates: clause.AssignmentColumns([]string{"sid", "device_id", "expires_at"}),
	}).Create(&BrowserSession{UserID: session.UserID, SID: session.SID, DeviceID: deviceID, ExpiresAt: session.ExpiresAt}).Error
}
