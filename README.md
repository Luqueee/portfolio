# luqueee's Portfolio

A personal portfolio built with React, React Router, Vite, and Tailwind CSS 4. Its editorial design draws inspiration from the simplicity of antfu.me, with its own content and identity.

## Development

Use Bun 1.4.2 (the version declared in `package.json`). When running with Node.js, React Router 8 requires Node 22.22 or newer. React and React DOM must be 19.2.7 or newer.

Routing uses React Router 8 in Data Mode: import routing APIs from `react-router` and the browser `RouterProvider` from `react-router/dom`. The prerender script uses `StaticRouter` from `react-router`. There is no `react-router-dom` dependency or React Router framework plugin.

```bash
bun install
bun run dev
```

`bun run build` checks TypeScript, builds the client, and prerenders the routes defined in `src/app/routes.tsx`, including published blog posts and docs pages, into `dist/`. Pages have readable HTML before JavaScript executes. `bun run preview` serves the production output locally.

## Architecture and styling

- `src/main.tsx`: browser bootstrap; hydrate known prerendered routes and render unknown-path fallbacks without hydrating unrelated HTML.
- `src/app/`: shared route definitions, site layout, and client metadata updates. `routes.tsx` supplies browser routes and prerendering; `seo.ts` composes the published blog and docs catalogs with the metadata functions.
- `src/pages/`: route-level Home, Projects, Blog, Docs, and article views.
- `src/components/`: grouped by purpose: `blog/`, `docs/`, `diagrams/` (Mole, Kivgraph, Nestlet, Tinfra, Kenabot and shared primitives), `experience/`, `home/`, `shared/`, and `layout/`.
- `src/data/`: project catalog, Markdown article imports, profile, technologies, experience, and contact links.
- `src/hooks/`: route-driven scrolling and viewport reveal effects, with observer/listener cleanup and reduced-motion support.
- `src/lib/seo.ts`: metadata and structured-data generation, parameterized by published blog posts and docs pages.
- `content/projects/`: article content, independent of the presentation layer.

Tailwind runs through `@tailwindcss/vite`; component styling lives in utility classes alongside the markup. `src/styles.css` contains the Tailwind import, shared `@theme` typography/color/easing tokens, global base styles, and keyframes/view transitions only. There is no component stylesheet or `@apply` layer. Project list class names remain semantic hooks, not styling selectors.

Edit theme tokens for site-wide design changes, shared components for repeated UI, and page modules for view-specific layout. Keep complete utility class strings rather than dynamically constructing Tailwind class names. Reveals remain readable in prerendered HTML before JavaScript runs and respect changes to `prefers-reduced-motion`.

Page content and the footer share a 900 px maximum width, with 24 px margins on each side of narrow viewports. The native Mole diagram uses that same content width without breakout margins, keeping headings, article text, diagrams, and the footer aligned.

## Spotify now playing

The home page shows “Listening to · Spotify” beneath the introduction while the owner's account is actively playing a track. It displays unchanged album artwork, the title, artists, and a link back to Spotify. Paused/idle playback, ads, podcasts, local files without a Spotify link, and API failures hide the block rather than display stale listening activity.

The listening block is a minimal inline row without a card background, border, or outer padding, aligned with the introduction. When visible, it leaves 32 px before Featured projects; without a song, the original section spacing is preserved.

`api/now-playing.ts` is a Vercel Node function using a Web Standard handler. `server/spotify.ts` refreshes the owner's access token server-side and returns only public track fields. Secrets never use a `VITE_` prefix or enter the client bundle. Successful playback responses are cached by the CDN for 15 seconds without stale-while-revalidate; browsers poll every 30 seconds while visible and refresh when returning to the tab. Spotify rate limits honor `Retry-After`. Playback updates can therefore take up to roughly 45 seconds to appear.

