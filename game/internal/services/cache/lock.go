package cache

import (
	"context"
	"errors"
	"fmt"
	"log"
	"time"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
)

func (c *Cache) SetLock(id uuid.UUID, isLocked bool) {
	ctx := context.Background()
	key := fmt.Sprintf("lock:%s", id.String())

	var flag string

	if isLocked {
		flag = "locked"
	} else {
		flag = "unlocked"
	}

	err := c.RC.Set(ctx, key, flag, 2*time.Second).Err()
	if err != nil {
		log.Printf("SetLock::failed to set key: %s", key)
	}
}

func (c *Cache) IsLock(id uuid.UUID) bool {
	ctx := context.Background()
	key := fmt.Sprintf("lock:%s", id.String())

	val, err := c.RC.Get(ctx, key).Result()
	if errors.Is(err, redis.Nil) {
		return false
	} else if err != nil {
		log.Printf("IsLock::failed to get key: %s", key)
		return true
	}

	if val == "unlocked" {
		return false
	}

	return true
}
