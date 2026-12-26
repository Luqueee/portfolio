export const tinfraRevision = 'f6c8a930ea6aae025db3425644fe5c91543a2cce'
export type TinfraDiagramKind = 'adoption' | 'lifecycle' | 'processes' | 'engines' | 'isolation' | 'sources' | 'clients' | 'contracts' | 'network' | 'recovery'

export const tinfraDiagramSources: Record<TinfraDiagramKind, { label: string; path: string; line: number; endLine: number }[]> = {
  adoption: [
    { label: 'Progressive adoption model', path: 'docs/specification/TINFRA-SPECIFICATION.md', line: 108, endLine: 123 },
    { label: 'Client without configuration', path: 'packages/tinfra/src/protocols/clients/http/client/http.ts', line: 4, endLine: 7 },
    { label: 'Borrowed resources', path: 'packages/tinfra/src/runtime/providers/external.ts', line: 16, endLine: 28 },
    { label: 'Services started by Tinfra', path: 'packages/tinfra/src/runtime/providers/processes/service.ts', line: 93, endLine: 95 },
  ],
  lifecycle: [
    { label: 'Graph validation and order', path: 'packages/tinfra/src/runtime/execution/graph/plan.ts', line: 76, endLine: 120 },
    { label: 'Acquire, wait and register the release', path: 'packages/tinfra/src/runtime/execution/session.ts', line: 84, endLine: 136 },
    { label: 'Original failure with its cleanup failures', path: 'packages/tinfra/src/runtime/execution/session.ts', line: 184, endLine: 207 },
  ],
  processes: [
    { label: 'Hosting resources for a run', path: 'packages/tinfra/src/project/test-run/command.ts', line: 85, endLine: 128 },
    { label: 'Attaching from a worker', path: 'packages/tinfra/src/runtime/environment/core/hosting/attach.ts', line: 7, endLine: 26 },
  ],
  isolation: [
    { label: 'Template and private copies', path: 'packages/tinfra/src/runtime/providers/isolation/define.ts', line: 70, endLine: 120 },
    { label: 'PostgreSQL operations', path: 'packages/tinfra/src/infrastructure/drivers/postgres/isolation.ts', line: 35, endLine: 54 },
    { label: 'Services started for each scope', path: 'packages/tinfra/src/runtime/environment/core/scopes/scoped-resources.ts', line: 138, endLine: 162 },
  ],
  engines: [
    { label: 'Docker transports', path: 'packages/tinfra/src/infrastructure/engines/docker/docker.ts', line: 8, endLine: 14 },
    { label: 'Testcontainers engine', path: 'packages/tinfra/src/infrastructure/engines/testcontainers/testcontainers.ts', line: 22, endLine: 24 },
    { label: 'Starting a Compose stack', path: 'packages/tinfra/src/infrastructure/engines/compose/stack/lifetime.ts', line: 54, endLine: 89 },
    { label: 'Checks shared by the engines', path: 'packages/tinfra/src/runtime/containers/conformance.ts', line: 239, endLine: 253 },
  ],
  sources: [
    { label: 'Gin analysis', path: 'packages/tinfra/analyzer/internal/frameworks/gin/analyze.go', line: 77, endLine: 114 },
    { label: 'Fastify schemas', path: 'packages/tinfra/src/sources/frameworks/fastify/schema.ts', line: 97, endLine: 120 },
    { label: 'Express handlers', path: 'packages/tinfra/src/sources/frameworks/express/wire.ts', line: 214, endLine: 259 },
    { label: 'OpenAPI documents', path: 'packages/tinfra/src/project/generation/adapters.ts', line: 100, endLine: 112 },
  ],
  clients: [
    { label: 'HTTP contract file', path: 'packages/tinfra/src/artifacts/generation/http/project-clients.ts', line: 161, endLine: 173 },
    { label: 'HTTP client from the file', path: 'packages/tinfra/src/runtime/environment/clients/manifest/bind.ts', line: 74, endLine: 100 },
    { label: 'gRPC client files', path: 'packages/tinfra/src/artifacts/generation/clients/generate.ts', line: 8, endLine: 29 },
    { label: 'Database schema and client', path: 'packages/tinfra/src/runtime/databases/relational/source.ts', line: 15, endLine: 33 },
  ],
  contracts: [
    { label: 'Contract generation', path: 'packages/tinfra/src/project/generation/generate.ts', line: 150, endLine: 165 },
    { label: 'Check without writing', path: 'packages/tinfra/src/project/generation/generate.ts', line: 220, endLine: 247 },
    { label: 'Check before a test run', path: 'packages/tinfra/src/project/test-run/command.ts', line: 131, endLine: 157 },
  ],
  network: [
    { label: 'Breaking one call at a time', path: 'packages/tinfra/src/protocols/network/survives.ts', line: 65, endLine: 98 },
    { label: 'Order of the attempts', path: 'packages/tinfra/src/protocols/network/survives.ts', line: 151, endLine: 194 },
    { label: 'Addresses given to the application', path: 'packages/tinfra/src/protocols/network/server.ts', line: 200, endLine: 237 },
  ],
  recovery: [
    { label: 'Starting the reaper', path: 'packages/tinfra/src/infrastructure/engines/docker/reaper/reaper.ts', line: 85, endLine: 120 },
    { label: 'Registration before the first container', path: 'packages/tinfra/src/infrastructure/engines/docker/docker.ts', line: 39, endLine: 72 },
    { label: 'Sweep of orphaned containers', path: 'packages/tinfra/src/runtime/containers/sweep.ts', line: 4, endLine: 25 },
  ],
}
