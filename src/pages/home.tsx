import { ArrowUpRight, Github, Instagram, Mail } from 'lucide-react'
import { Link } from '../components/shared/link'
import { email, everydayTechnologies, experience, socialLinks } from '../data/profile'
import { ExternalLink } from '../components/shared/external-link'
import { Lead, PageContent, PageHeading } from '../components/shared/page'
import { ProjectList } from '../components/home/project-list'
import { Section } from '../components/home/section'
import { TechnologyLabel } from '../components/home/technology-label'
import { KenabotFeature } from '../components/experience/kenabot/feature'
import { NowPlaying } from '../components/home/now-playing'
import { posts } from 'virtual:blog'
import { formatBlogDate } from '../components/blog/format-date'

const contacts = Object.values(socialLinks)
const socialIcons = { github: Github, instagram: Instagram, email: Mail }
const sectionDescriptionClasses = 'mt-[17px] mr-0 mb-[22px] ml-[45px] text-[14px] leading-[1.7] text-muted max-[641px]:ml-0'
const socialLinkClasses = 'inline-flex items-center gap-[6px] text-[13px] font-semibold transition-[color,translate] duration-[200ms,300ms] ease-[ease,var(--ease-editorial)] hover:-translate-y-[2px] hover:text-accent motion-safe:duration-[200ms,250ms,120ms] motion-safe:transition-[color,translate,scale] motion-safe:ease-[ease,var(--ease-editorial),ease] motion-safe:active:scale-[.97] motion-reduce:transition-none'

