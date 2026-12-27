---
name: tinfra-docs
description: Write, edit or review Tinfra documentation so it reads like a careful engineer wrote it, not a model. Covers the docs pages in content/docs/tinfra of the portfolio repository. Use when adding or changing a docs page, rewriting docs after a Tinfra CLI or API change or a release, reviewing a docs diff, or when someone says the docs sound generic, robotic or AI-written.
license: MIT
metadata:
  version: "1.0"
---

# Tinfra docs

Tinfra docs exist so a developer can run a real test and know what it proved. Every page is judged on two things: the reader succeeds, and the text sounds like a person who knows the system wrote it.

Developers stop trusting docs that read like a model wrote them. The giveaways are well known: stock words (robust, seamless, leverage), stock moves (", ensuring…", "not just X but Y", "In summary") and sentences that would fit any product. Treat style as a correctness problem. A vague sentence is a missing fact.

Read [references/style.md](references/style.md) before writing anything. It is the core of this skill.

## Workflow

1. **Pick the reader and the page type.** Write one sentence: "A <reader> who wants to <job>." Choose one type from the table below. If the page needs two types, apply the split rules.
2. **Collect facts before prose.** Read the Tinfra source at `HEAD`, the published package, the CLI usage and the existing pages. Run every command you plan to show, in a clean copy, and keep the real output. A fact you cannot trace to code or a run gets `[VERIFY: what to check]` in the draft, never a plausible guess. Remove every `[VERIFY]` before publishing.
3. **Fill the template** for the page type from [references/templates.md](references/templates.md). Keep the order of sections.
4. **Write code samples** by [references/code-samples.md](references/code-samples.md).
5. **Style pass.** Run `.agents/skills/tinfra-docs/scripts/check-style.sh <files>` from the portfolio root, then do the manual passes in style.md section 6. The script flags candidates; you decide. Fix the sentence, not the word: if a flagged sentence has no fact left after you delete the stock word, delete the sentence.
6. **Fresh-reader test.** Give the page, and nothing else, to a subagent. Ask it what it would type first, what it expects to see, and where it would get stuck. Fix every place it guesses wrong.
7. **Check the page** against the checklist at the end of this file, run `bun run build` in the portfolio repository, then look at the page (`bun run preview`, or `bun run dev` while editing).

For a small fix (one wrong flag, one stale output), make the smallest edit and run steps 5 and 7 on that section only. Match the page you are in.

## Sources of truth

The Tinfra repository is a separate checkout (`/data/projects/tinfra` on this machine). Its working tree may hold unfinished changes, so read committed files with `git -C /data/projects/tinfra show HEAD:<path>`.

| Question | Read |
|---|---|
| Exports, types, defaults, doc comments | `packages/tinfra/etc/index.api.md` and the `vitest`, `node-test`, `bun-test` reports beside it; `packages/kit/etc/index.api.md`; `packages/workspaces/etc/index.api.md` |
| CLI commands and flags | `packages/cli/src/commands/options.ts` |
| Intended behavior | `openspec/specs/`, `docs/specification/TINFRA-SPECIFICATION.md`, `docs/decisions/` |
| Runnable code | `examples/` |

The specification also describes features that are not built, under names the code does not use. Confirm in the API reports that something exists before you document it.

### Published version and HEAD

Readers install from npm. `HEAD` can be behind the latest release or ahead of it, so compare both:

```sh
npm view tinfra version
npm view tinfra time --json
git -C /data/projects/tinfra show HEAD:packages/tinfra/package.json | grep '"version"'
```

If they differ, document the published behavior and tell the reader how to check what they have (`npm view tinfra version` for the latest, `npm ls tinfra` for the installed one). To read the published code, run `npm pack tinfra@VERSION` in an empty directory and read the `.d.ts` files in the tarball. `@tinfra/cli`, `@tinfra/kit` and `@tinfra/workspaces` are separate packages; check each one you document.

## Page types

Paths are under `content/docs/tinfra/`.

