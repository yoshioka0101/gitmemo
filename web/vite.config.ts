import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // 開発中は Go サーバー（:8080）に /api を流す
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
