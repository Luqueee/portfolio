import type { DocsLibrary } from '../data/docs'

export type DocsPage = {
  library: DocsLibrary
  path: `/docs/${string}`
  title: string
  description: string
  group: string
  order: number
  content: string
}
