package store

import (
	"context"
	"database/sql"
	"errors"
	"lukcy24/config"
	"time"

	_ "github.com/lib/pq"
)

// Different types of error returned by the Store
var (
	ErrEmptyRecord = errors.New("empty record")
	ErrQueryFailed = errors.New("query failed")
)

type Store struct {
	DB *sql.DB
}

func Init(cfg *config.Config) (*Store, error) {
	db, err := sql.Open("postgres", cfg.DB.DSN)
	if err != nil {
		return nil, err
	}

	db.SetMaxOpenConns(cfg.DB.MaxOpenConns)

	db.SetMaxIdleConns(cfg.DB.MaxIdleConns)

	duration, err := time.ParseDuration(cfg.DB.MaxIdleTime)
	if err != nil {
		return nil, err
	}

	db.SetConnMaxIdleTime(duration)

	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()

	err = db.PingContext(ctx)
	if err != nil {
		return nil, err
	}

	return &Store{DB: db}, nil
}
