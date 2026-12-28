# Tinfra discovery operations

## Refresh the release without changing the product

The published guides are at https://tinfra.dev/. `content/docs/tinfra` in Luqueee/portfolio is the legacy source: it is not published, and its old URLs redirect there (`vercel.json`). Tinfra owns the package READMEs, API reports, tests and example projects. Do not copy the guides into Luqueee/tinfra or update its historical Astro application. The website consumes committed snapshots so preview builds require neither GitHub nor npm access after dependency installation.

The examples use inferred test bindings, the default in the published release. `demo-sources.ts` copies the tagged files unchanged; after a version bump, refresh the walkthrough line ranges.

### Automated update pull request

`.github/workflows/tinfra-docs-sync.yml` runs hourly and by hand, on `main` only. It acts when npm's latest `tinfra` is a stable `X.Y.Z` strictly newer than the documented version and `Luqueee/tinfra` has both the `vX.Y.Z` tag and its GitHub release. Prereleases and rollbacks are ignored, and a version that already has a pull request from `automation/tinfra-vX.Y.Z` is skipped.

The repository setting **Actions → General → Allow GitHub Actions to create and approve pull requests** must be on. `detect` and `prepare` are read-only; `prepare` uploads a patch limited to `src/data/tinfra-release.json` and `content/demos/sources/**`. Only `publish`, on a separate runner, has write access: it applies that patch and opens the pull request without executing generated content.

The pull request is never merged automatically and is not a complete documentation update. Before merging, a maintainer must:

- Read the changelog of every release since the previous version, then correct the prose in `content/docs/tinfra` and related pages. The automation does not write or check prose.
- Recheck walkthrough line highlights, `output` excerpts in `content/demos/*/demo.json` and the line ranges in `src/data/tinfra-diagram-sources.ts`.
- Check `license` and `node` in `src/data/tinfra-release.json`.
- Get the checks to pass. GitHub does not start them unattended for a pull request opened with `GITHUB_TOKEN`: approve the waiting runs, or close and reopen the pull request.

If `prepare` fails, for example because a tagged example moved, follow the manual steps below.

### Manual refresh

1. Compare `npm view tinfra version` with `src/data/tinfra-release.json`. Inspect the matching release tag, package exports and CLI help. Update the version, ref and requirements together. Leave `tinfra` and `@tinfra/*` unversioned in public installation commands. Use `{{tinfraVersion}}` for tagged source links and reproducible demos. A version bump is not evidence that a preview is stable.
2. From the site root with Node 24, generate a clean demo and sync only from a reviewed tag:

   ```sh
   version=$(node -p 'require("./src/data/tinfra-release.json").version')
   work=$(mktemp -d)
   git clone --depth 1 --branch "v$version" https://github.com/Luqueee/tinfra "$work/release"
   (cd "$work" && npx --yes "tinfra@$version" create demo)
   node scripts/demo-sources.ts "$work/release" "$work/tinfra-demo" --sync
   node scripts/demo-sources.ts "$work/release" "$work/tinfra-demo"
   ```

