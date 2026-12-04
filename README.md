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

## ディレクトリ（予定）

```
web/       # React（Vite）
server/    # Go API。web のビルド結果を embed する
deploy/    # Kustomize マニフェスト（Argo CD が監視）
```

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
