import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderChangelog, type Release } from '../scripts/nestlet-changelog'

const release = (tag_name: string, created_at: string, body: string, flags: Partial<Release> = {}): Release =>
  ({ tag_name, created_at, body, draft: false, prerelease: false, ...flags })

const page = renderChangelog([
  release('v0.7.7', '2026-12-27T19:30:27Z', 'nestlet 0.7.7: install it.\n\n## Changes since v0.7.6\n\n- feat: full /proc (#262)\n\nAll the commits: https://example.com'),
  release('sdks/typescript/v0.10.0', '2026-12-28T10:00:00Z',
    '## Changes since sdks/typescript/v0.9.1\r\n\r\n- perf: less copying (#3)\r\n- fix(go): <img src=x onerror=a> [x](javascript:a) {{nestletSdkVersion}} `a<b` (#2)\r\n- feat!: new API (#1)\r\n- chore: tidy'),
  release('v0.8.0-dev.1', '2026-12-29T00:00:00Z', '', { prerelease: true }),
  release('v0.8.0', '2026-12-29T00:00:00Z', '', { draft: true }),
  release('sdks/go/v0.10.0', '2026-12-29T00:00:00Z', ''),
])

test('SDK and host releases are listed apart, newest first, stable only', () => {
  assert.deepEqual(page.match(/^## .*$/gm), ['## SDK 0.10.0', '## Host and CLI 0.7.7'])
  assert.match(page, /2026-12-28 · npm, PyPI and Go · \[Release on GitHub\]\(https:\/\/github\.com\/Luqueee\/nestlet\/releases\/tag\/sdks\/typescript\/v0\.10\.0\)/)
  assert.doesNotMatch(page, /example\.com|install it/)
})

test('bullets are labelled by type, breaking first, with linked pull requests', () => {
  assert.deepEqual(page.match(/^- (\*\*\w+:\*\*)?/gm)!.map((value) => value.slice(2)),
    ['**Breaking:**', '**Fixed:**', '**Faster:**', '', '**New:**'])
  assert.ok(page.includes('- **New:** full /proc ([#262](https://github.com/Luqueee/nestlet/pull/262))'))
  assert.ok(page.includes('\n- chore: tidy'))
})

test('release text cannot add HTML, links or placeholders', () => {
  assert.ok(page.includes('\\<img src=x onerror=a\\> \\[x\\]\\(javascript:a) \\{\\{nestletSdkVersion\\}\\} `a<b`'))
})

test('a response without stable releases fails instead of emptying the page', () => {
  assert.throws(() => renderChangelog([]))
})
