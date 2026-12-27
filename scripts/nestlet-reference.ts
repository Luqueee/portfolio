// Generates the Nestlet reference pages from the published packages, at the versions in
// src/data/nestlet-release.json. `--check` fails when a committed page differs.
//
//   bun scripts/nestlet-reference.ts [--check]
//
// Needs network access, npm, python3, go and tar on Linux x86-64. Nothing starts a machine.
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import ts from 'typescript'
import release from '../src/data/nestlet-release.json'

// shortcut: corrects a comment in the 0.9.0 packages; remove it when an SDK release carries the fixed comment.
const detachedNote = '> The 0.9.0 comments say a detached machine does not survive a host restart. That is out of date: [some keep their disk and are listed as stopped](/docs/nestlet/concepts/ownership).'

const root = dirname(import.meta.dirname)
const temporary = mkdtempSync(join(tmpdir(), 'nestlet-reference-'))
const repository = 'https://github.com/Luqueee/nestlet'
const run = (command: string, args: string[], cwd = temporary) =>
  execFileSync(command, args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'inherit'] })

// Doc comments are Markdown-ish text; the site drops raw HTML, so `<` outside code must survive.
const prose = (text: string) => text.trim().split(/(```[\s\S]*?```|``[^`]*``|`[^`\n]*`)/)
  .map((part, index) => (index % 2 ? part : part.replaceAll('<', '&lt;'))).join('')
const code = (language: string, source: string) => `\`\`\`${language}\n${source.trim()}\n\`\`\``
const blocks = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join('\n\n')

function page(file: string, meta: { title: string; description: string; group: string; order: number; language: string }, body: string) {
  return [file, `---\ntitle: ${meta.title}\ndescription: ${meta.description}\ngroup: ${meta.group}\norder: ${meta.order}\nlanguages: [${meta.language}]\n---\n\n${body}\n`] as const
}

function typescriptPage() {
  run('npm', ['pack', '--silent', `nestlet@${release.sdk}`])
  run('tar', ['xzf', `nestlet-${release.sdk}.tgz`])
  const dist = join(temporary, 'package', 'dist')
  const entries = [
    ['nestlet', join(dist, 'index.d.ts')],
    ['nestlet/machines', join(dist, 'entry.d.ts')],
    ['nestlet/grpc', join(dist, 'grpc.d.ts')],
  ] as const
  const program = ts.createProgram(entries.map(([, file]) => file), { types: [], module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext })
  const checker = program.getTypeChecker()
  const resolve = (symbol: ts.Symbol) => (symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol)
  const exportsOf = (file: string) => checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(file)!)!)
  const link = (node: ts.Node) => {
    const source = relative(dist, node.getSourceFile().fileName).replace(/\.d\.ts$/, '.ts')
    return `[${source}](${repository}/blob/sdks/typescript/v${release.sdk}/sdks/typescript/src/${source})`
  }

  const [main, machines, grpc] = entries.map(([, file]) => exportsOf(file))
  const exported = new Set([...main!, ...machines!].map(resolve))

  // Members an exported interface gets from interfaces the package does not export.
  function inherited(node: ts.InterfaceDeclaration, substitute: (text: string) => string): { kept: string[]; members: string[] } {
    const kept: string[] = []
    const members: string[] = []
    for (const type of node.heritageClauses?.flatMap((clause) => [...clause.types]) ?? []) {
      const symbol = checker.getSymbolAtLocation(type.expression)
      const target = symbol && resolve(symbol)
      const base = target?.declarations?.find(ts.isInterfaceDeclaration)
      if (!base || exported.has(target!) || !base.getSourceFile().fileName.startsWith(dist)) { kept.push(substitute(type.getText())); continue }
      const names = base.typeParameters?.map((parameter) => parameter.name.text) ?? []
      const values = type.typeArguments?.map((argument) => substitute(argument.getText())) ?? []
      const inner = (text: string) => names.reduce((out, name, index) => out.replace(new RegExp(`\\b${name}\\b`, 'g'), values[index]!), text)
      const above = inherited(base, inner)
      kept.push(...above.kept)
      members.push(...base.members.map((member) => inner(member.getFullText())), ...above.members)
    }
    return { kept, members }
  }

  function declarations(symbol: ts.Symbol, typesOnly = false): { text: string; node: ts.Node }[] {
    return (symbol.declarations ?? []).flatMap((node) => {
      if (ts.isVariableDeclaration(node)) return typesOnly ? [] : [{ text: `declare const ${node.getText()};`, node }]
      // `type Machine = Machine$1` only renames; show what it names.
      if (ts.isTypeAliasDeclaration(node) && ts.isTypeReferenceNode(node.type) && !node.type.typeArguments) {
        const named = checker.getSymbolAtLocation(node.type.typeName)
        if (named && resolve(named) !== symbol) return declarations(resolve(named), true)
      }
      if (ts.isInterfaceDeclaration(node)) {
        const { kept, members } = inherited(node, (text) => text)
        const parameters = node.typeParameters ? `<${node.typeParameters.map((parameter) => parameter.getText()).join(', ')}>` : ''
        const heritage = kept.length ? ` extends ${kept.join(', ')}` : ''
        return [{ text: `interface ${node.name.text}${parameters}${heritage} {${[...node.members.map((member) => member.getFullText()), ...members].join('')}\n}`, node }]
      }
      return [{ text: node.getText().replace(/^export (declare )?/, 'declare ').replace(/^declare (interface|type) /, '$1 '), node }]
    })
  }

  function entry(name: string, symbol: ts.Symbol, note?: string) {
    const target = resolve(symbol)
    // The value is what callers reach for first; its `$1` names are the types below it.
    const found = declarations(target)
      .map(({ text, node }) => ({ text: text.replaceAll('$1', ''), node }))
      .sort((a, b) => Number(ts.isVariableDeclaration(b.node)) - Number(ts.isVariableDeclaration(a.node)))
    const comment = ts.displayPartsToString(target.getDocumentationComment(checker))
      .replace(/\{@link\s+([^}|\s]+)(?:[\s|]+([^}]*))?\}/g, (_, to: string, text?: string) => text?.trim() || `\`${to}\``)
    const tags = target.getJsDocTags(checker).map((tag) => `- \`@${tag.name}\` ${prose(ts.displayPartsToString(tag.text))}`)
    return blocks(
      `### ${name}`,
      [note, `Source: ${[...new Set(found.map(({ node }) => link(node)))].join(', ')}`].filter(Boolean).join(' '),
      prose(comment),
      tags.join('\n'),
      code('ts', found.map(({ text }) => text).join('\n\n')),
    )
  }

  const names = new Map(main!.map((symbol) => [symbol.name, symbol]))
  const extra = machines!.filter((symbol) => !names.has(symbol.name))
  const all = [...names.values(), ...extra].sort((a, b) => a.name.localeCompare(b.name, 'en'))
  const isError = (name: string) => /Error$|FailureKind$/.test(name)
  const isValue = (symbol: ts.Symbol) => Boolean(resolve(symbol).flags & ts.SymbolFlags.Value)
  const section = (title: string, symbols: ts.Symbol[]) =>
    blocks(`## ${title}`, ...symbols.map((symbol) => entry(symbol.name, symbol, extra.includes(symbol) ? 'Exported from `nestlet/machines`.' : undefined)))

  const grpcSource = program.getSourceFile(entries[2][1])!
  const client = resolve(grpc!.find((symbol) => symbol.name === 'createMachineGrpcClient')!).declarations![0] as ts.FunctionDeclaration

  return page('typescript-api.md', {
    title: 'TypeScript API reference',
    description: `Every export of the nestlet npm package ${release.sdk}, with signatures, defaults and error types, taken from its type declarations.`,
    group: 'SDKs', order: 42, language: 'typescript',
  }, blocks(
    `This page is generated from the type declarations published in \`nestlet@${release.sdk}\`. For a walkthrough, start with the [TypeScript SDK guide](/docs/nestlet/typescript).`,
    detachedNote,
    `The package has three entry points. \`nestlet\` is the main one. \`nestlet/machines\` exports ${machines!.length} of the same names for code that only drives machines on a running host. \`nestlet/grpc\` is the raw protocol client.`,
    section('Entry points', all.filter((symbol) => isValue(symbol) && !isError(symbol.name))),
    section('Errors', all.filter((symbol) => isError(symbol.name))),
    section('Types', all.filter((symbol) => !isValue(symbol) && !isError(symbol.name))),
    '## nestlet/grpc',
    `\`createMachineGrpcClient\` returns a [Connect](https://connectrpc.com/) client of the host's machine service over its Unix socket. The entry point also exports ${grpc!.length - 1} generated Protocol Buffers messages, enums and schemas. Source: ${link(grpcSource)}`,
    code('ts', `declare function createMachineGrpcClient(${client.parameters.map((parameter) => parameter.getText()).join(', ')}): Client<typeof MachineService>;`),
  ))
}

