package auth

import (
	"lukcy24/internal/dto"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

const MinSecretKeySize = 32

type JWTAuditor struct {
	secretKey string
}

type claims struct {
	jwt.RegisteredClaims
}

func (auditor *JWTAuditor) CreateToken(user *dto.User, duration time.Duration) (string, error) {
	claims := claims{
		jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(duration)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			NotBefore: jwt.NewNumericDate(time.Now()),
			Issuer:    "platform-auth-server",
			Audience:  []string{user.Role},
			Subject:   user.ID.String(),
			ID:        uuid.New().String(),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	ss, err := token.SignedString([]byte(auditor.secretKey))

	return ss, err
}

func (auditor *JWTAuditor) verifyToken(token string) (*claims, error) {
	keyFunc := func(token *jwt.Token) (any, error) {
		_, ok := token.Method.(*jwt.SigningMethodHMAC)
		if !ok {
			return nil, jwt.ErrSignatureInvalid
		}
		return []byte(auditor.secretKey), nil
	}

	jwtToken, err := jwt.ParseWithClaims(token, &claims{}, keyFunc)
	if err != nil {
		return nil, err
	}

	claims, ok := jwtToken.Claims.(*claims)
	if !ok {
		return nil, err
	}

	return claims, nil
}

func (auditor *JWTAuditor) ReadToken(token string) (*dto.User, error) {
	var user dto.User

	claims, err := auditor.verifyToken(token)
	if err != nil {
		return &user, err
	}

	if claims == nil {
		return &user, ErrEmptyClaims
	}

	uid, err := uuid.Parse(claims.Subject)
	if err != nil {
		return &user, ErrInvalidSub
	}

	if len(claims.Audience) == 0 {
		return &user, ErrEmptyAudience
	}

	user.ID = uid
	user.Role = claims.Audience[0]

	return &user, nil
}
