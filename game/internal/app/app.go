package app

import (
	"errors"
	"lukcy24/internal/dto"

	"github.com/google/uuid"
)

var (
	ErrPlatformReqFailed       = errors.New("platform request failed")
	ErrUserBalanceInsufficient = errors.New("user balance insufficient")
	ErrUserStateNotFound       = errors.New("user state not found")
	ErrIncorrectStateAction    = errors.New("incorrect state action")
	ErrFailedToProcessAction   = errors.New("failed to process action")
	ErrGameActionIsLocked      = errors.New("game action is locked")
	ErrFailedToLoadMatrix      = errors.New("failed to load matrix")
	ErrFailedToPersistState    = errors.New("failed to persist state")
	ErrReSpinImpossible        = errors.New("re-spin is impossible")
)

type platformService interface {
	CreateUser(code string) (*dto.Credentials, error)
	CheckCredentials(credentials *dto.Credentials) (string, error)
	CheckToken(token string) (*dto.User, error)
	UserBalance(user *dto.User) (uint, error)
	UpdateUserBalance(uid, gid, sid uuid.UUID, bid, win uint) error

	Game(id uuid.UUID) (string, error)
}

type gameService interface {
	InitState(gid, uid uuid.UUID) *dto.State
	InitSpin(sid uuid.UUID) *dto.Spin
	InitBoxCheck(sid uuid.UUID) *dto.BoxCheck

	Play(manager dto.Manager, action *dto.Action)
	Cheat(manager dto.Manager, action *dto.Action, slots *dto.Slots)
	Respin(manager dto.Manager, slot uint) error
	Clover(mgr dto.Manager) *dto.WheelSpin
	FreeSpin(mgr dto.Manager)
	ReBase(mgr dto.Manager)
	Treasure(mgr dto.Manager)
}

type cacheService interface {
	SetState(state *dto.State)
	GetState(uid uuid.UUID) *dto.State
	SetSpin(spin *dto.Spin)
	GetSpin(sid uuid.UUID) *dto.Spin
	SetBoxCheck(boxCheck *dto.BoxCheck)
	GetBoxCheck(sid uuid.UUID) *dto.BoxCheck
	SetMatrix(bank *dto.Bank)
	GetMatrix(gid uuid.UUID) *dto.Matrix
	UpdateMatrix(bank *dto.Bank)
	SetLock(id uuid.UUID, isLocked bool)
	IsLock(id uuid.UUID) bool
}

type storeService interface {
	UserState(uid, gid uuid.UUID) (*dto.State, error)
	GetState(sid uuid.UUID) (*dto.State, error)
	PersistState(state *dto.State) error
	PersistSpin(spin *dto.Spin) error
	PersistStateSpin(state *dto.State, spin *dto.Spin) error
	PersistStateWheelSpin(state *dto.State, wheelSpin *dto.WheelSpin) error
	PersistStateBoxCheck(state *dto.State, boxCheck *dto.BoxCheck) error
	Spin(sid uuid.UUID) (*dto.Spin, error)
	BoxCheck(sid uuid.UUID) (*dto.BoxCheck, error)
	Bank(gid uuid.UUID) (*dto.Bank, error)
}

type Application struct {
	platform platformService
	game     gameService
	cache    cacheService
	store    storeService
}

func Init(platform platformService, game gameService, cache cacheService, store storeService) *Application {
	return &Application{
		platform: platform,
		game:     game,
		cache:    cache,
		store:    store,
	}
}
