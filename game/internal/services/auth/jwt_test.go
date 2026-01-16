package auth

import (
	"errors"
	"lukcy24/internal/dto"
	"lukcy24/internal/util"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

func TestTokenClaims(t *testing.T) {
	auditor, err := CreateJWTAuditor(util.RandomString(32))
	if err != nil {
		t.Errorf("faled to create an auditor %g", err)
	}

	user := &dto.User{
		ID:   uuid.New(),
		Role: util.RegisteredRole,
	}

	duration := time.Minute

	token, err := auditor.CreateToken(user, duration)
	if err != nil {
		t.Errorf("faled to create a token %g", err)
	}

	claims, err := auditor.verifyToken(token)
	if err != nil {
		t.Errorf("faled to verify a token %g", err)
	}

	if claims.Subject != user.ID.String() {
		t.Errorf("incorect user id in the token. Expected %v, got %v", user.ID.String(), claims.Subject)
	}

	if claims.Audience[0] != user.Role {
		t.Errorf("incorect user role in the token. Expected %v, got %v", user.Role, claims.Audience[0])
	}
}

func TestExpiredToken(t *testing.T) {
	auditor, err := CreateJWTAuditor(util.RandomString(32))
	if err != nil {
		t.Errorf("faled to create an auditor %g", err)
	}

	user := &dto.User{
		ID:   uuid.New(),
		Role: util.RegisteredRole,
	}

	duration := -time.Minute

	token, err := auditor.CreateToken(user, duration)
	if err != nil {
		t.Errorf("faled to create a token %g", err)
	}

	_, err = auditor.verifyToken(token)
	if err == nil {
		t.Errorf("faled to recognise expered token")
	}

	if !errors.Is(err, jwt.ErrTokenExpired) {
		t.Errorf("invalid error for expired token")
	}
}
