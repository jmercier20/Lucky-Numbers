package cache

import (
	"context"
	"log"
	"lukcy24/config"
	"sync"
	"time"

	"github.com/redis/go-redis/v9"
)

const ttl time.Duration = 60 * time.Minute

type Cache struct {
	RC     *redis.Client
	matrix sync.Map
}

func Init(cfg *config.Config) *Cache {
	ctx := context.Background()

	opt, err := redis.ParseURL(cfg.Cache.CSN)
	if err != nil {
		log.Fatal(err)
	}

	rdb := redis.NewClient(opt)

	pong, err := rdb.Ping(ctx).Result()
	if err != nil {
		log.Fatalf("Redis connection failed: %v", err)
	}

	log.Println("Connected to Redis:", pong)

	return &Cache{
		RC: rdb,
	}
}
