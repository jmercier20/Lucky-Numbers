package game

import (
	"lukcy24/internal/dto"
	"reflect"
	"testing"
)

func Test_locateMatches(t *testing.T) {
	tests := []struct {
		name      string
		slot      dto.Slot
		matches   [dto.SlotMatches]uint8
		locations [dto.Reals]bool
	}{
		{
			name:      "no matches",
			slot:      dto.Slot{1, 2, 3, 4, 5},
			matches:   [2]uint8{0, 0},
			locations: [5]bool{false, false, false, false, false},
		},
		{
			name:      "one match 0-2",
			slot:      dto.Slot{1, 2, 1, 4, 5},
			matches:   [2]uint8{0, 2},
			locations: [5]bool{true, false, true, false, false},
		},
		{
			name:      "one match 1-2",
			slot:      dto.Slot{3, 1, 1, 4, 5},
			matches:   [2]uint8{0, 2},
			locations: [5]bool{false, true, true, false, false},
		},
		{
			name:      "two matches 1-2,0-3-4",
			slot:      dto.Slot{3, 1, 1, 3, 3},
			matches:   [2]uint8{2, 3},
			locations: [5]bool{true, true, true, true, true},
		},
		{
			name:      "two matches 0-1,2-3-4",
			slot:      dto.Slot{3, 3, 2, 2, 2},
			matches:   [2]uint8{2, 3},
			locations: [5]bool{true, true, true, true, true},
		},
		{
			name:      "two matches 0-1,3-4",
			slot:      dto.Slot{3, 3, 5, 2, 2},
			matches:   [2]uint8{2, 2},
			locations: [5]bool{true, true, false, true, true},
		},
		{
			name:      "clever case",
			slot:      dto.Slot{0, 3, 0, 2, 0},
			matches:   [2]uint8{0, 0},
			locations: [5]bool{false, false, false, false, false},
		},
		{
			name:      "treasure case",
			slot:      dto.Slot{25, 3, 25, 2, 25},
			matches:   [2]uint8{0, 0},
			locations: [5]bool{false, false, false, false, false},
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, got1 := locateMatches(tt.slot)
			if !reflect.DeepEqual(got, tt.matches) {
				t.Errorf("locateMatches() got = %v, matches %v", got, tt.matches)
			}
			if !reflect.DeepEqual(got1, tt.locations) {
				t.Errorf("locateMatches() got1 = %v, matches %v", got1, tt.locations)
			}
		})
	}
}

func Test_locateHits(t *testing.T) {
	type args struct {
		lucky dto.Slot
		slot  dto.Slot
	}
	tests := []struct {
		name      string
		args      args
		reals     uint8
		locations [dto.Reals]bool
	}{
		{
			name: "1 hit 2 reals",
			args: args{
				lucky: dto.Slot{1, 2, 3, 4, 5},
				slot:  dto.Slot{17, 1, 9, 1, 7},
			},
			reals:     2,
			locations: [5]bool{false, true, false, true, false},
		},
		{
			name: "1 hit 3 reals",
			args: args{
				lucky: dto.Slot{1, 2, 3, 4, 5},
				slot:  dto.Slot{17, 1, 1, 1, 7},
			},
			reals:     3,
			locations: [5]bool{false, true, true, true, false},
		},
		{
			name: "2 hits 4 reals",
			args: args{
				lucky: dto.Slot{1, 2, 3, 4, 5},
				slot:  dto.Slot{3, 1, 1, 6, 3},
			},
			reals:     4,
			locations: [5]bool{true, true, true, false, true},
		},
		{
			name: "4 hit 4 reals",
			args: args{
				lucky: dto.Slot{1, 2, 3, 4, 5},
				slot:  dto.Slot{2, 1, 3, 1, 7},
			},
			reals:     4,
			locations: [5]bool{true, true, true, true, false},
		},
		{
			name: "1 hit 1 reals",
			args: args{
				lucky: dto.Slot{1, 2, 3, 4, 5},
				slot:  dto.Slot{2, 12, 13, 11, 7},
			},
			reals:     1,
			locations: [5]bool{true, false, false, false, false},
		},
		{
			name: "clever bonus",
			args: args{
				lucky: dto.Slot{1, 2, 3, 4, 5},
				slot:  dto.Slot{0, 5, 0, 5, 0},
			},
			reals:     2,
			locations: [5]bool{false, true, false, true, false},
		},
		{
			name: "clever bonus",
			args: args{
				lucky: dto.Slot{1, 2, 3, 4, 5},
				slot:  dto.Slot{25, 2, 25, 2, 25},
			},
			reals:     2,
			locations: [5]bool{false, true, false, true, false},
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, got1 := locateHits(tt.args.lucky, tt.args.slot)
			if got != tt.reals {
				t.Errorf("locateHits() got = %v, reals %v", got, tt.reals)
			}
			if !reflect.DeepEqual(got1, tt.locations) {
				t.Errorf("locateHits() got1 = %v, reals %v", got1, tt.locations)
			}
		})
	}
}

