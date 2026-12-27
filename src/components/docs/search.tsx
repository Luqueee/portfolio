import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent } from 'react'
import { Link } from '../shared/link'
import { CornerDownLeft, Search } from 'lucide-react'
import { docsLibraries, type DocsLibrary } from '../../data/docs'
import type { DocsPage } from '../../types/docs-page'
import { trackEvent } from '../../lib/analytics'

const never = () => () => { }
// One dialog per page. Not useId: the prerendered tree yields other ids than the client router, and React keeps the server's.
const id = 'docs-search'

function markMatch(title: string, needle: string) {
  const start = needle ? title.toLowerCase().indexOf(needle) : -1
  if (start < 0) return title
  const end = start + needle.length
  return <>{title.slice(0, start)}<mark>{title.slice(start, end)}</mark>{title.slice(end)}</>
}

export function DocsSearch({ pages, current }: { pages: DocsPage[]; current: DocsLibrary }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const pointer = useRef('')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  // The server cannot know the platform, so it and hydration render the non-Apple label.
  const apple = useSyncExternalStore(never, () => /Mac|iPhone|iPad/.test(navigator.platform), () => false)
  const needle = query.trim().toLowerCase()
  const matches = pages.filter((page) => `${page.title} ${page.description} ${page.group}`.toLowerCase().includes(needle))
  const libraries = (Object.keys(docsLibraries) as DocsLibrary[])
    .sort((left, right) => Number(right === current) - Number(left === current))
  const groups = libraries.map((library) => ({
    library,
    pages: matches
      .filter((page) => page.library === library)
      .sort((left, right) => Number(right.title.toLowerCase().includes(needle)) - Number(left.title.toLowerCase().includes(needle))),
  })).filter((group) => group.pages.length)
  const results = groups.flatMap((group) => group.pages)

  function search(value: string) {
    setQuery(value)
    setSelected(0)
    list.current?.scrollTo(0, 0)
  }

  function open() {
    if (dialog.current?.open) return
    search('')
    dialog.current?.showModal()
    trackEvent('Docs search', { library: current })
  }

  useEffect(() => {
    const shortcut = (event: globalThis.KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return
      event.preventDefault()
      open()
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])

  function navigate(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || !results.length) return
    if (event.key === 'Enter') {
      event.preventDefault()
      document.getElementById(`${id}-${selected}`)?.click()
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const next = (selected + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length
      setSelected(next)
      document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: 'nearest' })
    }
  }

  // Rows scrolling under a resting pointer must not take the selection.
  function hover(event: MouseEvent, index: number) {
    const position = `${event.clientX},${event.clientY}`
    if (position === pointer.current) return
    pointer.current = position
    setSelected(index)
  }

  return (
    <>
      <button type="button" className="docs-search-button" onClick={open} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K">
        <span>Search<span className="docs-wide"> docs</span></span>
        <kbd className="docs-wide" aria-hidden="true">{apple ? '⌘K' : 'Ctrl K'}</kbd>
      </button>
      <dialog ref={dialog} className="docs-dialog" aria-label="Search the documentation"
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close() }}>
        <div className="docs-dialog-input">
          <Search size={18} strokeWidth={1.7} aria-hidden="true" />
          {/* type="text": a search input clears itself on the first Escape instead of closing. */}
          <input type="text" inputMode="search" enterKeyHint="go" value={query} onChange={(event) => search(event.target.value)} onKeyDown={navigate}
            placeholder="Search Tinfra and Nestlet" aria-label="Search pages" autoComplete="off" spellCheck={false}
            role="combobox" aria-expanded={results.length > 0} aria-controls={id} aria-autocomplete="list"
            aria-activedescendant={results.length ? `${id}-${selected}` : undefined} />
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close search"><kbd>Esc</kbd></button>
        </div>
        <div className="docs-dialog-body">
          <div ref={list} id={id} role="listbox" aria-label="Pages" className="docs-dialog-list">
            {groups.map((group) => (
              <div key={group.library} role="group" aria-label={docsLibraries[group.library].name}>
                <div className="docs-dialog-library" aria-hidden="true">{docsLibraries[group.library].name}</div>
                {group.pages.map((page) => {
                  const index = results.indexOf(page)
                  return (
                    <Link key={page.path} id={`${id}-${index}`} to={page.path} role="option" aria-selected={index === selected} tabIndex={-1}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseMove={(event) => hover(event, index)}
                      onClick={(event) => { if (!(event.ctrlKey || event.metaKey || event.shiftKey)) dialog.current?.close() }}>
                      <span className="docs-dialog-text">
                        <span className="docs-dialog-title">{markMatch(page.title, needle)}</span>
                        <span className="docs-dialog-description">{page.description}</span>
                      </span>
                      <span className="docs-dialog-group">{page.group}</span>
                      <CornerDownLeft size={14} aria-hidden="true" />
                    </Link>
                  )
                })}
              </div>
            ))}
          </div>
          <p role="status" className="docs-dialog-empty">{results.length ? '' : `No results for “${query.trim()}”`}</p>
        </div>
        <div className="docs-dialog-hints" aria-hidden="true">
          <span><kbd>↑↓</kbd> Navigate</span>
          <span><kbd>↵</kbd> Open</span>
          <span><kbd>Esc</kbd> Close</span>
        </div>
      </dialog>
    </>
  )
}
