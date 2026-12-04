REDOCLY := npx -y @redocly/cli@2.87.0

.PHONY: gen lint-api test run-server run-web health

## api/openapi.yaml から Go / TypeScript のコードを生成する
gen:
	cd server && go generate ./...
	cd web && npm run gen:api

## OpenAPI の契約を lint する
lint-api:
	$(REDOCLY) lint

test:
	cd server && go vet ./... && go test ./...

run-server:
	cd server && go run ./cmd/gitmemo

run-web:
	cd web && npm run dev

## 起動中のサーバーのヘルスチェックを叩く
health:
	curl -si localhost:8080/api/health
