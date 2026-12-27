---
title: Test an HTTP service
description: Send raw requests, check responses against a TypeScript contract, or build a client from an OpenAPI 3.1 document.
group: Guides
order: 30
---

Use a raw request when an assertion on status and body is enough. Add a contract when you want typed operations and response validation. To derive the contract from your service's source code, see [Generate a contract](/docs/tinfra/guides/generation).

## Before you start

You need Node.js 24. No Docker. In an empty directory:

```sh title="Terminal"
npm init -y
npm pkg set type=module
npm install --save-dev tinfra@0.6.1 @tinfra/cli@0.6.1 vitest@5 zod
```

`@tinfra/cli` has to be in the project for [Vitest runs](/docs/tinfra/guides/troubleshooting#cannot-find-package-vitest) with 0.6.1.

Save this users service. It prints `TINFRA_READY` with its address, which is how Tinfra learns the port:

```ts title="server.ts"
import { createServer } from 'node:http';

const users: Record<string, string> = { ada: 'Ada Lovelace' };

const server = createServer((req, res) => {
  if (req.url === '/health') {
    res.end('ok');
    return;
  }
  const id = req.url?.split('/')[2] ?? '';
  const name = users[id];
  res.setHeader('content-type', 'application/json');
  res.statusCode = name === undefined ? 404 : 200;
  res.end(JSON.stringify(name === undefined ? { message: 'User not found' } : { id, name }));
});

server.listen(Number(process.env.PORT ?? 0), '127.0.0.1', () => {
  const address = server.address();
  if (address !== null && typeof address === 'object')
    console.log(`TINFRA_READY http://127.0.0.1:${address.port}`);
});
```

## Send a raw request

`http.client` needs a running server and nothing else: no project, no contract.

```ts title="health.test.ts"
import { expect, test } from 'vitest';
import { http } from 'tinfra';

const client = http.client({ baseUrl: 'http://127.0.0.1:3000' });

test('the service is healthy', async () => {
  const response = await client.get('/health');
  expect(response.status).toBe(200);
});
```

Start the service in one terminal with `PORT=3000 node server.ts`, then run the test in another:

```sh title="Terminal"
npx vitest run health.test.ts
```

```text title="Output"
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

If nothing listens on the port, the test fails with `TypeError: fetch failed` and `connect ECONNREFUSED 127.0.0.1:3000`. A clean CI worker has nothing listening, so there declare the service in a project, as below. Stop the server when you are done.

## Declare a contract

The contract lists each operation's method, path, inputs and the body allowed for each status, with any Standard Schema validator such as Zod. The project binds it to a service that Tinfra starts and stops:

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { http, service, tinfra } from 'tinfra';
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

export default tinfra.bind(
  'api',
  service({
    command: [process.execPath, fileURLToPath(new URL('./server.ts', import.meta.url))],
    ready: { type: 'http', path: '/health', timeoutMs: 5000 },
  }),
  { contract },
);
```

Tests that list `api` in `needs` receive a typed `api.client`. `call` returns the body of a successful response. `result` returns a declared failure as data instead of throwing:

```ts title="users.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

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

```sh title="Terminal"
npx tinfra test users.test.ts
```

```text title="Output"
[start] Starting resources
[success] Ready: api
…
 Test Files  1 passed (1)
      Tests  2 passed (2)
```

Change `'nobody'` to `'ada'` and the second test fails on `expect(result.ok).toBe(false)`: the response fits the contract, but it is wrong for this test. The contract checks the shape of the exchange. If a bug returned Ada for every ID, only your assertion would catch it.

A response that breaks the contract fails with `HttpValidationError: HTTP response did not match its declared schema`. Check the service and the schema; a typed client says nothing about how the service behaves.

## Build a client from OpenAPI

For an OpenAPI 3.1 document in the supported subset, `importOpenApi` reads the file into a contract and `generateClient` plans the client files. The script below only lists them. It writes nothing and starts no service.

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

```ts title="generate.ts"
import { generateClient, importOpenApi } from 'tinfra';

const contract = await importOpenApi('./openapi.yaml', { roots: [process.cwd()] });
const { files } = await generateClient(contract);

for (const path of Object.keys(files)) console.log(path);
```

`roots` limits which files the import may read.

```sh title="Terminal"
node generate.ts
```

```text title="Output"
runtime.ts
schemas/e/2.ts
operations/e/2/getUser.ts
```

Next: [A PostgreSQL database per test](/docs/tinfra/examples/isolated-postgres).
