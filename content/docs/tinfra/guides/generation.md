---
title: Generate a contract
description: Generate a typed client from a service's source or from an OpenAPI or protobuf file, and check it for drift.
group: Guides
order: 90
---

Generate a contract when you don't want to [write one by hand](/docs/tinfra/guides/http-contracts#declare-a-contract). A `source` tells Tinfra where to read it from. This page uses an Express handler; the service does not have to be running.

## Before you start

You need Node.js 24. No Docker. In an empty directory:

```sh title="Terminal"
npm init -y
npm pkg set type=module
npm install --save-dev tinfra @tinfra/cli vitest@5
npm install express
npm install --save-dev @types/express
```

## Declare the source

The Express source reads one operation. It needs a handler that returns `res.json(…)`, or `res.status(…).json(…)`, with an object literal. An array, or a value Tinfra cannot prove, stops generation.

```ts title="server.ts"
import express from 'express';

const app = express();

app.get('/items', (_req, res) => {
  return res.json({ id: '1', name: 'Keyboard' });
});

const server = app.listen(Number(process.env.PORT), '127.0.0.1');
export { server };
```

```ts title="tinfra.config.ts"
import { service, tinfra } from 'tinfra';

export default tinfra.bind(
  'api',
  service({
    command: ['node', 'server.ts'],
    env: { PORT: '{port}' },
    ready: { type: 'tcp' },
  }),
  {
    source: {
      kind: 'express',
      root: '.',
      entry: 'server.ts',
      operation: { id: 'list', method: 'GET', path: '/items' },
    },
    openapi: 'docs/api.json',
  },
);
```

`method` defaults to `POST`. Leave it out for a `GET` route and you get `Expected one mounted POST /items, found 0`. `openapi` is optional and only works with a `source`.

## Generate the files

```sh title="Terminal"
npx tinfra generate api
```

```text title="Output"
[success] Generated .tinfra/api/contract.ts, docs/api.json
```

Commit both files after you review them. Don't commit `.tinfra/*/source-*.json`, which are discovery caches. Tinfra does not overwrite a handwritten file at these paths.

## Use the generated client

Add the import and the `contract` line to the binding, keeping `source`:

```ts title="tinfra.config.ts" {2,12}
import { service, tinfra } from 'tinfra';
import { contract } from './.tinfra/api/contract';

export default tinfra.bind(
  'api',
  service({
    command: ['node', 'server.ts'],
    env: { PORT: '{port}' },
    ready: { type: 'tcp' },
  }),
  {
    contract,
    source: {
      kind: 'express',
      root: '.',
      entry: 'server.ts',
      operation: { id: 'list', method: 'GET', path: '/items' },
    },
    openapi: 'docs/api.json',
  },
);
```

A generated client has one method per operation ID and returns the status, the data and the raw response. It has no `call`.

```ts title="items.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('returns the item', async ({ api }) => {
  const response = await api.client.list();
  expect(response.data).toEqual({ id: '1', name: 'Keyboard' });
});
```

```sh title="Terminal"
npx tinfra test
```

```text title="Output"
[start] Starting resources
[success] Ready: api
…
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

## Check for drift

`--check` compares the files with what the source produces now and writes nothing. Run it in CI.

```sh title="Terminal"
npx tinfra generate api --check
```

```text title="Output"
[success] Up to date: api
```

Add a property such as `stock: 3` to the response in `server.ts` and it exits with status 1:

```text title="Output"
[error] Generated files are out of date: .tinfra/api/contract.ts, docs/api.json. Run tinfra generate.
```

`tinfra test` also checks local generated files before it starts anything. Run `npx tinfra generate api` and review the diff, or use `tinfra test --generate` to generate first. An offline check does not certify observed web evidence.

## Optional: change where files go

`Object.assign(project, { output: 'generated' })` sets an output root for the whole project; `--output` overrides it for `generate`, for checks and for clients under `tinfra test`. Sessions you open from code use the project setting. With neither, each generator keeps its default path. `tinfra generate` also runs the generators of local resources and importers, such as [Compose](/docs/tinfra/reference/cli#compose). Database schemas are separate: [`tinfra introspect`](/docs/tinfra/reference/cli#introspect).

## Import an OpenAPI or protobuf file

An existing document is a source too, so there is no script to write. For OpenAPI 3.1:

```ts
source: { kind: 'openapi', files: ['api/openapi.yaml'] }
```

`tinfra generate` writes `.tinfra/<binding>/contract.ts`. [Build a client from OpenAPI](/docs/tinfra/guides/http-contracts#build-a-client-from-openapi) shows the whole run. Several `files` are merged into one contract, `roots` limits what `$ref` may read, and `ignore: ['security', 'headers', 'extensions']` sets aside what the importer otherwise rejects.

For gRPC, the source is a compiled descriptor set, not a `.proto` file. In the project from [Call a gRPC method](/docs/tinfra/guides/rpc), with its `server.js`, add the CLI and a runner, then build the set:

```sh title="Terminal"
npm install -D @tinfra/cli vitest@5
npx buf build proto --as-file-descriptor-set -o proto/service.binpb
```

```ts title="tinfra.config.ts"
import { service, tinfra } from 'tinfra';

