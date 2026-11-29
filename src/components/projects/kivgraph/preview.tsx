import { Link } from 'react-router'

export function KivgraphPreview() {
  return (
    <figure className="mt-[24px] mb-0 overflow-hidden rounded-[10px] border border-line bg-background">
      <Link to="/projects/kivgraph" viewTransition aria-label="Read the Kivgraph project story" className="relative z-[2] block">
        <img
          src="/images/kivgraph/website.webp"
          alt="The kivgraph.dev homepage: the headline “Know what breaks before your coding agent changes it.”, a short description, “try find_by_intent” and “install Kivgraph” buttons, and a macOS install command."
          width={1600}
          height={896}
          loading="lazy"
          decoding="async"
          className="block h-auto w-full"
        />
      </Link>
    </figure>
  )
}
