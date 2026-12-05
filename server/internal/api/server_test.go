package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestGetHealth(t *testing.T) {
	srv := httptest.NewServer(NewHandler())
	t.Cleanup(srv.Close)

	res, err := http.Get(srv.URL + "/api/health")
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()

	if res.StatusCode != http.StatusOK {
		t.Fatalf("status = %d, want %d", res.StatusCode, http.StatusOK)
	}
	if ct := res.Header.Get("Content-Type"); ct != "application/json" {
		t.Errorf("Content-Type = %q, want application/json", ct)
	}

	var got Health
	if err := json.NewDecoder(res.Body).Decode(&got); err != nil {
		t.Fatal(err)
	}
	if got.Status != Ok {
		t.Errorf("status = %q, want %q", got.Status, Ok)
	}
}

// 契約（openapi.yaml）が生成コードに埋め込まれていて、3.2 として読めることを確かめる。
func TestEmbeddedSpec(t *testing.T) {
	spec, err := GetSwagger()
	if err != nil {
		t.Fatal(err)
	}
	if spec.Paths.Find("/health") == nil {
		t.Error("/health is not in the embedded spec")
	}
}

func TestSplitFrontMatter(t *testing.T) {
	date, body := splitFrontMatter("---\ndate: 2026-12-01\n---\n\n## はじめに\n")
	if date == nil || date.String() != "2026-12-01" {
		t.Errorf("date = %v, want 2026-12-01", date)
	}
	if body != "## はじめに\n" {
		t.Errorf("body = %q", body)
	}

	date, body = splitFrontMatter("## はじめに\n---\n")
	if date != nil || body != "## はじめに\n---\n" {
		t.Errorf("without front matter: date = %v, body = %q", date, body)
	}
}
