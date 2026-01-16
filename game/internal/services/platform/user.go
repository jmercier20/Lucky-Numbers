package platform

import (
	"lukcy24/internal/dto"
	"lukcy24/internal/util"

	"github.com/google/uuid"
)

func newUser(pass, login string) (*dto.UserInfo, error) {
	passHash, err := util.HashPassword(pass)
	if err != nil {
		return nil, err
	}

	id := uuid.New()

	usrInfo := dto.UserInfo{
		ID:       id,
		Role:     util.GuestRole,
		Login:    login,
		PassHash: passHash,
		Coins:    100000,
	}

	return &usrInfo, nil
}
