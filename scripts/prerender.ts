import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
try {
  const { pageRoutes } = await vite.ssrLoadModule('/src/app/routes.tsx')
  const { getMetadataMarkup, pageUrl } = await vite.ssrLoadModule('/src/app/seo.ts')
  const { SiteLayout } = await vite.ssrLoadModule('/src/app/site-layout.tsx')
  const template = await readFile('dist/index.html', 'utf8')
  for (const { path, element } of pageRoutes) {
    const destination = path === '/' ? 'dist/index.html' : `dist${path}/index.html`
    const body = renderToString(createElement(StaticRouter, { location: path }, createElement(SiteLayout, null, element)))
    const html = template
      .replace(/<!-- SEO_START -->[\s\S]*?<!-- SEO_END -->/, getMetadataMarkup(path))
      .replace('<div id="root"></div>', `<div id="root">${body}</div>`)
    if (html === template || !html.includes(`<div id="root">${body}</div>`)) throw new Error(`Prerender failed for ${path}`)
    await mkdir(destination.slice(0, destination.lastIndexOf('/')), { recursive: true })
    await writeFile(destination, html)
    console.log(`Prerendered ${path} → ${destination}`)
  }
  const urls = pageRoutes.map(({ path }: { path: string }) => `  <url><loc>${pageUrl(path)}</loc></url>`).join('\n')
  await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
} finally {
  await vite.close()
}
