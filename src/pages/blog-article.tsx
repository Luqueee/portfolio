import { ArrowLeft, ArrowRight, Clock3 } from 'lucide-react'
import { Link } from '../components/shared/link'
import type { BlogPost } from '../types/blog-post'
import { BlogMarkdown, getBlogHeadings } from '../components/blog/blog-content'
import { formatBlogDate } from '../components/blog/format-date'
import { BackLink, PageContent } from '../components/shared/page'
import { BlogCover } from '../components/blog/cover'

export function BlogArticle({ post, posts }: { post: BlogPost; posts: BlogPost[] }) {
  const headings = getBlogHeadings(post.content)
  const relatedPosts = posts.filter(item => item.slug !== post.slug).slice(0, 3)

  return (
    <PageContent className="notebook mt-14 max-[641px]:mt-9">
      <Link to="/blog" viewTransition className="group mb-[39px] inline-flex items-center gap-[8px] text-[12px] font-semibold text-muted transition-colors hover:text-accent">
        <ArrowLeft size={14} className="transition-transform group-hover:-translate-x-px" aria-hidden="true" /> All writing
      </Link>
      <header className="mb-9 grid items-center gap-8 min-[800px]:has-[>svg]:grid-cols-[1fr_28%]">
        <div>
        <h1 className="mb-4 font-heading text-[clamp(32px,5vw,47px)] leading-[1.16] font-extrabold tracking-[-.055em] text-balance text-heading">{post.title}<span className="text-period">.</span></h1>
        <p className="mt-0 mb-[20px] max-w-[670px] text-[clamp(17px,2vw,20px)] leading-[1.6] tracking-[-.02em] text-muted">{post.description}</p>
        <div className="flex flex-wrap items-center gap-x-[14px] gap-y-[8px] text-[10px] font-semibold tracking-[.08em] text-muted uppercase">
          <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
          <span aria-hidden="true" className="h-px w-[15px] bg-line" />
          <span className="inline-flex items-center gap-[5px]"><Clock3 size={11} aria-hidden="true" /> {post.readingMinutes} min read</span>
        </div>
        <ul className="mt-[15px] flex flex-wrap gap-[7px] p-0" aria-label="Article topics">
          {post.tags.map(tag => <li key={tag} className="list-none border border-line px-[8px] py-[3px] text-[9px] font-semibold tracking-[.04em] text-muted uppercase">{tag}</li>)}
        </ul>
        </div>
        <BlogCover slug={post.slug} />
      </header>

      {headings.length > 1 && (
        <details className="border-t border-line py-3">
          <summary className="w-fit cursor-pointer font-note text-[23px] text-accent">On this page</summary>
          <nav aria-label="On this page">
            <ol className="mt-3 mb-2 ml-6 list-decimal space-y-2 text-sm text-muted marker:text-accent">
              {headings.map(heading => (
                <li key={heading.id} className={heading.depth > 2 ? 'ml-5' : ''}>
                  <a href={`#${heading.id}`} className="hover:text-heading hover:underline">{heading.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        </details>
      )}
      <article aria-label={post.title}>
        <BlogMarkdown content={post.content} headings={headings} images={post.images} />
      </article>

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
