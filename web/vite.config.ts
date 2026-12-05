import react from '@vitejs/plugin-react'
import type { ServerResponse } from 'node:http'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import { loadArticles } from './scripts/articles.mjs'

const outputDir = fileURLToPath(new URL('../output/', import.meta.url))

function sendJSON(res: ServerResponse, status: number, body?: unknown) {
  res.statusCode = status
  if (body === undefined) return res.end()
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

// make dev 用。Go サーバーなしで output/ の Markdown をディスクから直接返す（コミット前の変更も出る）。
// 下書き（output/drafts）も【下書き】付きで出し、記事を保存したらブラウザを読み込み直す。
function localArticles(): Plugin {
  const load = async () => {
    const published = await loadArticles(`${outputDir}published`)
    const slugs = new Set(published.map((a) => a.slug))
    const drafts = (await loadArticles(`${outputDir}drafts`, { titlePrefix: '【下書き】' }))
      .filter((a) => !slugs.has(a.slug))
    return [...published, ...drafts]
  }

  return {
    name: 'gitmemo-local-articles',
    configureServer(server) {
      server.watcher.add(outputDir)
      server.watcher.on('all', (_event, file) => {
        if (file.startsWith(outputDir) && file.endsWith('.md')) server.ws.send({ type: 'full-reload' })
      })

      server.middlewares.use('/api', async (req, res, next) => {
        const path = (req.url ?? '/').split('?')[0]
        try {
          if (path === '/health') return sendJSON(res, 200, { status: 'ok' })
          if (path === '/articles') {
            return sendJSON(res, 200, (await load()).map(({ markdown: _markdown, ...summary }) => summary))
          }
          const match = path.match(/^\/articles\/([^/]+)$/)
          if (match) {
            const slug = decodeURIComponent(match[1])
            const article = (await load()).find((a) => a.slug === slug)
            return article ? sendJSON(res, 200, article) : sendJSON(res, 404)
          }
        } catch (error) {
          server.config.logger.error(String(error))
          return sendJSON(res, 500)
        }
        next()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => mode === 'files'
  ? { plugins: [react(), localArticles()] }
  : {
      plugins: [react()],
      server: {
        // 開発中は Go サーバー（:8080）に /api を流す
        proxy: { '/api': 'http://localhost:8080' },
      },
    })
