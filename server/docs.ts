import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import matter from 'gray-matter'
import { docsLibraries, type DocsLibrary } from '../src/data/docs'
import type { DocsPage } from '../src/types/docs-page'
import { withRelease } from '../src/lib/release'
import { virtualContent } from './virtual-content'

const allowedFields = new Set(['title', 'seoTitle', 'description', 'group', 'order'])
const validSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function fail(file: string, message: string): never {
  throw new Error(`Invalid docs page ${file}: ${message}`)
}

function parsePage(file: string, source: string): DocsPage {
  const [library, ...segments] = file.slice(0, -'.md'.length).split('/')
  if (!Object.hasOwn(docsLibraries, library) || !segments.length) {
    fail(file, `must be inside ${Object.keys(docsLibraries).join('/ or ')}/`)
  }
  if (segments.some((segment) => !validSlug.test(segment))) {
    fail(file, 'path must use lowercase slugs with numbers and single hyphens only')
  }

  let parsed: matter.GrayMatterFile<string>
  try {
    parsed = matter(source)
  } catch (error) {
    fail(file, `could not parse frontmatter (${error instanceof Error ? error.message : String(error)})`)
  }
  const frontmatter = parsed.data as Record<string, unknown>
  for (const key of Object.keys(frontmatter)) {
    if (!allowedFields.has(key)) fail(file, `unknown frontmatter field "${key}"`)
  }

  const requiredString = (key: 'title' | 'seoTitle' | 'description' | 'group'): string => {
    const value = frontmatter[key]
    if (typeof value !== 'string' || value.trim() === '') fail(file, `"${key}" must be a non-empty string`)
    return value.trim()
  }
  const { order } = frontmatter
  if (typeof order !== 'number' || !Number.isInteger(order)) fail(file, '"order" must be an integer')
  const content = parsed.content.trim()
  if (!content) fail(file, 'Markdown content must not be empty')

  const slug = segments.join('/')
  return {
    library: library as DocsLibrary,
    path: slug === 'index' ? `/docs/${library as DocsLibrary}` : `/docs/${library as DocsLibrary}/${slug}`,
    title: requiredString('title'),
    seoTitle: frontmatter.seoTitle === undefined ? undefined : requiredString('seoTitle'),
    description: requiredString('description'),
    group: requiredString('group'),
    order,
    content,
  }
}

// Code samples may mention links that are not links.
function internalLinks(markdown: string) {
  const prose = markdown.replace(/^ {0,3}(`{3,}|~{3,})[\s\S]*?^ {0,3}\1/gm, '').replace(/`[^`\n]*`/g, '')
  return Array.from(prose.matchAll(/(?:\]\(|^ {0,3}\[[^\]]+\]:)\s*<?(\/docs(?:[/#?][^\s)>]*)?)(?=[\s)>]|$)/gm), (match) => match[1])
}

async function readPages(contentDirectory: string): Promise<DocsPage[]> {
  let entries: string[]
  try {
    entries = await readdir(contentDirectory, { recursive: true })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }

  const files = entries.map((entry) => entry.split(path.sep).join('/')).filter((entry) => entry.endsWith('.md')).sort()
  const pages = await Promise.all(files.map(async (file) => (
    { file, page: parsePage(file, withRelease(await readFile(path.join(contentDirectory, file), 'utf8'))) }
  )))

  const paths = new Set(['/docs', ...pages.map(({ page }) => page.path)])
  const orders = new Map<string, string>()
  for (const { file, page } of pages) {
    const key = `${page.library} ${page.order}`
    const previousFile = orders.get(key)
    if (previousFile) fail(file, `duplicate order ${page.order} also used by ${previousFile}`)
    orders.set(key, file)
    // The library tabs link to the introduction.
    if (!paths.has(`/docs/${page.library}`)) fail(file, `${page.library}/index.md is missing`)
    for (const link of internalLinks(page.content)) {
      if (!paths.has(link.split(/[#?]/)[0])) fail(file, `link "${link}" points to no page`)
    }
  }

  const libraries = Object.keys(docsLibraries)
  return pages.map(({ page }) => page).sort((left, right) =>
    libraries.indexOf(left.library) - libraries.indexOf(right.library) || left.order - right.order)
}

export function docsContent() {
  return virtualContent('docs', async (directory) => `export const docsPages = ${JSON.stringify(await readPages(directory))};`)
}
