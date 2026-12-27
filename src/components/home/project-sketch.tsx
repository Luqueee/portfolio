import type { ProjectSlug } from '../../data/projects'

const sketches: Record<ProjectSlug, React.ReactNode> = {
  tinfra: (
    <>
      <path d="M12 58q34-3 68 0l-1 40q-33 2-66-1zM82 78l37-1m-9-6 10 6-10 6M123 57q33 2 66-1l1 43q-34-2-68 0zM192 78h35m-9-6 10 6-10 6" />
      <path d="M232 58c2-10 46-10 46 0s-44 10-46 0v40c2 11 45 10 46 0V58M232 78c3 9 43 9 46 0" />
      <text x="46" y="84">test</text>
      <text x="156" y="84">API</text>
      <g className="text-accent">
        <path d="M255 115C213 147 89 145 48 110m1 13-2-14 14 3" />
        <text x="152" y="128" transform="rotate(-3 152 128)">a new database</text>
      </g>
    </>
  ),
  nestlet: (
    <>
      <path d="M14 50q33-3 66 1l-2 52q-31-2-63 1zM14 66l65-1M87 77l39-1m-9-6 10 6-10 6" />
      <path d="M134 34q70-5 143 1l-2 88q-69 3-140-1z" strokeDasharray="7 6" />
      <path d="M161 62q45-3 91 0l-1 34q-45 2-89-1z" />
      <text x="47" y="92">OCI</text>
      <text x="206" y="85">your code</text>
      <g className="text-accent">
        <text x="206" y="24" transform="rotate(-3 206 24)">microVM</text>
        <text x="206" y="148" transform="rotate(3 206 148)">then thrown away</text>
      </g>
    </>
  ),
  mole: (
    <>
      <path d="M10 53q42-4 84 1l-2 48q-39-2-81 1zM198 54q41-3 82 0l-1 49q-40-3-80-1z" />
      <text x="52" y="84">localhost</text>
      <text x="239" y="84">server</text>
      <g className="text-accent">
        <path d="M96 66C130 52 164 52 196 66M96 91c33 14 67 14 100 0" strokeDasharray="6 5" />
        <path d="M196 78H99m10-7-11 7 11 7" />
        <text x="147" y="45" transform="rotate(-3 147 45)">SSH</text>
        <text x="147" y="130" className="font-mono text-[15px]">:3000</text>
      </g>
    </>
  ),
  kivgraph: (
    <>
      <path d="M67 48l62 27M69 112l60-25M163 76l58-32M164 86l57 29" />
      <path d="M52 30c22 1 23 30 0 30s-22-31 0-30M54 100c22 1 23 30 0 30s-22-31 0-30M237 23c22 1 23 30 0 30s-22-31 0-30M237 104c22 1 23 30 0 30s-22-31 0-30" />
      <g className="text-accent">
        <path d="M145 61c29 1 27 41 0 40s-29-41 0-40M147 65c23 3 22 31-2 32" />
        <text x="146" y="28" transform="rotate(-4 146 28)">change this...</text>
        <text x="146" y="147" transform="rotate(3 146 147)">what breaks?</text>
      </g>
    </>
  ),
  'qwen-a10': (
    <>
      <path d="M13 56q33-3 66 0l-1 45q-32 2-64-1zM87 79h45m-10-6 11 6-11 6" />
      <path d="M150 43q55-3 112 1l-2 71q-54 3-109-1zM168 43V31m24 12V30m24 13V31m24 12V30M169 116v11m24-11v12m23-12v11m24-11v12" />
      <text x="46" y="85">27B</text>
      <text x="206" y="76">A10</text>
      <text x="206" y="101">24 GB</text>
      <g className="text-accent">
        <text x="72" y="35" transform="rotate(-5 72 35)">does it fit?</text>
      </g>
    </>
  ),
}

export function ProjectSketch({ slug }: { slug: ProjectSlug }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 292 160" className="w-full max-w-[250px] justify-self-center font-note text-[21px] text-heading [&_text]:fill-current [&_text]:stroke-none" textAnchor="middle" stroke="currentColor" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {sketches[slug]}
    </svg>
  )
}
