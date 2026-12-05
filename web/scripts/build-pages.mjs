import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { loadArticles } from './articles.mjs'

// 公開するのは output/published だけ。output/drafts は入れない。
const articles = await loadArticles(fileURLToPath(new URL('../../output/published/', import.meta.url)))

const worker = await readFile(new URL('./pages-worker.js', import.meta.url), 'utf8')
await writeFile(new URL('../dist/_worker.js', import.meta.url), `const articles = ${JSON.stringify(articles)}\n${worker}`)
