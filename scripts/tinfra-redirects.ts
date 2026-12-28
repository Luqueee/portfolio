// Cloudflare Bulk Redirects CSV. Never upload as part of the build.
import assert from 'node:assert/strict'
import { existsSync, globSync } from 'node:fs'

function redirect(from: string, to: string) {
  // Relative destinations are pages of this build; absolute ones are on tinfra.dev.
  if (to.startsWith('/')) {
    assert(existsSync(`dist${to}${to.endsWith('/') ? 'index.html' : ''}`), `Missing destination: ${to}`)
    to = `https://luqueee.dev${to}`
  }
  console.log(`tinfra.luqueee.dev${from},${to},301,TRUE`)
}
redirect('/', '/projects/tinfra/')
redirect('/index.md', '/projects/tinfra/index.md')
redirect('/robots.txt', '/robots.txt')
redirect('/sitemap.xml', '/sitemap.xml')
redirect('/sitemap-index.xml', '/sitemap.xml')
for (const name of ['llms.txt', 'llms-full.txt']) {
  redirect(`/${name}`, `https://tinfra.dev/tinfra/${name}`)
  redirect(`/docs/${name}`, `https://tinfra.dev/tinfra/${name}`)
}
const pages = globSync('**/*.md', { cwd: 'content/docs/tinfra' }).sort()
assert(pages.includes('index.md'))
for (const page of pages) {
  const slug = page === 'index.md' ? '' : `${page.slice(0, -'.md'.length)}/`
  const target = `https://tinfra.dev/${slug}`
  const source = `/docs/${slug}`
  redirect(source, target)
  redirect(source.slice(0, -1), target)
  redirect(`${source}index.html`, target)
  redirect(`${source}index.md`, `${target}index.md`)
}
