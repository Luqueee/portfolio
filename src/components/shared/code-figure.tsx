import { Check, Copy } from 'lucide-react'
import hljs from 'highlight.js/lib/common'
import type { ExtraProps } from 'react-markdown'
import { useCopyCode } from './code-block'

/** Reads an attribute such as `title="file.ts"` from a fence's info string. */
export const fenceAttribute = (meta: string, name: string) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(meta)?.[1]

export function CodeFigure({ source, language, label }: { source: string; language?: string; label: string }) {
  const known = language && hljs.getLanguage(language) ? language : 'plaintext'
  const { value } = hljs.highlight(source, { language: known })
  const { copied, copyFailed, copyCode } = useCopyCode(source)

  return (
    <figure className="code-figure">
      <figcaption>
        <span>{label}</span>
        <button type="button" onClick={copyCode} aria-label={copied ? 'Code copied' : `Copy code: ${label}`}>
          {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
          {copied ? 'Copied' : copyFailed ? 'Select and copy' : 'Copy'}
        </button>
      </figcaption>
      <pre tabIndex={0}><code dangerouslySetInnerHTML={{ __html: value }} /></pre>
      <span className="sr-only" aria-live="polite">{copyFailed ? 'Unable to copy code.' : copied ? 'Code copied to clipboard.' : ''}</span>
    </figure>
  )
}

/** The code, label and tab of one `<pre>` produced from a fence. */
export function readPre(node: ExtraProps['node']) {
  const code = node?.children[0]
  const element = code?.type === 'element' ? code : undefined
  const text = element?.children[0]
  const source = text?.type === 'text' ? text.value.replace(/\n$/, '') : ''
  const language = /language-([\w-]+)/.exec(String(element?.properties.className ?? ''))?.[1]
  const meta = (element?.data as { meta?: string } | undefined)?.meta ?? ''
  const label = fenceAttribute(meta, 'title') ?? (/^(?:sh|bash|shell|console)$/.test(language ?? '') ? 'Terminal' : language ?? 'Code')
  return { source, language, label, tab: fenceAttribute(meta, 'tab') }
}

export function FigurePre({ node }: ExtraProps) {
  const { source, language, label } = readPre(node)
  return <CodeFigure source={source} language={language} label={label} />
}
