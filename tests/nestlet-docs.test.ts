// Checks the Nestlet docs in the built site, so run `bun run build` first.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const origin = 'https://luqueee.dev'
const path = (relative: string) => new URL(`../${relative}`, import.meta.url).pathname
const read = (relative: string) => readFileSync(path(relative), 'utf8')
const list = (relative: string) => readdirSync(path(relative), { recursive: true }) as string[]

const examples = 'content/examples/nestlet'
const pages = list('content/docs/nestlet').filter((file) => file.endsWith('.md')).map((file) => {
  const source = read(`content/docs/nestlet/${file}`)
  const slug = file.slice(0, -'.md'.length).replace(/^index$/, '')
  const route = `docs/nestlet/${slug && `${slug}/`}`
  const languages = /^languages: \[(.*)\]$/m.exec(source)?.[1]!.split(/,\s*/)
  return { file, source, route, url: `${origin}/${route}`, languages }
})
const outputs = [
  ...list('dist/docs/nestlet').filter((file) => /\.(html|md|txt)$/.test(file)).map((file) => `dist/docs/nestlet/${file}`),
  'dist/projects/nestlet/index.html', 'dist/projects/nestlet/index.md',
]
const htmlText = (html: string) => html.replace(/<[^>]*>/g, '')
  .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
  .replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')

test('Nestlet outputs keep no marker, placeholder or fence attribute', () => {
  for (const file of outputs) {
    const text = read(file)
    assert.doesNotMatch(text, /\[nestlet-demo:|\{\{nestlet/, `${file}: marker or placeholder left`)
    if (!file.endsWith('.html')) assert.doesNotMatch(text, /^\s*`{3,}[^\n`]* (?:tab|src|lines)="/m, `${file}: fence attribute left`)
  }
})

test('included examples are in the HTML and in the Markdown copy', () => {
  for (const { file, source, route } of pages) {
    const html = htmlText(read(`dist/${route}index.html`))
    const markdown = read(`dist/${route}index.md`)
    for (const [, include, from, to] of source.matchAll(/^\s*`{3,}[^\n]*? src="nestlet\/([^"]+)"(?:[^\n]*? lines="(\d+)(?:-(\d+))?")?/gm)) {
      const all = read(`${examples}/${include}`).trimEnd().split('\n')
      const shown = from ? all.slice(Number(from) - 1, Number(to ?? from)) : all
      for (const line of shown.map((value) => value.trim()).filter(Boolean)) {
        assert.ok(markdown.includes(line), `${file}: Markdown misses "${line}" from ${include}`)
        assert.ok(html.includes(line), `${file}: HTML misses "${line}" from ${include}`)
      }
    }
  }
})

test('every tab variant is in the HTML and labelled in the Markdown copy', () => {
  for (const { file, source, route } of pages) {
    const html = read(`dist/${route}index.html`)
    const markdown = read(`dist/${route}index.md`)
    const tabs = [...source.matchAll(/^\s*`{3,}[^\n]*? tab="([^"]+)"/gm)].map((match) => match[1]!)
    for (const tab of new Set(tabs)) {
      assert.ok(markdown.includes(`**${tab}**`), `${file}: Markdown has no ${tab} label`)
      assert.match(html, new RegExp(`<span>${tab}(?: · [^<]*)?</span>`), `${file}: HTML has no ${tab} block`)
    }
  }
})

test('each language has its own index of the pages that apply to it', () => {
  const library = read('dist/docs/nestlet/llms.txt')
  for (const language of ['typescript', 'python', 'go']) {
    const index = read(`dist/docs/nestlet/${language}/llms.txt`)
    const full = read(`dist/docs/nestlet/${language}/llms-full.txt`)
    assert.ok(library.includes(`](${origin}/docs/nestlet/${language}/llms.txt)`), `library index misses ${language}`)
    for (const { url, languages } of pages) {
      const applies = !languages || languages.includes(language)
      assert.equal(index.includes(`](${url}index.md)`), applies, `${language}/llms.txt: ${url}`)
      assert.equal(new RegExp(`^Source: ${url.replaceAll('.', '\\.')}\\s*$`, 'm').test(full), applies, `${language}/llms-full.txt: ${url}`)
    }
  }
})

// The changelog and the generated API references name versions; guides must not go stale.
test('guides do not pin a Nestlet version', () => {
  const generated = /(?:^|\/)(?:changelog|(?:typescript|python|go)-api)\.md$/
  const guides = [
    ...pages.filter(({ file }) => !generated.test(file)).map(({ file }) => `content/docs/nestlet/${file}`),
    'content/llms/nestlet.md',
    ...readdirSync(path('content/demos')).filter((id) => id.startsWith('nestlet-')).map((id) => `content/demos/${id}/demo.json`),
  ]
  for (const file of guides) {
    assert.doesNotMatch(read(file), /\bnestlet(?:@|==)\d|nestlet\/sdks\/go(?:\/src)?@v\d|\{\{nestlet/, `${file}: pinned Nestlet version`)
  }
})

test('the Nestlet identity is shared and claims no license', () => {
  const id = `${origin}/projects/nestlet/#code`
  let described = 0
  const visit = (value: unknown) => {
    if (!value || typeof value !== 'object') return
    const item = value as Record<string, unknown>
    if (item['@id'] === id) {
      described++
      assert.ok(!('license' in item), 'Nestlet has no license file')
    }
    Object.values(item).forEach(visit)
  }
  for (const route of [...pages.map((page) => page.route), 'projects/nestlet/']) {
    const before = described
    const data = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(read(`dist/${route}index.html`))![1]!
    visit(JSON.parse(data))
    assert.ok(described > before, `${route}: JSON-LD does not name ${id}`)
  }
})

test('the compatibility page exists and is linked from the project page', () => {
  assert.ok(existsSync(path('dist/docs/nestlet/compatibility/index.html')))
  assert.match(read('dist/projects/nestlet/index.html'), /href="\/docs\/nestlet\/compatibility\/"/)
})

test('every example declares what it is and names files that exist', () => {
  for (const id of readdirSync(path(examples))) {
    const manifest = JSON.parse(read(`${examples}/${id}/example.json`)) as {
      title: string; class: string; requires: string[]; minSdk: string
      verified: Record<string, { level: string }>; output?: Record<string, string>
    }
    assert.ok(manifest.title && Array.isArray(manifest.requires) && /^\d+\.\d+\.\d+$/.test(manifest.minSdk), `${id}: incomplete`)
    assert.ok(['executable', 'snippet', 'pseudocode', 'experimental'].includes(manifest.class), `${id}: class ${manifest.class}`)
    for (const [file, { level }] of Object.entries(manifest.verified)) {
      assert.ok(existsSync(path(`${examples}/${id}/${file}`)), `${id}: verified names missing ${file}`)
      assert.ok(['ran', 'compiled', 'none'].includes(level), `${id}: level ${level}`)
    }
    for (const [file, output] of Object.entries(manifest.output ?? {})) {
      assert.ok(existsSync(path(`${examples}/${id}/${file}`)), `${id}: output names missing ${file}`)
      assert.ok(existsSync(path(`${examples}/${id}/${output}`)), `${id}: missing ${output}`)
    }
  }
})
