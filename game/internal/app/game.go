package app

import (
	"errors"
	"log"
	"lukcy24/internal/dto"
	"lukcy24/internal/services/store"

	"github.com/google/uuid"
)

func selectSpin(state *dto.State) uuid.UUID {
	var spinId uuid.UUID

	if state.NextAction == dto.PlayAction ||
		state.NextAction == dto.ReSpinAction {
		spinId = state.ID
	} else {
		spinId = state.ReBaseID
	}

	if state.PrevAction == dto.ReBaseAction {
		spinId = state.ReBaseID
	}

	return spinId
}

func (a Application) checkBalance(user *dto.User, action *dto.Action) (uint, error) {
	coins, err := a.platform.UserBalance(user)
	if err != nil {
		return 0, ErrPlatformReqFailed
	}

	var selectedLines uint
	for _, v := range action.ActiveLines {
		if v {
			selectedLines += 1
		}
	}

	bid := selectedLines * action.Bet * action.Denomination
	if bid > coins {
		return 0, ErrUserBalanceInsufficient
	}

	return bid, nil
}

func (a Application) updateBalance(mgr dto.Manager, denomination uint, bid uint) error {
	win := mgr.State.Credit * denomination
	err := a.platform.UpdateUserBalance(mgr.State.UID, mgr.State.GID, mgr.State.ID, bid, win)
	if err != nil {
		return ErrPlatformReqFailed
	}

	return nil
}

func (a Application) persistState(mgr dto.Manager) error {

	switch mgr.State.PrevAction {
	case dto.ReBaseAction:
		err := a.store.PersistState(mgr.State)
		if err != nil {
			return ErrFailedToProcessAction
		}
	case dto.TreasureAction:
		err := a.store.PersistStateBoxCheck(mgr.State, mgr.BoxCheck)
		if err != nil {
			return ErrFailedToProcessAction
		}

		a.cache.SetBoxCheck(mgr.BoxCheck)
	default:
		err := a.store.PersistStateSpin(mgr.State, mgr.Spin)
		if err != nil {
			return ErrFailedToProcessAction
		}

		a.cache.SetSpin(mgr.Spin)
	}

	a.cache.SetState(mgr.State)

	return nil
}

func (a Application) loadMatrix(gid uuid.UUID) (*dto.Matrix, error) {
	matrix := a.cache.GetMatrix(gid)
	if matrix == nil {
		bank, err := a.store.Bank(gid)
		if err != nil {
			log.Printf("App.loadMartix :: empty matrix for the game with GID: %s\n", gid.String())
			return nil, ErrFailedToLoadMatrix
		}
		a.cache.SetMatrix(bank)
		return &bank.Matrix, nil
	}

	return matrix, nil
}

func (a Application) loadState(gid, uid uuid.UUID) (*dto.State, error) {
	state, err := a.store.UserState(gid, uid)
	if errors.Is(err, store.ErrEmptyRecord) {
		state = a.game.InitState(gid, uid)
		spin := a.game.InitSpin(state.ID)

		err = a.store.PersistStateSpin(state, spin)
		if err != nil {
			log.Printf("App.loadState :: failed to persist State & Spin for user with UID: %s\n", uid.String())
			return nil, ErrFailedToPersistState
		}

		a.cache.SetState(state)
		return state, nil
	} else if err != nil {
		log.Printf("App.loadState :: failed to load State for user with UID: %s\n", uid.String())
		return nil, ErrUserStateNotFound
	}

	a.cache.SetState(state)
	return state, nil
}

func (a Application) loadSpin(state *dto.State) (*dto.Spin, error) {
	spinId := selectSpin(state)

	spin, err := a.store.Spin(spinId)
	if err != nil {
		log.Printf("App.loadSpin :: failed to load Spin for state with SID: %s\n", state.ID.String())
		return nil, ErrUserStateNotFound
	}

	a.cache.SetSpin(spin)

	return spin, nil
}

func (a Application) loadBoxCheck(state *dto.State) (*dto.BoxCheck, error) {
	if state.PrevAction == dto.TreasureAction &&
		state.NextAction == dto.TreasureAction {
		boxCheck, err := a.store.BoxCheck(state.ID)
		if err != nil {
			log.Printf("App.loadBoxCheck :: failed to load BoxCheck for state with SID: %s\n", state.ID.String())
			return nil, ErrUserStateNotFound
		}

		a.cache.SetBoxCheck(boxCheck)

		return boxCheck, nil
	}

	return nil, nil
}

