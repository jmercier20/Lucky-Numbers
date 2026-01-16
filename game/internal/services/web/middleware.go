package web

import (
	"errors"
	"lukcy24/internal/dto"
	"net/http"
	"strings"
)

func (hs *HttpServer) authenticate(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Add("Vary", "Authorization")

		authorizationHeader := r.Header.Get("Authorization")

		if authorizationHeader == "" {
			r = hs.contextSetUser(r, &dto.User{})
			next.ServeHTTP(w, r)
			return
		}

		headerParts := strings.Split(authorizationHeader, " ")
		if len(headerParts) != 2 || headerParts[0] != "Bearer" {
			invalidAuthenticationTokenResponse(w, r, errors.New("cannot split token"))
			return
		}

		token := headerParts[1]

		user, err := hs.app.ValidateToken(token)
		if err != nil {
			serverErrorResponse(w, r, err)
		}

		r = hs.contextSetUser(r, user)
		next.ServeHTTP(w, r)
	})
}
