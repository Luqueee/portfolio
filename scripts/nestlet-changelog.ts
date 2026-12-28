// Writes content/docs/nestlet/changelog.md from the GitHub releases of Luqueee/nestlet.
//
//   bun scripts/nestlet-changelog.ts
//
// GITHUB_TOKEN is optional and only raises the API rate limit. .github/workflows/nestlet-changelog.yml
// runs this on a schedule, so a new release reaches the site by itself.
import { writeFileSync } from 'node:fs'

const repository = 'https://github.com/Luqueee/nestlet'

export type Release = { tag_name: string; body: string | null; created_at: string; draft: boolean; prerelease: boolean }

// `v1.2.3` is the host and CLI. `sdks/typescript/v1.2.3` is the SDK version of all three languages.
const stableTag = /^(sdks\/typescript\/)?v(\d+\.\d+\.\d+)$/
const types: Record<string, string> = { feat: 'New', fix: 'Fixed', perf: 'Faster' }
const order = ['Breaking', 'New', 'Fixed', 'Faster']

/** Release text is untrusted: all but code spans and URLs is written literally, with `#123` linked. */
function inline(text: string) {
  return text.split(/(`[^`]+`|https?:\/\/[^\s<>()[\]`]+)/).map((part, index) => index % 2 ? part : part
    .replace(/[\\`*_[\]<>&{}~|]/g, '\\$&')
    .replace(/\]\(/g, ']\\(')
    .replace(/(?<![\w&\\/])#(\d+)\b/g, `[#$1](${repository}/pull/$1)`)).join('')
    // Not a heading, a list or a rule when it starts a line.
    .replace(/^([#+=-])/, '\\$1')
    .replace(/^(\d+)([.)])/, '$1\\$2')
}

/** The `## Changes since …` section of a release body. Releases without one list nothing. */
function changes(body: string) {
  const heading = /^## Changes since .*$/m.exec(body)
  if (!heading) return []
  const paragraphs: string[] = []
  const bullets: { label?: string; text: string }[] = []
  for (const line of body.slice(heading.index + heading[0].length).split('\n').map((value) => value.trim())) {
    if (/^(#|All the commits:)/.test(line)) break
    const bullet = /^[-*]\s+(.*)$/.exec(line)?.[1]
    if (bullet === undefined) {
      if (line) paragraphs.push(inline(line.replaceAll('**', '')))
      continue
    }
    const [, type, breaking, title] = /^([a-z]+)(?:\([^)]*\))?(!)?:\s+(.*)$/.exec(bullet) ?? []
    const label = breaking ? 'Breaking' : types[type]
    bullets.push({ label, text: inline(label ? title : bullet) })
  }
  const rank = ({ label }: { label?: string }) => label ? order.indexOf(label) : order.length
  const list = bullets.sort((left, right) => rank(left) - rank(right))
    .map(({ label, text }) => `- ${label ? `**${label}:** ` : ''}${text}`).join('\n')
  return [...paragraphs, ...(list ? [list] : [])]
}

export function renderChangelog(releases: Release[]) {
  const sections = releases
    .filter((release) => !release.draft && !release.prerelease && stableTag.test(release.tag_name))
    // The date of the tagged commit, so a release published later for an old tag keeps its place.
    .sort((left, right) => right.created_at.localeCompare(left.created_at))
    .map(({ tag_name, body, created_at }) => {
      const [, sdk, version] = stableTag.exec(tag_name)!
      return [
        `## ${sdk ? 'SDK' : 'Host and CLI'} ${version}`,
        `${created_at.slice(0, 10)} · ${sdk ? 'npm, PyPI and Go' : '`nestlet` and `nestletd`'} · [Release on GitHub](${repository}/releases/tag/${tag_name})`,
        ...changes(body ?? ''),
      ].join('\n\n')
    })
  // Fail rather than publish an empty page.
  if (!sections.length) throw new Error('No stable Nestlet release found')
  return `---
title: Changelog
seoTitle: "Nestlet Changelog: SDK, Host and CLI Releases"
description: What changed in each stable Nestlet release, for the SDKs and for the host and CLI.
group: Reference
order: 75
---

Stable releases, newest first. The SDKs and the host with its CLI are released separately, each with its own version numbers. Before 1.0, a minor release can break compatibility. This page is generated from the [releases on GitHub](${repository}/releases).

${sections.join('\n\n')}
`
}

async function releases() {
  const token = process.env.GITHUB_TOKEN
  const all: Release[] = []
  for (let page = 1; ; page++) {
    const response = await fetch(`https://api.github.com/repos/Luqueee/nestlet/releases?per_page=100&page=${page}`, {
      headers: { Accept: 'application/vnd.github+json', ...(token && { Authorization: `Bearer ${token}` }) },
      signal: AbortSignal.timeout(30_000),
    })
    if (!response.ok) throw new Error(`GitHub releases: HTTP ${response.status}`)
    const batch = await response.json() as Release[]
    all.push(...batch)
    if (batch.length < 100) return all
  }
}

if (import.meta.main) {
  writeFileSync(new URL('../content/docs/nestlet/changelog.md', import.meta.url), renderChangelog(await releases()))
}
