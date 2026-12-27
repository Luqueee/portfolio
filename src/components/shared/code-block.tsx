import { Children, isValidElement, useState, type ReactElement, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'
import hljs from 'highlight.js/lib/common'
import 'highlight.js/styles/github-dark.css'
import { trackEvent } from '../../lib/analytics'

// Project-owned adaptation of shadcn/ui Code Block's header/action pattern.
// Keep highlight.js here per the blog contract; this is not the installed shadcn component.
// Reference: https://ui.shadcn.com/docs/components/base/code-block
export function useCopyCode(code: string) {
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      trackEvent('Copy code', { page: window.location.pathname, quickstart: String(/\btinfra create demo\b/.test(code)) })
      setCopied(true)
      setCopyFailed(false)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopyFailed(true)
      setCopied(false)
    }
  }

  return { copied, copyFailed, copyCode }
}

function CodeBlock({ className, children }: { className?: string; children: ReactNode }) {
  const rawCode = String(children).replace(/\n$/, '')
  const language = /language-([\w-]+)/.exec(className ?? '')?.[1]
  const validLanguage = language && hljs.getLanguage(language) ? language : undefined
  const highlighted = validLanguage
    ? hljs.highlight(rawCode, { language: validLanguage }).value
    : hljs.highlightAuto(rawCode).value
  const { copied, copyFailed, copyCode } = useCopyCode(rawCode)

  return (
    <figure className="code-block my-[25px] overflow-hidden rounded-[10px] border border-line bg-[#202123]">
      <figcaption className="flex min-h-[40px] items-center justify-between border-b border-line bg-white/[.025] px-[16px] text-[10px] tracking-[.08em] text-muted uppercase">
        <span>{validLanguage ?? 'Code'}</span>
        <button type="button" onClick={copyCode} className="inline-flex cursor-pointer items-center gap-[6px] px-[3px] py-[7px] text-[10px] tracking-normal text-muted normal-case transition-colors hover:text-heading" aria-label={copied ? 'Code copied' : 'Copy code'}>
          {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </figcaption>
      <pre tabIndex={0} className="m-0 overflow-x-auto px-[17px] py-[15px] text-[12px] leading-[1.8] focus-visible:outline-offset-[-2px] max-[641px]:px-[13px] max-[641px]:text-[11px]"><code className={`font-[family-name:monospace] ${validLanguage ? `language-${validLanguage}` : ''}`} dangerouslySetInnerHTML={{ __html: highlighted }} /></pre>
      <span className="sr-only" aria-live="polite">{copyFailed ? 'Unable to copy code.' : copied ? 'Code copied to clipboard.' : ''}</span>
    </figure>
  )
}

export function MarkdownPre({ children }: { children?: ReactNode }) {
  const child = Children.toArray(children)[0]
  if (!isValidElement(child)) return <pre>{children}</pre>
  const code = child as ReactElement<{ children?: ReactNode; className?: string }>
  return <CodeBlock className={code.props.className}>{code.props.children}</CodeBlock>
}
