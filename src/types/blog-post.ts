export type BlogPost = {
  slug: string
  title: string
  description: string
  date: string
  tags: string[]
  readingMinutes: number
  content: string
  images?: Record<string, { width: number; height: number } | undefined>
}
