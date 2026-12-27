// Compare offline snapshots to the release checkout and a freshly generated npm demo.
import assert from 'node:assert/strict'
import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import release from '../src/data/tinfra-release.json' with { type: 'json' }
import type { Demo } from '../src/types/demo.ts'

const [, , checkout, generated, option] = process.argv
assert(checkout && generated, 'Usage: node scripts/demo-sources.ts <release-checkout> <tinfra-demo> [--sync]')
const read = (file: string) => readFileSync(file, 'utf8')
assert.equal(JSON.parse(read(join(checkout, 'packages/tinfra/package.json'))).version, release.version)
assert.equal(JSON.parse(read(join(generated, 'package.json'))).devDependencies.tinfra, release.version)
assert.equal(release.ref, `v${release.version}`)
const sources = resolve('content/demos/sources')
const snapshots = new Set<string>()
for (const manifest of globSync('content/demos/*/demo.json')) {
  const demo: Demo = JSON.parse(read(manifest))
  if (demo.library === 'nestlet') continue // Checked by check-nestlet-examples.ts.
  assert(existsSync(join(checkout, demo.path)), `${manifest}: missing example source ${demo.path}`)
  for (const { upstream, name, lines } of demo.files) {
    const source = upstream ?? `create-demo/${name}`
    const path = resolve(sources, source + (lines ? `.L${lines}` : ''))
    assert(path.startsWith(sources + sep))
    if (snapshots.has(path)) continue
    snapshots.add(path)
    let code = upstream ? read(join(checkout, upstream)) : read(join(generated, name === 'server.js' ? 'service/server.js' : name))
    // The tagged examples name their bindings: drop that and turn inference on, as the guides do.
    if (name.endsWith('.test.ts')) code = code.replace(/\{ needs: \[[^\]]+\] \}, /g, '').replace(/^  \{ needs: \[[^\]]+\] \},\n/gm, '')
    if (name === 'tinfra.config.ts' && !code.includes('.testing(')) {
      code = code.replace('export default t;', 'export default t.testing({ inferNeeds: true });')
        .replace('export default tinfra.bind(', 'export default tinfra.testing({ inferNeeds: true }).bind(')
    }
    if (lines) {
      const [start, end] = lines.split('-').map(Number)
      const rows = code.trimEnd().split('\n')
      assert(start > 0 && end >= start && end <= rows.length, `${source}: invalid lines ${lines}`)
      code = rows.slice(start - 1, end).join('\n') + '\n'
    }
    if (option === '--sync') {
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, code)
    } else assert.equal(read(path), code, `${path} differs from ${release.ref}`)
  }
}
assert(snapshots.size > 0)
for (const file of globSync('**/*', { cwd: sources, exclude: ['**/node_modules/**'], withFileTypes: true })) {
  if (file.isFile()) assert(snapshots.has(join(file.parentPath, file.name)), `Unreferenced snapshot: ${file.name}`)
}
const docs = globSync('content/docs/tinfra/**/*.md').map(read).join('\n').replaceAll('{{tinfraVersion}}', release.version)
for (const [, path] of docs.matchAll(/github\.com\/Luqueee\/tinfra\/(?:tree|blob)\/v[\d.]+\/([^#)\s]+)/g)) {
  assert(existsSync(join(checkout, path)), `Broken source link: ${path}`)
}
const api = read('content/docs/tinfra/reference/api.md')
for (const key of Object.keys(JSON.parse(read(join(checkout, 'packages/tinfra/package.json'))).exports)) {
  const specifier = key.replace(/^\./, 'tinfra')
  assert(api.includes('`' + specifier + '`'), `Missing API entry: ${specifier}`)
}
console.log(`Checked ${snapshots.size} source snapshots against ${release.ref}`)
