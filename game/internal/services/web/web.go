package web

import (
	"context"
	"errors"
	"fmt"
	"log"
	"lukcy24/internal/dto"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/google/uuid"
)

type api interface {
	InitUser(code string) (*dto.Credentials, error)
	SignIn(credentials *dto.Credentials) (string, error)
	ValidateToken(token string) (*dto.User, error)

	Start(gid uuid.UUID, user *dto.User) (dto.Game, dto.Manager, error)
	Play(user *dto.User, action *dto.Action) (dto.Manager, error)
	Respin(user *dto.User, respin *dto.Respin) (dto.Manager, error)
	Cheat(user *dto.User, action *dto.Action, slots *dto.Slots) (dto.Manager, error)
	Clover(user *dto.User) (dto.Manager, error)
	FreeSpin(user *dto.User) (dto.Manager, error)
	ReBase(user *dto.User) (dto.Manager, error)
	Treasure(user *dto.User) (dto.Manager, error)
}

type HttpServer struct {
	app      api
	adr      string
	ver      string
	env      string
	ctx      context.Context
	shutdown context.CancelFunc
}

func Init(app api, adr, ver, env string) *HttpServer {
	ctx, cancel := context.WithCancel(context.Background())

	return &HttpServer{
		app:      app,
		adr:      adr,
		ver:      ver,
		env:      env,
		ctx:      ctx,
		shutdown: cancel,
	}
}

func (hs *HttpServer) Serve() error {
	srv := &http.Server{
		Addr:         fmt.Sprintf(":%s", hs.adr),
		Handler:      hs.routes(),
		IdleTimeout:  time.Minute,
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 30 * time.Second,
	}

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)

	go func(srv *http.Server) {
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("ListenAndServe error: %v", err)
		}
	}(srv)

	s := <-stop
	log.Printf("Shutdown signal received (signal: %s)", s.String())

	hs.shutdown()

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	return srv.Shutdown(ctx)
}