interface PythonEntry {
  name: string; kind: string; doc: string; file: string; line: number; decl?: string
  bases?: string[]; notes?: string[]; members?: PythonEntry[]
}

function pythonPage() {
  run('python3', ['-m', 'venv', 'venv'])
  const python = join(temporary, 'venv', 'bin', 'python')
  run(python, ['-m', 'pip', 'install', '-q', 'griffe==2.5.0'])
  run(python, ['-m', 'pip', 'download', '-q', '--no-deps', '--only-binary=:all:', '--platform', 'any', '-d', 'wheel', `nestlet==${release.sdk}`])
  const wheel = readdirSync(join(temporary, 'wheel'))[0]!
  run(python, ['-m', 'zipfile', '-e', join('wheel', wheel), 'py'])
  const entries: PythonEntry[] = JSON.parse(run(python, [join(root, 'scripts', 'nestlet-reference.py'), 'py']))

  const source = (item: PythonEntry) =>
    `Source: [${item.file}#L${item.line}](${repository}/blob/sdks/python/v${release.sdk}/sdks/python/src/${item.file}#L${item.line})`
  const comment = (doc: string, indent: string) => doc.trim().split('\n').map((line) => `${indent}# ${line}`.trimEnd()).join('\n')

  function entry(item: PythonEntry) {
    if (item.kind !== 'class') return blocks(`### ${item.name}`, source(item), prose(item.doc), code('python', item.decl!))
    const members = item.members ?? []
    const fields = members.filter((member) => member.kind === 'attribute')
    const methods = members.filter((member) => member.kind === 'function' && member.name !== '__init__')
    const constructor = members.find((member) => member.name === '__init__' && member.doc)
    const declaration = [item.decl! + (fields.length ? ':' : ''), ...fields.map((field) => [field.doc && comment(field.doc, '    '), `    ${field.decl}`].filter(Boolean).join('\n'))].join('\n')
    return blocks(
      `### ${item.name}`,
      source(item),
      prose(item.doc),
      code('python', declaration),
      item.notes?.join(' '),
      constructor && blocks(prose(constructor.doc), code('python', constructor.decl!.replace('def __init__', `def ${item.name}`))),
      ...methods.map((method) => blocks(`#### ${item.name}.${method.name}`, prose(method.doc), code('python', method.decl!))),
    )
  }

  const isError = (item: PythonEntry) => /Error$|ErrorKind$/.test(item.name)
  const section = (title: string, items: PythonEntry[]) => items.length > 0 && blocks(`## ${title}`, ...items.map(entry))
  return page('python-api.md', {
    title: 'Python API reference',
    description: `Every public name of the nestlet Python package ${release.sdk}, with signatures, defaults and errors, taken from the published wheel.`,
    group: 'SDKs', order: 46, language: 'python',
  }, blocks(
    `This page is generated from \`nestlet==${release.sdk}\` on PyPI: the names in \`nestlet.__all__\`, with their signatures and docstrings. For a walkthrough, start with the [Python SDK guide](/docs/nestlet/python).`,
    section('Functions', entries.filter((item) => item.kind === 'function')),
    section('Classes', entries.filter((item) => item.kind === 'class' && !isError(item))),
    section('Errors', entries.filter(isError)),
    section('Other names', entries.filter((item) => item.kind !== 'function' && item.kind !== 'class' && !isError(item))),
  ))
}

