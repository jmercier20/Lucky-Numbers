package store

import (
	"context"
	"database/sql"
	"fmt"
	"lukcy24/internal/dto"
	"time"

	"github.com/google/uuid"
)

func (s *Store) UserProfile(credentials *dto.Credentials) (*dto.Profile, error) {
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	var profile dto.Profile

	err := s.DB.QueryRowContext(ctx, userProfile, credentials.Login).Scan(
		&profile.ID,
		&profile.Role,
		&profile.PassHash,
	)

	if err != nil {
		fmt.Println(err)
		return nil, ErrEmptyRecord
	}

	return &profile, nil
}

func (s *Store) CreateProfile(user *dto.UserInfo) (uuid.UUID, error) {
	args := []any{user.ID, user.Login, user.PassHash, user.Role, user.Coins}
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	var uid uuid.UUID
	err := s.DB.QueryRowContext(ctx, createProfile, args...).Scan(
		&uid,
	)

	if err != nil {
		return uuid.Nil, err
	}

	return uid, nil
}

func (s *Store) UserCoins(user *dto.User) (uint, error) {
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	var coins uint

	err := s.DB.QueryRowContext(ctx, userCoins, user.ID).Scan(
		&coins,
	)

	if err != nil {
		fmt.Println(err)
		return 0, ErrEmptyRecord
	}

	return coins, nil
}

func (s *Store) Game(id uuid.UUID) (string, error) {
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	var title string

	err := s.DB.QueryRowContext(ctx, game, id).Scan(
		&title,
	)

	if err != nil {
		fmt.Println(err)
		return "", ErrEmptyRecord
	}

	return title, nil
}

func (s *Store) UpdateUserBalance(uid, gid, sid uuid.UUID, bid, win uint) error {
	ctx := context.Background()
	tx, err := s.DB.BeginTx(ctx, &sql.TxOptions{Isolation: sql.LevelReadCommitted})
	if err != nil {
		return err
	}

	_, err = tx.ExecContext(ctx, ledger, uid, gid, sid, win, bid, time.Now())
	if err != nil {
		err = tx.Rollback()
		return err
	}

	_, err = tx.ExecContext(ctx, setUserCoins, uid, win-bid)
	if err != nil {
		err = tx.Rollback()
		return err
	}

	err = tx.Commit()
	if err != nil {
		err = tx.Rollback()
		return err
	}

	return nil
}
