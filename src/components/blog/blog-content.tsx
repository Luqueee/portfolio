import { Children, isValidElement, useState, type ReactElement, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'
import hljs from 'highlight.js/lib/common'
import ReactMarkdown, { type Components } from 'react-markdown'
import { Link } from 'react-router'
import remarkGfm from 'remark-gfm'
import 'highlight.js/styles/github-dark.css'

export type BlogHeading = { depth: number; id: string; text: string }

function plainText(value: string) {
  return value
    .replace(/[`*_~]/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .trim()
}

export function headingSlug(text: string) {
  return plainText(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/[\s-]+/g, '-') || 'section'
}

export function getBlogHeadings(markdown: string): BlogHeading[] {
  const counts = new Map<string, number>()
  const headings: BlogHeading[] = []
  let fence: { marker: '`' | '~'; length: number } | undefined

  const addHeading = (depth: number, rawText: string) => {
    const text = plainText(rawText)
    const base = headingSlug(text)
    const count = counts.get(base) ?? 0
    counts.set(base, count + 1)
    headings.push({ depth, text, id: count ? `${base}-${count}` : base })
  }

  const lines = markdown.split(/\r?\n/)
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    const fenceMatch = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (fenceMatch) {
      const marker = fenceMatch[1][0] as '`' | '~'
      const rest = fenceMatch[2]
      if (!fence) {
        if (marker === '~' || !rest.includes('`')) {
          fence = { marker, length: fenceMatch[1].length }
          continue
        }
      } else {
        if (
          marker === fence.marker &&
          fenceMatch[1].length >= fence.length &&
          /^[ \t]*$/.test(rest)
        ) {
          fence = undefined
        }
        continue
      }
    }
    if (fence || /^(?: {4,}|\t)/.test(line)) continue

    const atx = /^ {0,3}(#{1,6})(?:[ \t]+(.*)|[ \t]*)$/.exec(line)
    if (atx) {
      const text = (atx[2] ?? '').replace(/[ \t]+#+[ \t]*$/, '').trim()
      addHeading(atx[1].length, text)
      continue
    }

    const setext = /^ {0,3}(=+|-+)[ \t]*$/.exec(line)
    if (!setext || index === 0) continue
    const previousLine = lines[index - 1]
    const previous = previousLine.trim()
    if (
      !previous ||
      /^ {0,3}#{1,6}(?:[ \t]|$)/.test(previousLine) ||
      /^(?:#{1,6}[ \t]|>|[-+*][ \t]|\d+[.)][ \t]|`{3,}|~{3,}|<|(?:[-*_]\s*){3,})/.test(previous)
    ) continue
    addHeading(setext[1][0] === '=' ? 1 : 2, previous)
  }

  return headings
}

// Project-owned adaptation of shadcn/ui Code Block's header/action pattern.
// Keep highlight.js here per the blog contract; this is not the installed shadcn component.
// Reference: https://ui.shadcn.com/docs/components/base/code-block
function CodeBlock({ className, children }: { className?: string; children: ReactNode }) {
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const rawCode = String(children).replace(/\n$/, '')
  const language = /language-([\w-]+)/.exec(className ?? '')?.[1]
  const validLanguage = language && hljs.getLanguage(language) ? language : undefined
  const highlighted = validLanguage
    ? hljs.highlight(rawCode, { language: validLanguage }).value
    : hljs.highlightAuto(rawCode).value

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(rawCode)
      setCopied(true)
      setCopyFailed(false)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopyFailed(true)
      setCopied(false)
    }
  }

  return (
    <figure className="my-[25px] overflow-hidden rounded-[10px] border border-line bg-[#202123]">
      <figcaption className="flex min-h-[40px] items-center justify-between border-b border-line bg-white/[.025] px-[16px] text-[10px] tracking-[.08em] text-muted uppercase">
        <span>{validLanguage ?? 'Code'}</span>
        <button type="button" onClick={copyCode} className="inline-flex cursor-pointer items-center gap-[6px] px-[3px] py-[7px] text-[10px] tracking-normal text-muted normal-case transition-colors hover:text-heading" aria-label={copied ? 'Code copied' : 'Copy code'}>
          {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </figcaption>
      <pre className="m-0 overflow-x-auto px-[17px] py-[15px] text-[12px] leading-[1.8] max-[641px]:px-[13px] max-[641px]:text-[11px]"><code className={`font-[family-name:monospace] ${validLanguage ? `language-${validLanguage}` : ''}`} dangerouslySetInnerHTML={{ __html: highlighted }} /></pre>
      <span className="sr-only" aria-live="polite">{copyFailed ? 'Unable to copy code.' : copied ? 'Code copied to clipboard.' : ''}</span>
    </figure>
  )
}

function MarkdownPre({ children }: { children?: ReactNode }) {
  const child = Children.toArray(children)[0]
  if (!isValidElement(child)) return <pre>{children}</pre>
  const code = child as ReactElement<{ children?: ReactNode; className?: string }>
  return <CodeBlock className={code.props.className}>{code.props.children}</CodeBlock>
}

// Typesetting follows shadcn/typeset's theme-aware size, leading, and flow approach.
// Reference: https://ui.shadcn.com/docs/typeset
export function BlogMarkdown({ content }: { content: string }) {
  const headings = getBlogHeadings(content)
  let headingIndex = 0
  const components: Components = {
    h1: ({ children }) => <h2 id={headings[headingIndex++]?.id}>{children}</h2>,
    h2: ({ children }) => <h2 id={headings[headingIndex++]?.id}>{children}</h2>,
    h3: ({ children }) => <h3 id={headings[headingIndex++]?.id}>{children}</h3>,
    h4: ({ children }) => <h4 id={headings[headingIndex++]?.id}>{children}</h4>,
    h5: ({ children }) => <h5 id={headings[headingIndex++]?.id}>{children}</h5>,
    h6: ({ children }) => <h6 id={headings[headingIndex++]?.id}>{children}</h6>,
    pre: MarkdownPre,
    blockquote: ({ children }) => <blockquote>{children}</blockquote>,
    table: ({ children }) => <div className="my-[24px] overflow-x-auto"><table>{children}</table></div>,
    a: ({ href, children }) => {
      if (href?.startsWith('/')) return <Link to={href}>{children}</Link>
      const external = href?.startsWith('https://') || href?.startsWith('http://')
      return <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}>{children}</a>
    },
  }

  return (
    <div className="blog-prose border-t border-line pt-[3px] text-[15px] leading-[1.9] text-foreground
      [&_h2]:mt-[42px] [&_h2]:mb-[14px] [&_h2]:scroll-mt-[32px] [&_h2]:font-heading [&_h2]:text-[23px] [&_h2]:font-bold [&_h2]:leading-[1.4] [&_h2]:tracking-[-.04em] [&_h2]:text-heading
      [&_h3]:mt-[32px] [&_h3]:mb-[11px] [&_h3]:scroll-mt-[32px] [&_h3]:font-heading [&_h3]:text-[18px] [&_h3]:font-bold [&_h3]:tracking-[-.03em] [&_h3]:text-heading
      [&_h4]:mt-[26px] [&_h4]:mb-[9px] [&_h4]:font-heading [&_h4]:text-[15px] [&_h4]:font-bold [&_h4]:text-heading
      [&_p]:mt-0 [&_p]:mb-[20px] [&_strong]:font-bold [&_strong]:text-heading [&_em]:italic [&_em]:text-heading
      [&_a]:text-heading [&_a]:underline [&_a]:decoration-accent [&_a]:underline-offset-[4px] [&_a:hover]:text-accent
      [&_ul]:my-[20px] [&_ul]:list-disc [&_ul]:pl-[24px] [&_ol]:my-[20px] [&_ol]:list-decimal [&_ol]:pl-[24px] [&_li]:my-[6px] [&_li]:pl-[4px]
      [&_blockquote]:my-[28px] [&_blockquote]:border-l [&_blockquote]:border-accent [&_blockquote]:py-[2px] [&_blockquote]:pl-[20px] [&_blockquote]:font-heading [&_blockquote]:text-[17px] [&_blockquote]:leading-[1.7] [&_blockquote]:tracking-[-.02em] [&_blockquote]:text-heading [&_blockquote_p]:mb-[9px] [&_blockquote_p:last-child]:mb-0
      [&_code:not(pre_code)]:rounded-[3px] [&_code:not(pre_code)]:bg-soft [&_code:not(pre_code)]:px-[5px] [&_code:not(pre_code)]:py-[2px] [&_code:not(pre_code)]:font-[family-name:monospace] [&_code:not(pre_code)]:text-[.88em] [&_code:not(pre_code)]:text-heading
      [&_table]:w-full [&_table]:border-collapse [&_table]:text-left [&_th]:border-b [&_th]:border-line [&_th]:px-[12px] [&_th]:py-[9px] [&_th]:font-heading [&_th]:text-[12px] [&_th]:font-bold [&_th]:text-heading [&_td]:border-b [&_td]:border-line [&_td]:px-[12px] [&_td]:py-[10px] [&_td]:text-[13px] [&_tr:last-child_td]:border-b-0
      [&_hr]:my-[34px] [&_hr]:border-0 [&_hr]:border-t [&_hr]:border-line">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{content}</ReactMarkdown>
    </div>
  )
}