func Test_locateSpots(t *testing.T) {
	type args struct {
		lucky dto.Slot
		slot  dto.Slot
	}
	tests := []struct {
		name      string
		args      args
		reals     uint8
		locations [dto.Reals]bool
	}{
		{
			name: "1 spot position index 0",
			args: args{
				lucky: dto.Slot{1, 2, 3, 4, 5},
				slot:  dto.Slot{1, 12, 13, 11, 7},
			},
			reals:     1,
			locations: [5]bool{true, false, false, false, false},
		},
		{
			name: "1 spot position index 2",
			args: args{
				lucky: dto.Slot{1, 2, 3, 4, 5},
				slot:  dto.Slot{10, 12, 3, 11, 7},
			},
			reals:     1,
			locations: [5]bool{false, false, true, false, false},
		},
		{
			name: "2 spot position index 2-4",
			args: args{
				lucky: dto.Slot{1, 2, 3, 4, 5},
				slot:  dto.Slot{10, 12, 3, 11, 5},
			},
			reals:     2,
			locations: [5]bool{false, false, true, false, true},
		},
		{
			name: "3 spot position index 0-2-4",
			args: args{
				lucky: dto.Slot{1, 2, 3, 4, 5},
				slot:  dto.Slot{1, 12, 3, 11, 5},
			},
			reals:     3,
			locations: [5]bool{true, false, true, false, true},
		},
		{
			name: "0 spot",
			args: args{
				lucky: dto.Slot{1, 2, 3, 4, 5},
				slot:  dto.Slot{10, 12, 13, 11, 15},
			},
			reals:     0,
			locations: [5]bool{false, false, false, false, false},
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, got1 := locateSpots(tt.args.lucky, tt.args.slot)
			if got != tt.reals {
				t.Errorf("locateSpots() got = %v, reals %v", got, tt.reals)
			}
			if !reflect.DeepEqual(got1, tt.locations) {
				t.Errorf("locateSpots() got1 = %v, reals %v", got1, tt.locations)
			}
		})
	}
}

func Test_isCleverBonus(t *testing.T) {
	tests := []struct {
		name string
		slot dto.Slot
		want bool
	}{
		{
			name: "clever bonus",
			slot: dto.Slot{0, 1, 0, 3, 0},
			want: true,
		},
		{
			name: "no clever bonus",
			slot: dto.Slot{2, 1, 0, 3, 0},
			want: false,
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := isCleverBonus(tt.slot); got != tt.want {
				t.Errorf("isCleverBonus() = %v, want %v", got, tt.want)
			}
		})
	}
}

func Test_isTreasureBonus(t *testing.T) {
	tests := []struct {
		name string
		slot dto.Slot
		want bool
	}{
		{
			name: "treasure bonus",
			slot: dto.Slot{25, 1, 25, 3, 25},
			want: true,
		},
		{
			name: "no treasure bonus",
			slot: dto.Slot{20, 1, 25, 3, 25},
			want: false,
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := isTreasureBonus(tt.slot); got != tt.want {
				t.Errorf("isTreasureBonus() = %v, want %v", got, tt.want)
			}
		})
	}
}