export default tinfra.bind(
  'api',
  service({
    command: ['node', 'server.js'],
    env: { PORT: '{port}' },
    ready: { type: 'tcp' },
  }),
  { source: { kind: 'descriptor', path: 'proto/service.binpb' } },
);
```

```sh title="Terminal"
npx tinfra generate api
```

This writes `.tinfra/api/client.ts` and the message types beside it. Add `createClient` as the binding's client:

```ts title="tinfra.config.ts" {2,12}
import { service, tinfra } from 'tinfra';
import { createClient } from './.tinfra/api/client';

export default tinfra.bind(
  'api',
  service({
    command: ['node', 'server.js'],
    env: { PORT: '{port}' },
    ready: { type: 'tcp' },
  }),
  {
    client: createClient({ security: { kind: 'insecure' } }),
    source: { kind: 'descriptor', path: 'proto/service.binpb' },
  },
);
```

```ts title="grpc.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

t.test(vitest)('gets an item', async ({ api }) => {
  const item = await api.client['example.v1.ExampleService'].get.call({ id: '123' });
  expect(item.name).toBe('Ana');
});
```

```sh title="Terminal"
npx tinfra test grpc.test.ts
```

Unary methods have `call`; streaming methods have `open`. `methods: ['example.v1.ExampleService.Get']` in the source limits generation to those methods. If a reference does not resolve, build the set with its imports included.

### Generate from code

Outside a project, these functions do the same work:

| Function | Does |
|---|---|
| `importOpenApi(path, { roots })` | Reads OpenAPI into a portable contract |
| `generateClient(httpContract)` | Plans standalone HTTP clients |
| `writeGenerated`, `checkGenerated` | Write those clients into an existing directory, or return drift |
| `generateOpenApi(httpContract, title)` | Produces an OpenAPI document |
| `importDescriptorSet(path, { roots, methods })` | Reads a descriptor set into an RPC contract |
| `generateClients(rpcContract, descriptorBytes)` | Plans gRPC clients from the same descriptor bytes |
| `planArtifacts`, `writeArtifacts`, `checkArtifacts` | Plan, write or check a plan against a directory |
| `writeNewArtifacts` | Writes only into a destination that does not exist |

`generateProjects`, `checkProjects`, `testProjects` and `cleanProjects` run the project workflows from code and return results instead of setting the exit code.

## Other sources

- A failed import can mean a file outside `roots`, an unresolved reference or an unsupported schema. Read the importer's message; a partial contract is not a complete one.
- You can add a source kind with `defineSourceAdapter`, passed in the project's `adapters` array. It validates input, discovers a contract and fingerprints dependencies. Returning `undefined` from the fingerprint disables caching. Built-in kinds cannot be overridden.
- For Gin and Fiber, Tinfra runs a bundled WebAssembly analyzer locally. You need Go 1.25 or newer to load the packages on a cache miss, but no separate analyzer package. If you set `analyzer`, Tinfra runs that executable instead.
- For web pages, `tinfra discover-web` reports route evidence without changing a contract. See [browser testing](/docs/tinfra/guides/browser) for review and observation; static and observed evidence does not become a declared expectation on its own.
