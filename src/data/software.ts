/** Structured data of the projects that describe more than their catalog entry. */
export const projectSoftware = {
  tinfra: {
    '@type': 'SoftwareSourceCode',
    '@id': 'https://luqueee.dev/projects/tinfra/#code',
    name: 'Tinfra',
    description: 'Open-source TypeScript toolkit for integration tests against real services, isolated databases and containers.',
    url: 'https://luqueee.dev/projects/tinfra/',
    codeRepository: 'https://github.com/Luqueee/tinfra',
    subjectOf: { '@id': 'https://tinfra.dev/#article' },
    keywords: ['Integration testing', 'Database isolation', 'HTTP fault injection'],
    programmingLanguage: 'TypeScript',
    runtimePlatform: 'Node.js 24',
    license: 'https://spdx.org/licenses/MIT.html',
    sameAs: ['https://www.npmjs.com/package/tinfra', 'https://github.com/Luqueee/tinfra'],
  },
  // No license field: the repository has not published one.
  nestlet: {
    '@type': 'SoftwareSourceCode',
    '@id': 'https://luqueee.dev/projects/nestlet/#code',
    name: 'Nestlet',
    description: 'Experimental runtime for disposable Linux microVMs, written in Rust and used from TypeScript, Python, Go and a command-line tool.',
    url: 'https://luqueee.dev/projects/nestlet/',
    codeRepository: 'https://github.com/Luqueee/nestlet',
    subjectOf: { '@id': 'https://tinfra.dev/nestlet/#article' },
    keywords: ['Linux microVM', 'Disposable virtual machine', 'KVM', 'OCI images'],
    programmingLanguage: 'Rust',
    runtimePlatform: 'Linux x86-64 with KVM; macOS on Apple silicon and Windows x86-64 through a separate host',
    sameAs: ['https://www.npmjs.com/package/nestlet', 'https://pypi.org/project/nestlet/', 'https://github.com/Luqueee/nestlet'],
  },
}
