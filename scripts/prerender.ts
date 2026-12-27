import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { createElement, type ReactElement } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import { createServer } from 'vite'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
try {
  const { pageRoutes } = await vite.ssrLoadModule('/src/app/routes.tsx')
  const { canonicalPath, getMetadataMarkup, notFoundMarkup } = await vite.ssrLoadModule('/src/app/seo.ts')
  const { publicationFiles } = await vite.ssrLoadModule('/src/app/publications.ts')
  const { SiteLayout } = await vite.ssrLoadModule('/src/app/site-layout.tsx')
  const { NotFound } = await vite.ssrLoadModule('/src/pages/not-found.tsx')
  const template = await readFile('dist/index.html', 'utf8')
  const write = async (file: string, content: string) => {
    await mkdir(dirname(`dist/${file}`), { recursive: true })
    await writeFile(`dist/${file}`, content)
  }
  const render = async (file: string, location: string, head: string, element: ReactElement) => {
    const body = renderToString(createElement(StaticRouter, { location }, createElement(SiteLayout, null, element)))
    const html = template
      .replace(/<!-- SEO_START -->[\s\S]*?<!-- SEO_END -->/, () => head)
      .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
    if (html === template || !html.includes(`<div id="root">${body}</div>`)) throw new Error(`Prerender failed for ${location}`)
    await write(file, html)
    console.log(`Prerendered ${location} → dist/${file}`)
  }
  for (const { path, element } of pageRoutes) {
    await render(`${canonicalPath(path).slice(1)}index.html`, canonicalPath(path), getMetadataMarkup(path), element)
  }
  // Vercel serves 404.html, with status 404, for any URL without a file.
  await render('404.html', '/404/', notFoundMarkup(), createElement(NotFound))
  const files = publicationFiles(pageRoutes.map(({ path }: { path: string }) => path))
  for (const [file, content] of Object.entries(files)) await write(file, content as string)
} finally {
  await vite.close()
}
