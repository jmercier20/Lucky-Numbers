package game

import (
	"fmt"
	"log"
	"lukcy24/internal/dto"
	"slices"
	"time"

	"github.com/google/uuid"
)

func manageBoxCheck(mgr dto.Manager, dice diceDiller) {
	line, ok := getBonusLine(mgr, dto.TreasureAction)
	if !ok {
		err := fmt.Errorf("can not manage box check for the state with SID: %s", mgr.State.ID.String())
		log.Panicf("Game.createBoxCheck :: Error: %s", err)
	}

	numberOfTreasureBonuses := len(mgr.Matrix.Treasure.BoxCredits)
	credits := mgr.Matrix.Treasure.BoxCredits[dice.DX(uint(numberOfTreasureBonuses))]

	mgr.BoxCheck.Win = credits
	mgr.BoxCheck.Strides.CollectedCredits += credits

	if mgr.BoxCheck.Strides.SelectedBoxes == 0 {
		mgr.BoxCheck.Strides.Line = uint(line)
		mgr.BoxCheck.Strides.TotalBoxes = mgr.Matrix.Treasure.TotalBoxes
		mgr.BoxCheck.Strides.WinBoxes = mgr.Matrix.Treasure.WinBoxes
	}

	mgr.BoxCheck.Strides.CreditsSelected = append(mgr.BoxCheck.Strides.CreditsSelected, credits)
	mgr.BoxCheck.Strides.SelectedBoxes += 1

	if mgr.BoxCheck.Strides.SelectedBoxes == mgr.Matrix.Treasure.WinBoxes {
		for i := 0; i < int(mgr.Matrix.Treasure.TotalBoxes-mgr.Matrix.Treasure.WinBoxes); i++ {
			credits = mgr.Matrix.Treasure.BoxCredits[dice.DX(uint(numberOfTreasureBonuses))]
			mgr.BoxCheck.Strides.CreditsRested = append(mgr.BoxCheck.Strides.CreditsRested, credits)
		}
	}

	return
}

func createWheelSpin(mgr dto.Manager, dice diceDiller) *dto.WheelSpin {
	var credits uint
	var freeSpins uint

	line, ok := getBonusLine(mgr, dto.CloverAction)
	if ok {
		numberOfCloverBonuses := len(mgr.Matrix.Wheels)
		wheel := mgr.Matrix.Wheels[dice.DX(uint(numberOfCloverBonuses))]
		switch wheel.Type {
		case "win":
			credits = wheel.Value * mgr.State.Stage.Bet
		case "free-spin":
			freeSpins = wheel.Value
		case "multiplication":
			credits = wheel.Value * mgr.State.Stage.Bet
		}

		wheelSpin := dto.WheelSpin{
			Win: credits,
			Roulette: dto.Roulette{
				Line:      uint(line),
				Wheel:     wheel,
				Credits:   credits,
				FreeSpins: freeSpins,
			},
		}

		return &wheelSpin
	}

	err := fmt.Errorf("cannet create wheel spin for the state with SID: %s", mgr.State.ID.String())
	log.Panicf("Game.createWheelSpin :: Error: %s", err)

	return nil
}

func createSlot(action string, dice diceDiller) dto.Slot {
	switch action {
	case dto.FreeSpinAction:
		return dto.Slot{
			dto.Cell(dice.D24()),
			dto.Cell(dice.D24()),
			dto.Cell(dice.D24()),
			dto.Cell(dice.D24()),
			dto.Cell(dice.D24()),
		}
	default:
		return dto.Slot{
			dto.Cell(dice.D26()),
			dto.Cell(dice.D26()),
			dto.Cell(dice.D26()),
			dto.Cell(dice.D26()),
			dto.Cell(dice.D26()),
		}
	}

}

func collectSpinWins(mgr dto.Manager, action *dto.Action) {
	for i, renewed := range mgr.Spin.Board.Renewed {
		if renewed {
			mgr.Spin.Board.Wins[i].Spot, mgr.Spin.Board.Spots[i] = locateSpots(action.Numbers, mgr.Spin.Board.Slots[i])
			mgr.Spin.Board.Wins[i].Hit, mgr.Spin.Board.Hits[i] = locateHits(action.Numbers, mgr.Spin.Board.Slots[i])
			mgr.Spin.Board.Wins[i].Matches, mgr.Spin.Board.Matches[i] = locateMatches(mgr.Spin.Board.Slots[i])
			mgr.Spin.Board.Wins[i].Clover = isCleverBonus(mgr.Spin.Board.Slots[i])
			mgr.Spin.Board.Wins[i].Treasure = isTreasureBonus(mgr.Spin.Board.Slots[i])
		}
	}
}

