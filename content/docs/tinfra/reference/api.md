---
title: 'Public API'
description: 'Find the public exports of each Tinfra package and the report that gives their exact signatures.'
group: Reference
order: 505
seoTitle: 'Tinfra public TypeScript API | Tinfra'
---

Exact signatures and doc comments are in the API reports, generated from the released source. This page lists the main exports by area; the reports are complete.

| Import | Exports | Report |
|---|---|---|
| `tinfra` | Everything in the table below | [index.api.md](https://github.com/Luqueee/tinfra/blob/v{{tinfraVersion}}/packages/tinfra/etc/index.api.md) |
| `tinfra/vitest` | `vitest`, `sweep` | [vitest.api.md](https://github.com/Luqueee/tinfra/blob/v{{tinfraVersion}}/packages/tinfra/etc/vitest.api.md) |
| `tinfra/node-test` | `nodeTest` | [node-test.api.md](https://github.com/Luqueee/tinfra/blob/v{{tinfraVersion}}/packages/tinfra/etc/node-test.api.md) |
| `tinfra/bun-test` | `bunTest` | [bun-test.api.md](https://github.com/Luqueee/tinfra/blob/v{{tinfraVersion}}/packages/tinfra/etc/bun-test.api.md) |
| `@tinfra/kit` | `inspect`, `plan`, `validate`, `write`, `probe`, `ref`, `secret`, `workspace`, `serviceFromStartPlan`, `compareStartPlan`, `KitError` | [kit index.api.md](https://github.com/Luqueee/tinfra/blob/v{{tinfraVersion}}/packages/kit/etc/index.api.md) |
| `@tinfra/workspaces` | `workspaces`, `nestlet`, `sshDocker`, `microsandbox` | [workspaces index.api.md](https://github.com/Luqueee/tinfra/blob/v{{tinfraVersion}}/packages/workspaces/etc/index.api.md) |

## Main exports of `tinfra`

| Area | Exports | Source |
|---|---|---|
| Project and execution | `tinfra`, `ref`, `template`, `handle`, `generated`, `plan`, `select`, `withSession`, `TinfraError`, `CycleError`, `ResourceError` | [`runtime`](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/packages/tinfra/src/runtime) |
| Processes and containers | `service`, `serviceWith`, `job`, `port`, `logs`, `container`, `external` | [`runtime`](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/packages/tinfra/src/runtime) |
| Engines and databases | `docker`, `testcontainers`, `postgres`, `mysql`, `mongo`, `redis`, `valkey`, `dragonfly`, `defineContainerResource` | [`infrastructure`](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/packages/tinfra/src/infrastructure) |
| Clients and contracts | `http`, `createHttpClient`, `grpc`, `defineHttpContract`, `mergeContracts`, `playwright`, `puppeteer`, `launch` | [`protocols`](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/packages/tinfra/src/protocols) |
| Network faults (preview) | `network`, `Fragile` | [`protocols/network`](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/packages/tinfra/src/protocols/network) |
| Sources and generation | `importOpenApi`, `importDescriptorSet`, `expressSourceImporter`, `fastifySourceImporter`, `ginSourceImporter`, `fiberSourceImporter`, `nextAppRouter`, `reactRouterFramework` | [`sources`](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/packages/tinfra/src/sources) |
| Project operations | `compose`, `inspect`, `validate`, `write`, `secret`, `workspace`, `testProjects`, `generateProjects`, `introspectProject`, `doctorProjects`, `checkProjects`, `cleanProjects` | [`project`](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/packages/tinfra/src/project) |
| Generated files | `generateClient`, `generateOpenApi`, `checkGenerated`, `writeGenerated` | [`artifacts`](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/packages/tinfra/src/artifacts) |

Driver and conformance functions for adapter authors are in the report. Task pages: [resources](/docs/tinfra/guides/resources), [HTTP](/docs/tinfra/guides/http-contracts), [network failures](/docs/tinfra/guides/network-failures) and the [CLI](/docs/tinfra/reference/cli).
