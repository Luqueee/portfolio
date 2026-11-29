import { projects, type Project } from '../data/projects'

export const siteUrl = 'https://luqueee.dev'
export const socialImage = `${siteUrl}/og.png`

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
    { title: `${project.name} — Projects — luqueee`, description: project.articleDescription },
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

export function pageUrl(path: PagePath) {
  return `${siteUrl}${path === '/' ? '/' : `${path}/`}`
}

export function structuredData(path: PagePath, posts: readonly BlogPost[] = []) {
  const page = pageMetadata(path, posts)
  const project = projects.find((item) => item.path === path)
  const post = posts.find((item) => path === `/blog/${item.slug}`)
  if (path === '/') {
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: 'luqueee',
        url: siteUrl,
        sameAs: ['https://github.com/luqueee', 'https://www.instagram.com/adria.cabreraa'],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'luqueee',
        url: siteUrl,
        inLanguage: 'en',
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

  if (path === '/experience/kenabot') return [{
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: page.title,
    description: page.description,
    url: pageUrl(path),
    author: { '@type': 'Person', name: 'luqueee', url: siteUrl },
  }]

  if (path === '/blog') return [{
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: pages[path].title,
    url: pageUrl(path),
  }]

  if (post) return [{
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    inLanguage: 'en',
    url: pageUrl(path),
    author: { '@type': 'Person', name: 'luqueee', url: siteUrl },
  }]

  return [{
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: page.title,
    description: page.description,
    url: pageUrl(path),
    author: { '@type': 'Person', name: 'luqueee', url: siteUrl },
    about: {
      '@type': 'SoftwareApplication',
      name: project!.name,
      url: project!.website,
      codeRepository: project!.repository,
    },
  }]
}

function escapeAttribute(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export function metadataMarkup(path: PagePath, posts: readonly BlogPost[] = []) {
  const { title, description } = pageMetadata(path, posts)
  const tags = [
    `<title>${escapeAttribute(title)}</title>`,
    `<meta name="description" content="${escapeAttribute(description)}" />`,
    `<link rel="canonical" href="${pageUrl(path)}" />`,
    '<meta name="robots" content="index, follow" />',
    `<meta property="og:type" content="${path.startsWith('/projects/') || path.startsWith('/experience/') || path.startsWith('/blog/') ? 'article' : 'website'}" />`,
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
  ]
  return `<!-- SEO_START -->\n    ${tags.join('\n    ')}\n    <!-- SEO_END -->`
}
