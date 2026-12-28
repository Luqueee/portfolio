import { useEffect, useMemo, useState } from 'react'
import { Github } from 'lucide-react'
import { useLocation } from 'react-router'
import { demos } from 'virtual:demos'
import { DocsDemo } from '../components/docs/demo'
import { PageActions } from '../components/docs/page-actions'
import { DocsDiv, remarkCodeTabs } from '../components/docs/code-tabs'
import { demoKey, demoMarker } from '../lib/demos'
import { Link } from '../components/shared/link'
import type { Components } from 'react-markdown'
import { BlogMarkdown, getBlogHeadings, type BlogHeading } from '../components/blog/blog-content'
import { DocsPre } from '../components/docs/code-block'
import { DocsSearch } from '../components/docs/search'
import { ExternalLink } from '../components/shared/external-link'
import { docsLibraries, type DocsLibrary } from '../data/docs'
import type { DocsPage } from '../types/docs-page'

function useActiveHeading(headings: BlogHeading[]) {
  const [active, setActive] = useState<string | undefined>(headings[0]?.id)
  useEffect(() => {
    const follow = () => {
      const end = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      const current = end ? headings.at(-1) : [...headings].reverse().find(({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 140) ?? headings[0]
      setActive(current?.id)
    }
    follow()
    window.addEventListener('scroll', follow, { passive: true })
    return () => window.removeEventListener('scroll', follow)
  }, [headings])
  return active
}

export function DocsArticle({ page, pages }: { page: DocsPage; pages: DocsPage[] }) {
  const { pathname } = useLocation()
  // Keyed by path, so following any link closes the menu.
  const [menuPath, setMenuPath] = useState<string>()
  const menuOpen = menuPath === pathname
  const libraryPages = pages.filter((item) => item.library === page.library)
  const index = libraryPages.findIndex((item) => item.path === page.path)
  const previous = libraryPages[index - 1]
  const next = libraryPages[index + 1]
  const groups = new Set(libraryPages.map((item) => item.group))
  const headings = useMemo(() => getBlogHeadings(page.content), [page.content])
  const toc = useMemo(() => headings.filter(({ depth }) => depth === 2 || depth === 3), [headings])
  const active = useActiveHeading(toc)

  const paragraph: Components['p'] = ({ children }) => {
    const [, library, id] = (typeof children === 'string' && demoMarker.exec(children)) || []
    if (!id) return <p>{children}</p>
    const demo = demos[demoKey(library, id)]
    if (!demo) throw new Error(`${page.path}: unknown ${library} demo "${id}"`)
    return <DocsDemo demo={demo} />
  }

  const heading = (Tag: 'h2' | 'h3'): Components['h2'] => ({ children, node }) => {
    const id = headings.find(({ line }) => line === node?.position?.start.line)?.id
    const linked = node?.children.some((child) => child.type === 'element' && child.tagName === 'a')
    return <Tag id={id}>{linked ? children : <a href={`#${id}`}>{children}</a>}</Tag>
  }

  return (
    <main className="notebook docs flex-1">
      <div className="docs-bar">
        <div>
          <nav aria-label="Library" className="docs-tabs">
            {(Object.keys(docsLibraries) as DocsLibrary[]).map((library) => {
              const { name, url } = docsLibraries[library]
              return url
                ? <a key={library} href={url}>{name}</a>
                : <Link key={library} to={`/docs/${library}`} aria-current={library === page.library ? 'true' : undefined}>{name}</Link>
            })}
          </nav>
          <DocsSearch pages={pages} current={page.library} />
          <ExternalLink href={docsLibraries[page.library].repository} aria-label={`${docsLibraries[page.library].name} on GitHub`} className="docs-action">
            <Github size={17} strokeWidth={1.7} aria-hidden="true" /><span className="docs-wide">GitHub</span>
          </ExternalLink>
          <button type="button" className="docs-action docs-menu" aria-expanded={menuOpen} aria-controls="docs-nav"
            onClick={(event) => {
              // The open menu fills the screen below the bar, so bring the bar to the top first.
              if (!menuOpen) event.currentTarget.closest('.docs-bar')?.nextElementSibling?.scrollIntoView({ behavior: 'instant' })
              setMenuPath(menuOpen ? undefined : pathname)
            }}>Menu</button>
        </div>
      </div>

      <div className="docs-shell">
        <nav id="docs-nav" aria-label="Documentation" className={menuOpen ? 'docs-nav open' : 'docs-nav'}
          onClick={(event) => { if ((event.target as Element).closest('a')) setMenuPath(undefined) }}>
          {[...groups].map((group) => (
            <div key={group}>
              <h2>{group}</h2>
              <ul>
                {libraryPages.filter((item) => item.group === group).map((item) => (
                  <li key={item.path}><Link to={item.path} aria-current={item === page ? 'page' : undefined}>{item.title}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="docs-main">
          <nav aria-label="Breadcrumb" className="docs-crumb">
            <ol>
              <li><Link to="/">Home</Link></li>
              {page.path !== `/docs/${page.library}` && <li><Link to={`/docs/${page.library}`}>{docsLibraries[page.library].name} docs</Link></li>}
              <li>{page.group}</li>
              <li aria-current="page">{page.title}</li>
            </ol>
          </nav>
          <h1>{page.title}</h1>
          <p className="docs-lead">{page.description}</p>
          <PageActions key={page.path} page={page} />
          <article aria-label={page.title}>
            <BlogMarkdown content={page.content} headings={headings} className="docs-prose" plugins={[remarkCodeTabs]} overrides={{ h2: heading('h2'), h3: heading('h3'), p: paragraph, pre: DocsPre, div: DocsDiv }} />
          </article>
          {(previous || next) && (
            <nav aria-label="Previous and next pages" className="docs-pager">
              {previous && <Link to={previous.path}><span>Previous</span>{previous.title}</Link>}
              {next && <Link to={next.path} className="docs-next"><span>Next</span>{next.title}</Link>}
            </nav>
          )}
        </div>

        {toc.length > 0 && (
          <nav aria-label="On this page" className="docs-toc">
            <h2>On this page</h2>
            <ul>
              {toc.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className={item.depth > 2 ? 'docs-sub' : undefined} aria-current={item.id === active ? 'location' : undefined}>{item.text}</a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </main>
  )
}