interface GoEntry { name: string; decl: string; doc: string; file: string; line: number; funcs?: GoEntry[]; methods?: GoEntry[] }

function goPage() {
  const module: { Dir: string } = JSON.parse(run('go', ['mod', 'download', '-json', `github.com/Luqueee/nestlet/sdks/go@v${release.sdk}`]))
  const api: { doc: string; constants: GoEntry[]; variables: GoEntry[]; functions: GoEntry[]; types: GoEntry[] } =
    JSON.parse(run('go', ['run', join(root, 'scripts', 'nestlet-reference.go'), module.Dir]))

  const source = (item: GoEntry) =>
    `Source: [${item.file}#L${item.line}](${repository}/blob/sdks/go/v${release.sdk}/sdks/go/${item.file}#L${item.line})`
  // go/doc writes `{#hdr-...}` ids this site's Markdown would show as text, and escapes backticks.
  const comment = (doc: string) => doc.replace(/ \{#[^}]+\}/g, '')
    .replace(/\\`([^`\n]*?)\\`/g, (_, inner: string) => `\`${inner.replace(/\\(?=[^a-zA-Z0-9])/g, '')}\``).trim()
  const entry = (level: string, title: string, item: GoEntry) =>
    blocks(`${level} ${title}`, source(item), comment(item.doc), code('go', item.decl))
  const type = (item: GoEntry) => blocks(
    entry('###', item.name, item),
    ...(item.funcs ?? []).map((value) => entry('####', `func ${value.name}`, value)),
    ...(item.methods ?? []).map((value) => entry('####', `${item.name}.${value.name}`, value)),
  )

  return page('go-api.md', {
    title: 'Go API reference',
    description: `Every exported identifier of the Nestlet Go SDK ${release.sdk}, with signatures, doc comments and error values, taken from the module.`,
    group: 'SDKs', order: 51, language: 'go',
  }, blocks(
    `This page is generated from the module \`github.com/Luqueee/nestlet/sdks/go@v${release.sdk}\`. The package is \`github.com/Luqueee/nestlet/sdks/go/src\`, named \`nestlet\`. For a walkthrough, start with the [Go SDK guide](/docs/nestlet/go).`,
    detachedNote,
    comment(api.doc),
    '## Functions',
    ...api.functions.map((item) => entry('###', `func ${item.name}`, item)),
    '## Types',
    ...api.types.map(type),
    '## Constants and variables',
    ...[...api.constants, ...api.variables].map((item) => blocks(source(item), comment(item.doc), code('go', item.decl))),
  ))
}

