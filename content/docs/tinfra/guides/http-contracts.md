---
title: Test an HTTP service
description: Test HTTP services with raw requests, handwritten TypeScript contracts or imported OpenAPI 3.1 definitions.
group: Guides
order: 3
---

Start with a raw request when you only need an assertion. Add a contract when you want typed operations and response validation, or import an existing OpenAPI document instead of duplicating it. None of these choices requires another. For contracts derived from a service source, see [Generate a contract](/docs/tinfra/guides/generation).

## Raw HTTP

Point `http.client` at a running HTTP service. This test assumes the service answers `GET /health` on port 3000, so start it before running the test. A raw client needs no project and no contract, and your test decides what to assert.

```ts title="health.ts"
import { http } from 'tinfra';

export const client = http.client({ baseUrl: 'http://127.0.0.1:3000' });
```

```ts title="health.test.ts"
import { expect, test } from 'vitest';
import { client } from './health';

test('the service is healthy', async () => {
  const response = await client.get('/health');
  expect(response.status).toBe(200);
});
```

## Declare a contract

Define inputs and status-specific responses with Standard Schema validators, then bind the contract to the service. The example uses Zod and Vitest and starts its own local service. Tinfra injects the typed client into each test that lists the binding in `needs`. The test still writes the behavioral assertions.

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { http, tinfra, service } from 'tinfra';
import { z } from 'zod';

const user = z.object({ id: z.string(), name: z.string() });
const failure = z.object({ message: z.string() });

const contract = http.define({
  getUser: {
    method: 'GET',
    path: '/users/:id',
    params: z.object({ id: z.string() }),
    response: user,
    responses: { 200: user, 404: failure },
  },
});

const t = tinfra.bind(
  'api',
  service({
    command: [process.execPath, fileURLToPath(new URL('../servers/users.ts', import.meta.url))],
    ready: { type: 'http', path: '/health', timeoutMs: 5000 },
  }),
  // With a contract the test receives `api.client`, typed: operations, inputs and responses.
  { contract },
);

export default t;
```

```ts title="users.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

// Bind Vitest to the project; the callbacks get what `use` asks for.
const test = t.test(vitest);

test('returns a user that exists', { needs: ['api'] }, async ({ api }) => {
  expect(await api.client.call('getUser', { id: 'ada' })).toEqual({
    id: 'ada',
    name: 'Ada Lovelace',
  });
});

test('exposes a declared failure as data', { needs: ['api'] }, async ({ api }) => {
  const result = await api.client.result('getUser', { id: 'nobody' });
  expect(result.ok).toBe(false);
  expect(result.status).toBe(404);
});
```

> Use `client.call` for validated success data, or `client.result` to assert a declared failure as data.

Run `bun run example:http` from the repository root, or [read the complete HTTP example](https://github.com/Luqueee/tinfra/tree/main/examples/http). The first test checks the returned user. The second checks that a missing user produces the declared `404`. If a response doesn't match the contract, investigate the service response and the schema: a typed client is not proof of how the service behaves.

## Import OpenAPI

For an OpenAPI 3.1 document in the supported subset, pass the file to `importOpenApi` and hand the portable contract to `generateClient`. Run `node generate.ts` from the project directory that holds both files. The script lists the paths of the generated artifacts. It does not write them or start a service.

```ts title="generate.ts"
import { generateClient } from 'tinfra';
import { importOpenApi } from 'tinfra';

const contract = await importOpenApi('./openapi.yaml', { roots: [process.cwd()] });
const { files } = await generateClient(contract);

for (const path of Object.keys(files)) console.log(path);
```

```yaml title="openapi.yaml"
openapi: 3.1.0
info:
  title: Users API
  version: 1.0.0
paths:
  /users/{id}:
    get:
      operationId: getUser
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: string }
      responses:
        '200':
          description: A user
          content:
            application/json:
              schema:
                type: object
                required: [id, name]
                properties:
                  id: { type: string }
                  name: { type: string }
        '404':
          description: User not found
          content:
            application/json:
              schema:
                type: object
                required: [message]
                properties:
                  message: { type: string }
```

Next: [A PostgreSQL database per test](/docs/tinfra/examples/isolated-postgres).