The function's runtime import uses `../server/spotify.js`: TypeScript resolves the source `.ts` file, while deployed Node ESM resolves the emitted `.js` file. Extensionless relative imports can pass Vite/Bun checks but fail at function startup with `ERR_MODULE_NOT_FOUND`; verify server entry points by executing their emitted JavaScript with Node.

### Connect your account

1. Create an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard). Register **exactly** `http://127.0.0.1:8888/callback` as its redirect URI; if the app is in development mode, ensure your account is permitted to use it.
2. Store `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` in the ignored `.env.local` file, using `.env.example` as a key reference. Never commit the actual credentials.
3. Run `bun run spotify:authorize` from the repository. Open the printed authorization link and approve **only** `user-read-currently-playing`. The callback runs on loopback, validates OAuth state, and writes `SPOTIFY_REFRESH_TOKEN` into `.env.local` with owner-only file permissions. It does not print the token or send it to the browser.
4. Restart `bun run dev` (or `bun run preview`) and play a song. Both local servers mount the same API handler used by Vercel.
5. Set those three server-only variables in the Vercel project's environment settings for the desired environments, then redeploy. Deploy the repository through Vercel: uploading only `dist/` does **not** deploy the function.

Spotify authorization is required once per refresh-token lifetime. [Spotify currently documents a six-month lifetime](https://developer.spotify.com/documentation/web-api/tutorials/refreshing-tokens); rerun the command and update the Vercel token when it expires or is revoked. Revoking access in Spotify or removing the environment variables disables the integration. The current song becomes public to all portfolio visitors.

The endpoint returns `{ track: null }` for inactive/unsupported playback, `503` for missing configuration or upstream failure, and `429` with `Retry-After` when Spotify limits requests. The browser hides the block for all unavailable states. No fake track is shipped or prerendered.


## Project stories

Mole, Kivgraph, Nestlet, Tinfra, and Qwen on A10 each have a Markdown article in `content/projects/`. Edit `mole.md`, `kivgraph.md`, `nestlet.md`, `tinfra.md`, or `qwen-a10.md` to change the story, then rebuild; use `##` for article sections because the page supplies its own `h1`. The project title, short summary, canonical path, and SEO description live in `src/data/projects.ts`. `src/data/articles.ts` imports the Markdown files as raw text and `src/pages/project-article.tsx` renders them with `react-markdown`, while `scripts/prerender.ts` produces static HTML for direct links and crawlers. Project names on the home and projects pages link to these stories; Website/Documentation and GitHub remain external links. An optional `websiteLabel` customizes the external resource label for projects without a standalone website.

Nestlet and Tinfra use `[nestlet-diagram:kind]` and `[tinfra-diagram:kind]` markers. Most of their figures are data passed to `src/components/diagrams/flow-diagram.tsx`, which lays out up to four steps, an optional final branch and selectable cases for desktop and mobile. `src/data/nestlet-diagram-sources.ts` and `src/data/tinfra-diagram-sources.ts` pin the inspected revisions; refresh the revision and line ranges together when updating claims.

For another project, add its data in `src/data/projects.ts` and its Markdown file and import in `src/data/articles.ts`. The typed article map requires content for every project slug. Client routes, prerendered pages, and the production sitemap are generated from the same project-backed route definitions.

The Qwen on A10 story documents the [qwen38-a10-llamampere repository](https://github.com/Luqueee/qwen38-a10-llamampere), including the NaN-tic internship context, Tryton quality task, frozen inference replay, final configuration, and measurement limits. Its linked documentation and archived comparison are the sources for performance claims; distinguish historical experiments from the final serving spec when updating the article.

Mole's story explains its purpose before detailing how it works. Seven inline `[mole-diagram:kind]` paragraphs in `content/projects/mole.md` render native figures through `src/components/diagrams/mole/article-diagram.tsx`: TCP traffic, startup, discovery, recovery, local operations/logs, clipboard HTTP and delivery. Shared SVG primitives provide rounded icon badges, custom browser/service/server glyphs, the existing Mole brand icon, and curved or rounded connectors with directional endpoints. Local/remote regions use subtle theme-based gradients instead of dotted frames; packet paths follow the same curves as their wires. Typography and colors inherit the portfolio theme, with distinct mobile layouts. There is no diagram image, iframe, standalone viewer, component explorer or global mesh.

Desktop traffic regions have equal dimensions, centered headings and symmetric node positions. Keep operation-branch labels clear of the curves and the log flow on its own vertically separated row; check text/text and text/wire intersections on both responsive layouts when changing coordinates.

`src/data/mole-diagram-sources.ts` records inspected implementation ranges from Mole's `main` at `8ceb33fe75b468efb86624685d8a4e4f4dd794ee`. Each figure exposes its pinned source links under a closed disclosure. Refresh the revision and citations together when updating claims. Keep clipboard HTTP separate from SSH, optional admin separate from forwarding, text/logfmt logs separate from JSON status, and fallback discovery transports separate from the shared forwarding client.

`src/components/diagrams/mole/traffic-simulation.tsx` uses the deterministic reducer in `src/lib/mole-simulation.ts`, not real processes, requests, probes or telemetry. The local/remote topology supports play/pause, single steps, reset, finite request/response packet travel, service changes, SSH interruption/recovery and handled-signal shutdown. Additional setups and step explanations stay in closed disclosures. Auto-discovery, explicit pins and fallback probes retain their different reconciliation rules. Playback settles at stable running or stopped and pauses when the page is hidden; reduced-motion mode shows a static destination instead of packet travel. Setup/reconnect assume success; neither request replay nor graceful Windows forced termination is promised.

Run `bun test tests/mole-simulation.test.ts` for consumer-visible boundaries: authoritative pruning, fallback retention/addition, explicit pins, guarded requests, transport recovery without listener replacement, and local shutdown without stopping remote services.

Kivgraph's story uses six `[kivgraph-diagram:kind]` markers for indexing, language engines, cross-repository identity, snapshot publication, MCP/source queries and the independent HTTP viewer. `src/components/diagrams/diagram-primitives.tsx` is shared with Mole; retain the established icon badges, theme tokens and separate mobile geometry rather than adding a standalone viewer or diagram image.

`src/data/kivgraph-diagram-sources.ts` pins implementation citations to Kivgraph `main` at `259fb0081ebbd5f07faa703a77d7a0c86c35978c`. The article distinguishes full rebuilds with cached analysis from incremental graph mutation, canonical LadybugDB from immutable query snapshots, recorded completeness from universal absence, and live file reads from indexed relationships. Preserve the explicit research limitation: reliable net token savings over long agent conversations were not demonstrated.

Language selection explains the adapter and its confidence boundary. The query selector switches the actual drawn path between snapshot relationships and `get_source` file reads. `KivgraphPublicationDiagram` is an illustrative, manually controlled state transition, not a real index: preparing or failing a candidate retains the serving generation, successful publication advances it, and reset returns to the example baseline. Smoke both success/failure paths and text/wire separation across responsive layouts when updating it. The viewer section must retain the unauthenticated network-bind warning and explicit loopback example.

## SEO and deployment

See [Tinfra discovery operations](docs/discovery.md) for release checks, demo refreshes, old-domain redirects, indexing, event privacy and the repeatable assistant evaluation.

- Canonical origin: `https://luqueee.dev`. Change `src/lib/seo.ts` and `public/robots.txt` if the domain changes; the build generates `dist/sitemap.xml` from the routes, with `lastmod` only for dated blog posts.
- `src/lib/seo.ts` owns per-page titles, descriptions, Open Graph/Twitter metadata, and JSON-LD; `src/app/seo.ts` supplies the blog and docs catalogs to browser navigation and prerendering. Vite injects home metadata during development/build, then `scripts/prerender.ts` writes each page.
- The build also writes, from the same content: `llms.txt`, `llms-full.txt`, `docs/<library>/llms.txt`, `docs/<library>/llms-full.txt`, `rss.xml`, `404.html` and an `index.md` next to every docs page, post, project and experience page (`src/app/publications.ts`). `vercel.json` serves the Markdown and full-text files with `X-Robots-Tag: noindex` so they do not compete with the HTML pages, and caches `/assets/` for a year.
- Internal links use the canonical trailing-slash form; import `Link` and `NavLink` from `src/components/shared/link.tsx`.
- Run `bun run build` and then `bun test`: `tests/built-site.test.ts` checks titles, canonicals, JSON-LD, links, the sitemap, `llms.txt` and the feed in `dist/`.
- `public/og.png` is the 1200×630 social preview rendered from `public/og.svg`. `public/robots.txt` points to the generated sitemap at `/sitemap.xml`.
- Deploy the **contents of `dist/`**, serving each listed route from its matching `index.html` (including the project article directories). Preserve `robots.txt`, `sitemap.xml`, `404.html`, `og.png`, `favicon.png`, and `apple-touch-icon.png` at the origin root. The site icons are resized and cropped from the supplied `logo-portfolio.png`. Unknown paths should return HTTP 404 rather than a 200 response with home-page metadata.
- After deployment, verify the public responses for every sitemap URL and submit the sitemap to your search engine webmaster tools; local builds do not establish that production is deployed or indexed.
- Vercel Web Analytics is mounted once in `src/app/site-layout.tsx` using `@vercel/analytics/react`, covering all client routes. Enable **Web Analytics** in the Vercel project dashboard and redeploy to activate the hosted `/_vercel/insights/*` endpoints. Local preview verifies script injection, not production data collection.

The homepage and `/projects` show [Tinfra](https://tinfra.dev/), [Nestlet](https://github.com/Luqueee/nestlet), [Mole](https://mole.luqueee.dev/), [Kivgraph](https://kivgraph.dev/), and [Qwen on A10](https://github.com/Luqueee/qwen38-a10-llamampere), in the order of `src/data/projects.ts`, in a minimal single-column editorial list, without technology labels beside the titles. Each padded card links to its story through the title's stretched link; resource links remain independently clickable above that overlay. Project kinds remain on their article pages. Experience links are separate from project entries.

Every project except Qwen on A10 has an optional `icon` in `src/data/projects.ts`, displayed decoratively at 28 × 28 px beside their card titles on both lists. The marks are served locally from `public/images/<project>/`; projects without an icon keep their text-only title.
Mole's transparent mark sits on a dark rounded background with 2 px of padding to visually match Kivgraph's icon tile; both retain the same 28 px outer size.

Neither list shows screenshots. Mole's icon is a 96 × 96 WebP at quality 90; Kivgraph's is a small SVG.

The site uses a charcoal dark theme throughout, without a theme switcher. The homepage starts directly with its introduction heading; the footer contains only the copyright.

Page navigation, first-load content, project hover states, and sections entering the viewport use subtle transitions. CSS-only microinteractions add sliding underlines to project actions, 1 px directional arrow movement on link hover and keyboard focus, a small press response on links, and a subtle brand tilt. These additions run only when `prefers-reduced-motion: no-preference`; reduced-motion preferences disable the animation.

The dotted background moves at 8% of scroll speed through `useBackgroundParallax`. A passive scroll listener schedules at most one animation-frame update, writes a CSS transform offset without React renders, and wraps within the repeated 17 px pattern to keep the fixed layer small. Reduced-motion preferences disable the effect, including when changed while the page is open; listeners and frames are cleaned up on unmount.

Technology logos are served from [SVGL](https://svgl.app/), using dark-background variants where available.

## Blog

Write English articles as `content/blog/<slug>.md`. Each file starts with YAML frontmatter containing `title`, `description`, a quoted `date` in `YYYY-MM-DD` format, `tags`, and `draft`. Drafts are excluded from the site and production output; files committed to a public repository are still public. Use Markdown headings beginning with `##`, fenced code blocks with a language, quotes, lists, images, and GFM tables. Put article images in `public/images/blog/<slug>/`.

The Vite blog plugin validates content and provides the published catalog to the shared routes. The production prerender writes the blog index, each article, their metadata, and a sitemap generated from the same routes.

## Docs

Library documentation lives in `content/docs/<library>/<slug>.md`, where the library is `tinfra` or `nestlet`; slugs may be nested. Tinfra docs are published at https://tinfra.dev/: a library with a `url` in `src/data/docs.ts` is validated but not built, and `vercel.json` permanently redirects `/docs` and `/docs/tinfra/…` there. `index.md` is served at `/docs/<library>` and every other file at `/docs/<library>/<slug>`. Each file starts with YAML frontmatter containing `title`, `description`, `group` (sidebar heading), and `order` (unique integer per library; it sets the sidebar and previous/next order). The body is GitHub Markdown without an h1, raw HTML, or MDX, with sections starting at `##`. Code fences accept a file name and marked lines, as in ```` ```ts title="users.test.ts" {3-4} ````. Link between pages with absolute `/docs/...` paths.

The Vite docs plugin fails the build on invalid frontmatter, a duplicate `order`, or an internal docs link to a page that does not exist. Libraries are listed in `src/data/docs.ts`. Unlike the rest of the site, docs code blocks are light when the system is in light mode.

### Nestlet docs

- Guides do not state the current version: install commands are unpinned and point to the changelog. Write only fixed minimums, such as "host 0.7.6 or later". `src/data/nestlet-release.json` sets the version of the reference pages, the example checks and the structured data.
- `content/docs/nestlet/changelog.md` is generated from the GitHub releases of `Luqueee/nestlet`: stable `v*` tags are the host and CLI, `sdks/typescript/v*` tags the SDKs. `.github/workflows/nestlet-changelog.yml` regenerates it hourly (or on manual dispatch) and commits to `main` when it changed; edit release notes, not the page. GitHub disables scheduled workflows after 60 days without repository activity.
- Each example has one source under `content/examples/nestlet/<id>/`. An empty fence with `src="nestlet/<id>/<file>"` (and optionally `lines="4-12"`) includes it.
- Consecutive fences with `tab="TypeScript"`, `"Python"`, `"Go"`, `"CLI"` (or `"Linux"`, `"macOS"`, `"Windows"`) render as one tab group.
- `languages: [typescript, python, go, cli]` in the frontmatter lists a page in those `docs/nestlet/<language>/llms.txt` indexes; omit it for pages every language needs.
- `[nestlet-demo:<id>]` on its own line renders `content/demos/nestlet-<id>/demo.json`. Its line ranges point into the examples, so recheck them after editing one.

```sh
bun scripts/nestlet-changelog.ts            # regenerate the changelog (GITHUB_TOKEN optional)
bun scripts/nestlet-reference.ts            # regenerate the four reference pages from the published packages
bun scripts/nestlet-reference.ts --check    # fail when they are outdated (CI)
bun scripts/check-nestlet-examples.ts       # type-check and compile every example (CI)
bun scripts/check-nestlet-examples.ts --run # also run them: needs KVM, never run in CI
```

All but the changelog also need npm, Python 3.11 or later and Go; all need network access. After a release, change `src/data/nestlet-release.json`, regenerate the reference and run the examples.

### Measuring discovery

Nothing here is measured by the build. After a deployment:

- Google Search Console: verify `luqueee.dev`, submit `https://luqueee.dev/sitemap.xml` and watch queries and clicks for `/docs/nestlet/`.
- Bing Webmaster Tools: verify the site, submit the sitemap, and read the AI Performance report for citations in Copilot answers.
- Context7: register the docs so coding agents can query them, and recheck the entry after a release.
- Traffic: count crawler requests (GPTBot, ClaudeBot, PerplexityBot and similar, from Vercel's request logs) separately from people arriving from an assistant (referrers such as `chatgpt.com` or `perplexity.ai`, in Web Analytics). A crawl is not a visit, and neither shows that an assistant recommended Nestlet.
