package dto

import "github.com/google/uuid"

type Credentials struct {
	Login string `json:"login"`
	Pass  string `json:"pass"`
}

type User struct {
	ID   uuid.UUID `json:"id"`
	Role string    `json:"role"`
}

type Profile struct {
	User
	PassHash string `json:"pass_hash"`
}

type UserInfo struct {
	ID       uuid.UUID
	Login    string
	PassHash string
	Role     string
	Coins    uint
}
