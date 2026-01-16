package cache

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"lukcy24/internal/dto"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
)

func (c *Cache) SetSpin(spin *dto.Spin) {
	ctx := context.Background()
	key := fmt.Sprintf("spin:%s", spin.SID.String())

	data, err := json.Marshal(spin)
	if err != nil {
		log.Printf("SetSpin::failed to marshal key: %s", key)
		return
	}

	err = c.RC.Set(ctx, key, data, ttl).Err()
	if err != nil {
		log.Printf("SetSpin::failed to set key: %s", key)
	}

	return
}

func (c *Cache) GetSpin(sid uuid.UUID) *dto.Spin {
	ctx := context.Background()
	key := fmt.Sprintf("spin:%s", sid.String())

	val, err := c.RC.Get(ctx, key).Result()
	if errors.Is(err, redis.Nil) {
		return nil
	} else if err != nil {
		log.Printf("GetSpin::failed to get key: %s", key)
		return nil
	}

	var spin dto.Spin
	err = json.Unmarshal([]byte(val), &spin)
	if err != nil {
		log.Printf("GetSpin::failed to unmarshal key: %s", key)
	}

	return &spin
}
