// Package api は api/openapi.yaml から生成したコードと、そのハンドラの実装を持つ。
package api

//go:generate go tool oapi-codegen -config oapi-codegen.yaml ../../../api/openapi.yaml
