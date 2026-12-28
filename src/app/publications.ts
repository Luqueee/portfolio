import kenabot from '../../content/experience/kenabot.md?raw'
import { demos } from 'virtual:demos'
import { articles } from '../data/articles'
import { demoKey, demoMarkdown, demoMarker } from '../lib/demos'
import { plainTabs } from '../lib/fences'
import { withRelease } from '../lib/release'
import { docsLibraries, type DocsLibrary } from '../data/docs'
import { projects } from '../data/projects'
import { nestletIntro } from '../data/nestlet-intro'
import { tinfraDiagramSources, type TinfraDiagramKind } from '../data/tinfra-diagram-sources'
import { feedTitle, pages, siteUrl } from '../lib/seo'
import { canonicalPath, docsPages, markdownUrl, pageUrl, posts, type PagePath } from './seo'

type Publication = { path: PagePath; title: string; description: string; markdown: string; group?: string }

// Hand-written introduction of a library's llms.txt: content/llms/<library>.md.
const preambles = import.meta.glob<string>('../../content/llms/*.md', { query: '?raw', import: 'default', eager: true })

// Code is matched first and kept as written, so links inside samples are not rewritten.
const codeOrLink = /(^ {0,3}(`{3,}|~{3,})[\s\S]*?^ {0,3}\2|`[^`\n]*`)|(\]\(<?|^ {0,3}\[[^\]\n]+\]:[ \t]*<?)([^\s)>]+)/gm

function absolute(markdown: string, path: PagePath, language?: string) {
  return plainTabs(markdown, language)
    .replace(codeOrLink, (match, code, _fence, opening, href: string) => {
      if (code) return match
      return `${opening}${new URL(canonicalPath(href), pageUrl(path))}`
    })
    .replace(/^\[tinfra-diagram:([a-z-]+)\]$/gm, (_, kind: TinfraDiagramKind) => {
      const steps = tinfraDiagramSources[kind].map(({ label }) => label)
      return `*[Diagram: ${steps.join(' · ')}](${pageUrl(path)})*`
    })
    // Preserve filenames and output labels without the web renderer's line-highlighting syntax.
    .replace(/^```(\w+) title="([^"]+)"(?: \{[\d,-]+\})?$/gm, (_, language, label) =>
      `${label === 'Terminal' ? '' : `**${label}**\n\n`}\`\`\`${language}`)
    // Diagrams are drawn by the site; the copy points to where they can be seen.
    .replace(/^\[[a-z]+-diagram:[a-z-]+\]$/gm, `*[Diagram on the web page](${pageUrl(path)})*`)
    // Demos come from the same data as the component on the page.
    .replace(new RegExp(demoMarker, 'gm'), (_, library: string, id: string) => {
      const demo = demos[demoKey(library, id)]
      if (!demo) throw new Error(`${path}: unknown ${library} demo "${id}"`)
      return demoMarkdown(demo, language)
    })
}

function publication(path: PagePath, title: string, description: string, content: string, details: string[] = [], language?: string): Publication {
  const header = [`# ${title}`, `> ${description}`, [`Source: ${pageUrl(path)}`, ...details].join('  \n')]
  return { path, title, description, markdown: `${[...header, absolute(content.trim(), path, language)].join('\n\n')}\n` }
}

/** A library's pages, or only those for one language with its tab groups reduced to it. */
const libraryItems = (library: DocsLibrary, key?: string) => docsPages
  .filter((page) => page.library === library && (!key || !page.languages || page.languages.includes(key)))
  .map((page) => ({
    ...publication(page.path, page.title, page.description, page.content, [`Library: ${docsLibraries[library].name}`],
      key && docsLibraries[library].languages![key]),
    group: page.group,
  }))

const docs = (Object.keys(docsLibraries) as DocsLibrary[])
  .map((library) => ({ library, name: `${docsLibraries[library].name} docs`, items: libraryItems(library) }))
  .filter(({ items }) => items.length)

const sections = [
  ...docs,
  {
    name: 'Projects',
    items: projects.map((project) => publication(project.path, project.name, project.articleDescription,
      project.slug === 'nestlet' ? `${nestletIntro}\n${articles.nestlet}` : articles[project.slug],
      [`Repository: ${project.repository}`, `${'websiteLabel' in project ? project.websiteLabel : 'Website'}: ${project.website}`])),
  },
  { name: 'Experience', items: [publication('/experience/kenabot', 'Kenabot', pages['/experience/kenabot'].description, kenabot)] },
  {
    name: 'Blog',
    items: posts.map((post) => publication(`/blog/${post.slug}`, post.title, post.description, post.content, [`Published: ${post.date}`])),
  },
]

const full = (items: Publication[]) => items.map((item) => item.markdown).join('\n---\n\n')

