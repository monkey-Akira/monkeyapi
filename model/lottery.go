package model

import (
	"crypto/rand"
	"errors"
	"fmt"
	"math"
	"math/big"
	"strings"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/logger"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// Slots use a nullable unique value so expired campaigns can coexist on all databases.
type LotteryEvent struct {
	ID      int  `gorm:"primaryKey"`
	Slot    *int `gorm:"uniqueIndex"`
	Starts  int64
	Ends    int64
	Enabled bool
	Config  string `gorm:"type:text"`
	Leader  int
}

type LotteryWin struct {
	ID        int   `gorm:"primaryKey" json:"id"`
	EventID   int   `gorm:"uniqueIndex:lottery_turn" json:"event"`
	UserID    int   `gorm:"uniqueIndex:lottery_turn;index" json:"user"`
	Turn      int   `gorm:"uniqueIndex:lottery_turn" json:"turn"`
	Tier      int   `json:"-"`
	Prize     int   `json:"prize"`
	Award     int64 `json:"award"`
	CreatedAt int64 `json:"time"`
}

type LotteryTier struct {
	Min     int64 `json:"min"`
	Chances int   `json:"chances"`
	Weights []int `json:"weights"`
}

type LotteryRules struct {
	Shape       string        `json:"shape,omitempty"`
	Speed       int           `json:"speed,omitempty"`
	Fireworks   string        `json:"fireworks,omitempty"`
	Name        string        `json:"name"`
	Starts      int64         `json:"starts"`
	Ends        int64         `json:"ends"`
	Popup       string        `json:"popup"`
	Version     int           `json:"version,omitempty"`
	Unit        int64         `json:"unit"` // Legacy multiplier. New campaigns store converted quota directly.
	Prizes      []int64       `json:"prizes"`
	Tiers       []LotteryTier `json:"tiers"`
	LeaderBonus bool          `json:"leader_bonus"`
	Jackpot     int           `json:"jackpot"`
}

func (r LotteryRules) validate() error {
	switch r.Shape {
	case "", "flower", "heart", "star", "ring":
		if r.Fireworks != "" {
			return errors.New("内置主题不能附带烟花文件")
		}
	case "file":
		if len(r.Fireworks) > 9*1024 || strings.TrimSpace(r.Fireworks) == "" {
			return errors.New("烟花文件无效")
		}
	default:
		return errors.New("无效烟花主题")
	}
	if r.Speed != 0 && r.Speed != 8 && r.Speed != 11 && r.Speed != 15 {
		return errors.New("无效转动时长")
	}
	if strings.TrimSpace(r.Name) == "" || len([]rune(r.Name)) > 60 || r.Ends <= time.Now().Unix() || r.Starts >= r.Ends || r.Starts < 1 {
		return errors.New("请检查活动名称和起止时间")
	}
	if r.Popup != "daily" && r.Popup != "once" && r.Popup != "off" && r.Popup != "visit" {
		return errors.New("请选择提醒频率")
	}
	if len(r.Tiers) != 6 || len(r.Prizes) != 6 || r.Jackpot < 0 || r.Jackpot > 10000 || r.Version != 2 || r.Unit != 1 {
		return errors.New("请设置六档奖项及有效额度单位")
	}
	for i, v := range r.Prizes {
		if v < 1 || v > 9007199254740991 || i > 0 && v < r.Prizes[i-1] {
			return errors.New("请检查奖励金额和顺序")
		}
	}
	for i, t := range r.Tiers {
		if t.Min < 0 || t.Min > 9007199254740991 || i == 0 && t.Min != 0 || i > 0 && t.Min <= r.Tiers[i-1].Min || t.Chances < 0 || t.Chances > 1000 || len(t.Weights) != 6 {
			return fmt.Errorf("第 %d 档起点或次数无效", i+1)
		}
		sum := 0
		for _, w := range t.Weights {
			if w < 0 || w > 10000 {
				return errors.New("概率超出范围")
			}
			sum += w
		}
		if sum != 10000 || i == 0 && t.Weights[0] != 10000 {
			return errors.New("每档概率之和必须为 100%，第一档仅参与奖")
		}
	}
	return nil
}

func PublishLottery(r LotteryRules) error {
	r.Unit = 1
	if err := r.validate(); err != nil {
		return err
	}
	config, err := common.Marshal(r)
	if len(config) > 64000 {
		return errors.New("活动配置过大")
	}
	if err != nil {
		return err
	}
	return DB.Transaction(func(tx *gorm.DB) error {
		slot := 1
		if err := tx.Model(&LotteryEvent{}).Where("slot = ? AND ends <= ?", slot, time.Now().Unix()).Update("slot", nil).Error; err != nil {
			return err
		}
		event := LotteryEvent{Slot: &slot, Starts: r.Starts, Ends: r.Ends, Enabled: true, Config: string(config)}
		if r.LeaderBonus {
			var u User
			if err := tx.Select("id").Where("status = ? AND used_quota > 0", common.UserStatusEnabled).Order("used_quota DESC, id ASC").Limit(1).Find(&u).Error; err != nil {
				return err
			}
			event.Leader = u.Id
		}
		return tx.Create(&event).Error
	})
}

func SwitchLottery(id int, action string) error {
	changes := map[string]any{"enabled": action == "resume"}
	switch action {
	case "end":
		changes["slot"] = nil
	case "resume", "pause":
	default:
		return errors.New("无效操作")
	}
	res := DB.Model(&LotteryEvent{}).Where("id = ? AND slot = 1 AND ends > ?", id, time.Now().Unix()).Updates(changes)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return errors.New("活动状态已变更，请刷新")
	}
	return nil
}

