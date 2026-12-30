import kenabot from '../../content/experience/kenabot.md?raw'
import { articles } from '../data/articles'
import { projects } from '../data/projects'
import { nestletIntro } from '../data/nestlet-intro'
import { tinfraDiagramSources, type TinfraDiagramKind } from '../data/tinfra-diagram-sources'
import { feedTitle, pages, siteUrl } from '../lib/seo'
import { canonicalPath, markdownUrl, pageUrl, posts, type PagePath } from './seo'

type Publication = { path: PagePath; title: string; description: string; markdown: string }

// Code is matched first and kept as written, so links inside samples are not rewritten.
const codeOrLink = /(^ {0,3}(`{3,}|~{3,})[\s\S]*?^ {0,3}\2|`[^`\n]*`)|(\]\(<?|^ {0,3}\[[^\]\n]+\]:[ \t]*<?)([^\s)>]+)/gm

function absolute(markdown: string, path: PagePath) {
  return markdown
    // Code tabs become a labelled run of plain fences.
    .replace(/^(`{3,}\w+.*?) tab="([^"]*)"$/gm, (_, fence, tab) => `**${tab}**\n\n${fence}`)
    .replace(codeOrLink, (match, code, _fence, opening, href: string) => {
      if (code) return match
      return `${opening}${new URL(canonicalPath(href), pageUrl(path))}`
    })
    .replace(/^\[tinfra-diagram:([a-z-]+)\]$/gm, (_, kind: TinfraDiagramKind) => {
      const steps = tinfraDiagramSources[kind].map(({ label }) => label)
      return `*[Diagram: ${steps.join(' · ')}](${pageUrl(path)})*`
    })
    // Diagrams are drawn by the site; the copy points to where they can be seen.
    .replace(/^\[[a-z]+-diagram:[a-z-]+\]$/gm, `*[Diagram on the web page](${pageUrl(path)})*`)
}

function publication(path: PagePath, title: string, description: string, content: string, details: string[] = []): Publication {
  const header = [`# ${title}`, `> ${description}`, [`Source: ${pageUrl(path)}`, ...details].join('  \n')]
  return { path, title, description, markdown: `${[...header, absolute(content.trim(), path)].join('\n\n')}\n` }
}

const sections = [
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

function llmsIndex() {
  return [
    '# luqueee',
    '> Personal site of Adrià Cabrera (luqueee), a developer: project write-ups and a blog. Each page link below is a Markdown copy of that page.',
    ...sections.filter(({ items }) => items.length).map(({ name, items }) => `## ${name}\n\n${items.map(link).join('\n')}`),
    ['## Optional\n', `- [Full text](${siteUrl}/llms-full.txt): every page above in one file`,
      '- [Tinfra docs, index](https://tinfra.dev/tinfra/llms.txt): the Tinfra documentation, on its own site',
      '- [Nestlet docs, index](https://tinfra.dev/nestlet/llms.txt): the Nestlet documentation, on the Tinfra site'].join('\n'),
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
    ...sections.flatMap(({ items }) => items.map((item) => [`${item.path.slice(1)}/index.md`, item.markdown])),
  ])
}
