package web

import (
	"fmt"
	"lukcy24/internal/dto"
	"lukcy24/pkg/validator"
	"net/http"

	"github.com/google/uuid"
)

func (hs *HttpServer) healthcheck(w http.ResponseWriter, _ *http.Request) {
	env := envelope{
		"status": "available",
		"system_info": map[string]string{
			"environment": hs.env,
			"version":     hs.ver,
		},
	}

	err := writeJSON(w, http.StatusOK, env, nil)
	if err != nil {
		http.Error(w, "The server encountered a problem and could not process your request", http.StatusInternalServerError)
	}
}

func (hs *HttpServer) initUser(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Code string `json:"code"`
	}

	err := readJSON(w, r, &input)
	if err != nil {
		badRequestResponse(w, r, err)
		return
	}

	credentials, err := hs.app.InitUser(input.Code)

	err = writeJSON(w, http.StatusOK, envelope{"credentials": credentials}, nil)
	if err != nil {
		serverErrorResponse(w, r, err)
	}
}

func (hs *HttpServer) signIn(w http.ResponseWriter, r *http.Request) {

	var credentials dto.Credentials

	err := readJSON(w, r, &credentials)
	if err != nil {
		badRequestResponse(w, r, err)
		return
	}

	token, err := hs.app.SignIn(&credentials)

	err = writeJSON(w, http.StatusOK, envelope{"token": token}, nil)
	if err != nil {
		serverErrorResponse(w, r, err)
	}
}

func (hs *HttpServer) startGame(w http.ResponseWriter, r *http.Request) {
	user := hs.contextGetUser(r)

	id, err := readQueryStr(r, "gid")
	if err != nil {
		badRequestResponse(w, r, fmt.Errorf("status : %w", err))
		return
	}

	gid, err := uuid.Parse(id)
	if err != nil {
		serverErrorResponse(w, r, err)
		return
	}

	game, mgr, err := hs.app.Start(gid, user)
	if err != nil {
		serverErrorResponse(w, r, err)
		return
	}

	err = writeJSON(w, http.StatusOK, envelope{"game": game, "state": mgr.State, "spin": mgr.Spin, "box_check": mgr.BoxCheck, "matrix": mgr.Matrix}, nil)
	if err != nil {
		serverErrorResponse(w, r, err)
		return
	}
}

func (hs *HttpServer) Play(w http.ResponseWriter, r *http.Request) {
	user := hs.contextGetUser(r)

	var action dto.Action

	err := readJSON(w, r, &action)
	if err != nil {
		badRequestResponse(w, r, err)
		return
	}

	v := validator.New()
	if dto.ValidateAction(v, &action); !v.Valid() {
		failedValidationResponse(w, r, v.Errors)
		return
	}

	mgr, err := hs.app.Play(user, &action)
	if err != nil {
		serverErrorResponse(w, r, err)
		return
	}

	err = writeJSON(w, http.StatusOK, envelope{"state": mgr.State, "spin": mgr.Spin}, nil)
	if err != nil {
		serverErrorResponse(w, r, err)
		return
	}
}

func (hs *HttpServer) Respin(w http.ResponseWriter, r *http.Request) {
	user := hs.contextGetUser(r)

	var respin dto.Respin

	err := readJSON(w, r, &respin)
	if err != nil {
		badRequestResponse(w, r, err)
		return
	}

	v := validator.New()
	if dto.ValidateRespin(v, &respin); !v.Valid() {
		failedValidationResponse(w, r, v.Errors)
		return
	}

	mgr, err := hs.app.Respin(user, &respin)
	if err != nil {
		serverErrorResponse(w, r, err)
		return
	}

	err = writeJSON(w, http.StatusOK, envelope{"state": mgr.State, "spin": mgr.Spin}, nil)
	if err != nil {
		serverErrorResponse(w, r, err)
		return
	}
}

func (hs *HttpServer) Clover(w http.ResponseWriter, r *http.Request) {
	user := hs.contextGetUser(r)

	mgr, err := hs.app.Clover(user)
	if err != nil {
		serverErrorResponse(w, r, err)
	}

	err = writeJSON(w, http.StatusOK, envelope{"state": mgr.State, "wheel_spin": mgr.WheelSpin}, nil)
	if err != nil {
		serverErrorResponse(w, r, err)
		return
	}
}

func (hs *HttpServer) FreeSpin(w http.ResponseWriter, r *http.Request) {
	user := hs.contextGetUser(r)

	mgr, err := hs.app.FreeSpin(user)
	if err != nil {
		serverErrorResponse(w, r, err)
	}

	err = writeJSON(w, http.StatusOK, envelope{"state": mgr.State, "spin": mgr.Spin}, nil)
	if err != nil {
		serverErrorResponse(w, r, err)
		return
	}
}

func (hs *HttpServer) ReBase(w http.ResponseWriter, r *http.Request) {
	user := hs.contextGetUser(r)

	mgr, err := hs.app.ReBase(user)
	if err != nil {
		serverErrorResponse(w, r, err)
	}

	err = writeJSON(w, http.StatusOK, envelope{"state": mgr.State, "spin": mgr.Spin}, nil)
	if err != nil {
		serverErrorResponse(w, r, err)
		return
	}
}

func (hs *HttpServer) Treasure(w http.ResponseWriter, r *http.Request) {
	user := hs.contextGetUser(r)

	mgr, err := hs.app.Treasure(user)
	if err != nil {
		serverErrorResponse(w, r, err)
	}

	err = writeJSON(w, http.StatusOK, envelope{"state": mgr.State, "box_check": mgr.BoxCheck}, nil)
	if err != nil {
		serverErrorResponse(w, r, err)
		return
	}
}

func (hs *HttpServer) Cheat(w http.ResponseWriter, r *http.Request) {
	user := hs.contextGetUser(r)

	var cheat dto.Cheat

	err := readJSON(w, r, &cheat)
	if err != nil {
		badRequestResponse(w, r, err)
		return
	}

	v := validator.New()
	if dto.ValidateAction(v, &cheat.Action); !v.Valid() {
		failedValidationResponse(w, r, v.Errors)
		return
	}

	v = validator.New()
	if dto.ValidateSlots(v, &cheat.Slots); !v.Valid() {
		failedValidationResponse(w, r, v.Errors)
		return
	}

	mgr, err := hs.app.Cheat(user, &cheat.Action, &cheat.Slots)
	if err != nil {
		serverErrorResponse(w, r, err)
		return
	}

	err = writeJSON(w, http.StatusOK, envelope{"state": mgr.State, "spin": mgr.Spin}, nil)
	if err != nil {
		serverErrorResponse(w, r, err)
		return
	}
}
