package auth

import (
	"errors"
	"fmt"
)

var (
	ErrEmptyClaims   = errors.New("empty claims")
	ErrEmptyAudience = errors.New("empty audience")
	ErrInvalidSub    = errors.New("invalid sub")
)

//type API interface {
//	CreateToken(user *dto.User, duration time.Duration) (string, error)
//	ReadToken(token string) (*dto.User, error)
//	verifyToken(token string) (*claims, error)
//}

func InitJWTAuditor(secretKey string) (*JWTAuditor, error) {
	if len(secretKey) < MinSecretKeySize {
		return nil, fmt.Errorf("invalid key size: must be at least %d characters", MinSecretKeySize)
	}
	return &JWTAuditor{secretKey}, nil
}
