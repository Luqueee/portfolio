// Cloudflare Bulk Redirects CSV. Never upload as part of the build.
import assert from 'node:assert/strict'
import { existsSync, globSync } from 'node:fs'

function redirect(from: string, to: string) {
  assert(existsSync(`dist${to}${to.endsWith('/') ? 'index.html' : ''}`), `Missing destination: ${to}`)
  console.log(`tinfra.luqueee.dev${from},https://luqueee.dev${to},301,TRUE`)
}
redirect('/', '/projects/tinfra/')
redirect('/index.md', '/projects/tinfra/index.md')
redirect('/robots.txt', '/robots.txt')
redirect('/sitemap.xml', '/sitemap.xml')
redirect('/sitemap-index.xml', '/sitemap.xml')
for (const name of ['llms.txt', 'llms-full.txt']) {
  redirect(`/${name}`, `/docs/tinfra/${name}`)
  redirect(`/docs/${name}`, `/docs/tinfra/${name}`)
}
const pages = globSync('**/index.html', { cwd: 'dist/docs/tinfra' }).sort()
assert(pages.includes('index.html'))
for (const page of pages) {
  const slug = page.slice(0, -'index.html'.length)
  const target = `/docs/tinfra/${slug}`
  const source = `/docs/${slug}`
  redirect(source, target)
  redirect(source.slice(0, -1), target)
  redirect(`${source}index.html`, target)
  redirect(`${source}index.md`, `${target}index.md`)
}
