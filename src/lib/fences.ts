// Code fences of the docs Markdown, shared by the build, the Markdown copies and the tabs.

export type Fence = { indent: string; marker: string; lang: string; meta: string; body: string }

export const tabKinds = {
  language: ['TypeScript', 'Python', 'Go', 'CLI'],
  os: ['Linux', 'macOS', 'Windows'],
}

export type TabKind = keyof typeof tabKinds

export const tabKind = (name: string): TabKind => tabKinds.os.includes(name) ? 'os' : 'language'

export const fenceAttribute = (meta: string, name: string) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(meta)?.[1]

export const withoutAttribute = (meta: string, name: string) => meta.replace(new RegExp(`(?:^|\\s+)${name}="[^"]*"`), '').trim()

export function printFence({ indent, marker, lang, meta, body }: Fence) {
  return [`${indent}${marker}${lang}${meta ? ` ${meta}` : ''}`, ...(body ? [body] : []), indent + marker].join('\n')
}

/** Rewrites every code fence. A run of `tab=` fences separated only by blank lines arrives together. */
export function mapFences(markdown: string, map: (group: Fence[]) => string) {
  const lines = markdown.split('\n')
  const output: string[] = []
  let group: Fence[] = []
  let gap: string[] = []
  const flush = () => {
    if (group.length) output.push(map(group))
    output.push(...gap)
    group = []
    gap = []
  }
  for (let index = 0; index < lines.length; index++) {
    const open = /^([ \t]*)(`{3,}|~{3,})[ \t]*([^\s`]*)[ \t]*(.*)$/.exec(lines[index])
    if (!open || (open[2].startsWith('`') && open[4].includes('`'))) {
      if (group.length && !lines[index].trim()) gap.push(lines[index])
      else {
        flush()
        output.push(lines[index])
      }
      continue
    }
    const [, indent, marker, lang, meta] = open
    const close = new RegExp(`^[ \\t]*${marker[0]}{${marker.length},}[ \\t]*$`)
    let end = index + 1
    while (end < lines.length && !close.test(lines[end])) end++
    const fence = { indent, marker, lang, meta, body: lines.slice(index + 1, end).join('\n') }
    index = end
    const tabbed = fenceAttribute(meta, 'tab') !== undefined
    if (tabbed && group.length) {
      gap = []
      group.push(fence)
    } else {
      flush()
      group = [fence]
      if (!tabbed) flush()
    }
  }
  flush()
  return output.join('\n')
}

/**
 * The plain form for Markdown copies: a `**TypeScript**` line instead of the `tab=` attribute.
 * With a language, a group that has it keeps only that variant.
 */
export function plainTabs(markdown: string, language?: string) {
  return mapFences(markdown, (group) => {
    const chosen = group.filter((fence) => fenceAttribute(fence.meta, 'tab') === language)
    return (chosen.length ? chosen : group).map((fence) => {
      const tab = fenceAttribute(fence.meta, 'tab')
      if (tab === undefined) return printFence(fence)
      return `${fence.indent}**${tab}**\n\n${printFence({ ...fence, meta: withoutAttribute(fence.meta, 'tab') })}`
    }).join('\n\n')
  })
}
