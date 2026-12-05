import { readdir, readFile } from 'node:fs/promises'
import { basename, extname, join, relative } from 'node:path'

// 記事先頭の front matter（--- で囲んだ行）から date を読み、本文と分ける。Go の splitFrontMatter と同じ規則。
export function splitFrontMatter(source) {
  const normalized = source.replace(/\r\n/g, '\n')
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n/)
  if (!match) return { markdown: source }
  const date = match[1].match(/^date:\s*["']?(\d{4}-\d{2}-\d{2})["']?\s*$/m)?.[1]
  return { date, markdown: normalized.slice(match[0].length).replace(/^\n+/, '') }
}

// root 以下の .md を記事として読む。slug は root からの相対パス（拡張子なし）、タイトルはファイル名から作る。
export async function loadArticles(root, { titlePrefix = '' } = {}) {
  let entries
  try {
    entries = await readdir(root, { recursive: true, withFileTypes: true })
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }

  const articles = []
  for (const entry of entries) {
    if (!entry.isFile() || extname(entry.name) !== '.md') continue
    const filename = join(entry.parentPath, entry.name)
    const slug = relative(root, filename).slice(0, -3)
    const { date, markdown } = splitFrontMatter(await readFile(filename, 'utf8'))
    articles.push({
      slug,
      title: titlePrefix + basename(slug).replace(/[-_]/g, ' '),
      ...(date && { date }),
      markdown,
    })
  }
  return articles.sort((a, b) => Buffer.compare(Buffer.from(a.slug), Buffer.from(b.slug)))
}