type LotteryState struct {
	Event   int          `json:"event"`
	Rules   LotteryRules `json:"rules"`
	Wins    []LotteryWin `json:"wins"`
	Left    int          `json:"left"`
	Balance int          `json:"balance"`
}

func getLotteryState(tx *gorm.DB, e LotteryEvent, uid int, lock bool) (LotteryState, int, error) {
	s := LotteryState{Event: e.ID, Wins: []LotteryWin{}}
	if err := common.UnmarshalJsonStr(e.Config, &s.Rules); err != nil {
		return s, 0, err
	}
	var u User
	q := tx.Select("id", "quota", "used_quota").Where("id = ? AND status = ?", uid, common.UserStatusEnabled)
	if lock {
		q = q.Clauses(clause.Locking{Strength: "UPDATE"})
	}
	if err := q.Take(&u).Error; err != nil {
		return s, 0, err
	}
	s.Balance = u.Quota
	if err := tx.Where("event_id = ? AND user_id = ?", e.ID, uid).Order("turn DESC").Find(&s.Wins).Error; err != nil {
		return s, 0, err
	}
	tier := 0
	if len(s.Wins) > 0 {
		tier = s.Wins[0].Tier
	} else {
		var checkins, gifts int64
		if err := tx.Model(&Checkin{}).Where("user_id = ?", uid).Select("COALESCE(SUM(quota_awarded),0)").Scan(&checkins).Error; err != nil {
			return s, 0, err
		}
		if err := tx.Model(&LotteryWin{}).Where("user_id = ?", uid).Select("COALESCE(SUM(award),0)").Scan(&gifts).Error; err != nil {
			return s, 0, err
		}
		effective := int64(u.Quota) + int64(u.UsedQuota) - checkins - gifts
		for i, t := range s.Rules.Tiers {
			if effective >= t.Min*s.Rules.Unit {
				tier = i
			}
		}
	}
	s.Left = s.Rules.Tiers[tier].Chances - len(s.Wins)
	return s, tier, nil
}

