import { readdir, readFile, writeFile } from 'node:fs/promises'
import { basename, extname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

// 記事先頭の front matter（--- で囲んだ行）から date を読み、本文と分ける。Go の splitFrontMatter と同じ規則。
function splitFrontMatter(source) {
  const match = source.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n/)
  if (!match) return { markdown: source }
  const date = match[1].match(/^date:\s*["']?(\d{4}-\d{2}-\d{2})["']?\s*$/m)?.[1]
  return { date, markdown: source.replace(/\r\n/g, '\n').slice(match[0].length).replace(/^\n+/, '') }
}

const root = fileURLToPath(new URL('../../output/published/', import.meta.url))
const entries = await readdir(root, { recursive: true, withFileTypes: true })
const articles = []
for (const entry of entries) {
  if (!entry.isFile() || extname(entry.name) !== '.md') continue

  const filename = join(entry.parentPath, entry.name)
  const slug = relative(root, filename).slice(0, -3)
  const { date, markdown } = splitFrontMatter(await readFile(filename, 'utf8'))
  articles.push({
    slug,
    title: basename(slug).replace(/[-_]/g, ' '),
    ...(date && { date }),
    markdown,
  })
}
articles.sort((a, b) => Buffer.compare(Buffer.from(a.slug), Buffer.from(b.slug)))

const worker = await readFile(new URL('./pages-worker.js', import.meta.url), 'utf8')
await writeFile(new URL('../dist/_worker.js', import.meta.url), `const articles = ${JSON.stringify(articles)}\n${worker}`)
