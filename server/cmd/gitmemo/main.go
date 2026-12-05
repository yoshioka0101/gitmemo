// gitmemo のサーバー。
package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"

	"github.com/yoshioka0101/gitmemo/server/internal/api"
)

func main() {
	if err := run(); err != nil {
		slog.Error("server stopped", "err", err)
		os.Exit(1)
	}
}

func run() error {
	addr := os.Getenv("HOST") + ":" + envOr("PORT", "8080")

	mux := http.NewServeMux()
	mux.Handle(api.BaseURL+"/", api.NewHandlerWithArticleRepo(envOr("ARTICLE_REPO", ".")))
	if webDist := os.Getenv("WEB_DIST"); webDist != "" {
		index := filepath.Join(webDist, "index.html")
		if _, err := os.Stat(index); err != nil {
			return err
		}
		serveIndex := func(w http.ResponseWriter, r *http.Request) {
			http.ServeFile(w, r, index)
		}
		mux.HandleFunc("GET /{$}", serveIndex)
		mux.HandleFunc("GET /articles/{slug}", serveIndex)
		mux.Handle("GET /assets/", http.FileServer(http.Dir(webDist)))
		mux.Handle("GET /favicon.svg", http.FileServer(http.Dir(webDist)))
	}

	srv := &http.Server{
		Addr:              addr,
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	errCh := make(chan error, 1)
	go func() {
		slog.Info("listening", "addr", addr)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			errCh <- err
		}
		close(errCh)
	}()

	select {
	case err := <-errCh:
		return err
	case <-ctx.Done():
	}

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	return srv.Shutdown(shutdownCtx)
}

func envOr(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}
