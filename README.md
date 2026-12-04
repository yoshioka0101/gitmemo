# gitmemo

git で管理するメモアプリ。メモは Markdown ファイルとして git リポジトリに保存し、保存のたびに commit / push する。

## 構成

```
[ブラウザ]
   │
[Cloudflare]  DNS + Cloudflare Access（認証）
   │ Cloudflare Tunnel
[お家 k3s]
   ├─ cloudflared
   ├─ gitmemo（Go + React を embed した 1 コンテナ, replicas: 1）
   │     └─ PVC: メモ用 git リポジトリ → GitHub private リポジトリへ push
   └─ Argo CD（deploy/ を監視）
```

- フロントエンド: React（Vite）
- バックエンド: Go（go-git で commit / push）
- イメージ: GitHub Actions → GHCR（amd64 / arm64）
- デプロイ: Argo CD（GitOps）+ Kustomize

## ディレクトリ（予定）

```
web/       # React（Vite）
server/    # Go API。web のビルド結果を embed する
deploy/    # Kustomize マニフェスト（Argo CD が監視）
```

## ロードマップ

- [ ] 1. MVP: メモの一覧・閲覧・保存（保存で commit）、Markdown エディタ＋プレビュー、docker compose で起動
- [ ] 2. Dockerfile（マルチステージ）と GitHub Actions → GHCR
- [ ] 3. k3s に Argo CD・gitmemo・cloudflared を載せ、Cloudflare Access を設定
- [ ] 4. 全文検索、履歴表示（git log / diff）、競合の扱い
