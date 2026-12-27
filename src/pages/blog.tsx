import { ArrowUpRight, Clock3 } from 'lucide-react'
import { Link } from '../components/shared/link'
import type { BlogPost } from '../types/blog-post'
import { formatBlogDate } from '../components/blog/format-date'
import { BackLink, Lead, PageContent, PageHeading } from '../components/shared/page'
import { BlogCover } from '../components/blog/cover'
import { Reveal } from '../components/shared/reveal'

export function BlogIndex({ posts }: { posts: BlogPost[] }) {
  return (
    <PageContent className="notebook mt-16 max-[641px]:mt-10">
      <PageHeading>
        <span className="relative">Writing
          <svg aria-hidden="true" viewBox="0 0 214 16" className="absolute -bottom-2 left-0 w-full text-accent" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M3 11Q94 1 211 5M34 14Q96 8 160 9" />
          </svg>
        </span>
      </PageHeading>
      <Lead className="mt-7 mb-12">Notes from building developer tools, React apps and the services behind them.</Lead>

      <section aria-labelledby="writing-list-title" className="mb-[39px]">
        <h2 id="writing-list-title" className="sr-only">Published articles</h2>
        {posts.length ? (
          <div className="border-t border-line">
            {posts.map((post, index) => (
              <Reveal key={post.slug}>
                <article className="group relative grid items-center gap-x-10 gap-y-5 border-b border-dashed border-line py-8 min-[740px]:has-[>svg]:grid-cols-[1fr_30%]">
                  <div>
                  <Link to={`/blog/${post.slug}`} viewTransition className="absolute inset-0 z-[1]" aria-label={`Read ${post.title}`} />
                  <div className="pointer-events-none relative z-[2] flex items-center gap-[10px] text-[10px] font-semibold tracking-[.09em] text-muted uppercase">
                    <span className="mr-2 -rotate-3 font-note text-[23px] leading-none tracking-normal text-accent normal-case">№ {String(posts.length - index).padStart(2, '0')}</span>
                    <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
                    <span aria-hidden="true" className="h-px w-[15px] bg-line" />
                    <span className="inline-flex items-center gap-[5px]"><Clock3 size={11} aria-hidden="true" /> {post.readingMinutes} min read</span>
                    <ArrowUpRight size={15} className="ml-auto text-muted transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px group-hover:text-accent" aria-hidden="true" />
                  </div>
                  <h2 className="pointer-events-none relative z-[2] mt-[11px] mb-[7px] font-heading text-[clamp(21px,3vw,27px)] leading-[1.3] font-bold tracking-[-.045em] text-heading transition-colors group-hover:text-accent">
                    {post.title}
                  </h2>
                  <p className="pointer-events-none relative z-[2] m-0 max-w-[690px] text-[14px] leading-[1.75] text-muted">{post.description}</p>
                  <ul className="pointer-events-none relative z-[2] mt-[14px] flex flex-wrap gap-[7px] p-0" aria-label={`${post.title} topics`}>
                    {post.tags.map(tag => <li key={tag} className="list-none border border-line px-[8px] py-[3px] text-[9px] font-semibold tracking-[.04em] text-muted uppercase">{tag}</li>)}
                  </ul>
                  </div>
                  <BlogCover slug={post.slug} />
                </article>
              </Reveal>
            ))}
          </div>
        ) : (
          <p className="border-y border-line py-[25px] text-[14px] text-muted">New writing is on its way.</p>
        )}
      </section>

      <BackLink to="/" className="mb-[100px]">Back to home</BackLink>
    </PageContent>
  )
}
