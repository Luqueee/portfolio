export type DemoFile = {
  name: string
  /** Path in the Tinfra repository at the pinned ref; null when the CLI generates the file. */
  upstream: string | null
  lines?: string
  content: string
}

export type DemoStep = { title: string; node: string; detail: string; state: string[]; file?: string; lines?: string }

export type Demo = {
  id: string
  title: string
  problem: string
  architecture: string[]
  requirements: string[]
  commands: string[]
  path: string
  related: { title: string; href: string }[]
  files: DemoFile[]
  steps: DemoStep[]
  output: string[]
  assertions: string[]
}
