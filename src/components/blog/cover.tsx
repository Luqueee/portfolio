const covers = {
  'feature-boundaries-in-react': (
    <>
      <g transform="rotate(-3 60 70)">
        <path d="M13 49Q57 46 106 49L105 95Q60 93 14 96Z M15 59H105M21 54h1m5 0h1m5 0h1" />
        <text x="60" y="83" className="font-mono text-[16px]">&lt;JSX /&gt;</text>
      </g>
      <path d="M113 70q27-5 53-1m-9-6 10 6-10 5" />
      <path d="M223 35Q254 53 273 71L223 106Q199 92 176 70Z" />
      <text x="224" y="78">check</text>
      <g className="text-accent">
        <path d="M223 111C218 159 56 169 53 104m-5 10 5-11 7 11" />
        <text x="140" y="133" transform="rotate(-5 140 133)">try again</text>
        <path d="M242 111l11 11m0-12-11 12M221 29Q203 7 172 18m46 4 3 8-10-1" />
        <text x="125" y="26" transform="rotate(-4 125 26)">our rules</text>
      </g>
    </>
  ),
  'keeping-kenabot-services-maintainable-with-contracts': (
    <>
      <g transform="rotate(-4 62 77)">
        <path d="M30 26L91 27 109 45 107 113Q70 111 29 114ZM91 28L90 46 108 45M41 54l54-1M41 66h37M41 78l50 1M42 92h25" />
        <text x="68" y="139">OpenAPI</text>
      </g>
      <g className="text-accent">
        <path d="M116 69C151 67 142 30 180 33m-8-6 9 6-10 5M116 70Q143 69 178 77m-7-7 9 7-11 4M116 71C146 78 142 124 181 126m-7-7 8 7-10 5" />
        <path d="M184 144q39-6 92-4m-80 7 37-3" />
      </g>
      <text x="230" y="39" transform="rotate(-3 230 39)">Go client</text>
      <text x="231" y="84">TS types</text>
      <text x="233" y="130" transform="rotate(-3 233 130)">Fiber routes</text>
    </>
  ),
}

export function BlogCover({ slug }: { slug: string }) {
  if (!Object.hasOwn(covers, slug)) return null
  return (
    <svg aria-hidden="true" viewBox="0 0 292 160" className="w-full max-w-[272px] justify-self-center font-note text-[21px] text-heading [&_text]:fill-current [&_text]:stroke-none" textAnchor="middle" stroke="currentColor" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {covers[slug as keyof typeof covers]}
    </svg>
  )
}
