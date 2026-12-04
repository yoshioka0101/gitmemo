import { useEffect, useState } from 'react'
import { api } from './api/client'
import type { components } from './api/schema'

type Health = components['schemas']['Health']

type State =
  | { kind: 'loading' }
  | { kind: 'ok'; health: Health; checkedAt: Date }
  | { kind: 'error'; message: string }

export default function App() {
  const [state, setState] = useState<State>({ kind: 'loading' })

  useEffect(() => {
    api
      .GET('/health')
      .then(({ data, error, response }) => {
        if (data) {
          setState({ kind: 'ok', health: data, checkedAt: new Date() })
        } else {
          setState({ kind: 'error', message: `HTTP ${response.status} ${JSON.stringify(error ?? '')}` })
        }
      })
      .catch((e: unknown) => setState({ kind: 'error', message: String(e) }))
  }, [])

  return (
    <main className="page">
      <h1>gitmemo</h1>
      <p className="lead">git で管理する記事アプリ</p>

      <section className="card" aria-live="polite">
        <h2>API ヘルスチェック</h2>
        <p className="endpoint">
          <code>GET /api/health</code>
        </p>
        {state.kind === 'loading' && <p className="status">確認中…</p>}
        {state.kind === 'ok' && (
          <>
            <p className="status status-ok">● {state.health.status}</p>
            <pre>{JSON.stringify(state.health)}</pre>
            <p className="checked">{state.checkedAt.toLocaleString('ja-JP')} に確認</p>
          </>
        )}
        {state.kind === 'error' && <p className="status status-error">● error: {state.message}</p>}
      </section>
    </main>
  )
}
