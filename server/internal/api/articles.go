package api

import (
	"context"
	"fmt"
	"log/slog"
	"os/exec"
	"path"
	"strings"
)

type articleEntry struct {
	ArticleSummary
	markdown string
}

func (s *Server) git(ctx context.Context, args ...string) ([]byte, error) {
	return exec.CommandContext(ctx, "git", append([]string{"-C", s.articleRepo}, args...)...).Output()
}

func (s *Server) articles(ctx context.Context) ([]articleEntry, error) {
	output, err := s.git(ctx, "ls-tree", "-rz", "--full-tree", "HEAD", "--", "output/published/")
	if err != nil {
		return nil, fmt.Errorf("list committed articles: %w", err)
	}

	var articles []articleEntry
	for entry := range strings.SplitSeq(string(output), "\x00") {
		metadata, filename, ok := strings.Cut(entry, "\t")
		if !ok || path.Ext(filename) != ".md" {
			continue
		}
		fields := strings.Fields(metadata)
		if len(fields) != 3 || (fields[0] != "100644" && fields[0] != "100755") {
			continue
		}
		slug := strings.TrimSuffix(strings.TrimPrefix(filename, "output/published/"), ".md")
		if slug == "" || path.Base(filename) == ".md" {
			continue
		}
		markdown, err := s.git(ctx, "cat-file", "blob", fields[2])
		if err != nil {
			return nil, fmt.Errorf("read %s: %w", filename, err)
		}
		date, body := splitFrontMatter(string(markdown))
		articles = append(articles, articleEntry{
			ArticleSummary: ArticleSummary{
				Slug: slug, Title: strings.NewReplacer("-", " ", "_", " ").Replace(path.Base(slug)), Date: date,
			},
			markdown: body,
		})
	}
	return articles, nil
}

func (s *Server) ListArticles(ctx context.Context, _ ListArticlesRequestObject) (ListArticlesResponseObject, error) {
	articles, err := s.articles(ctx)
	if err != nil {
		slog.Error("list articles", "err", err)
		return ListArticles500Response{}, nil
	}

	result := make(ListArticles200JSONResponse, 0, len(articles))
	for _, article := range articles {
		result = append(result, article.ArticleSummary)
	}
	return result, nil
}

func (s *Server) GetArticle(ctx context.Context, request GetArticleRequestObject) (GetArticleResponseObject, error) {
	articles, err := s.articles(ctx)
	if err != nil {
		slog.Error("find article", "err", err)
		return GetArticle500Response{}, nil
	}

	for _, article := range articles {
		if article.Slug != request.Slug {
			continue
		}
		return GetArticle200JSONResponse{
			Slug: article.Slug, Title: article.Title, Date: article.Date, Markdown: article.markdown,
		}, nil
	}
	return GetArticle404Response{}, nil
}
