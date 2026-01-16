package web

import (
	"embed"
	"io/fs"
	"log"
	"net/http"
)

//go:embed doc

var embeddedFiles embed.FS

func (hs *HttpServer) routes() http.Handler {
	router := http.NewServeMux()

	router.HandleFunc("GET /v1/healthcheck", hs.healthcheck)

	router.HandleFunc("POST /v1/users/init", hs.initUser)
	router.HandleFunc("POST /v1/users/sing-in", hs.signIn)

	router.HandleFunc("GET /v1/games", hs.startGame)
	router.HandleFunc("POST /v1/games/actions", hs.Play)
	router.HandleFunc("POST /v1/games/respins", hs.Respin)
	router.HandleFunc("POST /v1/games/clovers", hs.Clover)
	router.HandleFunc("POST /v1/games/free-spins", hs.FreeSpin)
	router.HandleFunc("POST /v1/games/rebases", hs.ReBase)
	router.HandleFunc("POST /v1/games/treasures", hs.Treasure)

	router.HandleFunc("POST /v1/games/cheats", hs.Cheat)

	staticFS, err := fs.Sub(embeddedFiles, "doc")
	if err != nil {
		log.Fatal(err)
	}
	fileServer := http.FileServer(http.FS(staticFS))
	router.Handle("GET /doc/", http.StripPrefix("/doc", fileServer))

	return hs.authenticate(router)
}