func LotteryStatus(uid int) (*LotteryState, error) {
	now := time.Now().Unix()
	var e LotteryEvent
	err := DB.Where("slot = 1 AND enabled = ? AND starts <= ? AND ends > ?", true, now, now).Limit(1).Find(&e).Error
	if err == nil && e.ID == 0 {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	s, _, err := getLotteryState(DB, e, uid, false)
	return &s, err
}

// A retry submits the same turn. Only the transaction inserting that turn awards quota.
func DrawLottery(uid, id, turn int) (LotteryState, error) {
	var s LotteryState
	var awarded int64
	err := DB.Transaction(func(tx *gorm.DB) error {
		var e LotteryEvent
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id = ? AND slot = 1 AND enabled = ?", id, true).Take(&e).Error; err != nil {
			return err
		}
		var tier int
		var err error
		s, tier, err = getLotteryState(tx, e, uid, true)
		if err != nil {
			return err
		}
		now := time.Now().Unix()
		if now < e.Starts || now >= e.Ends {
			return errors.New("活动未开放")
		}
		if turn == len(s.Wins) && turn > 0 {
			return nil
		}
		if turn != len(s.Wins)+1 || s.Left <= 0 {
			return errors.New("请刷新抽奖次数")
		}
		weights := s.Rules.Tiers[tier].Weights
		if tier > 0 && uid == e.Leader && s.Rules.LeaderBonus {
			weights = []int{0, 0, 0, 0, 10000 - s.Rules.Jackpot, s.Rules.Jackpot}
		}
		n, err := rand.Int(rand.Reader, big.NewInt(10000))
		if err != nil {
			return err
		}
		pick := int(n.Int64())
		for k, w := range weights {
			pick -= w
			if pick >= 0 {
				continue
			}
			awarded = s.Rules.Prizes[k] * s.Rules.Unit
			if awarded <= 0 || int64(s.Balance) > math.MaxInt-awarded {
				return errors.New("余额超过上限")
			}
			win := LotteryWin{EventID: id, UserID: uid, Turn: turn, Tier: tier, Prize: k, Award: awarded, CreatedAt: now}
			if err := tx.Create(&win).Error; err != nil {
				return err
			}
			res := tx.Model(&User{}).Where("id = ?", uid).UpdateColumn("quota", gorm.Expr("quota + ?", awarded))
			if res.Error != nil {
				return res.Error
			}
			if res.RowsAffected != 1 {
				return gorm.ErrRecordNotFound
			}
			s.Wins = append([]LotteryWin{win}, s.Wins...)
			s.Left--
			s.Balance += int(awarded)
			return nil
		}
		return errors.New("奖项概率无效")
	})
	if err == nil && awarded > 0 {
		_ = cacheIncrUserQuota(uid, awarded)
		RecordLog(uid, LogTypeSystem, common.NewMessage("Lottery #{{event}}, draw {{turn}} awarded {{amount}}", map[string]any{"event": id, "turn": turn, "amount": logger.FormatQuota(int(awarded))}))
	}
	return s, err
}

type LotterySummary struct {
	ID      int          `json:"id"`
	Current bool         `json:"current"`
	Enabled bool         `json:"enabled"`
	Rules   LotteryRules `json:"rules"`
	Users   int64        `json:"users"`
	Turns   int64        `json:"turns"`
	Total   int64        `json:"total"`
}

func LotteryHistory() ([]LotterySummary, error) {
	var events []LotteryEvent
	if err := DB.Order("id DESC").Find(&events).Error; err != nil {
		return nil, err
	}
	type totals struct {
		EventID int
		Users   int64
		Turns   int64
		Total   int64
	}
	var rows []totals
	if err := DB.Model(&LotteryWin{}).Select("event_id, COUNT(DISTINCT user_id) AS users, COUNT(*) AS turns, SUM(award) AS total").Group("event_id").Scan(&rows).Error; err != nil {
		return nil, err
	}
	byID := map[int]totals{}
	for _, r := range rows {
		byID[r.EventID] = r
	}
	result := make([]LotterySummary, 0, len(events))
	for _, e := range events {
		r := byID[e.ID]
		s := LotterySummary{ID: e.ID, Current: e.Slot != nil && e.Ends > time.Now().Unix(), Enabled: e.Enabled, Users: r.Users, Turns: r.Turns, Total: r.Total}
		if err := common.UnmarshalJsonStr(e.Config, &s.Rules); err != nil {
			return nil, err
		}
		result = append(result, s)
	}
	return result, nil
}

func LotteryRecords(id, page int) ([]LotteryWin, error) {
	var rows []LotteryWin
	err := DB.Where("event_id = ?", id).Order("id DESC").Limit(50).Offset((page - 1) * 50).Find(&rows).Error
	return rows, err
}