| Type | Reader's question | Title form | Tinfra pages |
|---|---|---|---|
| Landing | "What is this and where do I start?" | "Introduction" | `index.md` |
| Tutorial | "Show me it working." | Verb phrase naming the outcome | `first-test.md`, `examples/isolated-postgres.md` |
| How-to | "How do I get X done?" | Imperative verb + object: "Test an HTTP service" | `guides/http-contracts.md`, `guides/storage.md`, `guides/browser.md`, `guides/rpc.md`, `guides/resources.md`, `guides/projects.md`, `guides/generation.md`, `guides/workspaces.md`, `guides/kit.md` |
| Catalog | "Which example matches my case?" | Noun phrase: "Example projects" | `examples/catalog.md` |
| Reference | "What exactly does this accept and do?" | The thing looked up: "CLI" | `reference/cli.md` |
| Troubleshooting | "My run failed. Where do I look?" | "Diagnose a failed run" | `guides/troubleshooting.md` |
| Concept | "How does this work, and why?" | Noun phrase, never "Overview": "How Tinfra works" | none |

The troubleshooting page keeps the slug `guides/troubleshooting` but sits in the Reference group. Don't move it: the URL is public.

Rules that keep types apart (Diátaxis, Kubernetes):
- Tutorials and how-tos link to concepts instead of explaining them inline. One sentence of why is fine.
- Reference describes and stops. No narrative, no advice beyond one line per field. Link to the how-to.
- Concept pages have no numbered steps. They may end with one "try it" example.

### When to split a page

Split when any of these is true:
- Two sections serve readers with different prerequisites or different jobs, and neither needs the other.
- A how-to describes every method, option or default of an API. The list is reference; the how-to keeps the calls its task uses.
- A how-to needs more than two paragraphs on why something works that way. That is a concept page.
- Failures that belong to one topic pass about five entries. They get their own troubleshooting page.

`guides/storage.md` (three resource families plus client behavior) is the first candidate if it grows. Splitting adds a file and renumbers `order`; keep the old slug for the part most readers came for.

## Site conventions

`server/docs.ts` reads the pages and fails the build on a mistake. `src/pages/docs-article.tsx` renders them.

- A page is one file, `content/docs/tinfra/<slug>.md`. Slugs are lowercase words joined by single hyphens, and may be nested. `index.md` is `/docs/tinfra`; any other file is `/docs/tinfra/<slug>`. There is no menu file to edit.
- Frontmatter has exactly `title`, `description`, `group` and `order`. All are required and no others are allowed. `order` is an integer, unique within the library. It sets the sidebar order and previous/next; groups appear in the order of their first page. Current groups: Get started, Guides, Examples, Reference.
- Quote a frontmatter value that contains `: `, or YAML fails to parse it.
- The site renders `title` as the h1 and `description` under it as the lead. The body has no h1 and does not repeat the description. The description is one sentence that names the outcome.
- Sections start at `##`. `##` and `###` get anchors and appear under **On this page**; deeper headings get neither.
- Anchors follow `headingSlug` in `src/components/blog/blog-content.tsx`: lowercase, accents and punctuation removed, spaces and hyphens collapsed to one hyphen. ``## Compose helpers with `pipe` `` is `#compose-helpers-with-pipe`. A repeated heading gets `-1`, `-2`.
- Plain GitHub Markdown only: no MDX, imports, JSX or raw HTML. Tables work.
- Code fences take a language, then optionally `title="users.test.ts"` and marked lines such as `{1,3-4}`. See code-samples.md.
- Notes are blockquotes, at most three per page, starting with the situation they cover ("No port to configure: …"). If a note is something the reader must do, it is a step.
- Internal links are absolute: `[Test databases and caches](/docs/tinfra/guides/storage#object-storage)`. The link text names the destination, never "here" or "this page". The build checks that the page exists. It does not check `#anchors`, so follow each one in the browser.
- `scripts/prerender.ts` prerenders the pages during `bun run build`.

## Terminology

Use one name per thing. Do not vary words for style. When code and this table disagree, the code wins; fix the table.

