package dto

import (
	"database/sql/driver"
	"encoding/json"
	"errors"
	"lukcy24/pkg/validator"
	"time"

	"github.com/google/uuid"
)

const (
	Reals            = 5
	Lines            = 4
	SlotMatches      = 2
	WheelSectors     = 13
	TreasureNominals = 5
	CleverNumber     = 0
	TreasureNumber   = 25
)

var (
	PlayAction     = "play"
	TreasureAction = "treasure"
	CloverAction   = "clover"
	FreeSpinAction = "free-spin"
	ReSpinAction   = "re-spin"
	ReBaseAction   = "re-base"

	TrivialState  = "trivial"
	ComposedState = "composed"
)

type Cell uint8

type Slot [Reals]Cell

type Slots [Lines]Slot

type SlotBonuses [Lines][Reals]bool

type Game struct {
	Title string `json:"title"`
	Coins uint   `json:"coins"`
}

type State struct {
	ID         uuid.UUID `json:"sid"`
	GID        uuid.UUID `json:"gid"`
	UID        uuid.UUID `json:"uid"`
	Credit     uint      `json:"credit"`
	NextAction string    `json:"next_action"`
	PrevAction string    `json:"prev_action"`
	Type       string    `json:"type"`
	BaseID     uuid.UUID `json:"base_id"`
	ReBaseID   uuid.UUID `json:"re_base_id"`
	FreeSpins  uint      `json:"free_spins"`
	CreatedAt  time.Time `json:"created_at"`
	Stage      Stage     `json:"stage"`
}

type Stage struct {
	Denomination uint        `json:"denomination"`
	Numbers      Slot        `json:"numbers"`
	ActiveLines  [Lines]bool `json:"active_lines"`
	Treasures    [Lines]bool `json:"treasures"`
	Clovers      [Lines]bool `json:"clovers"`
	Bet          uint        `json:"bet"`
	ActionsStack []string    `json:"actions_stack"`
}

func (s *Stage) Value() (driver.Value, error) {
	return json.Marshal(s)
}

func (s *Stage) Scan(value interface{}) error {
	v, ok := value.([]byte)
	if !ok {
		return errors.New("stage scan type assertion to []byte failed")
	}

	return json.Unmarshal(v, &s)
}

type Spin struct {
	SID   uuid.UUID `json:"sid"`
	Win   uint      `json:"win"`
	Board Board     `json:"board"`
}

type Board struct {
	Slots   Slots       `json:"slots"`
	Spots   SlotBonuses `json:"spots"`
	Matches SlotBonuses `json:"matches"`
	Hits    SlotBonuses `json:"hits"`
	Renewed [Lines]bool `json:"renewed"`
	Wins    [Lines]Win  `json:"wins"`
}

type Win struct {
	Spot      uint8              `json:"spot"`
	Matches   [SlotMatches]uint8 `json:"matches"`
	Hit       uint8              `json:"hit"`
	Credits   uint               `json:"credits"`
	Clover    bool               `json:"clover"`
	Treasure  bool               `json:"treasure"`
	ReSpin    bool               `json:"re_spin"`
	ReSpinBid uint               `json:"re_spin_bid"`
}

func (b *Board) Value() (driver.Value, error) {
	return json.Marshal(b)
}

func (b *Board) Scan(value interface{}) error {
	v, ok := value.([]byte)
	if !ok {
		return errors.New("board scan type assertion to []byte failed")
	}

	return json.Unmarshal(v, &b)
}

type Bank struct {
	GID    uuid.UUID `json:"gid"`
	Matrix Matrix    `json:"matrix"`
}

type Matrix struct {
	SpotReals  [Reals][Reals]uint  `json:"spot_reals"`
	MatchReals [Lines][Reals]uint  `json:"match_reals"`
	HitReals   [Lines][Lines]uint  `json:"hit_reals"`
	Wheels     [WheelSectors]Wheel `json:"wheels"`
	Treasure   Treasure            `json:"treasure"`
}

type Wheel struct {
	Type  string `json:"type"`
	Value uint   `json:"value"`
}

type Treasure struct {
	BoxCredits [TreasureNominals]uint `json:"box_credits"`
	WinBoxes   uint                   `json:"win_boxes"`
	TotalBoxes uint                   `json:"total_boxes"`
}

