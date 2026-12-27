import release from './tinfra-release.json'

/** The one identity every page uses for the Tinfra library in structured data. */
export const tinfraSoftware = {
  '@type': 'SoftwareSourceCode',
  '@id': 'https://luqueee.dev/projects/tinfra/#code',
  name: 'Tinfra',
  description: 'Open-source TypeScript toolkit for integration tests against real services, isolated databases and containers.',
  url: 'https://luqueee.dev/projects/tinfra/',
  codeRepository: 'https://github.com/Luqueee/tinfra',
  subjectOf: { '@id': 'https://luqueee.dev/docs/tinfra/#article' },
  keywords: ['Integration testing', 'Database isolation', 'HTTP fault injection'],
  programmingLanguage: 'TypeScript',
  runtimePlatform: `Node.js ${release.node}`,
  version: release.version,
  license: `https://spdx.org/licenses/${release.license}.html`,
  sameAs: ['https://www.npmjs.com/package/tinfra', 'https://github.com/Luqueee/tinfra'],
}

export const docsLibraries = {
  tinfra: {
    name: 'Tinfra',
    repository: 'https://github.com/Luqueee/tinfra',
  },
  nestlet: {
    name: 'Nestlet',
    repository: 'https://github.com/Luqueee/nestlet',
  },
}

export type DocsLibrary = keyof typeof docsLibraries
