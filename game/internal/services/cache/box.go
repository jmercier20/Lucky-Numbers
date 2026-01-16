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

func (c *Cache) SetBoxCheck(boxCheck *dto.BoxCheck) {
	ctx := context.Background()
	key := fmt.Sprintf("boxCheck:%s", boxCheck.SID.String())

	data, err := json.Marshal(boxCheck)
	if err != nil {
		log.Printf("SetBoxCheck::failed to marshal key: %s", key)
		return
	}

	err = c.RC.Set(ctx, key, data, ttl).Err()
	if err != nil {
		log.Printf("SetBoxCheck::failed to set key: %s", key)
	}

	return
}

func (c *Cache) GetBoxCheck(sid uuid.UUID) *dto.BoxCheck {
	ctx := context.Background()
	key := fmt.Sprintf("boxCheck:%s", sid.String())

	val, err := c.RC.Get(ctx, key).Result()
	if errors.Is(err, redis.Nil) {
		return nil
	} else if err != nil {
		log.Printf("GetBoxCheck::failed to get key: %s", key)
		return nil
	}

	var boxCheck dto.BoxCheck
	err = json.Unmarshal([]byte(val), &boxCheck)
	if err != nil {
		log.Printf("GetBoxCheck::failed to unmarshal key: %s", key)
	}

	return &boxCheck
}