func collectReSpinWins(mgr dto.Manager, idx uint) {
	mgr.Spin.Board.Wins[idx].Spot, mgr.Spin.Board.Spots[idx] = locateSpots(mgr.State.Stage.Numbers, mgr.Spin.Board.Slots[idx])
	mgr.Spin.Board.Wins[idx].Hit, mgr.Spin.Board.Hits[idx] = locateHits(mgr.State.Stage.Numbers, mgr.Spin.Board.Slots[idx])
	mgr.Spin.Board.Wins[idx].Matches, mgr.Spin.Board.Matches[idx] = locateMatches(mgr.Spin.Board.Slots[idx])

	mgr.Spin.Board.Wins[idx].Clover = isCleverBonus(mgr.Spin.Board.Slots[idx])
	mgr.Spin.Board.Wins[idx].Treasure = isTreasureBonus(mgr.Spin.Board.Slots[idx])

	mgr.Spin.Board.Wins[idx].ReSpin = false
	mgr.Spin.Board.Wins[idx].ReSpinBid = 0
}

func countSpinCredits(mgr dto.Manager, action *dto.Action) {
	var credits uint
	var slotCredits uint

	for i, renewed := range mgr.Spin.Board.Renewed {
		slotCredits = 0
		mgr.Spin.Board.Wins[i].ReSpin = false
		mgr.Spin.Board.Wins[i].ReSpinBid = 0
		if renewed {
			s := mgr.Spin.Board.Wins[i].Spot
			h := mgr.Spin.Board.Wins[i].Hit
			ms := mgr.Spin.Board.Wins[i].Matches
			if s > 0 && s < 6 {
				slotCredits += mgr.Matrix.SpotReals[s-1][action.Bet-1]
			}
			if h > 1 && h < 6 {
				slotCredits += mgr.Matrix.HitReals[h-2][action.Bet-1]
				if h == 3 {
					mgr.Spin.Board.Wins[i].ReSpin = true
				}
			}
			for _, v := range ms {
				if v > 1 && v < 6 {
					slotCredits += mgr.Matrix.MatchReals[v-2][action.Bet-1]
				}
			}
			mgr.Spin.Board.Wins[i].Credits = slotCredits
			if mgr.Spin.Board.Wins[i].ReSpin {
				mgr.Spin.Board.Wins[i].ReSpinBid = 8 * action.Bet
			}
		}
		credits += slotCredits
	}

	mgr.Spin.Win = credits
}

func countReSpinCredits(mgr dto.Manager, idx uint) {
	var slotCredits uint

	s := mgr.Spin.Board.Wins[idx].Spot
	h := mgr.Spin.Board.Wins[idx].Hit
	ms := mgr.Spin.Board.Wins[idx].Matches
	if s > 0 && s < 6 {
		slotCredits += mgr.Matrix.SpotReals[mgr.State.Stage.Bet-1][s-1]
	}
	if h > 1 && h < 6 {
		slotCredits += mgr.Matrix.HitReals[mgr.State.Stage.Bet-1][h-2]
	}
	for _, v := range ms {
		if v > 1 && v < 6 {
			slotCredits += mgr.Matrix.MatchReals[mgr.State.Stage.Bet-1][v-2]
		}
	}
	mgr.Spin.Board.Wins[idx].Credits = slotCredits
	mgr.Spin.Win = slotCredits
}

func manageSpins(mgr dto.Manager, action *dto.Action, dice diceDiller) {
	for line, lineActive := range action.ActiveLines {
		mgr.Spin.Board.Renewed[line] = false
		if lineActive {
			mgr.Spin.Board.Slots[line] = createSlot(mgr.State.NextAction, dice)
			mgr.Spin.Board.Renewed[line] = true
		}
	}

	collectSpinWins(mgr, action)
	countSpinCredits(mgr, action)
}

func collectFreeSpinWins(mgr dto.Manager) {
	for i, renewed := range mgr.Spin.Board.Renewed {
		if renewed {
			mgr.Spin.Board.Wins[i].Spot, mgr.Spin.Board.Spots[i] = locateSpots(mgr.State.Stage.Numbers, mgr.Spin.Board.Slots[i])
			mgr.Spin.Board.Wins[i].Hit, mgr.Spin.Board.Hits[i] = locateHits(mgr.State.Stage.Numbers, mgr.Spin.Board.Slots[i])
			mgr.Spin.Board.Wins[i].Matches, mgr.Spin.Board.Matches[i] = locateMatches(mgr.Spin.Board.Slots[i])
			mgr.Spin.Board.Wins[i].Clover = false
			mgr.Spin.Board.Wins[i].Treasure = false
		}
	}
}