func (a Application) setManager(uid uuid.UUID) (dto.Manager, error) {
	var manager dto.Manager

	if a.cache.IsLock(uid) {
		return manager, ErrGameActionIsLocked
	}

	state := a.cache.GetState(uid)
	if state == nil {
		log.Printf("App.setManager :: empty state cache for the user with ID: %s\n", uid.String())
		return manager, ErrUserStateNotFound
	}

	spinId := selectSpin(state)

	spin := a.cache.GetSpin(spinId)
	if spin == nil {
		log.Printf("App.setManager :: empty spin cache for the state with SID: %s\n", spinId.String())
		return manager, ErrUserStateNotFound
	}

	matrix := a.cache.GetMatrix(state.GID)
	if matrix == nil {
		log.Printf("App.setManager :: empty matrix cache for the game with GID: %s\n", state.GID.String())
		return manager, ErrFailedToLoadMatrix
	}

	manager = dto.Manager{
		State:  state,
		Spin:   spin,
		Matrix: matrix,
	}

	if state.PrevAction == dto.TreasureAction && state.NextAction == dto.TreasureAction {
		checkBox := a.cache.GetBoxCheck(state.ID)
		if checkBox == nil {
			log.Printf("App.setManager :: empty checkBox cache for the state with SID: %s\n", state.ID.String())
			return manager, ErrUserStateNotFound
		}
		manager.BoxCheck = checkBox
	}

	return manager, nil
}

func (a Application) Start(gid uuid.UUID, user *dto.User) (dto.Game, dto.Manager, error) {
	var game dto.Game
	var mgr dto.Manager

	if a.cache.IsLock(user.ID) {
		return game, mgr, ErrGameActionIsLocked
	}

	a.cache.SetLock(user.ID, true)
	defer a.cache.SetLock(user.ID, false)

	matrix, err := a.loadMatrix(gid)
	if err != nil {
		return game, mgr, err
	}

	coins, err := a.platform.UserBalance(user)
	if err != nil {
		return game, mgr, err
	}

	title, err := a.platform.Game(gid)
	if err != nil {
		return game, mgr, err
	}

	state, err := a.loadState(gid, user.ID)
	if err != nil {
		return game, mgr, err
	}

	spin, err := a.loadSpin(state)
	if err != nil {
		return game, mgr, err
	}

	boxCheck, err := a.loadBoxCheck(state)
	if err != nil {
		return game, mgr, err
	}

	game = dto.Game{
		Title: title,
		Coins: coins,
	}

	mgr = dto.Manager{
		State:    state,
		Spin:     spin,
		Matrix:   matrix,
		BoxCheck: boxCheck,
	}

	return game, mgr, nil
}

func (a Application) Play(user *dto.User, action *dto.Action) (dto.Manager, error) {
	mgr, err := a.setManager(user.ID)
	if err != nil {
		return mgr, err
	}

	if mgr.State.NextAction != dto.PlayAction {
		return mgr, ErrIncorrectStateAction
	}

	a.cache.SetLock(user.ID, true)
	defer a.cache.SetLock(user.ID, false)

	bid, err := a.checkBalance(user, action)
	if err != nil {
		return mgr, err
	}

	a.game.Play(mgr, action)

	err = a.persistState(mgr)
	if err != nil {
		return mgr, err
	}

	err = a.updateBalance(mgr, action.Denomination, bid)
	if err != nil {
		return mgr, err
	}

	return mgr, nil
}

func (a Application) Cheat(user *dto.User, action *dto.Action, slots *dto.Slots) (dto.Manager, error) {
	mgr, err := a.setManager(user.ID)
	if err != nil {
		return mgr, err
	}

	a.cache.SetLock(user.ID, true)
	defer a.cache.SetLock(user.ID, false)

	bid, err := a.checkBalance(user, action)
	if err != nil {
		return mgr, err
	}

	a.game.Cheat(mgr, action, slots)

	err = a.persistState(mgr)
	if err != nil {
		return mgr, err
	}

	err = a.updateBalance(mgr, action.Denomination, bid)
	if err != nil {
		return mgr, err
	}

	return mgr, nil
}

