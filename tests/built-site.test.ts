// Checks the built site, so run `bun run build` first.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { test } from 'node:test'

const origin = 'https://luqueee.dev'
const release = JSON.parse(readFileSync(new URL('../src/data/tinfra-release.json', import.meta.url), 'utf8'))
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

test('every fragment link names an id on its target page', () => {
  for (const { url, html } of pages) {
    for (const [, href] of html.matchAll(/<a\b[^>]*?\shref="([^"]*#[^"]+)"/g)) {
      const target = new URL(unescape(href), url)
      if (target.origin !== origin) continue
      const file = `${target.pathname.slice(1)}${target.pathname.endsWith('/') ? 'index.html' : ''}`
      assert.ok(read(file).includes(`id="${decodeURIComponent(target.hash.slice(1))}"`), `${url}: ${href} has no anchor`)
    }
  }
})

test('every page is linked from another page', () => {
  const linked = new Set<string>()
  for (const { url, html } of pages) {
    for (const [, href] of html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)) {
      const target = new URL(unescape(href), url)
      const clean = `${target.origin}${target.pathname}`
      if (clean !== url) linked.add(clean)
    }
  }
  assert.deepEqual(pages.map(({ url }) => url).filter((url) => !linked.has(url)), [])
})

test('every image has an alt attribute and every JSON-LD item a type', () => {
  for (const { file, html } of pages) {
    for (const [image] of html.matchAll(/<img\b[^>]*>/g)) assert.match(image, /\salt="/, `${file}: ${image}`)
    const data = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)![1])
    for (const item of data) assert.ok(item['@context'] && item['@type'], `${file}: JSON-LD item without context or type`)
  }
})

test('every library has an llms.txt that lists all of its pages', () => {
  const root = read('llms.txt')
  for (const { url, file } of pages) {
    const library = /^docs\/([^/]+)\//.exec(file)?.[1]
    if (!library) continue
    assert.ok(root.includes(`](${origin}/docs/${library}/llms.txt)`), `llms.txt misses the ${library} index`)
    assert.ok(read(`docs/${library}/llms.txt`).includes(`](${url}index.md)`), `docs/${library}/llms.txt misses ${url}`)
    assert.ok(read(`docs/${library}/llms-full.txt`).includes(`Source: ${url}`), `docs/${library}/llms-full.txt misses ${url}`)
  }
})

test('demos are expanded and public installation commands do not pin Tinfra', () => {
  for (const file of [...markdown, ...pages.map(({ file }) => file)]) {
    const text = read(file)
    assert.doesNotMatch(text, /\[tinfra-demo:|\{\{tinfra/, `${file}: marker or placeholder left in output`)
    assert.doesNotMatch(text, /\b(?:npm|pnpm|bun|yarn) (?:install|i|add)\b[^\n]*?\s['"]?(?:@tinfra\/[\w-]+|tinfra)@/, `${file}: pinned Tinfra package`)
  }
})

test('five demos are complete in both the static HTML and the Markdown copy', () => {
  const demos = new URL('../content/demos/', import.meta.url)
  // tests/nestlet-docs.test.ts checks the nestlet-* demos.
  const ids = readdirSync(demos).filter((id) => !id.startsWith('nestlet-') && existsSync(new URL(`${id}/demo.json`, demos)))
  assert.equal(ids.length, 5)
  const titles = new Set<string>()
  for (const id of ids) {
    const demo = JSON.parse(readFileSync(new URL(`${id}/demo.json`, demos), 'utf8').replaceAll('{{tinfraVersion}}', release.version))
    titles.add(demo.title)
    const page = pages.find(({ html }) => html.includes(`id="demo-${id}"`))
    assert.ok(page, `${id}: no page shows the demo`)
    const html = unescape(page.html.replace(/<[^>]*>/g, '').replaceAll('&#x27;', "'"))
    const copy = read(page.file.replace(/html$/, 'md'))
    const source = new RegExp(`https://github\\.com/Luqueee/tinfra/(?:tree|blob)/${release.ref}/${demo.path}(?=["')])`)
    assert.ok(demo.assertions.length && demo.commands.length, `${id}: no assertions or commands`)
    for (const [form, text, raw] of [['HTML', html, page.html], ['Markdown', copy, copy]]) {
      const plain = (value: string) => form === 'HTML' ? value.replaceAll('`', '') : value
      for (const expected of [demo.title, 'This is a walkthrough', ...demo.assertions.map(plain), ...demo.commands]) {
        assert.ok(text.includes(expected), `${id}: ${form} misses "${expected}"`)
      }
      assert.match(raw, source, `${id}: ${form} misses the example source`)
    }
  }
  assert.equal(titles.size, ids.length, 'demo titles repeat')
})

test('Tinfra has one software identity with the released version', () => {
  const data = (file: string) => JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(read(file))![1])
  const id = `${origin}/projects/tinfra/#code`
  const software = data('projects/tinfra/index.html').find((item: { '@id'?: string }) => item['@id'] === id)
  assert.equal(software?.['@type'], 'SoftwareSourceCode')
  assert.equal(software.version, release.version)
  assertResolves(id, origin)
  for (const { file } of pages.filter(({ file }) => file.startsWith('docs/tinfra/'))) {
    const article = data(file).find((item: { '@type': string }) => item['@type'] === 'TechArticle')
    assert.equal(article.about?.['@id'], id, `${file}: software @id`)
    if (article.about.version) assert.equal(article.about.version, release.version, `${file}: software version`)
  }
})

test('the feed lists every post', () => {
  const feed = read('rss.xml')
  for (const { file, url } of pages) {
    if (file.startsWith('blog/') && file !== 'blog/index.html') assert.ok(feed.includes(`<link>${url}</link>`), `rss.xml misses ${url}`)
  }
})
