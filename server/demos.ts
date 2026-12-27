import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { withRelease } from '../src/lib/release'
import type { Demo, DemoFile } from '../src/types/demo'
import { virtualContent } from './virtual-content'

/** One copy of every upstream file (or line range), shared by the demos that show it. */
function sourcePath({ name, upstream, lines }: DemoFile) {
  if (!upstream) return `create-demo/${name}`
  return lines ? `${upstream}.L${lines}` : upstream
}

async function readDemo(directory: string, id: string): Promise<Demo> {
  const manifest = JSON.parse(withRelease(await readFile(path.join(directory, id, 'demo.json'), 'utf8'))) as Omit<Demo, 'id'>
  const files = await Promise.all(manifest.files.map(async (file) => (
    { ...file, content: await readFile(path.join(directory, 'sources', sourcePath(file)), 'utf8') }
  )))
  for (const step of manifest.steps) {
    const fail = (message: string): never => { throw new Error(`Invalid demo ${id}, step "${step.title}": ${message}`) }
    if (!manifest.architecture.includes(step.node)) fail(`unknown node "${step.node}"`)
    if (!step.file) continue
    const file = files.find(({ name }) => name === step.file) ?? fail(`unknown file "${step.file}"`)
    const [from, to = from] = (step.lines ?? '').split('-').map(Number)
    if (!(from >= 1 && to >= from && to <= file.content.trimEnd().split('\n').length)) fail(`lines "${step.lines}" are outside ${file.name}`)
  }
  return { ...manifest, id, files }
}

export function demoContent() {
  return virtualContent('demos', async (directory) => {
    const ids = (await readdir(directory, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory() && entry.name !== 'sources').map((entry) => entry.name).sort()
    const demos = await Promise.all(ids.map((id) => readDemo(directory, id)))
    return `export const demos = ${JSON.stringify(Object.fromEntries(demos.map((demo) => [demo.id, demo])))};`
  })
}
