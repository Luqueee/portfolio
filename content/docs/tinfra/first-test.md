---
title: Test a users service
description: Run a TypeScript integration test against a local users service, break an assertion and restore it.
group: Get started
order: 2
---

Run two tests against a service with one user, Ada Lovelace, then break one of them on purpose.

## Before you start

- Git
- Node.js 24
- Bun 1.5.0

The example runs from a source checkout and starts its own server. You don't need Docker or an API key.

## Run the example

Clone the repository and run the HTTP example:

```sh title="Terminal"
git clone https://github.com/Luqueee/tinfra.git
cd tinfra
bun install --frozen-lockfile
bun run example:http
```

Look for two passing tests in the Vitest output. The example starts and stops its own server, so you can run the last command again as is.

## Read the test

Open `examples/http/users.test.ts`. The first test says it needs `api` and receives a typed client. `call` returns the decoded response, and the assertion is plain Vitest.

```ts title="users.test.ts" {8-9}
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

## Find where api comes from

The project in `tinfra.config.ts` binds the name `api` to a service. Tinfra runs the command and waits up to five seconds for `/health` to answer. The contract maps `getUser` to `GET /users/:id` and allows a `200` with a user and a `404` with a message.

```ts title="tinfra.config.ts" {14,20-23}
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

The command starts this server:

```ts title="../servers/users.ts"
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

server.listen(0, '127.0.0.1', () => {
  const address = server.address();
  if (address !== null && typeof address === 'object')
    console.log(`TINFRA_READY http://127.0.0.1:${address.port}`);
});
```

> No port to configure: the server listens on port 0 and prints `TINFRA_READY` with its URL. Tinfra reads the address from that line.

## Make a test fail

The second test uses `result`, which returns a declared `404` instead of throwing. In that test, change `id: 'nobody'` to `id: 'ada'`, leave the assertions alone and run `bun run example:http` again.

The first test still passes. The second stops at `expect(result.ok).toBe(false)` because the service found Ada. The response fits the contract, but it is wrong for this test. Restore `'nobody'` and both tests pass.

## Use your own service

If you already have a URL, start with [a raw request](/docs/tinfra/guides/http-contracts#raw-http). If the test should start the service, [bind it to your project](/docs/tinfra/guides/projects).
