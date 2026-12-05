import { readdir, readFile, writeFile } from 'node:fs/promises'
import { basename, extname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../output/published/', import.meta.url))
const entries = await readdir(root, { recursive: true, withFileTypes: true })
const articles = []
for (const entry of entries) {
  if (!entry.isFile() || extname(entry.name) !== '.md') continue

  const filename = join(entry.parentPath, entry.name)
  const slug = relative(root, filename).slice(0, -3)
  articles.push({
    slug,
    title: basename(slug).replace(/[-_]/g, ' '),
    markdown: await readFile(filename, 'utf8'),
  })
}
articles.sort((a, b) => Buffer.compare(Buffer.from(a.slug), Buffer.from(b.slug)))

const worker = await readFile(new URL('./pages-worker.js', import.meta.url), 'utf8')
await writeFile(new URL('../dist/_worker.js', import.meta.url), `const articles = ${JSON.stringify(articles)}\n${worker}`)
