package api

import (
	"context"
	"net/http"
)

// BaseURL は openapi.yaml の servers[0].url と同じにする。
const BaseURL = "/api"

// Server は生成された StrictServerInterface の実装。
type Server struct {
	articleRepo string
}

var _ StrictServerInterface = (*Server)(nil)

// GetHealth はサーバーが動いていれば 200 を返す。
func (s *Server) GetHealth(_ context.Context, _ GetHealthRequestObject) (GetHealthResponseObject, error) {
	return GetHealth200JSONResponse{Status: Ok}, nil
}

// NewHandler は /api 以下のルーティングを組んだ http.Handler を返す。
func NewHandler() http.Handler {
	return NewHandlerWithArticleRepo(".")
}

func NewHandlerWithArticleRepo(repo string) http.Handler {
	strict := NewStrictHandler(&Server{articleRepo: repo}, nil)
	return HandlerWithOptions(strict, StdHTTPServerOptions{BaseURL: BaseURL})
}
