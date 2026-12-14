package model

import (
	"strings"

	"gorm.io/gorm"
)

type BrowserLoginLocation struct {
	UserID int    `gorm:"primaryKey;autoIncrement:false"`
	ID     string `gorm:"size:64;primaryKey"`
}

type BrowserSecurityMail struct {
	ID          int64
	UserID      int
	Recipient   string `gorm:"size:254"`
	Subject     string `gorm:"size:120"`
	Body        string `gorm:"type:text"`
	Attempts    int
	NextAttempt int64 `gorm:"index"`
}

// A new account's first identifiable location establishes the baseline.
func RecordBrowserLoginLocation(tx *gorm.DB, userID int, location string) (bool, error) {
	if location == "" {
		return false, nil
	}
	var count int64
	if err := tx.Model(&BrowserLoginLocation{}).Where("user_id = ?", userID).Count(&count).Error; err != nil {
		return false, err
	}
	locationID := BrowserSessionHash(strings.ToLower(location))
	var known int64
	if err := tx.Model(&BrowserLoginLocation{}).Where("user_id = ? AND id = ?", userID, locationID).Count(&known).Error; err != nil || known > 0 {
		return false, err
	}
	return count > 0, tx.Create(&BrowserLoginLocation{UserID: userID, ID: locationID}).Error
}
