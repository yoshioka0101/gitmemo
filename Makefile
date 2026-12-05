REDOCLY := npx -y @redocly/cli@2.87.0

.PHONY: gen lint-api test dev run-server run-web health

## api/openapi.yaml から Go / TypeScript のコードを生成する
gen:
	cd server && go generate ./...
	cd web && npm run gen:api

## OpenAPI の契約を lint する
lint-api:
	$(REDOCLY) lint

test:
	cd server && go vet ./... && go test ./...

## ホットリロードで localhost:5173 に立てる。output/ の記事をディスクから読み、下書きも出す（Go サーバー不要）
dev:
	cd web && npm run dev:files

run-server:
	cd server && go run ./cmd/gitmemo

run-web:
	cd web && npm run dev

## 起動中のサーバーのヘルスチェックを叩く
health:
	curl -si localhost:8080/api/health
