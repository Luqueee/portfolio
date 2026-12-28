import { readFileSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import matter from 'gray-matter'
import { docsLibraries, type DocsLibrary } from '../src/data/docs'
import type { DocsPage } from '../src/types/docs-page'
import { fenceAttribute, mapFences, printFence, tabKind, tabKinds, withoutAttribute, type Fence } from '../src/lib/fences'
import { withRelease } from '../src/lib/release'
import { virtualContent } from './virtual-content'

const allowedFields = new Set(['title', 'seoTitle', 'description', 'group', 'order', 'languages'])
const languageNames = tabKinds.language.map((name) => name.toLowerCase())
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
  const { order, languages } = frontmatter
  if (typeof order !== 'number' || !Number.isInteger(order)) fail(file, '"order" must be an integer')
  if (languages !== undefined && !(Array.isArray(languages) && languages.length && languages.every((name) => languageNames.includes(name)))) {
    fail(file, `"languages" must be a non-empty list of ${languageNames.join(', ')}`)
  }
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
    languages: languages as string[] | undefined,
    content,
  }
}

/** Fills each `src="..."` fence from `content/examples`, the one source of every example. */
function includeExample(file: string, examples: string, fence: Fence): Fence {
  const source = fenceAttribute(fence.meta, 'src')
  const range = fenceAttribute(fence.meta, 'lines')
  if (source === undefined) {
    if (range !== undefined) fail(file, '"lines" needs "src"')
    return fence
  }
  if (fence.body.trim()) fail(file, `the fence with src="${source}" must be empty`)
  const target = path.resolve(examples, source)
  if (!target.startsWith(examples + path.sep)) fail(file, `src="${source}" is outside content/examples`)
  let code: string
  try {
    code = readFileSync(target, 'utf8')
  } catch {
    fail(file, `missing example file "${source}"`)
  }
  let rows = code.trimEnd().split('\n')
  if (range !== undefined) {
    const [from, to = from] = range.split('-').map(Number)
    if (!(from >= 1 && to >= from && to <= rows.length)) fail(file, `lines="${range}" are outside ${source}`)
    rows = rows.slice(from - 1, to)
  }
  // The marker must be longer than any run of it inside the example.
  const runs = rows.join('\n').match(new RegExp(`${fence.marker[0]}+`, 'g')) ?? []
  const length = Math.max(fence.marker.length, ...runs.map((run) => run.length + 1))
  return {
    ...fence,
    marker: fence.marker[0].repeat(length),
    meta: withoutAttribute(withoutAttribute(fence.meta, 'src'), 'lines'),
    body: rows.map((row) => row && fence.indent + row).join('\n'),
  }
}

function expandFences(file: string, markdown: string, examples: string) {
  return mapFences(markdown, (group) => {
    const tabs = group.flatMap((fence) => fenceAttribute(fence.meta, 'tab') ?? [])
    for (const tab of tabs) {
      if (!tabKinds[tabKind(tab)].includes(tab)) fail(file, `unknown tab "${tab}"`)
      if (tabKind(tab) !== tabKind(tabs[0])) fail(file, `tab "${tab}" cannot share a group with "${tabs[0]}"`)
    }
    if (new Set(tabs).size !== tabs.length) fail(file, `tab group repeats a tab: ${tabs.join(', ')}`)
    return group.map((fence) => printFence(includeExample(file, examples, fence))).join('\n\n')
  })
}

// Code samples may mention links that are not links.
function internalLinks(markdown: string) {
  const prose = markdown.replace(/^ {0,3}(`{3,}|~{3,})[\s\S]*?^ {0,3}\1/gm, '').replace(/`[^`\n]*`/g, '')
  return Array.from(prose.matchAll(/(?:\]\(|^ {0,3}\[[^\]]+\]:)\s*<?(\/docs(?:[/#?][^\s)>]*)?)(?=[\s)>]|$)/gm), (match) => match[1])
}

async function readPages(contentDirectory: string, examplesDirectory: string): Promise<DocsPage[]> {
  let entries: string[]
  try {
    entries = await readdir(contentDirectory, { recursive: true })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }

  const files = entries.map((entry) => entry.split(path.sep).join('/')).filter((entry) => entry.endsWith('.md')).sort()
  const pages = await Promise.all(files.map(async (file) => {
    const page = parsePage(file, withRelease(await readFile(path.join(contentDirectory, file), 'utf8')))
    page.content = expandFences(file, page.content, examplesDirectory)
    return { file, page }
  }))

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
      // Generated files such as llms.txt are checked by tests/built-site.test.ts.
      if (/\.[a-z]+$/.test(link)) continue
      if (!paths.has(link.split(/[#?]/)[0])) fail(file, `link "${link}" points to no page`)
    }
  }

  const libraries = Object.keys(docsLibraries)
  return pages.map(({ page }) => page).sort((left, right) =>
    libraries.indexOf(left.library) - libraries.indexOf(right.library) || left.order - right.order)
}

export function docsContent() {
  return virtualContent('docs', async (directory) => {
    // Libraries with their own site (`url`) keep their sources validated here but are not published.
    const pages = (await readPages(directory, path.join(directory, '../examples'))).filter((page) => !docsLibraries[page.library].url)
    return `export const docsPages = ${JSON.stringify(pages)};`
  }, ['examples'])
}
