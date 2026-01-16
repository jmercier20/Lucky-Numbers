package test

import (
	"fmt"
	"log"
	"lukcy24/config"
	"lukcy24/internal/app"
	"lukcy24/internal/dto"
	"lukcy24/internal/services/auth"
	"lukcy24/internal/services/cache"
	"lukcy24/internal/services/game"
	"lukcy24/internal/services/platform"
	"lukcy24/internal/services/store"
	"lukcy24/pkg/dice"
	"reflect"
	"testing"

	"github.com/google/uuid"
)

func TestApplication(t *testing.T) {
	cfg := config.Init()

	storeService, err := store.Init(cfg)
	if err != nil {
		log.Fatalf("failed to connect to database. Error: %v", err)
	}
	defer func() {
		err = storeService.DB.Close()
		if err != nil {
			log.Println("failed to close DB connection")
		}
	}()

	cacheService := cache.Init(cfg)
	defer func() {
		err = cacheService.RC.Close()
		if err != nil {
			log.Println("failed to close RC connection")
		}
	}()

	autService, err := auth.InitJWTAuditor(cfg.SecretKey)
	if err != nil {
		log.Fatalf("faled to create token auditor. Error: %v", err)
	}

	platformService := platform.Init("1.0.1", storeService, autService)

	diceDiller := dice.Init("simple")
	gameService := game.Init(diceDiller)

	application := app.Init(platformService, gameService, cacheService, storeService)

	startGame := func(t testing.TB, gid uuid.UUID, user *dto.User) dto.Manager {
		t.Helper()

		gameInfo, manager, err := application.Start(gid, user)
		if err != nil {
			t.Errorf("expected game starts but got %g", err)
		}

		if gameInfo.Title == "" {
			t.Error("expected game title but got empty")
		}

		if gameInfo.Coins < 0 {
			t.Errorf("expected game coins must be positive but got %d", gameInfo.Coins)
		}

		if manager.State == nil {
			t.Error("expected State for the game start got empty")
		}

		if manager.Matrix == nil {
			t.Error("expected Matrix for the game start got empty")
		}

		if manager.Spin == nil {
			t.Error("expected Spin for the game start got empty")
		}

		if manager.State.PrevAction == dto.TreasureAction && manager.BoxCheck == nil {
			t.Error("expected BoxCheck for the game start got empty")
		}

		return manager
	}

	playAction := func(t testing.TB, user *dto.User, action *dto.Action) dto.Manager {
		manager, err := application.Play(user, action)
		if err != nil {
			t.Errorf("expected game play action but got %g", err)
		}

		if manager.State == nil {
			t.Error("expected State for the game palay action got empty")
		}

		if manager.Spin == nil {
			t.Error("expected Spin for the game spin action got empty")
		}

		if manager.State.Stage.Bet != action.Bet {
			t.Errorf("Play::State.Stage.Bet got = %v, expected %v", manager.State.Stage.Bet, action.Bet)
		}

		if manager.State.Stage.Denomination != action.Denomination {
			t.Errorf("Play::State.Stage.Denomination got = %v, expected %v", manager.State.Stage.Denomination, action.Denomination)
		}

		if !reflect.DeepEqual(manager.State.Stage.Numbers, action.Numbers) {
			t.Errorf("Play::State.Stage.Numbers got = %v, expected %v", manager.State.Stage.Numbers, action.Numbers)
		}

		if !reflect.DeepEqual(manager.State.Stage.ActiveLines, action.ActiveLines) {
			t.Errorf("Play::State.Stage.ActiveLines got = %v, expected %v", manager.State.Stage.ActiveLines, action.ActiveLines)
		}

		if manager.State.ID.String() != manager.Spin.SID.String() {
			t.Errorf("Play::State.ID got = %v, expected Spin.SID %v", manager.State.Stage.Denomination, action.Denomination)
		}

		if !reflect.DeepEqual(manager.Spin.Board.Renewed, action.ActiveLines) {
			t.Errorf("Play::Spin.Board.Renewed got = %v, expected %v", manager.Spin.Board.Renewed, action.ActiveLines)
		}

		return manager
	}

	cloverAction := func(t testing.TB, user *dto.User) dto.Manager {
		manager, err := application.Clover(user)
		if err != nil {
			t.Errorf("expected game clover action action to be complited but got %g", err)
		}

		if manager.State.NextAction == dto.FreeSpinAction {
			freeSpins := manager.State.FreeSpins

			for i := range freeSpins {
				manager, err = application.FreeSpin(user)
				if i < freeSpins-1 && manager.State.NextAction != dto.FreeSpinAction {
					t.Errorf("expected game free-spin action but got %s", manager.State.NextAction)
				}

				if freeSpins != manager.State.FreeSpins+i+1 {
					t.Error("incorrect free-spin count for free-spin action")
				}
			}

		}

		if manager.State.NextAction != dto.ReBaseAction {
			t.Errorf("expected game re-base action but got %s", manager.State.NextAction)
		}

		manager, err = application.ReBase(user)
		if err != nil {
			t.Errorf("expected game re-base action but got %g", err)
		}

		return manager
	}

	treasureAction := func(t testing.TB, user *dto.User) dto.Manager {
		manager, err := application.Treasure(user)
		if err != nil {
			t.Errorf("expected game treasure action but got %g", err)
		}

		boxes := manager.BoxCheck.Strides.WinBoxes
		for i := range boxes - 1 {

			manager, err = application.Treasure(user)
			if err != nil {
				t.Errorf("expected game treasure action but got %g", err)
			}

			if i < boxes-2 && manager.State.NextAction != dto.TreasureAction {
				t.Errorf("expected game treasure action but got %s", manager.State.NextAction)
			}

			if i+2 != manager.BoxCheck.Strides.SelectedBoxes {
				t.Error("incorrect free-spin count for free-spin action")
			}
		}

		if manager.State.NextAction != dto.ReBaseAction {
			t.Errorf("expected game re-base action but got %s", manager.State.NextAction)
		}

		manager, err = application.ReBase(user)
		if err != nil {
			t.Errorf("expected game re-base action but got %g", err)
		}

		return manager
	}

	t.Run("Platform", func(t *testing.T) {
		credentials, err := application.InitUser("secret_code")
		if err != nil {
			t.Errorf("expected user credentials but got %g", err)
		}

		token, err := application.SignIn(credentials)
		if err != nil {
			t.Errorf("expected user token but got %g", err)
		}

		user, err := application.ValidateToken(token)
		if err != nil {
			t.Errorf("expected user profile but got %g", err)
		}

		if user.Role != "guest" {
			t.Errorf("expected guest user role but got %s", user.Role)
		}

		if uuid.Validate(user.ID.String()) != nil {
			t.Errorf("expected user ID as valid uuid but got %v", uuid.Validate(user.ID.String()))
		}

		fmt.Printf("User created with ID: %s\n", user.ID.String())
	})

	t.Run("Game Spins", func(t *testing.T) {
		user := &dto.User{
			ID:   uuid.MustParse("826993a0-57a9-4db2-8bee-40740435c466"),
			Role: "guest",
		}

		gid := uuid.MustParse("8c594e5f-3378-4e04-8bbb-6d04565bdff4")

		manager := startGame(t, gid, user)

		action := &dto.Action{
			Numbers:      dto.Slot{1, 2, 3, 4, 5},
			Bet:          1,
			ActiveLines:  [4]bool{true, true, true, true},
			Denomination: 1,
		}

		manager = playAction(t, user, action)

		slots := &dto.Slots{
			dto.Slot{1, 12, 13, 14, 15},
			dto.Slot{1, 2, 13, 14, 15},
			dto.Slot{1, 12, 13, 4, 5},
			dto.Slot{1, 2, 3, 4, 5},
		}

		board := dto.Board{
			Slots: *slots,
			Spots: dto.SlotBonuses{
				{true, false, false, false, false},
				{true, true, false, false, false},
				{true, false, false, true, true},
				{true, true, true, true, true},
			},
			Matches: dto.SlotBonuses{
				{false, false, false, false, false},
				{false, false, false, false, false},
				{false, false, false, false, false},
				{false, false, false, false, false},
			},
			Hits: dto.SlotBonuses{
				{true, false, false, false, false},
				{true, true, false, false, false},
				{true, false, false, true, true},
				{true, true, true, true, true},
			},
			Renewed: [4]bool{true, true, true, true},
			Wins: [4]dto.Win{
				{Spot: 1, Matches: [dto.SlotMatches]uint8{0, 0}, Hit: 1, Credits: 1, Clover: false, Treasure: false, ReSpin: false, ReSpinBid: 0},
				{Spot: 2, Matches: [dto.SlotMatches]uint8{0, 0}, Hit: 2, Credits: 6, Clover: false, Treasure: false, ReSpin: false, ReSpinBid: 0},
				{Spot: 3, Matches: [dto.SlotMatches]uint8{0, 0}, Hit: 3, Credits: 52, Clover: false, Treasure: false, ReSpin: true, ReSpinBid: 8},
				{Spot: 5, Matches: [dto.SlotMatches]uint8{0, 0}, Hit: 5, Credits: 5100, Clover: false, Treasure: false, ReSpin: false, ReSpinBid: 0},
			},
		}

		manager, err = application.Cheat(user, action, slots)
		if err != nil {
			t.Errorf("expected game cheat action but got %g", err)
		}

		if !reflect.DeepEqual(manager.Spin.Board, board) {
			t.Errorf("Cheat::Spin.Board got = %v, expected %v", manager.Spin.Board, board)
		}

		if manager.State.Credit != 5159 {
			t.Errorf("Cheat::State.Credits got = %v, expected 5159", manager.State.Credit)
		}

		slots = &dto.Slots{
			dto.Slot{11, 11, 13, 14, 15},
			dto.Slot{11, 14, 11, 14, 11},
			dto.Slot{11, 13, 13, 13, 11},
			dto.Slot{11, 11, 11, 11, 11},
		}

		board = dto.Board{
			Slots: *slots,
			Spots: dto.SlotBonuses{
				{false, false, false, false, false},
				{false, false, false, false, false},
				{false, false, false, false, false},
				{false, false, false, false, false},
			},
			Matches: dto.SlotBonuses{
				{true, true, false, false, false},
				{true, true, true, true, true},
				{true, true, true, true, true},
				{true, true, true, true, true},
			},
			Hits: dto.SlotBonuses{
				{false, false, false, false, false},
				{false, false, false, false, false},
				{false, false, false, false, false},
				{false, false, false, false, false},
			},
			Renewed: [4]bool{true, true, true, true},
			Wins: [4]dto.Win{
				{Spot: 0, Matches: [dto.SlotMatches]uint8{0, 2}, Hit: 0, Credits: 2, Clover: false, Treasure: false, ReSpin: false, ReSpinBid: 0},
				{Spot: 0, Matches: [dto.SlotMatches]uint8{2, 3}, Hit: 0, Credits: 12, Clover: false, Treasure: false, ReSpin: false, ReSpinBid: 0},
				{Spot: 0, Matches: [dto.SlotMatches]uint8{2, 3}, Hit: 0, Credits: 12, Clover: false, Treasure: false, ReSpin: false, ReSpinBid: 0},
				{Spot: 0, Matches: [dto.SlotMatches]uint8{0, 5}, Hit: 0, Credits: 1000, Clover: false, Treasure: false, ReSpin: false, ReSpinBid: 0},
			},
		}

		manager, err = application.Cheat(user, action, slots)
		if err != nil {
			t.Errorf("expected game cheat action but got %g", err)
		}

		if !reflect.DeepEqual(manager.Spin.Board, board) {
			t.Errorf("Cheat::Spin.Board got = %v, expected %v", manager.Spin.Board, board)
		}

		if manager.State.Credit != 1026 {
			t.Errorf("Cheat::State.Credits got = %v, expected 5159", manager.State.Credit)
		}

		slots = &dto.Slots{
			dto.Slot{2, 3, 4, 5, 1},
			dto.Slot{3, 4, 5, 14, 11},
			dto.Slot{12, 5, 13, 17, 11},
			dto.Slot{11, 3, 19, 5, 1},
		}

		board = dto.Board{
			Slots: *slots,
			Spots: dto.SlotBonuses{
				{false, false, false, false, false},
				{false, false, false, false, false},
				{false, false, false, false, false},
				{false, false, false, false, false},
			},
			Matches: dto.SlotBonuses{
				{false, false, false, false, false},
				{false, false, false, false, false},
				{false, false, false, false, false},
				{false, false, false, false, false},
			},
			Hits: dto.SlotBonuses{
				{true, true, true, true, true},
				{true, true, true, false, false},
				{false, true, false, false, false},
				{false, true, false, true, true},
			},
			Renewed: [4]bool{true, true, true, true},
			Wins: [4]dto.Win{
				{Spot: 0, Matches: [dto.SlotMatches]uint8{0, 0}, Hit: 5, Credits: 100, Clover: false, Treasure: false, ReSpin: false, ReSpinBid: 0},
				{Spot: 0, Matches: [dto.SlotMatches]uint8{0, 0}, Hit: 3, Credits: 2, Clover: false, Treasure: false, ReSpin: true, ReSpinBid: 8},
				{Spot: 0, Matches: [dto.SlotMatches]uint8{0, 0}, Hit: 1, Credits: 0, Clover: false, Treasure: false, ReSpin: false, ReSpinBid: 0},
				{Spot: 0, Matches: [dto.SlotMatches]uint8{0, 0}, Hit: 3, Credits: 2, Clover: false, Treasure: false, ReSpin: true, ReSpinBid: 8},
			},
		}

		manager, err = application.Cheat(user, action, slots)
		if err != nil {
			t.Errorf("expected game cheat action but got %g", err)
		}

		if !reflect.DeepEqual(manager.Spin.Board, board) {
			t.Errorf("Cheat::Spin.Board got = %v, expected %v", manager.Spin.Board, board)
		}

		if manager.State.Credit != 104 {
			t.Errorf("Cheat::State.Credits got = %v, expected 105", manager.State.Credit)
		}
	})

	t.Run("Game Actions Flow", func(t *testing.T) {
		user := &dto.User{
			ID:   uuid.MustParse("826993a0-57a9-4db2-8bee-40740435c466"),
			Role: "guest",
		}

		gid := uuid.MustParse("8c594e5f-3378-4e04-8bbb-6d04565bdff4")

		manager := startGame(t, gid, user)

		if manager.State.NextAction != dto.PlayAction {
			t.Errorf("expected game paly action but got %s", manager.State.NextAction)
		}

		action := &dto.Action{
			Numbers:      dto.Slot{1, 2, 3, 4, 5},
			Bet:          1,
			ActiveLines:  [4]bool{true, true, true, true},
			Denomination: 1,
		}

		slots := &dto.Slots{
			dto.Slot{0, 12, 0, 14, 0},
			dto.Slot{25, 12, 25, 14, 25},
			dto.Slot{0, 12, 0, 14, 0},
			dto.Slot{0, 12, 0, 14, 0},
		}

		manager, err = application.Cheat(user, action, slots)
		if err != nil {
			t.Errorf("expected game cheat action but got %g", err)
		}

		if manager.State.NextAction != dto.CloverAction {
			t.Errorf("expected game clover action but got %s", manager.State.NextAction)
		}

		manager = cloverAction(t, user)

		if manager.State.NextAction != dto.TreasureAction {
			t.Errorf("expected game treasure action but got %s", manager.State.NextAction)
		}

		manager = treasureAction(t, user)

		if manager.State.NextAction != dto.CloverAction {
			t.Errorf("expected game clover action but got %s", manager.State.NextAction)
		}

		manager = cloverAction(t, user)

		if manager.State.NextAction != dto.CloverAction {
			t.Errorf("expected game clover action but got %s", manager.State.NextAction)
		}

		manager = cloverAction(t, user)

		if manager.State.NextAction != dto.PlayAction {
			t.Errorf("expected game play action but got %s", manager.State.NextAction)
		}

		manager = playAction(t, user, action)
	})
}
