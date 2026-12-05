import { useEffect, useState } from 'react'
import Markdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import { api } from './api/client'
import type { components } from './api/schema'
import Calendar from './Calendar'
import { DisplaySettings, Select } from './preferences'
import { SORT_ORDERS, usePreference } from './usePreference'

type Article = components['schemas']['Article']
type ArticleSummary = components['schemas']['ArticleSummary']
function formatDate(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return `${y}年${m}月${d}日`
}

// 投稿日で並べる。投稿日のない記事は並び順によらず最後に置く。
function sortByDate(articles: ArticleSummary[], order: 'asc' | 'desc') {
  return [...articles].sort((a, b) => {
    if (!a.date || !b.date) return a.date ? -1 : b.date ? 1 : 0
    return order === 'asc' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)
  })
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
  const [order, setOrder] = usePreference('order', SORT_ORDERS, 'desc')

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
          <DisplaySettings />
        </nav>
      </header>

      <main className="page" aria-busy={state.kind === 'loading'}>
        {state.kind === 'list' && (
          <>
            <h1 className="page-title">記事一覧</h1>
            <Calendar articles={state.articles} />
            <div className="list-head">
              <h2>記事</h2>
              <Select label="並び順" value={order} options={SORT_ORDERS} onChange={setOrder} />
            </div>
            <ul className="articles">
              {sortByDate(state.articles, order).map((article) => (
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
