package game

import (
	"lukcy24/internal/dto"
	"time"

	"github.com/google/uuid"
)

type diceDiller interface {
	D24() uint8
	D26() uint8
	DX(n uint) uint
}

type Game struct {
	dice diceDiller
}

func Init(dice diceDiller) Game {
	return Game{
		dice: dice,
	}
}

func (g Game) InitState(gid, uid uuid.UUID) *dto.State {
	sid := uuid.New()

	return &dto.State{
		ID:         sid,
		GID:        gid,
		UID:        uid,
		Credit:     0,
		NextAction: dto.PlayAction,
		PrevAction: dto.PlayAction,
		Type:       dto.TrivialState,
		BaseID:     sid,
		ReBaseID:   sid,
		FreeSpins:  0,
		CreatedAt:  time.Now(),
		Stage: dto.Stage{
			Denomination: 1,
			Numbers:      dto.Slot{1, 2, 3, 4, 5},
			ActiveLines:  [dto.Lines]bool{true, true, true, true},
			Bet:          1,
			ActionsStack: []string{dto.PlayAction},
		},
	}
}

func (g Game) InitSpin(sid uuid.UUID) *dto.Spin {
	return &dto.Spin{
		SID: sid,
		Win: 0,
		Board: dto.Board{
			Slots: dto.Slots{
				dto.Slot{6, 7, 8, 9, 10},
				dto.Slot{11, 12, 13, 14, 15},
				dto.Slot{16, 17, 18, 19, 20},
				dto.Slot{21, 22, 23, 24, 0},
			},
			Spots: dto.SlotBonuses{
				{false, false, false, false},
				{false, false, false, false},
				{false, false, false, false},
				{false, false, false, false},
			},
			Matches: dto.SlotBonuses{
				{false, false, false, false},
				{false, false, false, false},
				{false, false, false, false},
				{false, false, false, false},
			},
			Hits: dto.SlotBonuses{
				{false, false, false, false},
				{false, false, false, false},
				{false, false, false, false},
				{false, false, false, false},
			},
			Renewed: [dto.Lines]bool{
				true, true, true, true,
			},
			Wins: [dto.Lines]dto.Win{
				{Spot: 0, Matches: [dto.SlotMatches]uint8{0, 0}, Hit: 0, Credits: 0, Clover: false, Treasure: false},
				{Spot: 0, Matches: [dto.SlotMatches]uint8{0, 0}, Hit: 0, Credits: 0, Clover: false, Treasure: false},
				{Spot: 0, Matches: [dto.SlotMatches]uint8{0, 0}, Hit: 0, Credits: 0, Clover: false, Treasure: false},
				{Spot: 0, Matches: [dto.SlotMatches]uint8{0, 0}, Hit: 0, Credits: 0, Clover: false, Treasure: false},
			},
		},
	}
}

func (g Game) InitBoxCheck(sid uuid.UUID) *dto.BoxCheck {
	return &dto.BoxCheck{
		SID: sid,
		Win: 0,
		Strides: dto.Strides{
			Line:             0,
			CollectedCredits: 0,
			SelectedBoxes:    0,
			TotalBoxes:       0,
			WinBoxes:         0,
		},
	}
}

func (g Game) Play(mgr dto.Manager, action *dto.Action) {
	manageSpins(mgr, action, g.dice)
	manageState(mgr, action)
}

func (g Game) FreeSpin(mgr dto.Manager) {
	manageFreeSpins(mgr, g.dice)
	manageFreeSpinState(mgr)
}

func (g Game) Respin(mgr dto.Manager, slot uint) error {
	err := manageReSpin(mgr, slot, g.dice)
	if err != nil {
		return err
	}

	manageReSpinState(mgr)

	return nil
}

func (g Game) Cheat(mgr dto.Manager, action *dto.Action, slots *dto.Slots) {
	manageCheatSpins(mgr, action, slots)
	manageState(mgr, action)
}

func (g Game) Clover(mgr dto.Manager) *dto.WheelSpin {
	wheelSpin := createWheelSpin(mgr, g.dice)
	manageCloverState(mgr, wheelSpin)

	return wheelSpin
}

func (g Game) Treasure(mgr dto.Manager) {
	manageBoxCheck(mgr, g.dice)
	manageTreasureState(mgr)
}

func (g Game) ReBase(mgr dto.Manager) {
	manageReBaseState(mgr)
}
