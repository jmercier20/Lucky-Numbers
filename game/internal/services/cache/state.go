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

func (c *Cache) SetState(state *dto.State) {
	ctx := context.Background()
	key := fmt.Sprintf("state:%s", state.UID.String())

	data, err := json.Marshal(state)
	if err != nil {
		log.Printf("SetState::failed to marshal key: %s", key)
		return
	}

	err = c.RC.Set(ctx, key, data, ttl).Err()
	if err != nil {
		log.Printf("SetState::failed to set key: %s", key)
	}

	return
}

func (c *Cache) GetState(uid uuid.UUID) *dto.State {
	ctx := context.Background()
	key := fmt.Sprintf("state:%s", uid.String())

	val, err := c.RC.Get(ctx, key).Result()
	if errors.Is(err, redis.Nil) {
		return nil
	} else if err != nil {
		log.Printf("GetState::failed to get key: %s", key)
		return nil
	}

	var state dto.State
	err = json.Unmarshal([]byte(val), &state)
	if err != nil {
		log.Printf("GetState::failed to unmarshal key: %s", key)
	}

	return &state
}
