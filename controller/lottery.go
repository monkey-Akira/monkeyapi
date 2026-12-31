package controller

import (
	_ "embed"
	"strconv"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"github.com/gin-gonic/gin"
)

//go:embed lottery/widget.js
var lotteryWidget []byte

func LotteryScript(c *gin.Context) {
	c.Header("Cache-Control", "no-cache")
	c.Data(200, "application/javascript; charset=utf-8", lotteryWidget)
}

// Only return display settings and the caller's own results.
func lotteryPlayerState(s *model.LotteryState) gin.H {
	if s == nil {
		return nil
	}
	r := s.Rules
	return gin.H{
		"event": s.Event, "wins": s.Wins, "left": s.Left, "balance": s.Balance,
		"rules": gin.H{
			"name": r.Name, "popup": r.Popup, "shape": r.Shape,
			"speed": r.Speed, "fireworks": r.Fireworks,
			"prizes": r.Prizes, "unit": r.Unit,
		},
	}
}

func LotteryStatus(c *gin.Context) {
	c.Header("Cache-Control", "private, no-store")
	s, err := model.LotteryStatus(c.GetInt("id"))
	if err != nil {
		common.ApiErrorMsg(c, "抽奖状态读取失败")
		return
	}
	common.ApiSuccess(c, lotteryPlayerState(s))
}

func LotteryDraw(c *gin.Context) {
	var req struct {
		Event int `json:"event"`
		Turn  int `json:"turn"`
	}
	if c.ShouldBindJSON(&req) != nil || req.Event <= 0 || req.Turn <= 0 {
		common.ApiErrorMsg(c, "无效抽奖请求")
		return
	}
	s, err := model.DrawLottery(c.GetInt("id"), req.Event, req.Turn)
	if err != nil {
		common.ApiErrorMsg(c, "抽奖未确认，请刷新后查看本期记录")
		return
	}
	common.ApiSuccess(c, lotteryPlayerState(&s))
}

func LotteryAdmin(c *gin.Context) {
	c.Header("Cache-Control", "private, no-store")
	if id, _ := strconv.Atoi(c.Query("event")); id > 0 {
		page, _ := strconv.Atoi(c.Query("page"))
		if page < 1 || page > 10000000 {
			page = 1
		}
		rows, err := model.LotteryRecords(id, page)
		if err != nil {
			common.ApiErrorMsg(c, "读取明细失败")
			return
		}
		common.ApiSuccess(c, rows)
		return
	}
	events, err := model.LotteryHistory()
	if err != nil {
		common.ApiErrorMsg(c, "读取活动失败")
		return
	}
	defaults := gin.H{
		"prizes":       []int{10, 30, 50, 100, 500, 1000},
		"leader_bonus": false,
		"jackpot":      6000,
		"tiers": []model.LotteryTier{
			{Min: 0, Chances: 1, Weights: []int{10000, 0, 0, 0, 0, 0}},
			{Min: 3000, Chances: 2, Weights: []int{7000, 2000, 700, 200, 90, 10}},
			{Min: 10000, Chances: 3, Weights: []int{4500, 2500, 1500, 1000, 400, 100}},
			{Min: 50000, Chances: 5, Weights: []int{1500, 2000, 2500, 2000, 1500, 500}},
			{Min: 200000, Chances: 8, Weights: []int{0, 500, 1500, 3000, 3500, 1500}},
			{Min: 1000000, Chances: 10, Weights: []int{0, 0, 0, 0, 7000, 3000}},
		},
	}
	common.ApiSuccess(c, gin.H{"events": events, "defaults": defaults})
}

func LotteryManage(c *gin.Context) {
	var req struct {
		Action string             `json:"action"`
		ID     int                `json:"id"`
		Rules  model.LotteryRules `json:"rules"`
	}
	if c.ShouldBindJSON(&req) != nil {
		common.ApiErrorMsg(c, "请检查活动配置")
		return
	}
	var err error
	if req.Action == "publish" {
		if req.Rules.Version != 2 || req.Rules.Unit != 0 {
			common.ApiErrorMsg(c, "抽奖金额设置已更新，请刷新页面后重新发布")
			return
		}
		err = model.PublishLottery(req.Rules)
	} else {
		err = model.SwitchLottery(req.ID, req.Action)
	}
	if err != nil {
		common.SysLog("lottery: " + err.Error())
		common.ApiErrorMsg(c, "操作失败，请核对活动时间、档位和概率，发布前须先结束上一期")
		return
	}
	model.RecordLog(c.GetInt("id"), model.LogTypeSystem, common.NewMessage("Lottery management {{action}}", map[string]any{"action": req.Action}))
	common.ApiSuccess(c, true)
}