func (a Application) Respin(user *dto.User, respin *dto.Respin) (dto.Manager, error) {
	mgr, err := a.setManager(user.ID)
	if err != nil {
		return mgr, err
	}

	if mgr.State.NextAction != dto.ReSpinAction {
		return mgr, ErrIncorrectStateAction
	}

	if !mgr.Spin.Board.Wins[respin.Line].ReSpin {
		return mgr, ErrReSpinImpossible
	}

	a.cache.SetLock(user.ID, true)
	defer a.cache.SetLock(user.ID, false)

	coins, err := a.platform.UserBalance(user)
	if err != nil {
		return mgr, ErrPlatformReqFailed
	}

	bid := mgr.Spin.Board.Wins[respin.Line].ReSpinBid * mgr.State.Stage.Denomination
	if bid > coins {
		return mgr, ErrUserBalanceInsufficient
	}

	err = a.game.Respin(mgr, respin.Line)
	if err != nil {
		return mgr, ErrReSpinImpossible
	}

	err = a.persistState(mgr)
	if err != nil {
		return mgr, err
	}

	err = a.updateBalance(mgr, mgr.State.Stage.Denomination, bid)
	if err != nil {
		return mgr, err
	}

	return mgr, nil
}

func (a Application) Clover(user *dto.User) (dto.Manager, error) {
	mgr, err := a.setManager(user.ID)
	if err != nil {
		return mgr, err
	}

	if mgr.State.NextAction != dto.CloverAction {
		return mgr, ErrIncorrectStateAction
	}

	a.cache.SetLock(user.ID, true)
	defer a.cache.SetLock(user.ID, false)

	wheelSpin := a.game.Clover(mgr)

	err = a.store.PersistStateWheelSpin(mgr.State, wheelSpin)
	if err != nil {
		return mgr, ErrFailedToProcessAction
	}

	a.cache.SetState(mgr.State)

	mgr.WheelSpin = wheelSpin

	err = a.updateBalance(mgr, mgr.State.Stage.Denomination, 0)
	if err != nil {
		return mgr, err
	}

	return mgr, nil
}

func (a Application) FreeSpin(user *dto.User) (dto.Manager, error) {
	mgr, err := a.setManager(user.ID)
	if err != nil {
		return mgr, err
	}

	if mgr.State.NextAction != dto.FreeSpinAction {
		return mgr, ErrIncorrectStateAction
	}

	a.cache.SetLock(user.ID, true)
	defer a.cache.SetLock(user.ID, false)

	a.game.FreeSpin(mgr)

	err = a.persistState(mgr)
	if err != nil {
		return mgr, err
	}

	err = a.updateBalance(mgr, mgr.State.Stage.Denomination, 0)
	if err != nil {
		return mgr, err
	}

	return mgr, nil
}

func (a Application) ReBase(user *dto.User) (dto.Manager, error) {
	mgr, err := a.setManager(user.ID)
	if err != nil {
		return mgr, err
	}

	if mgr.State.NextAction != dto.ReBaseAction {
		return mgr, ErrIncorrectStateAction
	}

	a.cache.SetLock(user.ID, true)
	defer a.cache.SetLock(user.ID, false)

	a.game.ReBase(mgr)

	err = a.persistState(mgr)
	if err != nil {
		return mgr, err
	}

	return mgr, nil
}

func (a Application) Treasure(user *dto.User) (dto.Manager, error) {
	mgr, err := a.setManager(user.ID)
	if err != nil {
		return mgr, err
	}

	if mgr.State.NextAction != dto.TreasureAction {
		return mgr, ErrIncorrectStateAction
	}

	a.cache.SetLock(user.ID, true)
	defer a.cache.SetLock(user.ID, false)

	if mgr.BoxCheck == nil {
		mgr.BoxCheck = a.game.InitBoxCheck(mgr.State.ID)
	}

	a.game.Treasure(mgr)

	err = a.persistState(mgr)
	if err != nil {
		return mgr, err
	}

	err = a.updateBalance(mgr, mgr.State.Stage.Denomination, 0)
	if err != nil {
		return mgr, err
	}

	return mgr, nil
}
