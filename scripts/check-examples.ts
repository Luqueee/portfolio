// Run with Node 24, outside the site's dependency graph. Never execute arbitrary shell fences.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import release from '../src/data/tinfra-release.json' with { type: 'json' }

const heavy = process.argv.includes('--infrastructure')
const root = mkdtempSync(join(tmpdir(), 'tinfra-docs-'))
const bin = (name: string) => join(root, 'node_modules/.bin', name)
function run(cwd: string, command: string, ...args: string[]) {
  execFileSync(command, args, { cwd, stdio: 'inherit', timeout: 240_000 })
}
function blocks(page: string) {
  const markdown = readFileSync(`content/docs/tinfra/${page}.md`, 'utf8').replaceAll('{{tinfraVersion}}', release.version)
  return [...markdown.matchAll(/^```\w+ title="([\w./-]+)"(?: \{[\d,-]+\})?\n([\s\S]*?)^```$/gm)]
    .filter(([, name]) => name.includes('.'))
}
function example(page: string, files = blocks(page)) {
  console.log(`Checking ${page}`)
  const cwd = join(root, page)
  if (mkdirSync(cwd, { recursive: true })) {
    // npm exec resolves the matching CLI in the consumer's own node_modules.
    cpSync(join(root, 'package.json'), join(cwd, 'package.json'))
    symlinkSync(join(root, 'node_modules'), join(cwd, 'node_modules'), 'dir')
  }
  for (const [, name, code] of files) {
    const path = resolve(cwd, name)
    assert(path.startsWith(cwd + sep), `Invalid filename: ${name}`)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, code)
  }
  return cwd
}
function compile(cwd: string) {
  const files = readdirSync(cwd).filter(name => name.endsWith('.ts'))
  assert(files.length, `No TypeScript in ${cwd}`)
  run(cwd, bin('tsc'), '--target', 'esnext', '--module', 'preserve', '--types', 'node', '--strict',
    '--skipLibCheck', '--allowImportingTsExtensions', '--noEmit', ...files)
}
function integration(cwd: string) {
  compile(cwd)
  run(cwd, bin('tinfra'), 'test')
}
function postgres(page: string) {
  const files = blocks(page)
  assert.deepEqual(files.slice(0, 3).map(([, name]) => name), ['tinfra.config.ts', 'migrate.ts', 'tinfra.config.ts'])
  const cwd = example(page, files.slice(0, 2))
  run(cwd, bin('tinfra'), 'introspect', 'db')
  example(page, files.slice(2).filter(([, name]) => name !== 'migrate.ts'))
  run(cwd, bin('tinfra'), 'introspect', 'db', '--check')
  integration(cwd)
}

