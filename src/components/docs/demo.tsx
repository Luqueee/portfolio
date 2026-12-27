import { useEffect, useRef, useState } from 'react'
import type { Demo, DemoStep } from '../../types/demo'
import { demoLanguage, demoNote, fileUrl, outputLabel, sourceUrl } from '../../lib/demos'
import { trackEvent } from '../../lib/analytics'
import { ExternalLink } from '../shared/external-link'
import { Link } from '../shared/link'
import { CodeFigure } from './code-block'
import { CodeTabs } from './code-tabs'

/** `` `code` `` in manifest text becomes <code>. */
function inline(text: string) {
  return text.split('`').map((part, index) => index % 2 ? <code key={index}>{part}</code> : part)
}

function lineSet(lines?: string) {
  const [from, to = from] = (lines ?? '').split('-').map(Number)
  return new Set(from ? Array.from({ length: to - from + 1 }, (_, index) => from + index) : [])
}

export function DocsDemo({ demo }: { demo: Demo }) {
  // Without JavaScript every step and file is on the page; the controls only appear once they work.
  const [ready, setReady] = useState(false)
  const [current, setCurrent] = useState<number>()
  const [playing, setPlaying] = useState(false)
  const files = useRef<Record<string, HTMLDetailsElement | null>>({})
  useEffect(() => setReady(true), [])
  const step = current === undefined ? undefined : demo.steps[current]
  const id = `demo-${demo.id}`
  const nestlet = demo.library === 'nestlet'
  const tabbed = demo.files.some((file) => file.language)
  const last = demo.steps.length - 1

  function show(index: number) {
    setCurrent(index)
    const file = demo.steps[index].file
    const details = file ? files.current[file] : undefined
    if (details) details.open = true
  }

  function select(index: number) {
    setPlaying(false)
    show(index)
    trackEvent('Demo step', { demo: demo.id, step: String(index + 1) })
  }

  useEffect(() => {
    if (!playing || current === undefined) return
    const timer = setTimeout(() => current < last ? show(current + 1) : setPlaying(false), 1800)
    return () => clearTimeout(timer)
  }, [playing, current])

  function replay() {
    select(0)
    // With reduced motion, replay only goes back to the first step.
    setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }

  const marked = (item: DemoStep | undefined, file: Demo['files'][number]) => {
    if (typeof item?.lines === 'object') return lineSet(item.lines[file.language!])
    return item?.file === file.name ? lineSet(item.lines) : undefined
  }

  return (
    <section className="demo" aria-labelledby={id}>
      <h3 id={id}><a href={`#${id}`}>{demo.title}</a></h3>
      <p>{demo.problem}</p>
      <p className="demo-note">{demoNote(demo)}</p>

      <ol className="demo-flow" aria-label="Architecture">
        {demo.architecture.map((node) => <li key={node} className={step?.node === node ? 'demo-active' : undefined}>{node}</li>)}
      </ol>

      <h4>Execution timeline</h4>
      {ready && (
        <div className="demo-controls">
          <button type="button" onClick={() => select((current ?? 1) - 1)} disabled={!current}>Previous step</button>
          <button type="button" onClick={() => select(current === undefined ? 0 : current + 1)} disabled={current === last}>
            {current === undefined ? 'Walk through' : 'Next step'}
          </button>
          {nestlet && (
            <>
              <button type="button" onClick={() => playing ? setPlaying(false) : replay()}>{playing ? 'Pause' : 'Replay'}</button>
              <button type="button" onClick={() => { setPlaying(false); setCurrent(undefined) }} disabled={current === undefined}>Reset</button>
            </>
          )}
          <span aria-live="polite">{step ? `Step ${current! + 1} of ${demo.steps.length}: ${step.title}${step.exit === undefined ? '' : `, exit status ${step.exit}`}` : ''}</span>
        </div>
      )}
      <ol className="demo-steps">
        {demo.steps.map((item, index) => (
          <li key={item.title} className={index === current ? 'demo-active' : undefined} aria-current={index === current ? 'step' : undefined}>
            {ready ? <button type="button" onClick={() => select(index)}>{item.title}</button> : <strong>{item.title}</strong>}
            <span> · {item.node}</span>
            {item.where && <span className={`demo-where demo-${item.where}`}>{item.where}</span>}
            <p>{inline(item.detail)}</p>
            {item.terminal && <pre className="demo-terminal" tabIndex={0} aria-label={`Terminal output of ${item.title}`}>{item.terminal.join('\n')}</pre>}
            {item.exit !== undefined && <p className="demo-exit">exit status {item.exit}</p>}
            <ul aria-label="State after this step">{item.state.map((entry) => <li key={entry}><code>{entry}</code></li>)}</ul>
          </li>
        ))}
      </ol>

      <h4>Source</h4>
      {tabbed ? (
        <>
          <CodeTabs tabs={demo.files.map((file) => (
            { name: file.language!, label: file.name, source: file.content.trimEnd(), language: demoLanguage(file.name), marked: marked(step, file) }
          ))} />
          <p>On GitHub:{demo.files.map((file) => <span key={file.name}> <ExternalLink href={fileUrl(demo, file)}>{file.name}</ExternalLink></span>)}</p>
        </>
      ) : demo.files.map((file, index) => {
        const url = fileUrl(demo, file)
        return (
          // A shared name keeps one file open at a time, with or without JavaScript.
          <details key={file.name} name={`${id}-files`} open={index === 0 || undefined} ref={(element) => { files.current[file.name] = element }}>
            <summary>{file.name}</summary>
            <CodeFigure source={file.content.trimEnd()} language={demoLanguage(file.name)} label={file.name}
              marked={marked(step, file)} />
            {url && <p><ExternalLink href={url}>View {file.name} on GitHub</ExternalLink></p>}
          </details>
        )
      })}

      <h4>Requirements</h4>
      <ul>{demo.requirements.map((item) => <li key={item}>{inline(item)}</li>)}</ul>
      <h4>Run it yourself</h4>
      {Array.isArray(demo.commands)
        ? <CodeFigure source={demo.commands.join('\n')} language="bash" label="Terminal" />
        : <CodeTabs tabs={Object.entries(demo.commands).map(([name, commands]) => ({ name, label: 'Terminal', source: commands.join('\n'), language: 'bash' }))} />}
      {demo.output && <CodeFigure source={demo.output.join('\n')} label={outputLabel} />}
      <h4>Expected assertions</h4>
      <ul>{demo.assertions.map((item) => <li key={item}>{inline(item)}</li>)}</ul>
      <p>
        <ExternalLink href={sourceUrl(demo, demo.path)}>Example source</ExternalLink>
        {demo.related.map(({ title, href }) => <span key={href}> · <Link to={href}>{title}</Link></span>)}
      </p>
    </section>
  )
}
