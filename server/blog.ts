import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import matter from 'gray-matter'
import type { BlogPost } from '../src/types/blog-post'
import { virtualContent } from './virtual-content'


type ParsedPost = BlogPost & { draft: boolean }

const allowedFields = new Set(['title', 'description', 'date', 'tags', 'draft'])
const validSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function fail(file: string, message: string): never {
  throw new Error(`Invalid blog post ${file}: ${message}`)
}

function parsePost(file: string, source: string): ParsedPost {
  let parsed: matter.GrayMatterFile<string>
  try {
    parsed = matter(source)
  } catch (error) {
    fail(file, `could not parse frontmatter (${error instanceof Error ? error.message : String(error)})`)
  }

  const data: unknown = parsed.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail(file, 'frontmatter must be an object')
  const frontmatter = data as Record<string, unknown>
  for (const key of Object.keys(frontmatter)) {
    if (!allowedFields.has(key)) fail(file, `unknown frontmatter field "${key}"`)
  }

  const requiredString = (key: 'title' | 'description' | 'date'): string => {
    const value = frontmatter[key]
    if (typeof value !== 'string' || value.trim() === '') fail(file, `"${key}" must be a non-empty string`)
    return value.trim()
  }

  const slug = path.basename(file, '.md')
  if (!validSlug.test(slug)) fail(file, 'filename must be a lowercase slug with numbers and single hyphens only')
  const date = requiredString('date')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(file, '"date" must use YYYY-MM-DD format')
  const parsedDate = new Date(`${date}T00:00:00.000Z`)
  if (Number.isNaN(parsedDate.valueOf()) || parsedDate.toISOString().slice(0, 10) !== date) {
    fail(file, '"date" must be a valid calendar date')
  }

  const title = requiredString('title')
  const description = requiredString('description')
  const tags = frontmatter.tags
  if (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string' || tag.trim() === '')) {
    fail(file, '"tags" must be an array of non-empty strings')
  }

  if (parsed.content.trim() === '') fail(file, 'Markdown content must not be empty')
  const content = parsed.content.trim()
  const readingMinutes = Math.max(1, Math.ceil(content.split(/\s+/u).length / 200))

  const draft = frontmatter.draft ?? false
  if (typeof draft !== 'boolean') fail(file, '"draft" must be a boolean')
  return {
    slug,
    title,
    description,
    date,
    tags: tags.map((tag) => tag.trim()),
    readingMinutes,
    content,
    draft,
  }
}

// shortcut: WebP and PNG only, the formats a browser screenshot produces; add others when a post uses them.
function imageSize(data: Buffer) {
  if (data.toString('latin1', 1, 4) === 'PNG') return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) }
  if (data.toString('latin1', 8, 12) !== 'WEBP') return
  const chunk = data.toString('latin1', 12, 16)
  if (chunk === 'VP8 ') return { width: data.readUInt16LE(26) & 0x3fff, height: data.readUInt16LE(28) & 0x3fff }
  if (chunk === 'VP8L') {
    const bits = data.readUInt32LE(21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 }
  }
  if (chunk === 'VP8X') return { width: data.readUIntLE(24, 3) + 1, height: data.readUIntLE(27, 3) + 1 }
}

/** Dimensions of the post's local images, so the page does not shift as they load. */
async function imageSizes(publicDirectory: string, content: string) {
  const sources = Array.from(content.matchAll(/!\[[^\]]*\]\((\/[^)\s]+)/g), (match) => match[1])
  return Object.fromEntries(await Promise.all(sources.map(async (source) => (
    [source, imageSize(await readFile(path.join(publicDirectory, source)))] as const
  ))))
}

async function readPosts(contentDirectory: string): Promise<BlogPost[]> {
  let entries
  try {
    entries = await readdir(contentDirectory, { withFileTypes: true })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }

  const files = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => entry.name)
    .sort()
  const posts: ParsedPost[] = []
  const slugs = new Map<string, string>()

  for (const filename of files) {
    const filePath = path.join(contentDirectory, filename)
    const source = await readFile(filePath, 'utf8')
    const post = parsePost(filename, source)
    post.images = await imageSizes(path.resolve(contentDirectory, '../../public'), post.content)
    const previousFile = slugs.get(post.slug)
    if (previousFile) fail(filename, `duplicate slug "${post.slug}" also used by ${previousFile}`)
    slugs.set(post.slug, filename)
    posts.push(post)
  }

  return posts
    .filter((post) => !post.draft)
    .sort((left, right) => right.date.localeCompare(left.date) || left.slug.localeCompare(right.slug))
    .map(({ draft: _draft, ...post }) => post)
}

export function blogContent() {
  return virtualContent('blog', async (directory) => `export const posts = ${JSON.stringify(await readPosts(directory))};`)
}
