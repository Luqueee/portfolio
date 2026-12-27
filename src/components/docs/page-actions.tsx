import { useState } from 'react'
import { docsLibraries } from '../../data/docs'
import { trackEvent } from '../../lib/analytics'
import { canonicalPath } from '../../lib/seo'
import type { DocsPage } from '../../types/docs-page'
import { ExternalLink } from '../shared/external-link'

export function PageActions({ page }: { page: DocsPage }) {
  const [status, setStatus] = useState('Copy as Markdown')
  const markdown = `${canonicalPath(page.path)}index.md`
  const slug = page.path.slice(`/docs/${page.library}/`.length) || 'index'

  const { languages = {} } = docsLibraries[page.library]

  async function copy() {
    try {
      const response = await fetch(markdown)
      if (!response.ok) throw new Error(`${response.status}`)
      await navigator.clipboard.writeText(await response.text())
      setStatus('Copied')
      trackEvent('Copy page', { page: page.path })
    } catch {
      setStatus('Copy failed: open the Markdown view')
    }
  }

  return (
    <p className="docs-page-actions">
      <a href={markdown}>View Markdown</a>
      <button type="button" onClick={copy} aria-live="polite">{status}</button>
      <ExternalLink href={`https://github.com/Luqueee/portfolio/edit/main/content/docs/${page.library}/${slug}.md`}>Edit this page</ExternalLink>
      <a href={`/docs/${page.library}/llms.txt`}>llms.txt</a>
      {page.languages?.filter((key) => languages[key]).map((key) => (
        <a key={key} href={`/docs/${page.library}/${key}/llms.txt`}>{languages[key]} llms.txt</a>
      ))}
      <ExternalLink href={docsLibraries[page.library].repository}>Source</ExternalLink>
    </p>
  )
}
