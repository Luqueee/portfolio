import type { ProjectSlug } from '../../data/projects'

const projectNotes = {
  tinfra: (
    <span className="ml-6 inline-flex -rotate-2 items-center gap-2 max-[420px]:ml-3 max-[420px]:flex">
      <svg viewBox="0 0 24 24" className="w-5">
        <path d="M17 3 3 4 2 21 20 20 19 11M6 11l5 5Q17 5 23 2" />
      </svg>
      real databases, no mocks
    </span>
  ),
  nestlet: (
    <span className="ml-14 flex w-fit rotate-1 items-end gap-2 pb-1 max-[420px]:ml-4">
      <svg viewBox="0 0 54 37" className="w-12 self-start">
        <path d="M52 29Q6 35 7 2M1 13 7 2 16 12" />
      </svg>
      a fresh VM for every run
    </span>
  ),
  mole: (
    <span className="relative ml-8 inline-block -rotate-3">
      my daily driver
      <svg viewBox="0 0 156 46" className="absolute -left-[13%] -top-[14%] h-[135%] w-[126%]" preserveAspectRatio="none">
        <path d="M111 5C68-3 3 5 3 25S91 49 136 36C172 25 148 2 85 3" />
      </svg>
    </span>
  ),
  kivgraph: (
    <span className="ml-5 inline-flex -rotate-2 items-center gap-2 max-[420px]:ml-1 max-[420px]:flex max-[420px]:rotate-0">
      <svg viewBox="0 0 69 26" className="w-16 max-[420px]:w-7 max-[420px]:rotate-90">
        <path d="M67 9Q32-4 3 22M5 10 2 23 16 22" />
      </svg>
      how I navigate repos
    </span>
  ),
  'qwen-a10': (
    <span className="ml-10 inline-flex -translate-y-2 rotate-2 items-center gap-2 max-[460px]:ml-0 max-[460px]:flex max-[460px]:translate-y-0">
      <svg viewBox="0 0 27 27" className="w-6">
        <path d="M12 25 9 2M2 17 24 9M3 6l20 16M5 24 20 2" />
      </svg>
      how far can one GPU go?
    </span>
  ),
}

export function ProjectNote({ slug }: { slug: ProjectSlug }) {
  return (
    <span className="align-middle font-note text-[23px] font-semibold leading-[1.4] text-accent [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:stroke-[1.8] [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round]">
      {projectNotes[slug]}
    </span>
  )
}