func countFreeSpinCredits(mgr dto.Manager) {
	var credits uint
	var slotCredits uint

	for i, renewed := range mgr.Spin.Board.Renewed {
		slotCredits = 0
		mgr.Spin.Board.Wins[i].ReSpin = false
		mgr.Spin.Board.Wins[i].ReSpinBid = 0
		if renewed {
			s := mgr.Spin.Board.Wins[i].Spot
			h := mgr.Spin.Board.Wins[i].Hit
			ms := mgr.Spin.Board.Wins[i].Matches
			if s > 0 && s < 6 {
				slotCredits += mgr.Matrix.SpotReals[mgr.State.Stage.Bet-1][s-1]
			}
			if h > 1 && h < 6 {
				slotCredits += mgr.Matrix.HitReals[mgr.State.Stage.Bet-1][h-2]
				if h == 3 {
					mgr.Spin.Board.Wins[i].ReSpin = true
				}
			}
			for _, v := range ms {
				if v > 1 && v < 6 {
					slotCredits += mgr.Matrix.MatchReals[mgr.State.Stage.Bet-1][v-2]
				}
			}
			mgr.Spin.Board.Wins[i].Credits = slotCredits
			if mgr.Spin.Board.Wins[i].ReSpin {
				mgr.Spin.Board.Wins[i].ReSpinBid = 8 * mgr.State.Stage.Bet
			}
		}
		credits += slotCredits
	}

	mgr.Spin.Win = credits
}

func manageFreeSpins(mgr dto.Manager, dice diceDiller) {
	for line, renewed := range mgr.Spin.Board.Renewed {
		if renewed {
			mgr.Spin.Board.Slots[line] = createSlot(mgr.State.NextAction, dice)
		}
	}

	collectFreeSpinWins(mgr)
	countFreeSpinCredits(mgr)
}

func manageCheatSpins(mgr dto.Manager, action *dto.Action, slots *dto.Slots) {
	for line, lineActive := range action.ActiveLines {
		mgr.Spin.Board.Renewed[line] = false
		if lineActive {
			mgr.Spin.Board.Slots[line] = slots[line]
			mgr.Spin.Board.Renewed[line] = true
		}
	}

	collectSpinWins(mgr, action)
	countSpinCredits(mgr, action)
}

func manageReSpin(mgr dto.Manager, slotIdx uint, dice diceDiller) error {
	hits, hitCells := locateHits(mgr.State.Stage.Numbers, mgr.Spin.Board.Slots[slotIdx])
	if hits != 3 {
		return fmt.Errorf("respin impossible hits is equal to %d", hits)
	}

	for i, hit := range hitCells {
		if !hit {
			mgr.Spin.Board.Slots[slotIdx][i] = dto.Cell(dice.D26())
		}
	}

	for i := range mgr.Spin.Board.Renewed {
		mgr.Spin.Board.Renewed[i] = false
	}
	mgr.Spin.Board.Renewed[slotIdx] = true

	collectReSpinWins(mgr, slotIdx)
	countReSpinCredits(mgr, slotIdx)

	return nil
}

func createActionsStack(mgr dto.Manager) {
	var stack []string

	for line, win := range mgr.Spin.Board.Wins {
		mgr.State.Stage.Clovers[line] = false

		if win.Clover {
			stack = append(stack, dto.CloverAction)
			mgr.State.Stage.Clovers[line] = true
		}

		if win.Treasure {
			stack = append(stack, dto.TreasureAction)
			mgr.State.Stage.Treasures[line] = true
		}
	}

	mgr.State.Stage.ActionsStack = []string{dto.PlayAction}
	slices.Reverse(stack)
	mgr.State.Stage.ActionsStack = append(mgr.State.Stage.ActionsStack, stack...)
}

func getBonusLine(mgr dto.Manager, bonusAction string) (int, bool) {
	switch bonusAction {
	case dto.TreasureAction:
		for line, val := range mgr.State.Stage.Treasures {
			if val {
				return line, true
			}
		}
		return 0, false
	case dto.CloverAction:
		for line, val := range mgr.State.Stage.Clovers {
			if val {
				return line, true
			}
		}
		return 0, false
	}

	return 0, false
}

