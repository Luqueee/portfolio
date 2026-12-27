// Type-checks and compiles every file in content/examples/nestlet against the published packages
// at the versions in src/data/nestlet-release.json.
//
//   bun scripts/check-nestlet-examples.ts           needs npm, python3, go and sh; starts no machine
//   bun scripts/check-nestlet-examples.ts --run     also runs the executable examples: needs KVM, and
//                                                   the Nestlet CLI and host for the .sh ones
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import release from '../src/data/nestlet-release.json'

const source = join(dirname(import.meta.dirname), 'content', 'examples', 'nestlet')
const temporary = mkdtempSync(join(tmpdir(), 'nestlet-examples-'))
const examples = join(temporary, 'examples')
const execute = process.argv.includes('--run')
const failures: string[] = []

function run(label: string, cwd: string, command: string, ...args: string[]) {
  try {
    execFileSync(command, args, { cwd, stdio: 'inherit', timeout: 600_000 })
  } catch {
    failures.push(label)
  }
}

try {
  cpSync(source, examples, { recursive: true })
  const ids = readdirSync(examples).sort()
  const files = ids.flatMap((id) => readdirSync(join(examples, id)).map((name) => ({ id, name })))
  const ending = (suffix: string) => files.filter(({ name }) => name.endsWith(suffix))

  writeFileSync(join(temporary, 'package.json'), '{"private":true,"type":"module"}')
  execFileSync('npm', ['install', '--no-audit', '--no-fund', `nestlet@${release.sdk}`, 'typescript@5.9', `@types/node@24`], { cwd: temporary, stdio: 'inherit' })
  symlinkSync(join(temporary, 'node_modules'), join(examples, 'node_modules'), 'dir')
  writeFileSync(join(examples, 'package.json'), '{"private":true,"type":"module"}')
  run('TypeScript', examples, join(temporary, 'node_modules', '.bin', 'tsc'), '--strict', '--noEmit', '--target', 'esnext',
    '--module', 'nodenext', '--types', 'node', '--skipLibCheck', ...ending('.mts').map(({ id, name }) => join(id, name)))

  execFileSync('python3', ['-m', 'venv', 'venv'], { cwd: temporary, stdio: 'inherit' })
  const python = join(temporary, 'venv', 'bin', 'python')
  execFileSync(python, ['-m', 'pip', 'install', '-q', `nestlet==${release.sdk}`, 'mypy==1.18.2'], { cwd: temporary, stdio: 'inherit' })
  run('py_compile', examples, python, '-m', 'py_compile', ...ending('.py').map(({ id, name }) => join(id, name)))
  // One run per directory: the examples all call their file main.py.
  for (const id of new Set(ending('.py').map(({ id }) => id))) run(`mypy ${id}`, join(examples, id), python, '-m', 'mypy', '--no-error-summary', '.')

  writeFileSync(join(examples, 'go.mod'), 'module example\n\ngo 1.26\n')
  execFileSync('go', ['get', `github.com/Luqueee/nestlet/sdks/go/src@v${release.sdk}`], { cwd: examples, stdio: 'inherit' })
  run('go vet', examples, 'go', 'vet', './...')

  for (const { id, name } of ending('.sh')) run(`sh -n ${id}/${name}`, examples, 'sh', '-n', join(id, name))

  if (execute) {
    const runners: Record<string, string[]> = {
      'main.mts': ['node', 'main.mts'], 'main.test.mts': ['node', '--test', 'main.test.mts'],
      'main.py': [python, 'main.py'], 'test_main.py': [python, 'test_main.py'],
      'main.go': ['go', 'run', 'main.go'], 'main_test.go': ['go', 'test', 'main_test.go'],
      'main.sh': ['sh', 'main.sh'],
    }
    for (const id of ids) {
      const manifest: { class: string } = JSON.parse(readFileSync(join(examples, id, 'example.json'), 'utf8'))
      if (manifest.class !== 'executable') continue
      for (const name of readdirSync(join(examples, id))) {
        const [command, ...args] = runners[name] ?? []
        if (!command) continue
        console.log(`Running ${id}/${name}`)
        run(`run ${id}/${name}`, join(examples, id), command, ...args)
      }
    }
  }

  if (failures.length) {
    console.error(`Failed: ${failures.join(', ')}`)
    process.exitCode = 1
  } else console.log(`Checked ${ids.length} Nestlet examples.`)
} finally {
  rmSync(temporary, { recursive: true, force: true })
}
