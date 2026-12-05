import { useMemo, useState } from 'react'
import type { components } from './api/schema'

type ArticleSummary = components['schemas']['ArticleSummary']

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

function articleHref(slug: string) {
  return `/articles/${encodeURIComponent(slug)}`
}

function monthKey(year: number, month: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}`
}

// 投稿日（date）のある記事を、月のカレンダーの日付に載せる。日付をクリックすると記事に飛ぶ。
export default function Calendar({ articles }: { articles: ArticleSummary[] }) {
  const byDate = useMemo(() => {
    const map = new Map<string, ArticleSummary[]>()
    for (const article of articles) {
      if (!article.date) continue
      map.set(article.date, [...(map.get(article.date) ?? []), article])
    }
    return map
  }, [articles])

  // 最初は最新の投稿がある月を出す。投稿がなければ今月。
  const [cursor, setCursor] = useState(() => {
    const latest = [...byDate.keys()].sort().at(-1)
    const base = latest ? new Date(`${latest}T00:00:00`) : new Date()
    return { year: base.getFullYear(), month: base.getMonth() }
  })

  const { year, month } = cursor
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (number | null)[] = [
    ...Array<null>(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  const move = (delta: number) => {
    const d = new Date(year, month + delta, 1)
    setCursor({ year: d.getFullYear(), month: d.getMonth() })
  }

  const prefix = monthKey(year, month)
  const postsThisMonth = [...byDate.entries()].filter(([date]) => date.startsWith(prefix)).length

  return (
    <section className="calendar" aria-labelledby="calendar-title">
      <div className="calendar-head">
        <button type="button" onClick={() => move(-1)} aria-label="前の月">‹</button>
        <h2 id="calendar-title">
          {year}年{month + 1}月
          <small>{postsThisMonth}日 投稿</small>
        </h2>
        <button type="button" onClick={() => move(1)} aria-label="次の月">›</button>
      </div>
      <table>
        <thead>
          <tr>{WEEKDAYS.map((w) => <th key={w} scope="col">{w}</th>)}</tr>
        </thead>
        <tbody>
          {Array.from({ length: cells.length / 7 }, (_, row) => (
            <tr key={row}>
              {cells.slice(row * 7, row * 7 + 7).map((day, col) => {
                if (day === null) return <td key={col} />
                const date = `${prefix}-${String(day).padStart(2, '0')}`
                const posts = byDate.get(date) ?? []
                return (
                  <td key={col} className={posts.length ? 'has-post' : undefined}>
                    {posts.length === 0 ? (
                      <span className="day">{day}</span>
                    ) : (
                      <>
                        <a className="day" href={articleHref(posts[0].slug)} title={posts[0].title}
                          aria-label={`${month + 1}月${day}日: ${posts[0].title}`}>{day}</a>
                        {posts.length > 1 && (
                          <span className="more">
                            {posts.slice(1).map((post) => (
                              <a key={post.slug} href={articleHref(post.slug)} title={post.title}
                                aria-label={`${month + 1}月${day}日: ${post.title}`}>●</a>
                            ))}
                          </span>
                        )}
                      </>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
