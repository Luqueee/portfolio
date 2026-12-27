import { BackLink, Lead, PageContent, PageHeading } from '../components/shared/page'
import { ProjectList } from '../components/home/project-list'
import { Reveal } from '../components/shared/reveal'

export function Projects() {
  return (
    <PageContent className="notebook mt-16 max-[641px]:mt-10">
      <PageHeading animate>
        <span className="relative">Projects
          <svg aria-hidden="true" viewBox="0 0 230 18" className="absolute -bottom-3 left-0 w-full text-accent" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M3 8q18 8 36 0t36 0 36 0 36 0 36 0 36 0" />
          </svg>
        </span>
      </PageHeading>
      <Lead className="mt-7 mb-0" animate>Things I built because I wanted to use them, or to find out how they work.</Lead>
      <Reveal>
        <ProjectList className="mt-12 mb-[35px]" />
      </Reveal>
      <BackLink to="/" className="mb-[100px]">Back to home</BackLink>
    </PageContent>
  )
}
