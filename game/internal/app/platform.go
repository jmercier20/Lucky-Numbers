package app

import "lukcy24/internal/dto"

func (a Application) InitUser(code string) (*dto.Credentials, error) {
	credentials, err := a.platform.CreateUser(code)
	if err != nil {
		return nil, err
	}

	return credentials, nil
}

func (a Application) SignIn(credentials *dto.Credentials) (string, error) {
	token, err := a.platform.CheckCredentials(credentials)
	if err != nil {
		return "", err
	}

	return token, err
}

func (a Application) ValidateToken(token string) (*dto.User, error) {
	user, err := a.platform.CheckToken(token)
	if err != nil {
		return nil, err
	}

	return user, nil
}
