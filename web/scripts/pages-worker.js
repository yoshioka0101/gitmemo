const articleSummaries = articles.map(({ markdown: _markdown, ...summary }) => summary)
const bySlug = new Map(articles.map((article) => [article.slug, article]))

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url)
    if (pathname === '/api/health') return Response.json({ status: 'ok' })
    if (pathname === '/api/articles') return Response.json(articleSummaries)

    const article = pathname.match(/^\/api\/articles\/([^/]+)$/)
    if (article) {
      let slug
      try {
        slug = decodeURIComponent(article[1])
      } catch {
        return new Response(null, { status: 404 })
      }
      const result = bySlug.get(slug)
      return result ? Response.json(result) : new Response(null, { status: 404 })
    }

    return env.ASSETS.fetch(request)
  },
}
