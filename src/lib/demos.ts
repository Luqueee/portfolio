import release from '../data/tinfra-release.json'
import type { Demo, DemoFile } from '../types/demo'
import { siteUrl } from './seo'

export const demoMarker = /^\[tinfra-demo:([a-z0-9-]+)\]$/

export const demoLanguage = (name: string) => name.endsWith('.go') ? 'go' : name.endsWith('.js') ? 'javascript' : 'typescript'

export function sourceUrl(path: string, lines?: string) {
  const anchor = lines ? `#L${lines.replace('-', '-L')}` : ''
  return `https://github.com/Luqueee/tinfra/${path.includes('.') ? 'blob' : 'tree'}/${release.ref}/${path}${anchor}`
}

export const fileUrl = (file: DemoFile) => file.upstream ? sourceUrl(file.upstream, file.lines) : undefined

export const walkthroughNote = 'This is a walkthrough, not a live run. The steps follow the assertions. The examples use inferred test bindings, enabled in the config for the published release.'

export const outputLabel = `Excerpt of real ${release.ref} output (ports, timings and other lines omitted)`

/** The static form of a demo, for Markdown copies and llms-full.txt. */
export function demoMarkdown(demo: Demo) {
  const list = (items: string[]) => items.map((item) => `- ${item}`).join('\n')
  const fence = (language: string, code: string) => `\`\`\`${language}\n${code.trimEnd()}\n\`\`\``
  return [
    `### ${demo.title}`,
    demo.problem,
    `> ${walkthroughNote}`,
    `Architecture: ${demo.architecture.join(' → ')}`,
    `#### Requirements\n\n${list(demo.requirements)}`,
    `#### Run it\n\n${fence('sh', demo.commands.join('\n'))}`,
    '#### Source',
    ...demo.files.map((file) => {
      const url = fileUrl(file)
      return `${url ? `[${file.name}](${url})` : `\`${file.name}\``}:\n\n${fence(demoLanguage(file.name), file.content)}`
    }),
    `#### Execution timeline\n\n${demo.steps.map((step, index) => `${index + 1}. **${step.title}** (${step.node}). ${step.detail} State: ${step.state.join('; ')}.`).join('\n')}`,
    `#### ${outputLabel}\n\n${fence('text', demo.output.join('\n'))}`,
    `#### Expected assertions\n\n${list(demo.assertions)}`,
    `[Example source](${sourceUrl(demo.path)}) · ${demo.related.map(({ title, href }) => `[${title}](${siteUrl}${href})`).join(' · ')}`,
  ].join('\n\n')
}
