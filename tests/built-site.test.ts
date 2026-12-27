// Checks the built site, so run `bun run build` first.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { test } from 'node:test'

const origin = 'https://luqueee.dev'
const dist = new URL('../dist/', import.meta.url).pathname
assert.ok(existsSync(`${dist}llms.txt`), 'Run `bun run build` before these tests')

const read = (file: string) => readFileSync(dist + file, 'utf8')
const files = readdirSync(dist, { recursive: true }) as string[]
const pages = files.filter((file) => file === 'index.html' || file.endsWith('/index.html'))
  .map((file) => ({ file, url: `${origin}/${file.slice(0, -'index.html'.length)}`, html: read(file) }))
const markdown = files.filter((file) => file.endsWith('.md') || /llms.*\.txt$/.test(file))
const unescape = (value: string) => value.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')

/** A link to this site must name a built file in its canonical form. */
function assertResolves(href: string, from: string) {
  const url = new URL(href, from)
  if (url.origin !== origin) return
  const path = url.pathname.slice(1)
  const file = path === '' || path.endsWith('/') ? `${path}index.html` : path
  assert.ok(existsSync(dist + file) && statSync(dist + file).isFile(), `${from}: ${href} does not resolve`)
}

test('every page has one h1, its own title, description and canonical, and valid JSON-LD', () => {
  const seen = new Set<string>()
  for (const { file, url, html } of pages) {
    assert.equal(html.match(/<h1[\s>]/g)?.length, 1, `${file}: h1 count`)
    for (const [name, pattern] of [['title', /<title>([^<]+)<\/title>/], ['description', /<meta name="description" content="([^"]+)"/]] as const) {
      const value = pattern.exec(html)?.[1]
      assert.ok(value, `${file}: no ${name}`)
      assert.ok(!seen.has(`${name} ${value}`), `${file}: duplicate ${name} "${value}"`)
      seen.add(`${name} ${value}`)
    }
    assert.equal(/<link rel="canonical" href="([^"]+)"/.exec(html)?.[1], url, `${file}: canonical`)
    const data = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1]
    assert.ok(Array.isArray(JSON.parse(data!)), `${file}: JSON-LD`)
  }
})

test('every internal link, image and alternate in the HTML resolves without a redirect', () => {
  for (const { url, html } of [...pages, { url: `${origin}/404.html`, html: read('404.html') }]) {
    for (const [, href] of html.matchAll(/<(?:a|link|img|script)\b[^>]*?\s(?:href|src)="([^"]*)"/g)) {
      // Served by Vercel Analytics, not by the build.
      if (!href.startsWith('/_vercel/')) assertResolves(unescape(href), url)
    }
  }
})

test('the sitemap lists exactly the indexable pages', () => {
  const listed = Array.from(read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1])
  assert.deepEqual(listed.sort(), pages.map(({ url }) => url).sort())
  assert.match(read('404.html'), /<meta name="robots" content="noindex"/)
})

test('every article has a Markdown copy listed in llms.txt', () => {
  const index = read('llms.txt')
  for (const { file, url, html } of pages) {
    const alternate = /<link rel="alternate" type="text\/markdown" href="([^"]+)"/.exec(html)?.[1]
    if (['index.html', 'blog/index.html', 'projects/index.html'].includes(file)) continue
    assert.equal(alternate, `${url}index.md`, `${file}: Markdown alternate`)
    assert.ok(index.includes(`](${alternate})`), `llms.txt misses ${alternate}`)
  }
})

test('links in llms.txt and Markdown copies are absolute and resolve', () => {
  for (const file of markdown) {
    const prose = read(file).replace(/^ {0,3}(`{3,}|~{3,})[\s\S]*?^ {0,3}\1/gm, '').replace(/`[^`\n]*`/g, '')
    for (const [, href] of prose.matchAll(/(?:\]\(|^ {0,3}\[[^\]\n]+\]:[ \t]*)<?([^\s)>]+)/gm)) {
      assert.match(href, /^(https?:|mailto:)/, `${file}: relative link ${href}`)
      assertResolves(href, origin)
    }
  }
})

test('the feed lists every post', () => {
  const feed = read('rss.xml')
  for (const { file, url } of pages) {
    if (file.startsWith('blog/') && file !== 'blog/index.html') assert.ok(feed.includes(`<link>${url}</link>`), `rss.xml misses ${url}`)
  }
})
