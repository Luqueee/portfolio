import { ArrowRight, ArrowUpRight } from 'lucide-react'
import ReactMarkdown, { type Components } from 'react-markdown'
import { Link } from '../components/shared/link'
import { ExternalLink } from '../components/shared/external-link'
import { BackLink, Eyebrow, Lead, PageContent, PageHeading } from '../components/shared/page'
import kenabotArticle from '../../content/experience/kenabot.md?raw'
import { KenabotArticleDiagram, type KenabotDiagramKind } from '../components/diagrams/kenabot/article-diagram'
import { articleClasses, linkRowClasses } from './project-article'
import { getBlogHeadings } from '../components/blog/blog-content'

const markdownComponents = {
  a: ({ href, children }) => <ExternalLink href={href}>{children}</ExternalLink>,
  p: ({ children }) => {
    if (typeof children === 'string') {
      const match = /^\[kenabot-diagram:(architecture|dashboard|alerts|custom-bots)\]$/.exec(children)
      if (match) return <KenabotArticleDiagram kind={match[1] as KenabotDiagramKind} />
    }
    return <p>{children}</p>
  },
} satisfies Components

const headings = getBlogHeadings(kenabotArticle)
const headingIds = new Map(headings.map(({ line, id }) => [line, id]))
const components: Components = {
  ...markdownComponents,
  h2: ({ children, node }) => <h2 id={headingIds.get(node?.position?.start.line ?? 0)}>{children}</h2>,
}

function KenabotSketch() {
  return (
    <svg aria-hidden="true" viewBox="0 0 292 170" className="w-full max-w-[260px] justify-self-center font-note text-[21px] text-heading [&_text]:fill-current [&_text]:stroke-none" textAnchor="middle" stroke="currentColor" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 56q32-3 64 1l-1 42q-31 2-63-1zM78 77h29m-9-6 10 6-10 6M112 57q33 3 66-1v42q-33-2-66 1zM182 77h29m-9-6 10 6-10 6M216 30l66 1-1 26-65-1zM216 64l66 1-1 26-65-1zM216 98l66 1-1 26-65-1z" />
      <text x="42" y="84">bot</text>
      <text x="145" y="84">Redis</text>
      <text x="249" y="50">levels</text>
      <text x="249" y="84">tickets</text>
      <text x="249" y="118">yours?</text>
      <g className="text-accent">
        <path d="M246 132C214 165 76 163 43 108m1 14-2-15 13 4" />
        <text x="146" y="147">gateway</text>
        <text x="96" y="30" transform="rotate(-4 96 30)">events out...</text>
      </g>
    </svg>
  )
}

export function KenabotArticle() {
  return (
    <PageContent className="notebook mt-14 max-[641px]:mt-9">
      <Link
        to="/"
        className="group mb-[45px] inline-flex items-center gap-[8px] text-[12px] font-semibold text-muted hover:text-accent"
        viewTransition
      >
        <ArrowRight
          size={14}
          className="rotate-180 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[ease] motion-safe:group-hover:-translate-x-px motion-safe:group-focus-visible:-translate-x-px"
        />
        Home
      </Link>
      <header className="mb-9 grid items-center gap-x-8 gap-y-6 min-[800px]:grid-cols-[1fr_30%]">
        <div>
          <Eyebrow>Experience</Eyebrow>
          <PageHeading>Kenabot</PageHeading>
          <p className="mt-0 mb-3 ml-6 w-fit -rotate-2 font-note text-[23px] font-semibold text-accent underline decoration-wavy decoration-1 underline-offset-4">built as a team</p>
          <Lead className="mb-[20px]">A multipurpose Discord bot in 300k+ servers, built by a team for over four years. I joined it two years ago and work across its frontend, backend and infrastructure.</Lead>
          <div className={`${linkRowClasses} !mb-0`}>
            <ExternalLink href="https://kena.bot">Website <ArrowUpRight size={14} /></ExternalLink>
          </div>
        </div>
        <KenabotSketch />
      </header>
      <details className="border-t border-line py-3">
        <summary className="w-fit cursor-pointer font-note text-[23px] text-accent">On this page</summary>
        <nav aria-label="On this page">
          <ol className="mt-3 mb-2 ml-6 list-decimal space-y-2 text-sm text-muted marker:text-accent">
            {headings.map((heading) => (
              <li key={heading.id}>
                <a href={`#${heading.id}`} className="hover:text-heading hover:underline">{heading.text}</a>
              </li>
            ))}
          </ol>
        </nav>
      </details>
      <article className={`project-prose ${articleClasses} !pt-6`}>
        <ReactMarkdown components={components}>{kenabotArticle}</ReactMarkdown>
      </article>
      <BackLink to="/" className="mt-[26px] mb-[110px]">Back to home</BackLink>
    </PageContent>
  )
}
