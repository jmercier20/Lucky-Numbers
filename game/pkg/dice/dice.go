package dice

import (
	"math/rand"
)

type Dice struct {
	core string
}

func Init(core string) Dice {
	return Dice{
		core: core,
	}
}

// D24 generates random integer in [1;24]
func (d Dice) D24() uint8 {
	switch d.core {
	default:
		return uint8(rand.Intn(24)) + 1
	}
}

// D26 generates random integer in [0;25]
func (d Dice) D26() uint8 {
	switch d.core {
	default:
		return uint8(rand.Intn(26))
	}
}

// DX generates random integer in [0;n]
func (d Dice) DX(n uint) uint {
	switch d.core {
	default:
		return uint(rand.Intn(int(n)))
	}
}
