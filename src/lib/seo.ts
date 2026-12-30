import { projects, type Project } from '../data/projects'
import { projectSoftware } from '../data/software'

export const siteUrl = 'https://luqueee.dev'
export const socialImage = `${siteUrl}/og.png`

const author = { '@type': 'Person', '@id': `${siteUrl}/#person`, name: 'luqueee', url: `${siteUrl}/` }
export const feedTitle = 'luqueee — Blog'

export type PagePath = '/' | '/projects' | '/blog' | `/blog/${string}` | '/experience/kenabot' | Project['path']
export type BlogPost = { slug: string; title: string; description: string; date: string }
export type PageMetadata = { title: string; description: string }

export const pages = {
  '/': {
    title: 'luqueee — Developer',
    description: 'I make things I wish already existed. Explore Mole, Kivgraph, my Qwen on A10 research, and the tools I use to build software.',
  },
  '/projects': {
    title: 'Projects — luqueee',
    description: 'Explore Mole, Kivgraph, and my research on serving Qwen3.8-27B on a single NVIDIA A10 with llamAmpere.',
  },
  '/blog': {
    title: 'Blog — luqueee',
    description: 'Notes on building software, developer tools, and the details that make them work.',
  },
  '/experience/kenabot': {
    title: 'Kenabot — Experience — luqueee',
    description: 'My work as part of the Kenabot team, on a multipurpose Discord bot in 300,000+ servers: frontend, backend and infrastructure.',
  },
  ...Object.fromEntries(projects.map((project) => [
    project.path,
    { title: 'seoTitle' in project ? project.seoTitle : `${project.name} — Projects — luqueee`, description: project.articleDescription },
  ])),
} as Record<string, PageMetadata>

export function pageMetadata(path: PagePath, posts: readonly BlogPost[] = []): PageMetadata {
  const post = posts.find((item) => path === `/blog/${item.slug}`)
  return post
    ? { title: `${post.title} — Blog — luqueee`, description: post.description }
    : pages[path]
}

export function isPagePath(path: string, posts: readonly BlogPost[] = []): path is PagePath {
  return Object.hasOwn(pages, path) || posts.some((post) => path === `/blog/${post.slug}`)
}

/** The one form every internal URL takes: a trailing slash, except on files. */
export function canonicalPath(href: string) {
  if (!href.startsWith('/') || href.startsWith('//')) return href
  const [, path, suffix] = /^([^?#]*)(.*)$/.exec(href)!
  return path.endsWith('/') || /\.[a-z0-9]+$/i.test(path) ? href : `${path}/${suffix}`
}

export function pageUrl(path: PagePath) {
  return `${siteUrl}${canonicalPath(path)}`
}

/** Articles have a Markdown copy next to their HTML; index pages do not. */
export function markdownUrl(path: PagePath) {
  return path === '/' || path === '/projects' || path === '/blog' ? undefined : `${pageUrl(path)}index.md`
}

function breadcrumbs(...items: [string, PagePath][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, item: pageUrl(path) })),
  }
}

export function pageType(path: PagePath) {
  return ['/projects/', '/experience/', '/blog/'].some((prefix) => path.startsWith(prefix)) ? 'article' : 'website'
}

export function structuredData(path: PagePath, posts: readonly BlogPost[] = []) {
  const page = pageMetadata(path, posts)
  const project = projects.find((item) => item.path === path)
  const post = posts.find((item) => path === `/blog/${item.slug}`)
  if (path === '/') {
    return [
      {
        '@context': 'https://schema.org',
        ...author,
        alternateName: 'Adrià Cabrera',
        sameAs: ['https://github.com/luqueee', 'https://www.instagram.com/adria.cabreraa'],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        name: 'luqueee',
        url: pageUrl('/'),
        inLanguage: 'en',
        publisher: { '@id': author['@id'] },
      },
    ]
  }

  if (path === '/projects') return [{
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: pages['/projects'].title,
    url: pageUrl('/projects'),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: projects.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        url: pageUrl(item.path),
      })),
    },
  }]

  const article = {
    '@context': 'https://schema.org',
    '@id': `${pageUrl(path)}#article`,
    headline: post?.title ?? page.title,
    description: page.description,
    inLanguage: 'en',
    url: pageUrl(path),
    mainEntityOfPage: pageUrl(path),
    image: socialImage,
    author,
  }

  if (path === '/experience/kenabot') return [{ ...article, '@type': 'Article' }]

  if (path === '/blog') return [{
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: pages[path].title,
    url: pageUrl(path),
  }]

  if (post) return [
    { ...article, '@type': 'BlogPosting', datePublished: post.date },
    breadcrumbs(['Home', '/'], ['Blog', '/blog'], [post.title, path]),
  ]

  return [
    {
      '@context': 'https://schema.org',
      ...(Object.hasOwn(projectSoftware, project!.slug) ? projectSoftware[project!.slug as keyof typeof projectSoftware] : {
        '@type': 'SoftwareSourceCode',
        '@id': `${pageUrl(path)}#code`,
        name: project!.name,
        description: page.description,
        url: pageUrl(path),
        codeRepository: project!.repository,
      }),
      author,
    },
    breadcrumbs(['Home', '/'], ['Projects', '/projects'], [project!.name, path]),
  ]
}

function escapeAttribute(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function markup(tags: string[]) {
  return `<!-- SEO_START -->\n    ${tags.join('\n    ')}\n    <!-- SEO_END -->`
}

const feedLink = `<link rel="alternate" type="application/rss+xml" title="${feedTitle}" href="${siteUrl}/rss.xml" />`

export function notFoundMarkup() {
  return markup([
    '<title>Page not found — luqueee</title>',
    '<meta name="description" content="This page does not exist." />',
    '<meta name="robots" content="noindex" />',
    feedLink,
  ])
}

export function metadataMarkup(path: PagePath, posts: readonly BlogPost[] = []) {
  const { title, description } = pageMetadata(path, posts)
  const markdown = markdownUrl(path)
  const post = posts.find((item) => path === `/blog/${item.slug}`)
  return markup([
    `<title>${escapeAttribute(title)}</title>`,
    `<meta name="description" content="${escapeAttribute(description)}" />`,
    `<link rel="canonical" href="${pageUrl(path)}" />`,
    '<meta name="robots" content="index, follow" />',
    `<meta property="og:type" content="${pageType(path)}" />`,
    '<meta property="og:site_name" content="luqueee" />',
    '<meta property="og:locale" content="en_US" />',
    `<meta property="og:title" content="${escapeAttribute(title)}" />`,
    `<meta property="og:description" content="${escapeAttribute(description)}" />`,
    `<meta property="og:url" content="${pageUrl(path)}" />`,
    `<meta property="og:image" content="${socialImage}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:alt" content="luqueee — I make things I wish already existed." />',
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${escapeAttribute(title)}" />`,
    `<meta name="twitter:description" content="${escapeAttribute(description)}" />`,
    `<meta name="twitter:image" content="${socialImage}" />`,
    `<script type="application/ld+json">${JSON.stringify(structuredData(path, posts)).replaceAll('<', '\\u003c')}</script>`,
    feedLink,
    ...(markdown ? [`<link rel="alternate" type="text/markdown" href="${markdown}" />`] : []),
    ...(post ? [`<meta property="article:published_time" content="${post.date}" />`] : []),
  ])
}
