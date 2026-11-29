import { ArrowLeft, ArrowRight, Clock3 } from 'lucide-react'
import { Link } from 'react-router'
import type { BlogPost } from '../types/blog-post'
import { BlogMarkdown, getBlogHeadings } from '../components/blog/blog-content'
import { formatBlogDate } from '../components/blog/format-date'
import { BackLink, Eyebrow, PageContent } from '../components/shared/page'

export function BlogArticle({ post, posts }: { post: BlogPost; posts: BlogPost[] }) {
  const headings = getBlogHeadings(post.content)
  const relatedPosts = posts.filter(item => item.slug !== post.slug).slice(0, 3)

  return (
    <PageContent className="mt-[64px] max-[641px]:mt-[71px]">
      <Link to="/blog" viewTransition className="group mb-[39px] inline-flex items-center gap-[8px] text-[12px] font-semibold text-muted transition-colors hover:text-accent">
        <ArrowLeft size={14} className="transition-transform group-hover:-translate-x-px" aria-hidden="true" /> All writing
      </Link>
      <header className="mb-[35px]">
        <Eyebrow>Field notes</Eyebrow>
        <h1 className="mt-[24px] mb-[14px] max-w-[820px] font-heading text-[clamp(35px,6vw,57px)] leading-[1.16] font-extrabold tracking-[-.065em] text-heading">{post.title}<span className="text-period">.</span></h1>
        <p className="mt-0 mb-[20px] max-w-[670px] text-[clamp(17px,2vw,20px)] leading-[1.6] tracking-[-.02em] text-muted">{post.description}</p>
        <div className="flex flex-wrap items-center gap-x-[14px] gap-y-[8px] text-[10px] font-semibold tracking-[.08em] text-muted uppercase">
          <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
          <span aria-hidden="true" className="h-px w-[15px] bg-line" />
          <span className="inline-flex items-center gap-[5px]"><Clock3 size={11} aria-hidden="true" /> {post.readingMinutes} min read</span>
        </div>
        <ul className="mt-[15px] flex flex-wrap gap-[7px] p-0" aria-label="Article topics">
          {post.tags.map(tag => <li key={tag} className="list-none border border-line px-[8px] py-[3px] text-[9px] font-semibold tracking-[.04em] text-muted uppercase">{tag}</li>)}
        </ul>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)_190px] gap-[44px] max-[760px]:grid-cols-1 max-[760px]:gap-[25px]">
        <article aria-label={post.title} className="min-w-0">
          <BlogMarkdown content={post.content} />
        </article>
        {headings.length > 1 && (
          <aside className="max-[760px]:order-first">
            <nav aria-label="On this page" className="sticky top-[24px] border-l border-line pl-[16px] max-[760px]:static max-[760px]:border-l-0 max-[760px]:border-y max-[760px]:py-[13px] max-[760px]:pl-0">
              <h2 className="mt-0 mb-[11px] text-[9px] font-bold tracking-[.13em] text-accent uppercase">On this page</h2>
              <ol className="m-0 space-y-[7px] p-0">
                {headings.map((heading, index) => (
                  <li key={`${heading.id}-${index}`} className="list-none" style={{ paddingLeft: `${Math.max(0, heading.depth - 2) * 9}px` }}>
                    <a href={`#${heading.id}`} className="text-[11px] leading-[1.5] text-muted transition-colors hover:text-heading">{heading.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>
        )}
      </div>

      {relatedPosts.length > 0 && (
        <section aria-labelledby="more-writing" className="mt-[60px] mb-[34px] border-t border-line pt-[23px]">
          <div className="mb-[14px] flex items-baseline justify-between gap-4">
            <h2 id="more-writing" className="m-0 font-heading text-[17px] font-bold tracking-[-.03em] text-heading">More writing</h2>
            <Link to="/blog" viewTransition className="text-[10px] font-semibold text-muted underline decoration-line underline-offset-4 hover:text-accent">All articles</Link>
          </div>
          <div className="grid grid-cols-1 gap-[10px] sm:grid-cols-2">
            {relatedPosts.map(related => (
              <Link key={related.slug} to={`/blog/${related.slug}`} viewTransition className="group block border border-line p-[14px] transition-colors hover:border-accent/50">
                <span className="block text-[9px] font-semibold tracking-[.08em] text-muted uppercase">{formatBlogDate(related.date)}</span>
                <span className="mt-[7px] block font-heading text-[14px] leading-[1.4] font-bold tracking-[-.025em] text-heading group-hover:text-accent">{related.title}</span>
                <span className="mt-[7px] inline-flex items-center gap-[5px] text-[10px] text-muted">Read article <ArrowRight size={11} aria-hidden="true" /></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <BackLink to="/blog" className="mb-[90px]">Back to all writing</BackLink>
    </PageContent>
  )
}