const link = ({ path, title, description }: Publication) => `- [${title}](${markdownUrl(path)}): ${description}`

/** `llms.txt` of a library, or of one of its languages under `docs/<library>/<language>/`. */
function libraryIndex({ library, name, items }: (typeof docs)[number], key?: string) {
  const { name: title, languages = {}, repository } = docsLibraries[library]
  const language = key && languages[key]
  const base = `${siteUrl}/docs/${library}/${key ? `${key}/` : ''}`
  const written = preambles[`../../content/llms/${library}.md`]
  let preamble = written ? absolute(withRelease(written.trim()), `/docs/${library}`)
    : `# ${title}\n\n> Documentation of ${title}. Each link is a Markdown copy of a page.`
  if (language) preamble = preamble.replace(/^# .*/, `# ${title} for ${language}`)
  const groups = [...new Set(items.map((item) => item.group))]
  const optional = [
    `- [Full text](${base}llms-full.txt): ${language ? `these pages in one file, with code tabs in ${language} only` : `all ${name} in one file`}`,
    ...Object.entries(languages).filter(([other]) => other !== key)
      .map(([other, label]) => `- [${label} index](${siteUrl}/docs/${library}/${other}/llms.txt): only the pages and code for ${label}`),
    ...(key ? [`- [All languages](${siteUrl}/docs/${library}/llms.txt): every page of the ${name}`] : []),
    `- [Source repository](${repository}): code, examples and issues`,
  ]
  return [
    preamble,
    ...groups.map((group) => `## ${group}\n\n${items.filter((item) => item.group === group).map(link).join('\n')}`),
    `## Optional\n\n${optional.join('\n')}`,
  ].join('\n\n') + '\n'
}

function languageFiles(section: (typeof docs)[number]) {
  return Object.keys(docsLibraries[section.library].languages ?? {}).flatMap((key) => {
    const items = libraryItems(section.library, key)
    return [
      [`docs/${section.library}/${key}/llms.txt`, libraryIndex({ ...section, items }, key)],
      [`docs/${section.library}/${key}/llms-full.txt`, full(items)],
    ]
  })
}

function llmsIndex() {
  return [
    '# luqueee',
    '> Personal site of Adrià Cabrera (luqueee), a developer: documentation for Nestlet, project write-ups and a blog. Each page link below is a Markdown copy of that page.',
    ...sections.filter(({ items }) => items.length).map(({ name, items }) => `## ${name}\n\n${items.map(link).join('\n')}`),
    ['## Optional\n', `- [Full text](${siteUrl}/llms-full.txt): every page above in one file`,
      '- [Tinfra docs, index](https://tinfra.dev/tinfra/llms.txt): the Tinfra documentation, on its own site',
      ...docs.flatMap(({ library, name }) => [
        `- [${name}, index](${siteUrl}/docs/${library}/llms.txt): introduction and page list of only the ${name}`,
        `- [${name}, full text](${siteUrl}/docs/${library}/llms-full.txt): only the ${name}`,
      ])].join('\n'),
  ].join('\n\n') + '\n'
}

function xml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

function feed() {
  const items = posts.map((post) => {
    const url = pageUrl(`/blog/${post.slug}`)
    return `  <item>
    <title>${xml(post.title)}</title>
    <link>${url}</link>
    <guid>${url}</guid>
    <pubDate>${new Date(`${post.date}T00:00:00Z`).toUTCString()}</pubDate>
    <description>${xml(post.description)}</description>
  </item>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${xml(feedTitle)}</title>
  <link>${pageUrl('/blog')}</link>
  <description>${xml(pages['/blog'].description)}</description>
  <language>en</language>
  <atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml" />
${items.join('\n')}
</channel>
</rss>
`
}

function sitemap(paths: PagePath[]) {
  const urls = paths.map((path) => {
    // Only posts carry a date. Vercel clones shallowly, so git history cannot date the other pages.
    const date = posts.find((post) => path === `/blog/${post.slug}`)?.date
    return `  <url><loc>${pageUrl(path)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

/** Every generated text file, keyed by its path under `dist/`. */
export function publicationFiles(paths: PagePath[]): Record<string, string> {
  return Object.fromEntries([
    ['sitemap.xml', sitemap(paths)],
    ['rss.xml', feed()],
    ['llms.txt', llmsIndex()],
    ['llms-full.txt', full(sections.flatMap(({ items }) => items))],
    ...docs.flatMap((section) => [
      [`docs/${section.library}/llms.txt`, libraryIndex(section)],
      [`docs/${section.library}/llms-full.txt`, full(section.items)],
      ...languageFiles(section),
    ]),
    ...sections.flatMap(({ items }) => items.map((item) => [`${item.path.slice(1)}/index.md`, item.markdown])),
  ])
}