func manageState(mgr dto.Manager, action *dto.Action) {
	sid := uuid.New()

	mgr.State.PrevAction = mgr.State.NextAction
	mgr.State.CreatedAt = time.Now()

	mgr.State.BaseID = mgr.State.ID
	mgr.State.ID = sid

	mgr.State.ReBaseID = sid

	mgr.State.Credit = mgr.Spin.Win
	mgr.State.Stage.Denomination = action.Denomination
	mgr.State.Stage.Numbers = action.Numbers
	mgr.State.Stage.ActiveLines = action.ActiveLines
	mgr.State.Stage.Bet = action.Bet

	createActionsStack(mgr)

	mgr.State.NextAction = mgr.State.Stage.ActionsStack[len(mgr.State.Stage.ActionsStack)-1]

	if mgr.State.NextAction == dto.CloverAction {
		mgr.State.ReBaseID = sid
	}

	mgr.Spin.SID = sid

}

func manageTreasureState(mgr dto.Manager) {
	sid := uuid.New()

	mgr.State.BaseID = mgr.State.ID
	mgr.State.ID = sid
	mgr.State.PrevAction = mgr.State.NextAction
	mgr.State.CreatedAt = time.Now()

	mgr.State.Credit = mgr.BoxCheck.Win
	mgr.State.Type = dto.ComposedState

	if mgr.BoxCheck.Strides.SelectedBoxes == mgr.BoxCheck.Strides.WinBoxes {
		if len(mgr.State.Stage.ActionsStack) > 1 {
			mgr.State.Stage.ActionsStack = mgr.State.Stage.ActionsStack[:len(mgr.State.Stage.ActionsStack)-1]
			mgr.State.NextAction = dto.ReBaseAction

			mgr.State.Stage.Treasures[mgr.BoxCheck.Strides.Line] = false
			mgr.State.Type = dto.TrivialState
		}
	}

	mgr.BoxCheck.SID = sid
}

func manageFreeSpinState(mgr dto.Manager) {
	sid := uuid.New()

	mgr.State.BaseID = mgr.State.ID
	mgr.State.ID = sid
	mgr.State.PrevAction = mgr.State.NextAction
	mgr.State.CreatedAt = time.Now()

	mgr.State.Credit = mgr.Spin.Win
	mgr.State.FreeSpins -= 1

	if mgr.State.FreeSpins > 0 {
		mgr.State.NextAction = dto.FreeSpinAction
	} else {
		mgr.State.NextAction = dto.ReBaseAction
		mgr.State.Type = dto.TrivialState
	}

	mgr.Spin.SID = sid
}

func manageReBaseState(mgr dto.Manager) {
	sid := uuid.New()

	mgr.State.BaseID = mgr.State.ID
	mgr.State.ID = sid
	mgr.State.Credit = 0
	mgr.State.PrevAction = mgr.State.NextAction
	mgr.State.CreatedAt = time.Now()
	mgr.State.NextAction = mgr.State.Stage.ActionsStack[len(mgr.State.Stage.ActionsStack)-1]

	mgr.Spin.SID = sid
}

func manageReSpinState(mgr dto.Manager) {
	sid := uuid.New()

	mgr.State.BaseID = mgr.State.ID
	mgr.State.ID = sid
	mgr.State.ReBaseID = sid
	mgr.State.Credit = mgr.Spin.Win
	mgr.State.PrevAction = dto.ReSpinAction
	mgr.State.CreatedAt = time.Now()
	mgr.State.NextAction = dto.PlayAction

	mgr.Spin.SID = sid
}

func manageCloverState(mgr dto.Manager, wheelSpin *dto.WheelSpin) {
	sid := uuid.New()

	mgr.State.PrevAction = mgr.State.NextAction
	mgr.State.CreatedAt = time.Now()

	mgr.State.BaseID = mgr.State.ID
	mgr.State.ID = sid

	mgr.State.Credit = wheelSpin.Win

	if len(mgr.State.Stage.ActionsStack) > 1 {
		mgr.State.Stage.ActionsStack = mgr.State.Stage.ActionsStack[:len(mgr.State.Stage.ActionsStack)-1]
		mgr.State.NextAction = dto.ReBaseAction

		mgr.State.Stage.Clovers[wheelSpin.Roulette.Line] = false

		if wheelSpin.Roulette.Wheel.Type == dto.FreeSpinAction {
			mgr.State.NextAction = dto.FreeSpinAction
			mgr.State.FreeSpins = wheelSpin.Roulette.Wheel.Value
			mgr.State.Type = dto.ComposedState
		}
	}

	wheelSpin.SID = sid
}
