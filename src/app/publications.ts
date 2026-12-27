import kenabot from '../../content/experience/kenabot.md?raw'
import { demos } from 'virtual:demos'
import { articles } from '../data/articles'
import { demoMarkdown, demoMarker } from '../lib/demos'
import { withRelease } from '../lib/release'
import { docsLibraries, type DocsLibrary } from '../data/docs'
import { projects } from '../data/projects'
import { tinfraDiagramSources, type TinfraDiagramKind } from '../data/tinfra-diagram-sources'
import { feedTitle, pages, siteUrl } from '../lib/seo'
import { canonicalPath, docsPages, markdownUrl, pageUrl, posts, type PagePath } from './seo'

type Publication = { path: PagePath; title: string; description: string; markdown: string; group?: string }

// Hand-written introduction of a library's llms.txt: content/llms/<library>.md.
const preambles = import.meta.glob<string>('../../content/llms/*.md', { query: '?raw', import: 'default', eager: true })

// Code is matched first and kept as written, so links inside samples are not rewritten.
const codeOrLink = /(^ {0,3}(`{3,}|~{3,})[\s\S]*?^ {0,3}\2|`[^`\n]*`)|(\]\(<?|^ {0,3}\[[^\]\n]+\]:[ \t]*<?)([^\s)>]+)/gm

function absolute(markdown: string, path: PagePath) {
  return markdown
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
    .replace(new RegExp(demoMarker, 'gm'), (_, id: string) => {
      if (!demos[id]) throw new Error(`${path}: unknown demo "${id}"`)
      return demoMarkdown(demos[id])
    })
}

function publication(path: PagePath, title: string, description: string, content: string, details: string[] = []): Publication {
  const header = [`# ${title}`, `> ${description}`, [`Source: ${pageUrl(path)}`, ...details].join('  \n')]
  return { path, title, description, markdown: `${[...header, absolute(content.trim(), path)].join('\n\n')}\n` }
}

const docs = (Object.keys(docsLibraries) as DocsLibrary[]).map((library) => ({
  library,
  name: `${docsLibraries[library].name} docs`,
  items: docsPages.filter((page) => page.library === library)
    .map((page) => ({ ...publication(page.path, page.title, page.description, page.content, [`Library: ${docsLibraries[library].name}`]), group: page.group })),
})).filter(({ items }) => items.length)

const sections = [
  ...docs,
  {
    name: 'Projects',
    items: projects.map((project) => publication(project.path, project.name, project.articleDescription, articles[project.slug],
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

function libraryIndex({ library, name, items }: (typeof docs)[number]) {
  const preamble = preambles[`../../content/llms/${library}.md`]
  const groups = [...new Set(items.map((item) => item.group))]
  return [
    preamble ? absolute(withRelease(preamble.trim()), `/docs/${library}`) : `# ${docsLibraries[library].name}\n\n> Documentation of ${docsLibraries[library].name}. Each link is a Markdown copy of a page.`,
    ...groups.map((group) => `## ${group}\n\n${items.filter((item) => item.group === group).map(link).join('\n')}`),
    `## Optional\n\n- [Full text](${siteUrl}/docs/${library}/llms-full.txt): all ${name} in one file\n- [Source repository](${docsLibraries[library].repository}): code, examples and issues`,
  ].join('\n\n') + '\n'
}

function llmsIndex() {
  return [
    '# luqueee',
    '> Personal site of Adrià Cabrera (luqueee), a developer: documentation for Tinfra and Nestlet, project write-ups and a blog. Each page link below is a Markdown copy of that page.',
    ...sections.filter(({ items }) => items.length).map(({ name, items }) => `## ${name}\n\n${items.map(link).join('\n')}`),
    ['## Optional\n', `- [Full text](${siteUrl}/llms-full.txt): every page above in one file`,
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
    ]),
    ...sections.flatMap(({ items }) => items.map((item) => [`${item.path.slice(1)}/index.md`, item.markdown])),
  ])
}