async function cliPage() {
  const name = `nestlet-${release.host}-x86_64-linux-musl.tar.gz`
  const download = async (file: string) => {
    const response = await fetch(`${repository}/releases/download/v${release.host}/${file}`)
    if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`)
    return Buffer.from(await response.arrayBuffer())
  }
  const [archive, checksum] = await Promise.all([download(name), download(`${name}.sha256`)])
  if (createHash('sha256').update(archive).digest('hex') !== checksum.toString().split(/\s/)[0]) throw new Error(`${name}: checksum mismatch`)
  writeFileSync(join(temporary, name), archive)
  run('mkdir', ['cli'])
  run('tar', ['xzf', name, '-C', 'cli'])
  const binary = join(temporary, run('find', ['cli', '-type', 'f', '-name', 'nestlet']).trim())
  const version = run(binary, ['--version']).trim()
  if (version !== `nestlet ${release.host}`) throw new Error(`downloaded binary reports "${version}"`)

  function command(words: string[]): string[] {
    const result = spawnSync(binary, [...words, '--help'], { encoding: 'utf8' })
    const help = result.stdout.trim()
    if (result.status !== 0 || !help) return []
    const level = '#'.repeat(words.length + 1)
    const nested = help.includes('<command> --help') ? /<([a-z|-]+)>/.exec(help)?.[1]?.split('|') ?? [] : []
    return [blocks(`${level} nestlet ${words.join(' ')}`, code('text', help)), ...nested.flatMap((word) => command([...words, word]))]
  }
  const overview = run(binary, ['--help']).trim()
  // `help` prints the overview and takes no `--help` of its own.
  const commands = [...overview.matchAll(/^ {2}([a-z]+)(?:, [a-z]+)? {2,}/gm)].map((match) => match[1]!).filter((word) => word !== 'help')
  const sections = commands.flatMap((word) => {
    const found = command([word])
    if (!found.length) throw new Error(`nestlet ${word} --help printed nothing`)
    return found
  })

  return page('cli.md', {
    title: 'CLI reference',
    description: `Every nestlet ${release.host} command with its flags, copied from the --help output of the release binary.`,
    group: 'Reference', order: 70, language: 'cli',
  }, blocks(
    `This page is generated from the \`--help\` output of the \`nestlet\` binary in the [${release.host} release](${repository}/releases/tag/v${release.host}). To get the command, follow [Installation](/docs/nestlet/installation). The text comes from [help.rs](${repository}/blob/v${release.host}/crates/nestlet-runtime/src/cli/help.rs).`,
    code('text', overview),
    ...sections,
  ))
}

try {
  const check = process.argv.includes('--check')
  const stale: string[] = []
  for (const [file, content] of [typescriptPage(), pythonPage(), goPage(), await cliPage()]) {
    const path = join(root, 'content', 'docs', 'nestlet', 'reference', file)
    if (!check) writeFileSync(path, content)
    else if (readFileSync(path, 'utf8') !== content) stale.push(relative(root, path))
  }
  if (stale.length) {
    console.error(`Outdated: ${stale.join(', ')}\nRun: bun scripts/nestlet-reference.ts`)
    process.exitCode = 1
  } else console.log(check ? 'Reference pages match the published packages.' : 'Reference pages written.')
} finally {
  rmSync(temporary, { recursive: true, force: true })
}
