import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import matter from 'gray-matter'
import type { BlogPost } from '../src/types/blog-post'
import type { ModuleNode, Plugin, ViteDevServer } from 'vite'


type ParsedPost = BlogPost & { draft: boolean }

const virtualModuleId = 'virtual:blog'
const resolvedVirtualModuleId = `\0${virtualModuleId}`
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

function invalidateBlog(server: ViteDevServer, module: ModuleNode | undefined): void {
  if (module) server.moduleGraph.invalidateModule(module)
  server.ws.send({ type: 'full-reload' })
}

export function blogContent(): Plugin {
  let contentDirectory = ''

  return {
    name: 'portfolio-blog-content',
    enforce: 'pre',
    configResolved(config) {
      contentDirectory = path.resolve(config.root, 'content/blog')
    },
    resolveId(id) {
      if (id === virtualModuleId) return resolvedVirtualModuleId
    },
    async load(id) {
      if (id !== resolvedVirtualModuleId) return
      const posts = await readPosts(contentDirectory)
      return `export const posts = ${JSON.stringify(posts)};`
    },
    buildStart() {
      this.addWatchFile(contentDirectory)
    },
    configureServer(server) {
      server.watcher.add(contentDirectory)
    },
    handleHotUpdate(context) {
      if (!context.file.startsWith(`${contentDirectory}${path.sep}`)) return
      if (!context.file.endsWith('.md')) return
      const module = context.server.moduleGraph.getModuleById(resolvedVirtualModuleId)
      invalidateBlog(context.server, module)
      return []
    },
  }
}
