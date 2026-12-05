package api

import (
	"strings"
	"time"

	openapi_types "github.com/oapi-codegen/runtime/types"
)

// splitFrontMatter は記事先頭の front matter（--- で囲んだ行）から date を読み、本文と分ける。
// front matter がないときは本文をそのまま返す。
func splitFrontMatter(markdown string) (*openapi_types.Date, string) {
	normalized := strings.ReplaceAll(markdown, "\r\n", "\n")
	rest, ok := strings.CutPrefix(normalized, "---\n")
	if !ok {
		return nil, markdown
	}
	header, body, ok := strings.Cut(rest, "\n---\n")
	if !ok {
		return nil, markdown
	}

	var date *openapi_types.Date
	for line := range strings.SplitSeq(header, "\n") {
		key, value, ok := strings.Cut(line, ":")
		if !ok || strings.TrimSpace(key) != "date" {
			continue
		}
		if t, err := time.Parse(time.DateOnly, strings.Trim(strings.TrimSpace(value), `"'`)); err == nil {
			date = &openapi_types.Date{Time: t}
		}
	}
	return date, strings.TrimLeft(body, "\n")
}
