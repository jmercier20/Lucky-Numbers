package web

import (
	"context"
	"lukcy24/internal/dto"
	"net/http"
)

type contextKey string

const userContextKey = contextKey("user")

func (hs *HttpServer) contextSetUser(r *http.Request, user *dto.User) *http.Request {
	ctx := context.WithValue(r.Context(), userContextKey, user)
	return r.WithContext(ctx)
}

func (hs *HttpServer) contextGetUser(r *http.Request) *dto.User {
	user, ok := r.Context().Value(userContextKey).(*dto.User)
	if !ok {
		panic("missing user value in request context")
	}

	return user
}
