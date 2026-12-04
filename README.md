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
   │     ├─ 記事リポジトリを定期的に git pull して表示
   │     └─ いいね数だけ SQLite（PVC）に保存
   └─ Argo CD（deploy/ を監視）
```

- フロントエンド: React（Vite）
- バックエンド: Go（go-git で記事・コミット履歴を読む）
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
make run-server   # Go サーバーを :8080 で起動
make run-web      # Vite を :5173 で起動（/api は :8080 に proxy）
make health       # curl でヘルスチェック（GET /api/health）

make gen          # api/openapi.yaml を変えたら Go と TS のコードを生成し直す
make lint-api     # OpenAPI の lint（Redocly）
make test         # go vet + go test
```

API を変えるときは、先に `api/openapi.yaml` を書き、`make gen` で生成してから実装する（契約が先）。CI は生成物と契約がずれていると落ちる。

## 機能（Issue）

- [ ] #1 git push で記事がデプロイ（公開）される
- [ ] #2 記事はすべて git で管理する
- [ ] #3 アプリからは記事を作成・編集・削除できない（読み取り専用）
- [ ] #4 記事一覧と記事ページ
- [ ] #5 投稿実績をコミットの形で見られる
- [ ] #6 記事をツリー（ディレクトリ構造）で見られる
- [ ] #7 プレビューモード（ソースと表示の切り替え）
- [ ] #8 ダークモード
- [ ] #9 記事に図・画像を載せられる
- [ ] #10 あらゆる Markdown 記法に対応する（mermaid など）
- [ ] #11 ログインなしで誰でも読める
- [ ] #12 いいね数を見られる
- [ ] #13 記事にタグを付けて、タグで絞り込める
- [ ] #14 お家 k3s を構築する
