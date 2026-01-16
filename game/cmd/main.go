package main

import (
	"log"
	"lukcy24/config"
	"lukcy24/internal/app"
	"lukcy24/internal/services/auth"
	"lukcy24/internal/services/cache"
	"lukcy24/internal/services/game"
	"lukcy24/internal/services/platform"
	"lukcy24/internal/services/store"
	"lukcy24/internal/services/web"
	"lukcy24/pkg/dice"
)

func main() {
	cfg := config.Init()

	storeService, err := store.Init(cfg)
	if err != nil {
		log.Fatalf("failed to connect to database. Error: %v", err)
	}
	defer func() {
		err = storeService.DB.Close()
		if err != nil {
			log.Println("failed to close DB connection")
		}
	}()

	cacheService := cache.Init(cfg)
	defer func() {
		err = cacheService.RC.Close()
		if err != nil {
			log.Println("failed to close RC connection")
		}
	}()

	autService, err := auth.InitJWTAuditor(cfg.SecretKey)
	if err != nil {
		log.Fatalf("faled to create token auditor. Error: %v", err)
	}

	platformService := platform.Init("1.0.1", storeService, autService)

	diceDiller := dice.Init("simple")
	gameService := game.Init(diceDiller)

	application := app.Init(platformService, gameService, cacheService, storeService)

	webService := web.Init(application, cfg.Port, "1.0.5", cfg.Env)

	log.Printf("starting server on port :%s (env: %s)", cfg.Port, cfg.Env)

	if err := webService.Serve(); err != nil {
		log.Fatal(err)
	}
}