export function Home() {
  return (
    <PageContent className="notebook mt-[72px] max-[641px]:mt-[40px]">
      <div className="max-w-[680px]">
        <PageHeading animate>
          Hey, I'm <span className="relative inline-block">luqueee
            <svg aria-hidden="true" viewBox="0 0 224 66" className="absolute -top-[44px] left-0 w-full overflow-visible text-accent" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <text x="80" y="28" fill="currentColor" stroke="none" className="font-note text-[26px] font-semibold tracking-normal" transform="rotate(-5 80 28)">Adrià Cabrera</text>
              <path d="M69 21Q34 25 31 51m-6-12 5 13 12-9" />
            </svg>
          </span>
        </PageHeading>
        <Lead animate className="mb-[58px] text-balance max-[560px]:mb-[22px]">
          I build <span className="relative inline-block max-[560px]:mb-[42px]">developer tools
            <svg aria-hidden="true" viewBox="0 0 150 9" className="absolute bottom-0 left-0 w-full text-accent" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <path d="M1 6Q60 0 149 4M15 8Q62 4 108 6" />
            </svg>
            <span className="absolute top-full left-3 mt-1 flex w-max items-start gap-1 font-note text-[20px] tracking-normal text-accent">
              <svg aria-hidden="true" viewBox="0 0 36 26" className="w-9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M34 21Q10 25 6 2M1 11L6 2 15 9" />
              </svg>
              <span className="-rotate-3">my favourite part</span>
            </span>
          </span> <span className="max-[560px]:block">and backend services.</span>
        </Lead>
        <div className="text-[15px] leading-[1.9] motion-ready:motion-safe:animate-rise-in motion-ready:motion-safe:[animation-delay:.29s]">
          <p className="mb-[18px]">At KenaBot, I work on the dashboard and the services behind it. My own projects help me work on remote machines and give coding agents a map of my code. I also like designing frontend architecture.</p>
          <p className="mb-[24px]">I mostly use <TechnologyLabel name="React" inline />, <TechnologyLabel name="TypeScript" inline /> and <TechnologyLabel name="Go" inline />.</p>
          <div className="flex gap-[28px] font-semibold text-heading">
            <Link to="/projects" viewTransition className="hover:text-accent">Projects <ArrowUpRight size={15} className="inline align-[-2px] text-accent" /></Link>
            <Link to="/blog" viewTransition className="hover:text-accent">Writing <ArrowUpRight size={15} className="inline align-[-2px] text-accent" /></Link>
          </div>
        </div>
      </div>
      <KenabotFeature />
      <NowPlaying />

      <Section index="01" title="Featured projects" id="featured-title">
        <ProjectList featured />
      </Section>

      {posts.length > 0 && (
        <Section index="02" title="Writing" id="writing-title">
          <div className="mt-[26px] ml-[45px] max-[641px]:ml-0">
            <div>
              {posts.slice(0, 3).map(post => (
                <article key={post.slug} className="group relative border-line py-[22px] not-first:border-t">
                  <Link to={`/blog/${post.slug}`} viewTransition className="absolute inset-0 z-[1] rounded-sm" aria-label={`Read ${post.title}`} />
                  <div className="flex items-center gap-[10px] text-[10px] font-semibold tracking-[.09em] text-muted uppercase">
                    <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
                    <span aria-hidden="true">·</span>
                    <span>{post.readingMinutes} min read</span>
                    <ArrowUpRight size={15} aria-hidden="true" className="ml-auto transition-transform group-hover:-translate-y-px group-hover:translate-x-px" />
                  </div>
                  <h3 className="mt-[10px] mb-[6px] font-heading text-[19px] leading-[1.35] font-bold tracking-[-.04em] text-heading group-hover:text-accent">{post.title}</h3>
                  <p className="m-0 text-[14px] leading-[1.7] text-muted">{post.description}</p>
                </article>
              ))}
            </div>
            <Link to="/blog" viewTransition className="mt-[20px] inline-flex items-center gap-[6px] text-[13px] font-bold text-heading hover:text-accent">All writing <ArrowUpRight size={14} aria-hidden="true" /></Link>
          </div>
        </Section>
      )}

      <Section index={posts.length ? '03' : '02'} title="Experience" id="experience-title">
        <div className="mt-8 ml-[45px] max-[641px]:ml-0">
          {experience.map((company) => (
            <article key={company.name} className="relative pl-10 not-last:pb-10 max-[641px]:pl-7">
              <svg aria-hidden="true" viewBox="0 0 16 160" preserveAspectRatio="none" className="absolute top-6 left-0 h-[calc(100%-16px)] w-4 text-accent [article:last-child_&]:hidden" fill="none" stroke="currentColor">
                <path d="M8 0C11 37 4 76 8 108Q10 125 8 160" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
              </svg>
              <svg aria-hidden="true" viewBox="0 0 16 18" className="absolute top-2 left-0 w-4 text-accent" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                <path d="M11 3C4-1-2 10 4 15S20 8 12 3Q9 1 6 3" />
              </svg>
              <p className="m-0 mb-1 w-fit -rotate-2 font-note text-[22px] leading-8 text-accent">{company.period}</p>
              <div className="flex flex-wrap items-center justify-between gap-x-[20px] gap-y-[5px]">
                <ExternalLink href={company.href} className="group/company inline-flex items-center gap-[5px] font-heading text-[18px] font-bold tracking-[-.03em] text-heading hover:text-accent">
                  {company.name} <ArrowUpRight size={15} className="text-muted group-hover/company:text-accent" />
                </ExternalLink>
                <p className="m-0 text-[13px] text-muted">{company.role}</p>
              </div>
              <p className="mt-[8px] mb-0 max-w-[620px] text-[14px] leading-[1.7] text-muted">{company.description}</p>
              <Link to={company.story} viewTransition className="mt-[10px] inline-flex items-center gap-[5px] text-[12px] font-semibold text-heading hover:text-accent">{company.storyLabel} <ArrowUpRight size={13} aria-hidden="true" /></Link>
            </article>
          ))}
        </div>
      </Section>

      <Section index={posts.length ? '04' : '03'} title="Everyday tools" id="stack-title">
        <dl className="mt-8 ml-[45px] grid gap-5 max-[641px]:ml-0">
          {Object.entries(everydayTechnologies).map(([group, tools]) => (
            <div key={group} className="grid items-center gap-2 min-[600px]:grid-cols-[160px_1fr]">
              <dt className="flex items-center justify-between font-note text-[23px] text-accent">
                <span className="-rotate-2">{group}</span>
                <svg aria-hidden="true" viewBox="0 0 22 40" className="mr-3 h-10 max-[600px]:hidden" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M18 2C4 1 16 18 3 20C17 21 5 38 18 38" />
                </svg>
              </dt>
              <dd className="m-0 flex flex-wrap gap-2">
                {tools.map((technology) => <TechnologyLabel name={technology} key={technology} />)}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section index={posts.length ? '05' : '04'} title="Get in touch" id="connect-title" className="mb-[120px] max-[641px]:mb-[85px]">
        <p className={sectionDescriptionClasses}>Have an idea in mind or just want to say hello? Drop me a line.</p>
        <a href={socialLinks.email.href} className="group/email ml-[45px] inline-flex items-center gap-[10px] border-b border-heading pb-[4px] font-heading text-[clamp(18px,4vw,25px)] font-bold tracking-[-.035em] text-heading hover:border-accent hover:text-accent motion-safe:transition-[color,translate,scale] motion-safe:duration-[200ms,250ms,120ms] motion-safe:ease-[ease,var(--ease-editorial),ease] motion-safe:active:scale-[.97] max-[641px]:ml-0">
          {email} <ArrowUpRight size={19} strokeWidth={1.7} className="text-accent motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[ease] motion-safe:group-hover/email:translate-x-px motion-safe:group-hover/email:-translate-y-px motion-safe:group-focus-visible/email:translate-x-px motion-safe:group-focus-visible/email:-translate-y-px" />
        </a>
        <div className="mt-[32px] ml-[45px] flex flex-wrap gap-[24px] max-[641px]:ml-0">
          {contacts.map((contact) => {
            const Icon = socialIcons[contact.icon]
            const ContactLink = contact.external ? ExternalLink : 'a'
            return (
              <ContactLink key={contact.label} href={contact.href} className={socialLinkClasses}>
                <Icon size={16} /> {contact.label} <ArrowUpRight size={13} className="text-muted" />
              </ContactLink>
            )
          })}
        </div>
        <svg role="img" aria-label="Adrià" viewBox="0 0 204 90" className="mt-9 ml-[45px] w-[164px] -rotate-6 text-accent max-[641px]:ml-0" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 67C29 59 64-5 68 9S42 91 56 60M15 49Q41 38 82 43" />
          <path d="M87 46C86 33 65 51 71 59S106 19 103 13 78 66 90 60Q99 56 107 42L103 58Q119 34 121 43T134 44C118 68 137 57 144 47C156 32 162 44 151 52S136 56 145 47M160 42C144 70 174 51 194 43M137 34l2-3M147 27l8 8" />
          <path d="M23 77Q97 60 198 65M84 76Q121 69 162 71" strokeWidth="1.5" />
        </svg>
      </Section>
    </PageContent>
  )
}
