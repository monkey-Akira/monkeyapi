package controller

import (
	"errors"
	"fmt"
	"net/http"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/QuantumNous/new-api/service"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

var errBrowserLoginChanged = errors.New("登录状态已变化，请重新登录")

func browserSettingsUser(c *gin.Context) (*model.User, string, bool) {
	identity, ok := requireBrowserSession(c)
	if !ok {
		return nil, "", false
	}
	user, err := model.GetUserById(identity.UserID, true)
	if err != nil || user.AuthVersion != identity.UserAuthVersion {
		writeAuthSessionError(c, service.ErrLoginSessionRevoked)
		return nil, "", false
	}
	return user, identity.SessionID, true
}

func verifyBrowserSecurityCode(userID int, code string) (bool, error) {
	factor, err := model.GetTwoFAByUserId(userID)
	if err != nil || factor == nil || !factor.IsEnabled {
		return false, err
	}
	return true, service.VerifyTwoFactorCode(factor, code)
}

func VerifyBrowserEmail(c *gin.Context) {
	user, sid, ok := browserSettingsUser(c)
	if !ok {
		return
	}
	var input struct {
		Code string `json:"code"`
	}
	if user.Email == "" || c.ShouldBindJSON(&input) != nil {
		common.ApiErrorMsg(c, "请先绑定邮箱")
		return
	}
	const purpose = "browser-security-email"
	key := fmt.Sprintf("%d:%s:%s", user.Id, sid, user.Email)
	if input.Code == "" {
		code := common.GenerateVerificationCode(6)
		if err := common.SendEmail("登录提醒邮箱验证", user.Email, "验证码为 "+code); err != nil {
			common.ApiErrorMsg(c, "发送失败，请检查邮件配置")
			return
		}
		common.RegisterVerificationCodeWithKey(key, code, purpose)
		common.ApiSuccess(c, nil)
		return
	}
	if !common.VerifyCodeWithKey(key, input.Code, purpose) {
		common.ApiErrorMsg(c, "验证码错误或已过期")
		return
	}
	common.DeleteKey(key, purpose)
	err := withCurrentBrowserSession(user, sid, func(tx *gorm.DB, current *model.User, _ *model.BrowserSession) error {
		if current.Email != user.Email {
			return errBrowserLoginChanged
		}
		return tx.Model(current).UpdateColumn("browser_verified_email", current.Email).Error
	})
	if err != nil {
		common.ApiError(c, err)
		return
	}
	common.ApiSuccess(c, nil)
}

func BrowserSessionPreference(c *gin.Context) {
	user, sid, ok := browserSettingsUser(c)
	if !ok {
		return
	}
	if c.Request.Method == http.MethodPut {
		var input struct {
			Hours int `json:"hours"`
		}
		if c.ShouldBindJSON(&input) != nil || !model.ValidSessionHours(input.Hours) {
			c.AbortWithStatus(http.StatusBadRequest)
			return
		}
		if err := withCurrentBrowserSession(user, sid, func(tx *gorm.DB, _ *model.User, _ *model.BrowserSession) error {
			return tx.Model(&model.User{}).Where("id = ?", user.Id).UpdateColumn("browser_session_hours", input.Hours).Error
		}); err != nil {
			common.ApiError(c, err)
			return
		}
		user.BrowserSessionHours = input.Hours
	}
	hours := user.BrowserSessionHours
	if !model.ValidSessionHours(hours) {
		hours = 4
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": hours})
}

func BrowserDevices(c *gin.Context) {
	user, sid, ok := browserSettingsUser(c)
	if !ok {
		return
	}
	session, err := model.CurrentBrowserSession(user.Id, sid)
	if err != nil {
		writeAuthSessionError(c, err)
		return
	}
	hasCode, err := model.IsTwoFAEnabled(user.Id)
	if err != nil {
		common.ApiError(c, err)
		return
	}
	devices := make([]model.BrowserDevice, 0)
	if err := model.DB.Where("user_id = ?", user.Id).Order("created_at DESC").Find(&devices).Error; err != nil {
		common.ApiError(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": gin.H{
		"enabled": user.BrowserBinding || user.Role >= common.RoleAdminUser, "required": user.Role >= common.RoleAdminUser,
		"current_device_id": session.DeviceID, "devices": devices,
		"email": user.Email, "email_verified": user.Email != "" && user.Email == user.BrowserVerifiedEmail,
		"require_code": hasCode, "encrypted": common.PasswordLoginEncryptionEnabled,
	}})
}

func SetBrowserDeviceBinding(c *gin.Context) {
	user, sid, ok := browserSettingsUser(c)
	if !ok {
		return
	}
	var input struct {
		Enabled  *bool  `json:"enabled"`
		Password string `json:"password"`
		PasswordEncrypted string `json:"password_encrypted"`
		EncryptionKeyID string `json:"encryption_key_id"`
		Code     string `json:"code"`
	}
	if c.ShouldBindJSON(&input) != nil || input.Enabled == nil {
		c.AbortWithStatus(http.StatusBadRequest)
		return
	}
	enabled := *input.Enabled
	if user.Role >= common.RoleAdminUser {
		common.ApiError(c, errors.New("管理员必须绑定设备"))
		return
	}
	if user.BrowserBinding == enabled {
		c.JSON(http.StatusOK, gin.H{"success": true})
		return
	}
	if common.PasswordLoginEncryptionEnabled {
		password, err := common.DecryptPassword(input.PasswordEncrypted, input.EncryptionKeyID)
		if err != nil {
			common.ApiErrorMsg(c, "密码解密失败")
			return
		}
		input.Password = password
	}
	if input.Password == "" || !common.ValidatePasswordAndHash(input.Password, user.Password) {
		common.ApiError(c, errors.New("请输入正确的账号密码"))
		return
	}
	var deviceID string
	if enabled {
		var err error
		deviceID, err = service.VerifyBrowserDevice(c.Request, "")
		if err != nil {
			common.ApiError(c, errors.New("请通过 HTTPS 打开个人设置，并允许浏览器保存设备密钥"))
			return
		}
	}
	checked2FA, err := verifyBrowserSecurityCode(user.Id, input.Code)
	if err != nil {
		common.ApiError(c, err)
		return
	}
	err = withCurrentBrowserSession(user, sid, func(tx *gorm.DB, current *model.User, _ *model.BrowserSession) error {
		if current.Role >= common.RoleAdminUser || current.BrowserBinding != user.BrowserBinding {
			return errBrowserLoginChanged
		}
		var enabled2FA int64
		if err := tx.Model(&model.TwoFA{}).Where("user_id = ? AND is_enabled = ?", user.Id, true).Count(&enabled2FA).Error; err != nil {
			return err
		}
		if enabled2FA > 0 && !checked2FA {
			return errBrowserLoginChanged
		}
		if err := tx.Model(current).UpdateColumn("browser_binding", enabled).Error; err != nil {
			return err
		}
		var newDevice bool
		now := time.Now()
		name, ip := service.BrowserDeviceName(c.Request), c.ClientIP()
		if !enabled {
			return tx.Where("user_id = ?", user.Id).Delete(&model.BrowserSession{}).Error
		}
		var known int64
		if err := tx.Model(&model.BrowserDevice{}).Where("user_id = ? AND id = ?", user.Id, deviceID).Count(&known).Error; err != nil {
			return err
		}
		if known == 0 {
			if err := tx.Create(&model.BrowserDevice{UserID: user.Id, ID: deviceID, Name: name, IP: ip, CreatedAt: now.Unix()}).Error; err != nil {
				return err
			}
			newDevice = true
		}
		if err := tx.Model(&model.BrowserSession{}).Where("user_id = ?", user.Id).UpdateColumn("device_id", deviceID).Error; err != nil {
			return err
		}
		return service.QueueBrowserSecurityMail(tx, current, name, ip, "", newDevice, false, now)
	})
	if err != nil {
		common.ApiError(c, err)
		return
	}
	if !enabled {
		service.ClearRefreshCookie(c)
		_, _ = model.RevokeUserSession(user.Id, sid, "device_removed")
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": gin.H{"signed_out": !enabled}})
}

func RemoveBrowserDevice(c *gin.Context) {
	user, sid, ok := browserSettingsUser(c)
	if !ok {
		return
	}
	deviceID := c.Param("device_id")
	var signedOut bool
	err := withCurrentBrowserSession(user, sid, func(tx *gorm.DB, _ *model.User, session *model.BrowserSession) error {
		if err := tx.Where("user_id = ? AND id = ?", user.Id, deviceID).Delete(&model.BrowserDevice{}).Error; err != nil {
			return err
		}
		signedOut = session.DeviceID == deviceID
		if signedOut {
			return tx.Delete(session).Error
		}
		return nil
	})
	if err != nil {
		common.ApiError(c, err)
		return
	}
	if signedOut {
		service.ClearRefreshCookie(c)
		_, _ = model.RevokeUserSession(user.Id, sid, "device_removed")
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": gin.H{"signed_out": signedOut}})
}

func withCurrentBrowserSession(user *model.User, sid string, action func(*gorm.DB, *model.User, *model.BrowserSession) error) error {
	return model.DB.Transaction(func(tx *gorm.DB) error {
		current, err := model.LockBrowserAccount(tx, user.Id)
		if err != nil {
			return err
		}
		if current.Status != common.UserStatusEnabled || current.AuthVersion != user.AuthVersion || current.Password != user.Password {
			return errBrowserLoginChanged
		}
		var session model.BrowserSession
		err = tx.Where("user_id = ? AND sid = ? AND expires_at > ?", user.Id, sid, time.Now().Unix()).Take(&session).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return errBrowserLoginChanged
		}
		if err != nil {
			return err
		}
		return action(tx, current, &session)
	})
}