func (m *Matrix) Value() (driver.Value, error) {
	return json.Marshal(m)
}

func (m *Matrix) Scan(value interface{}) error {
	v, ok := value.([]byte)
	if !ok {
		return errors.New("matrix scan type assertion to []byte failed")
	}

	return json.Unmarshal(v, &m)
}

type WheelSpin struct {
	SID      uuid.UUID `json:"sid"`
	Win      uint      `json:"win"`
	Roulette Roulette  `json:"roulette"`
}

type Roulette struct {
	Line      uint  `json:"line"`
	Wheel     Wheel `json:"wheel"`
	Credits   uint  `json:"credits"`
	FreeSpins uint  `json:"free_spins"`
}

func (r *Roulette) Value() (driver.Value, error) {
	return json.Marshal(r)
}

func (r *Roulette) Scan(value interface{}) error {
	v, ok := value.([]byte)
	if !ok {
		return errors.New("roulette scan type assertion to []byte failed")
	}

	return json.Unmarshal(v, &r)
}

type BoxCheck struct {
	SID     uuid.UUID `json:"sid"`
	Win     uint      `json:"win"`
	Strides Strides   `json:"strides"`
}

type Strides struct {
	Line             uint   `json:"line"`
	CollectedCredits uint   `json:"collected_credits"`
	SelectedBoxes    uint   `json:"selected_boxes"`
	TotalBoxes       uint   `json:"total_boxes"`
	WinBoxes         uint   `json:"win_boxes"`
	CreditsSelected  []uint `json:"credits_selected,omitempty"`
	CreditsRested    []uint `json:"credits_rested,omitempty"`
}

func (s *Strides) Value() (driver.Value, error) {
	return json.Marshal(s)
}

func (s *Strides) Scan(value interface{}) error {
	v, ok := value.([]byte)
	if !ok {
		return errors.New("strides scan type assertion to []byte failed")
	}

	return json.Unmarshal(v, &s)
}

type Manager struct {
	State     *State
	Spin      *Spin
	WheelSpin *WheelSpin
	BoxCheck  *BoxCheck
	Matrix    *Matrix
}

type Action struct {
	Numbers      Slot        `json:"numbers"`
	Bet          uint        `json:"bet"`
	ActiveLines  [Lines]bool `json:"active_lines"`
	Denomination uint        `json:"denomination"`
}

func (a *Action) isNumbersPositive() bool {
	for _, v := range a.Numbers {
		if v == 0 {
			return false
		}
	}
	return true
}

func (a *Action) isActiveLinesSet() bool {
	for _, v := range a.ActiveLines {
		if v {
			return true
		}
	}
	return false
}

func (a *Action) isDenominationValid() bool {
	set := map[int]bool{
		1:     true,
		2:     true,
		5:     true,
		10:    true,
		20:    true,
		25:    true,
		50:    true,
		100:   true,
		200:   true,
		500:   true,
		1000:  true,
		10000: true,
		50000: true,
	}

	return set[int(a.Denomination)]
}

func ValidateAction(v *validator.Validator, action *Action) {
	v.Check(action.isNumbersPositive(), "numbers", "Lucky numbers must be positive")
	v.Check(action.Bet > 0, "bet", "min value for the bet is 1")
	v.Check(action.Bet < 6, "bet", "max value for the bet is 5")
	v.Check(action.isActiveLinesSet(), "active_lines", "At least one line must be selected")
	v.Check(action.isDenominationValid(), "denomination", "Incorrect value of the denomination")
}

type Respin struct {
	Line uint `json:"line"`
}

func ValidateRespin(v *validator.Validator, respin *Respin) {
	v.Check(respin.Line < 4, "line", "line index must be one of 0, 1, 2, 3")
}

type Cheat struct {
	Action Action `json:"action"`
	Slots  Slots  `json:"slots"`
}

func (s *Slots) isValid() bool {
	for _, slot := range s {
		for _, n := range slot {
			if n > 25 {
				return false
			}
		}
	}

	return true
}

func ValidateSlots(v *validator.Validator, slots *Slots) {
	v.Check(slots.isValid(), "slots", "cells values must be in range [0;25]")
}
