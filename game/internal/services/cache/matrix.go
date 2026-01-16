package cache

import (
	"lukcy24/internal/dto"
	"sync/atomic"

	"github.com/google/uuid"
)

func (c *Cache) SetMatrix(bank *dto.Bank) {
	key := bank.GID.String()

	var v atomic.Value
	v.Store(&bank.Matrix)
	c.matrix.Store(key, &v)
}

func (c *Cache) GetMatrix(gid uuid.UUID) *dto.Matrix {
	key := gid.String()
	v, ok := c.matrix.Load(key)
	if !ok {
		return nil
	}
	av := v.(*atomic.Value)
	m := av.Load()
	if m == nil {
		return nil
	}

	return m.(*dto.Matrix)
}

func (c *Cache) UpdateMatrix(bank *dto.Bank) {
	key := bank.GID.String()
	v, ok := c.matrix.Load(key)
	if !ok {
		c.SetMatrix(bank)
		return
	}
	av := v.(*atomic.Value)
	av.Store(&bank.Matrix)
}

//cache.SetMatrix("game:1", &Matrix{SpotReals: 3, MatchReals: 5})
//
//// concurrent read
//for i := 0; i < 5; i++ {
//go func(id int) {
//m := cache.GetMatrix("game:1")
//fmt.Printf("Goroutine %d read: %+v\n", id, m)
//}(i)
//}
//
//// concurrent update
//cache.UpdateMatrix("game:1", &Matrix{SpotReals: 10, MatchReals: 20})
