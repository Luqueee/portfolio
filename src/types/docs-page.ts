import type { DocsLibrary } from '../data/docs'

export type DocsPage = {
  library: DocsLibrary
  path: `/docs/${string}`
  title: string
  /** Full `<title>` when the sidebar title is too short to stand alone in search results. */
  seoTitle?: string
  description: string
  group: string
  order: number
  content: string
}
