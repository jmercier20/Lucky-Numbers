package game

import "lukcy24/internal/dto"

// locateMatches returns number of the reals that matched and position of the matched cells on the slot.
//
//	Examples:
//	Slot{1,1,2,3,4} -> [2,0], [true, true, false, false, false]
//	Slot{1,1,2,2,2} -> [2,3], [true, true, true, true, true]
func locateMatches(slot dto.Slot) ([dto.SlotMatches]uint8, [dto.Reals]bool) {
	var matches [dto.SlotMatches]uint8
	var locations [dto.Reals]bool

	indexMap := make(map[dto.Cell][]int)

	for i, v := range slot {
		if v != dto.CleverNumber && v != dto.TreasureNumber {
			indexMap[v] = append(indexMap[v], i)
		}
	}

	i := 0
	for _, indexes := range indexMap {
		if len(indexes) > 1 {
			for _, id := range indexes {
				locations[id] = true
			}
			matches[i] = uint8(len(indexes))
			i++
		}
	}

	if matches[0] > matches[1] {
		matches[0], matches[1] = matches[1], matches[0]
	}

	return matches, locations
}

// locateHits returns number of the reals that was hit and position on the hits cells on the slot
//
//	Examples: lucky numbers [1,2,3,4,5]
//	Slot{2,3,7,9,10} -> 2, [true, true, false, false, false]
//	Slot{2,3,4,7,2} -> 4, [true, true, true, false, true]
func locateHits(lucky, slot dto.Slot) (uint8, [dto.Reals]bool) {
	var reals uint8
	var locations [dto.Reals]bool

	for _, n := range lucky {
		for i, s := range slot {
			if s != dto.CleverNumber && s != dto.TreasureNumber {
				if s == n {
					reals += 1
					locations[i] = true
				}
			}
		}
	}

	return reals, locations
}

// locateSpots returns number of spots reals and there positions
//
//	Example: lucky numbers [1,2,3,4,5]
//	Spot{1,13,21,8,7} -> 1, [true, false, false, false, false]
//	Spot{3,5,6,4,1} -> 1, [false, false, false, ture, false]
func locateSpots(lucky, slot dto.Slot) (uint8, [dto.Reals]bool) {
	var reals uint8
	var locations [dto.Reals]bool

	for i := 0; i < dto.Reals; i++ {
		if slot[i] != dto.CleverNumber && slot[i] != dto.TreasureNumber {
			if lucky[i] == slot[i] {
				locations[i] = true
				reals += 1
			}
		}
	}

	return reals, locations
}

// isCleverBonus checks if the slot has clever bonus
//
//	Example:
//	Spot{0,3,0,5,0} -> true
//	Spot{0,2,1,0,1} -> false
func isCleverBonus(slot dto.Slot) bool {
	if slot[0] == 0 && slot[2] == 0 && slot[4] == 0 {
		return true
	}

	return false
}

// isTreasureBonus checks if the slot has treasure bonus
//
//	Example:
//	Spot{25,3,25,5,25} -> true
//	Spot{25,2,1,6,1} -> false
func isTreasureBonus(slot dto.Slot) bool {
	if slot[0] == 25 && slot[2] == 25 && slot[4] == 25 {
		return true
	}

	return false
}
