import { useEffect, useState } from 'react'
import Markdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import { api } from './api/client'
import type { components } from './api/schema'
import Calendar from './Calendar'
import FontPicker from './FontPicker'

type Article = components['schemas']['Article']
type ArticleSummary = components['schemas']['ArticleSummary']
function formatDate(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return `${y}年${m}月${d}日`
}

type State =
  | { kind: 'loading' | 'missing' | 'error' }
  | { kind: 'list'; articles: ArticleSummary[] }
  | { kind: 'article'; article: Article }

function articleSlug() {
  const match = window.location.pathname.match(/^\/articles\/([^/]+)$/)
  if (!match) return null
  try {
    return decodeURIComponent(match[1])
  } catch {
    return null
  }
}

export default function App() {
  const slug = articleSlug()
  const [state, setState] = useState<State>({ kind: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    async function load() {
      if (window.location.pathname === '/') {
        const { data } = await api.GET('/articles', { signal })
        setState(data ? { kind: 'list', articles: data } : { kind: 'error' })
      } else if (slug) {
        const { data, response } = await api.GET('/articles/{slug}', {
          params: { path: { slug } },
          signal,
        })
        if (data) {
          document.title = `${data.title} | gitmemo`
          setState({ kind: 'article', article: data })
        } else {
          setState({ kind: response.status === 404 ? 'missing' : 'error' })
        }
      } else {
        setState({ kind: 'missing' })
      }
    }

    load().catch(() => {
      if (!signal.aborted) setState({ kind: 'error' })
    })
    return () => controller.abort()
  }, [slug])

  return (
    <div className="shell">
      <header className="site-header">
        <a className="brand" href="/">gitmemo<span>.</span></a>
        <nav aria-label="メインナビゲーション">
          <a href="/">記事一覧</a>
          <FontPicker />
        </nav>
      </header>

      <main className="page" aria-busy={state.kind === 'loading'}>
        {state.kind === 'list' && (
          <>
            <h1 className="page-title">記事一覧</h1>
            <Calendar articles={state.articles} />
            <ul className="articles">
              {state.articles.map((article) => (
                <li key={article.slug}>
                  <a href={`/articles/${encodeURIComponent(article.slug)}`}>
                    <span className="article-title">
                      {article.date && <time dateTime={article.date}>{formatDate(article.date)}</time>}
                      {article.title}
                    </span>
                    <span className="arrow" aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
            </ul>
            {state.articles.length === 0 && <p role="status">公開されている記事はありません。</p>}
          </>
        )}
        {state.kind === 'article' && (
          <article>
            <a className="back" href="/">← 記事一覧に戻る</a>
            <h1 className="page-title">{state.article.title}</h1>
            {state.article.date && (
              <p className="article-date"><time dateTime={state.article.date}>{formatDate(state.article.date)}</time> 投稿</p>
            )}
            <div className="markdown">
              <Markdown remarkPlugins={[remarkGfm, remarkBreaks]} components={{ h1: 'h2' }}>
                {state.article.markdown}
              </Markdown>
            </div>
          </article>
        )}
        {state.kind === 'loading' && <p role="status">読み込み中…</p>}
        {state.kind === 'missing' && <p role="status">記事が見つかりませんでした。</p>}
        {state.kind === 'error' && (
          <>
            <p role="alert">記事を読み込めませんでした。</p>
            <button onClick={() => window.location.reload()}>再読み込み</button>
          </>
        )}
      </main>
    </div>
  )
}
