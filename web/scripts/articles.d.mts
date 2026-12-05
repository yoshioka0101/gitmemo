export type LoadedArticle = { slug: string; title: string; date?: string; markdown: string }
export function splitFrontMatter(source: string): { date?: string; markdown: string }
export function loadArticles(root: string, options?: { titlePrefix?: string }): Promise<LoadedArticle[]>
