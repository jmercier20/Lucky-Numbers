package store

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"log"
	"lukcy24/internal/dto"
	"time"

	"github.com/google/uuid"
)

func (s *Store) Bank(gid uuid.UUID) (*dto.Bank, error) {
	var bank dto.Bank

	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	err := s.DB.QueryRowContext(ctx, bankByGID, gid).Scan(
		&bank.GID,
		&bank.Matrix,
	)

	if err != nil {
		log.Println(err)
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrEmptyRecord
		}
		return nil, ErrQueryFailed
	}

	return &bank, nil
}

func (s *Store) GetState(sid uuid.UUID) (*dto.State, error) {
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	var state dto.State

	err := s.DB.QueryRowContext(ctx, stateById, sid).Scan(
		&state.ID,
		&state.GID,
		&state.UID,
		&state.Credit,
		&state.NextAction,
		&state.PrevAction,
		&state.Type,
		&state.BaseID,
		&state.ReBaseID,
		&state.FreeSpins,
		&state.CreatedAt,
		&state.Stage,
	)

	if err != nil {
		log.Println(err)
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrEmptyRecord
		}
		return nil, ErrQueryFailed
	}

	return &state, nil
}

func (s *Store) UserState(gid, uid uuid.UUID) (*dto.State, error) {
	args := []any{gid, uid}

	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	state := dto.State{
		GID: gid,
		UID: uid,
	}

	err := s.DB.QueryRowContext(ctx, userState, args...).Scan(
		&state.ID,
		&state.Credit,
		&state.NextAction,
		&state.PrevAction,
		&state.Type,
		&state.BaseID,
		&state.ReBaseID,
		&state.FreeSpins,
		&state.CreatedAt,
		&state.Stage,
	)

	if err != nil {
		fmt.Println(err)
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrEmptyRecord
		}
		return nil, ErrQueryFailed
	}

	return &state, nil
}

func (s *Store) PersistState(state *dto.State) error {
	args := []any{
		&state.ID,
		&state.GID,
		&state.UID,
		&state.Credit,
		&state.NextAction,
		&state.PrevAction,
		&state.Type,
		&state.BaseID,
		&state.ReBaseID,
		&state.FreeSpins,
		&state.CreatedAt,
		&state.Stage,
	}

	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	_, err := s.DB.ExecContext(ctx, persistState, args...)
	if err != nil {
		fmt.Println(err)
		return ErrQueryFailed
	}

	return nil
}

func (s *Store) PersistSpin(spin *dto.Spin) error {
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	args := []any{
		&spin.SID,
		&spin.Win,
		&spin.Board,
	}
	_, err := s.DB.ExecContext(ctx, persistSpin, args...)
	if err != nil {
		log.Println(err)
		return ErrQueryFailed
	}

	return nil
}

func (s *Store) PersistStateSpin(state *dto.State, spin *dto.Spin) error {
	ctx := context.Background()
	tx, err := s.DB.BeginTx(ctx, &sql.TxOptions{Isolation: sql.LevelReadCommitted})
	if err != nil {
		return err
	}

	stateArgs := []any{
		&state.ID,
		&state.GID,
		&state.UID,
		&state.Credit,
		&state.NextAction,
		&state.PrevAction,
		&state.Type,
		&state.BaseID,
		&state.ReBaseID,
		&state.FreeSpins,
		&state.CreatedAt,
		&state.Stage,
	}

	_, err = tx.ExecContext(ctx, persistState, stateArgs...)
	if err != nil {
		err = tx.Rollback()
		return err
	}

	spinArgs := []any{
		&spin.SID,
		&spin.Win,
		&spin.Board,
	}

	_, err = tx.ExecContext(ctx, persistSpin, spinArgs...)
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

func (s *Store) PersistStateWheelSpin(state *dto.State, wheelSpin *dto.WheelSpin) error {
	ctx := context.Background()
	tx, err := s.DB.BeginTx(ctx, &sql.TxOptions{Isolation: sql.LevelReadCommitted})
	if err != nil {
		return err
	}

	stateArgs := []any{
		&state.ID,
		&state.GID,
		&state.UID,
		&state.Credit,
		&state.NextAction,
		&state.PrevAction,
		&state.Type,
		&state.BaseID,
		&state.ReBaseID,
		&state.FreeSpins,
		&state.CreatedAt,
		&state.Stage,
	}

	_, err = tx.ExecContext(ctx, persistState, stateArgs...)
	if err != nil {
		err = tx.Rollback()
		return err
	}

	spinArgs := []any{
		&wheelSpin.SID,
		&wheelSpin.Win,
		&wheelSpin.Roulette,
	}

	_, err = tx.ExecContext(ctx, persistWheelSpin, spinArgs...)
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

func (s *Store) PersistStateBoxCheck(state *dto.State, boxCheck *dto.BoxCheck) error {
	ctx := context.Background()
	tx, err := s.DB.BeginTx(ctx, &sql.TxOptions{Isolation: sql.LevelReadCommitted})
	if err != nil {
		return err
	}

	stateArgs := []any{
		&state.ID,
		&state.GID,
		&state.UID,
		&state.Credit,
		&state.NextAction,
		&state.PrevAction,
		&state.Type,
		&state.BaseID,
		&state.ReBaseID,
		&state.FreeSpins,
		&state.CreatedAt,
		&state.Stage,
	}

	_, err = tx.ExecContext(ctx, persistState, stateArgs...)
	if err != nil {
		err = tx.Rollback()
		return err
	}

	spinArgs := []any{
		&boxCheck.SID,
		&boxCheck.Win,
		&boxCheck.Strides,
	}

	_, err = tx.ExecContext(ctx, persistBoxCheck, spinArgs...)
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

func (s *Store) Spin(sid uuid.UUID) (*dto.Spin, error) {
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	var spin dto.Spin

	err := s.DB.QueryRowContext(ctx, spinBySID, sid).Scan(
		&spin.SID,
		&spin.Win,
		&spin.Board,
	)

	if err != nil {
		log.Println(err)
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrEmptyRecord
		}
		return nil, ErrQueryFailed
	}

	return &spin, nil
}

func (s *Store) BoxCheck(sid uuid.UUID) (*dto.BoxCheck, error) {
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()

	var boxCheck dto.BoxCheck

	err := s.DB.QueryRowContext(ctx, boxCheckBySID, sid).Scan(
		&boxCheck.SID,
		&boxCheck.Win,
		&boxCheck.Strides,
	)

	if err != nil {
		log.Println(err)
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrEmptyRecord
		}
		return nil, ErrQueryFailed
	}

	return &boxCheck, nil
}