| Use | For | Don't use |
|---|---|---|
| Tinfra | The product | TInfra, tinfra (in prose) |
| `tinfra` | The package and its command | the Tinfra CLI tool. `@tinfra/cli` is the package the command fetches; name it only for installation facts |
| project | The builder that `tinfra` returns, extended with `bind`, `value` and `use`, default-exported from `tinfra.config.ts` | environment, stack, fixture, suite, workspace |
| project file, `tinfra.config.ts` | The file that exports the project | manifest (that is Kit's `plan()` result) |
| binding | A named entry in a project: a resource, or a value made with `value` | dependency (except for a binding that another one needs), fixture |
| resource | What `bind` takes: `service()`, `container()`, `postgres()`, `external()` and the like. It describes something and is not running yet | provider (the adapter-author interface), instance |
| service | A resource made with `service()`: a process Tinfra starts from a command. Compose also calls its containers services; say "Compose service" there | server (fine for the program under test), process definition |
| job | A `job()`: a command that runs once | task, script |
| container | A `container()` resource or a Docker container | VM, sandbox |
| value | A binding made with `value`: an in-process object with a scope | fixture, resource |
| outputs, `ref` | The strings a resource exposes (`url`, `host`, `port`); `ref(db, 'url')` passes one to another resource | variables, placeholder |
| `needs` | The test option that lists the bindings a callback receives | injects, uses, requests (as field names) |
| plugin | What `use` registers, such as `docker()` | driver (database and browser adapters), extension |
| runner | The test runner that executes the tests: Vitest, `node:test`, `bun:test` | framework, harness |
| adapter | The `vitest`, `nodeTest` or `bunTest` object passed to `t.test`. Also a source or driver implementation; say which | plugin, integration |
| client | The object a test calls: `api.client`, `db.client`, `http.client()` | SDK, connection |
| contract | The declared shape of operations: `http.define`, or a generated or imported one | schema (one validator or database table), spec, types |
| source | The `source` option: where generation reads a contract or web model from. A clone of the repository is a "checkout" | source for a clone |
| generate | `tinfra generate`: write files derived from a source or Compose file | introspect, compile |
| introspect | `tinfra introspect <name>`: read a database catalog and write its schema | generate, discover |
| discover, observe | `tinfra discover-web` reads route files; observation drives a browser after consent | introspect, crawl |
| artifact | A file generation writes and owns (`.tinfra/…`, contracts, OpenAPI documents) | build output. "Generated file" is fine |
| drift | A generated file that differs from what its inputs produce now; `--check` reports it | staleness for observed web evidence, which `--check` calls unknown |
| external, borrowed | `external()` wraps something that already exists. Tinfra does not start, reset or stop it. "Owned" is the opposite | mock, remote (it can be local) |
| scope | How long a binding lives: `session` (one run), `suite` (one test file), `test` | worker or scenario scope (specification only) |
| session | One run that acquires and releases resources, as in `withSession` | context |
| isolation | `isolate: 'test'` or `'suite'`: a private copy of a migrated database | snapshot, reset |
| fresh | `fresh: 'test'` or `'suite'`: a new container resource per scope | isolated (that is a database copy) |
| workspace, `@tinfra/workspaces` | A remote or sandboxed place that runs one HTTP service: a Nestlet machine, a Microsandbox microVM, a container over SSH | a Bun or npm workspace in a page about this; say "monorepo package" |

Code, commands, flags, paths, environment variables, field and type names go in code font. Product UI labels go in bold. Nothing else is bold in prose.

## Checklist before publishing

1. The page has one type, one reader and one job, written down.
2. The title follows the type's form; headings are sentence case; task headings are imperative.
3. The description says what the reader will have done or learned, in one sentence, and the body does not repeat it.
4. Prerequisites are exact (versions, files, settings) and sit before the first step.
5. Every command was run; every output block was pasted from that run and trimmed, not written by hand.
6. Every step has a context sentence, the code, and what the reader sees when it worked.
7. The page ends when the job is done: a verify step, cleanup, or the next link. No summary.
8. Failures the reader is likely to hit are next to the step that causes them.
9. `scripts/check-style.sh` ran; every hit was fixed or is a deliberate technical use.
10. The manual passes in style.md section 6 are done: specificity, rhythm, format.
11. Terms match the terminology table.
12. No `[VERIFY]`, TODO or placeholder text remains.
13. Links and anchors resolve and say where they go.
14. The fresh-reader subagent got through the page without guessing.
15. Facts match the published version.
16. `bun run build` passes, and the page reads correctly at 390 px and at desktop width.

## Sources

This skill combines published style guides and existing docs skills. The full list, with what was taken from each, is in [references/sources.md](references/sources.md).
