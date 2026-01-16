package platform

import (
	"errors"
	"fmt"
	"lukcy24/internal/dto"
	"lukcy24/internal/util"
	"time"

	"github.com/google/uuid"
)

type authService interface {
	CreateToken(user *dto.User, duration time.Duration) (string, error)
	ReadToken(token string) (*dto.User, error)
}

type storeService interface {
	UserProfile(credentials *dto.Credentials) (*dto.Profile, error)
	CreateProfile(user *dto.UserInfo) (uuid.UUID, error)
	UserCoins(user *dto.User) (uint, error)
	Game(id uuid.UUID) (string, error)
	UpdateUserBalance(uid, gid, sid uuid.UUID, bid, win uint) error
}

type Platform struct {
	ver   string
	store storeService
	auth  authService
}

func Init(ver string, store storeService, auth authService) *Platform {
	return &Platform{
		ver:   ver,
		store: store,
		auth:  auth,
	}
}

// CreateUser creates a new user profile and returns the credentials
func (p *Platform) CreateUser(code string) (*dto.Credentials, error) {
	if code != "secret_code" {
		return nil, errors.New("invalid code for new user")
	}

	pass := util.RandomString(7)
	login := util.RandomString(7) + "@mail.com"

	userInfo, err := newUser(pass, login)
	if err != nil {
		return nil, err
	}

	uid, err := p.store.CreateProfile(userInfo)

	fmt.Println(uid)

	credentials := &dto.Credentials{
		Login: login,
		Pass:  pass,
	}

	return credentials, nil
}

// CheckCredentials returns a JWT token for the correct credentials.
func (p *Platform) CheckCredentials(credentials *dto.Credentials) (string, error) {

	profile, err := p.store.UserProfile(credentials)
	if err != nil {
		return "", errors.New("user does not exists")
	}

	err = util.CheckPassword(credentials.Pass, profile.PassHash)
	if err != nil {
		return "", errors.New("invalid password")
	}

	token, err := p.auth.CreateToken(&profile.User, 10*time.Hour)
	if err != nil {
		return "", err
	}

	return token, nil
}

// CheckToken validates user token and extract user id and role
func (p *Platform) CheckToken(token string) (*dto.User, error) {
	user, err := p.auth.ReadToken(token)
	if err != nil {
		return nil, err
	}

	return user, nil
}

func (p *Platform) UserBalance(user *dto.User) (uint, error) {
	coins, err := p.store.UserCoins(user)
	if err != nil {
		return 0, err
	}

	return coins, nil
}

func (p *Platform) Game(id uuid.UUID) (string, error) {
	title, err := p.store.Game(id)
	if err != nil {
		return "", err
	}

	return title, nil
}

func (p *Platform) UpdateUserBalance(uid, gid, sid uuid.UUID, bid, win uint) error {
	err := p.store.UpdateUserBalance(uid, gid, sid, bid, win)
	if err != nil {
		return err
	}

	return nil
}