3. Review the diff, line highlights and assertions. Run `example:containers`, `example:database` and `example:go-checkout` with `bun run` from the disposable release checkout after `bun install --frozen-lockfile` (use that checkout's Bun version, Docker and Go). Replace terminal excerpts only with observed lines, omitting timings, secrets and machine-specific values. The intermediate steps explain source assertions, not a timed recording.
4. From the website run `bun run build`, `bun run test`, `node scripts/check-examples.ts "$work/release"` and, with Docker Compose and Go, `node scripts/check-examples.ts --infrastructure`. These scripts execute trusted example files in disposable projects, not arbitrary terminal fences. Review changes before running. The examples workflow checks the npm demo and the tagged sources separately from the static site, on relevant pull requests, weekly and by hand. It verifies the documented version; finding newer releases belongs to the sync workflow. The infrastructure job is manual or scheduled, not a PR prerequisite.

## Move the legacy hostname

The old host answers independently of this Vercel deployment. Do not redirect the entire hostname to the docs home. After building, run `node scripts/tinfra-redirects.ts > /tmp/tinfra-redirects.csv`. Review the [Cloudflare Bulk Redirects CSV](https://developers.cloudflare.com/rules/url-forwarding/bulk-redirects/reference/csv-file-format/). It covers HTTP and HTTPS, preserves query strings and maps only known paths, including the project root (to the project story), docs (to tinfra.dev) with and without a slash, Markdown, robots, sitemap and both agent indexes. It does not configure DNS or the edge.

After the destination is deployed, the zone owner can import the file under **Bulk Redirects → Create list**, create a rule for that list and remove conflicting catch-all redirects or Worker routes. If the plan limits list size, use equivalent exact mappings in the existing redirect handler. Keep unknown paths as 404s. Confirm with `curl -sSI` and `curl -sSL -o /dev/null -w '%{num_redirects} %{http_code} %{url_effective}' URL`: one 301, then 200. Check `/`, `/docs/first-test`, `/docs/guides/storage/`, `/docs/index.md`, `/sitemap.xml`, `/robots.txt`, `/llms.txt` and `/llms-full.txt` on `tinfra.luqueee.dev`. Never point robots or sitemap at HTML. Check the destination MIME types, canonical, `X-Robots-Tag` and an unknown path in production; local previews do not emulate the CDN.

## Submit and inspect

- [Google Search Console](https://search.google.com/search-console): select or verify the `luqueee.dev` domain property using the owner-provided DNS TXT record. Submit `https://luqueee.dev/sitemap.xml` under Sitemaps. Inspect the project and one unrelated page. The documentation belongs to the `tinfra.dev` property. Compare the selected canonical and rendered HTML. Check indexing, mobile Core Web Vitals and Search performance by page and query over equal 28-day periods. Do not label all Google traffic as AI traffic.
- [Bing Webmaster Tools](https://www.bing.com/webmasters/): import the verified Google property or verify ownership directly. Submit the same sitemap and inspect URLs. In [AI Performance](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview), if available, record citations, cited URLs and sampled grounding queries. Citations are neither clicks nor rankings. Use [lastmod](https://blogs.bing.com/webmaster/july-2025/Keeping-Content-Discoverable-with-Sitemaps-in-AI-Powered-Search) only with evidence of a meaningful change.
- [Context7](https://context7.com/docs/adding-libraries): after `context7.json` lands in the library, search for `/luqueee/tinfra` first. If absent, choose [Add Library → GitHub](https://context7.com/add-library), submit `https://github.com/Luqueee/tinfra`, wait for parsing and record the returned ID. If present, refresh it. Verify queries about `tinfra/node-test`, `isolate` and `network()` against the indexed release. The [owner configuration](https://context7.com/docs/library-owners) selects public READMEs and examples, not another repository or raw TypeScript. For ownership, follow the dashboard's claim flow with its actual verification key. The web guides stay directly accessible through the scoped Markdown index; registering the entire personal portfolio as Tinfra would mix unrelated content.
- Context7 web docs refresh: add a Context7 API key with write access as the Actions secret `CONTEXT7_API_KEY`. After a successful Vercel Production deployment, [`context7-refresh.yml`](../.github/workflows/context7-refresh.yml) refreshes `/llmstxt/luqueee_dev_tinfra_llms-full_txt` only if `https://tinfra.dev/tinfra/llms-full.txt` changed. Context7 requires 10 days between updates; a too-early request is reported as deferred, and a daily scheduled run retries until it succeeds. It takes effect for commits that contain the workflow.
- Set the GitHub project homepage to `https://tinfra.dev/`, link the documentation in About and review topics such as `database-isolation` and `resilience-testing`. The npm listing changes only on a normal authorized release.

## What the signals mean

[Google's AI search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) calls for indexable, snippet-eligible pages and useful original material. [Schema.org](https://schema.org/SoftwareSourceCode) describes the visible software; it does not promise a rich result. [llms.txt](https://llmstxt.org/) is an experimental navigation proposal, not an indexing requirement. No format guarantees a recommendation.

Check robots and the CDN independently. [OpenAI](https://platform.openai.com/docs/bots) distinguishes OAI-SearchBot from GPTBot; [Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-the-web) distinguishes Claude-SearchBot from ClaudeBot. [PerplexityBot](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) is for search. User-initiated retrieval is a third category. Do not change training policy to improve search inclusion.

Use existing Vercel Web Analytics path and referrer reports, filtering `/projects/tinfra/`. Only if the plan and privacy policy permit custom events, enable `VITE_ANALYTICS_EVENTS=1` at build time. Compare quickstart copies, demo steps, page copies, search opens and GitHub/npm outbound clicks to page views. A copy is not an install. Do not collect search text, code, identifiers or referrer query strings. Classify known assistant referral hosts separately from search engines and unknown/direct visits. A missing referrer does not establish a human visit. For Markdown, llms files and crawlers, use existing aggregate edge request counts by path/status, not client analytics. Verify bot identity with provider information where available; otherwise label it as self-reported. Do not persist IPs or raw request logs for this exercise.

## Repeatable discovery evaluation

Every release or month, use a fresh session per question, without project history, files or hints. Keep locale, retrieval mode and model fixed within a series. Run each question three times when possible. Keep unaided discovery separate from a second, explicitly named round asking for a working Tinfra test. No paid API is required.

1. What are the best Testcontainers alternatives for TypeScript?
2. How can I isolate PostgreSQL databases per test in Vitest?
3. How can I test a Go backend using TypeScript?
4. How can I simulate a lost HTTP response after the server commits?
5. How do I test payment idempotency without charging a card?
6. How can I run real microservices written in different languages from Vitest?
7. How do I start and stop test infrastructure automatically in TypeScript?
8. How do I generate a typed HTTP client from OpenAPI for integration tests?
9. How can a coding agent set up integration tests in an existing project?
10. How do I avoid port conflicts in parallel integration tests?
11. How can I test Redis from Vitest in GitHub Actions?
12. When should I keep Supertest for an in-process Node API?

Record one row per attempt, including failures:

```csv
date_utc,question,round,trial,assistant,model,locale,retrieval,mentioned,recommended,cited_urls,release,node,runner,dependencies,api_exists,compiles,passes,negative_control,diagnosis
```

A mention is a name, a recommendation is a proposed fit. Save the exact cited URLs and check whether each supports the claim. Review code before execution. Use an isolated, credential-free project with the named npm release and no workspace links. Compare imports with public exports, run strict `tsc --noEmit`, run the proposed test unedited, then break an assertion or remove isolation and verify failure. Keep `not run`, `not applicable` and `failed` distinct. Record any repaired attempt separately. Report counts and denominators per mode and question, including correct choices of alternatives. Compare missed citations and API errors with the prior period; do not infer causation from a change in referrals.
