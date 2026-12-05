# gitmemo

git で管理する記事アプリ。記事は Markdown ファイルとして git リポジトリに置き、push するとサイトに公開される。アプリからは作成・編集・削除できない（読み取り専用）。ログインはなし。

## 構成

```
[ブラウザ]
   │
[Cloudflare]  DNS
   │ Cloudflare Tunnel
[お家 k3s]
   ├─ cloudflared
   ├─ gitmemo（Go + React を embed した 1 コンテナ）
   │     ├─ 記事リポジトリの HEAD を読んで表示
   │     └─ いいね数だけ SQLite（PVC）に保存
   └─ Argo CD（deploy/ を監視）
```

- フロントエンド: React（Vite）
- バックエンド: Go（Git CLI でコミット済みの記事を読む）
- イメージ: GitHub Actions → GHCR（amd64 / arm64）
- デプロイ: Argo CD（GitOps）+ Kustomize

## ディレクトリ

```
api/openapi.yaml  # API の契約（OpenAPI 3.2）。Go と TypeScript のコードはここから生成する
server/           # Go API（oapi-codegen の strict server）
web/              # React（Vite + TypeScript, openapi-fetch）
deploy/           # Kustomize マニフェスト（Argo CD が監視）※予定
```

## 開発

```bash
make dev          # 記事を書くとき。localhost:5173 にホットリロードで立てる（Go サーバー不要）
                  # output/ の記事をディスクから読むのでコミット前の変更も出る。下書きは【下書き】付きで出る
make run-server   # Go サーバーを :8080 で起動
make run-web      # Vite を :5173 で起動（/api は :8080 に proxy）
make health       # curl でヘルスチェック（GET /api/health）

make gen          # api/openapi.yaml を変えたら Go と TS のコードを生成し直す
make lint-api     # OpenAPI の lint（Redocly）
make test         # go vet + go test
```

API を変えるときは、先に `api/openapi.yaml` を書き、`make gen` で生成してから実装する（契約が先）。CI は生成物と契約がずれていると落ちる。

## 記事の公開

リポジトリの `output/published/` 以下に UTF-8 の `.md` ファイルを置いてコミットし、`main` に push すると公開されます。書きかけの記事は `output/drafts/` に置きます。`output/drafts/` は公開されないので、書き終えたら `git mv output/drafts/<記事>.md output/published/` で移してください。記事のタイトルはファイル名から作ります。サーバーはリクエストごとに `HEAD` を参照するため、別のサーバーに配置した記事リポジトリはデプロイ時に同期してください。`ARTICLE_REPO` で記事リポジトリを指定できます。

記事の先頭に投稿日を書くと、ホームの月カレンダーのその日に載り、日付から記事に飛べます。書いていない記事はカレンダーに出ません。

```markdown
---
date: 2026-12-06
---

## はじめに
```

ビルド済みの画面と API を同じポートで配信するには、リポジトリのルートから次のように起動します。

```sh
npm --prefix web ci
npm --prefix web run build
HOST=127.0.0.1 WEB_DIST=../web/dist make run-server
```

## Cloudflare Pages へのデプロイ

公開先: https://yoshioka0101-blog.pages.dev

GitHub Actions は `main` への push に対して、テスト成功後に記事と画像を Cloudflare Pages の `yoshioka0101-blog` プロジェクトへ配信します。初回の実行でプロジェクトが作成されます。GitHub Actions に `CLOUDFLARE_ACCOUNT_ID` と Pages の編集権限を持つ `CLOUDFLARE_API_TOKEN` を登録します。

記事は `output/published/`（下書きは `output/drafts/`）、記事画像は `web/public/assets/` に置きます。たとえば `web/public/assets/advent-2026/diagram.svg` は記事から `/assets/advent-2026/diagram.svg` で参照できます。

## 機能（Issue）

- [x] #1 git push で記事がデプロイ（公開）される
- [x] #2 記事はすべて git で管理する
- [x] #3 アプリからは記事を作成・編集・削除できない（読み取り専用）
- [x] #4 記事一覧と記事ページ
- [ ] #5 投稿実績をコミットの形で見られる
- [ ] #6 記事をツリー（ディレクトリ構造）で見られる
- [x] #8 ダークモード
- [x] #9 記事に図・画像を載せられる
- [ ] #10 あらゆる Markdown 記法に対応する（mermaid など）
- [x] #11 ログインなしで誰でも読める
- [ ] #12 いいね数を見られる
- [ ] #13 記事にタグを付けて、タグで絞り込める
- [ ] #14 お家 k3s を構築する