try {
  const { version } = release
  writeFileSync(join(root, 'package.json'), '{"private":true,"type":"module"}')
  // TINFRA_PACKAGES: a directory of `bun pm pack` tarballs from a local build. Unset checks the published release.
  const packed = process.env.TINFRA_PACKAGES
  const pkg = (name: string) => packed
    ? resolve(packed, `${name.replace('@', '').replace('/', '-')}-${version}.tgz`)
    : `${name}@${version}`
  run(root, 'npm', 'install', '--no-audit', '--no-fund', '--ignore-scripts', pkg('tinfra'),
    pkg('@tinfra/cli'), 'typescript@6', '@types/node@24', 'vitest@5',
    'zod',
    ...(heavy
      ? ['pg', '@types/pg', '@testcontainers/postgresql@12.2.4', '@aws-sdk/client-s3']
      : ['express', '@types/express', 'supertest@7.3.2', '@types/supertest', pkg('@tinfra/kit'),
        pkg('@tinfra/workspaces'), '@grpc/grpc-js@1.14.3', '@bufbuild/buf']))
  if (heavy) {
    const go = example('recipes/go-backend')
    integration(go)
    const polyglot = example('recipes/polyglot-services')
    cpSync(join(go, 'api'), join(polyglot, 'api'), { recursive: true })
    integration(polyglot)
    integration(example('guides/cache'))
    const compose = example('guides/compose')
    run(compose, bin('tinfra'), 'compose', 'stack', 'compose.yaml')
    integration(compose)
    postgres('recipes/parallel-postgres-vitest')
    postgres('guides/storage')
    for (const page of ['guides/mongodb', 'guides/object-storage', 'guides/resources']) {
      const files = blocks(page)
      const end = files.findIndex(([, name]) => name.endsWith('.test.ts'))
      assert(end > 0, `Missing test in ${page}`)
      integration(example(page, files.slice(0, end + 1)))
      if (page === 'guides/mongodb') integration(example(page, files.slice(end + 1)))
    }
  } else {
    const checkout = process.argv[2]
    assert(checkout, 'Pass the release checkout containing examples/kit/sample')
    const kit = example('guides/kit')
    cpSync(join(checkout, 'examples/kit/sample'), join(kit, 'sample'), { recursive: true })
    compile(kit)
    run(kit, process.execPath, 'setup.ts', 'sample')
    const network = example('guides/network-failures')
    compile(network)
    run(network, process.execPath, '--test', 'network.test.ts')
    const rest = example('recipes/existing-rest-api')
    run(rest, bin('tinfra'), 'add', 'api', '--yes')
    const config = join(rest, 'tinfra.config.ts')
    writeFileSync(config, readFileSync(config, 'utf8').replace('export default tinfra', 'export default tinfra.testing({ inferNeeds: true })'))
    compile(rest)
    run(rest, bin('tinfra'), 'test', 'api.test.ts')
    const generation = 'guides/generation'
    const files = blocks(generation)
    assert.deepEqual(files.slice(0, 4).map(([, name]) => name),
      ['server.ts', 'tinfra.config.ts', 'tinfra.config.ts', 'items.test.ts'])
    const generated = example(generation, files.slice(0, 2))
    run(generated, bin('tinfra'), 'generate', 'api')
    example(generation, files.slice(2, 4))
    run(generated, bin('tinfra'), 'generate', 'api', '--check')
    integration(generated)
    const httpGuide = 'guides/http-contracts'
    const httpFiles = blocks(httpGuide)
    const http = example(httpGuide, httpFiles.slice(0, 4))
    compile(http)
    run(http, bin('tinfra'), 'test', 'users.test.ts')
    example(httpGuide, httpFiles.slice(4, 6))
    run(http, bin('tinfra'), 'generate', 'api')
    rmSync(join(http, 'users.test.ts'))
    example(httpGuide, httpFiles.slice(6))
    compile(http)
    run(http, bin('tinfra'), 'test', 'generated.test.ts')
    const { dependencies } = JSON.parse(readFileSync(join(root, 'node_modules/tinfra/package.json'), 'utf8'))
    const protobuf = dependencies['@bufbuild/protobuf']
    run(root, 'npm', 'install', '--no-audit', '--no-fund', '--ignore-scripts', '--save-exact',
      `@bufbuild/protobuf@${protobuf}`, `@bufbuild/protoc-gen-es@${protobuf}`)
    const rpc = example('guides/rpc', [...blocks('guides/rpc').slice(0, 3), files[4]])
    run(rpc, 'npx', '--no-install', 'buf', 'generate', 'proto')
    run(rpc, bin('buf'), 'build', 'proto', '--as-file-descriptor-set', '-o', 'proto/service.binpb')
    run(rpc, bin('tinfra'), 'generate', 'api')
    example('guides/rpc', files.slice(5))
    integration(rpc)
    const workspace = blocks('guides/workspaces')
    const test = workspace.find(([, name]) => name.endsWith('.test.ts'))
    assert(test)
    for (const config of workspace.filter(([, name]) => name === 'tinfra.config.ts')) {
      compile(example('guides/workspaces', [config, test]))
    }
    const project = blocks('guides/projects')
    integration(example('guides/projects', project.slice(0, 4)))
    const runners = blocks('guides/runners')
    const runner = example('guides/runners', [...project.slice(0, 2), ...runners])
    run(runner, bin('tinfra'), 'test', '--runner=node:test', 'node/users.test.ts')
    run(runner, process.execPath, 'script.ts')
    const configs = project.filter(([, name]) => name === 'tinfra.config.ts')
    for (const config of configs.slice(1, 4)) compile(example('project-configs', [config]))
  }
  const comparison = example(heavy ? 'compare/testcontainers' : 'compare/supertest')
  compile(comparison)
  run(comparison, bin('vitest'), 'run')
} finally {
  rmSync(root, { recursive: true, force: true })
}
