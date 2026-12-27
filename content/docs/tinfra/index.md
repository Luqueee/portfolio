---
title: Introduction
description: Tinfra is a TypeScript toolkit for integration tests that run in your own test runner.
group: Get started
order: 1
---

You describe what a test needs, and Tinfra starts it, waits for it and stops it.

The tests are ordinary code. You keep your assertions and your runner: Vitest, Node's test runner or Bun's. The service under test can be written in Go, Python, TypeScript or any language that speaks HTTP. You don't need a hosted Tinfra account.

## Run an example

You need Git, Node.js 24 and Bun 1.5.0. You don't need Docker or an API key.

```sh title="Terminal"
git clone https://github.com/Luqueee/tinfra.git
cd tinfra
bun install --frozen-lockfile
bun run example:http
```

The example starts a small users service, runs two tests against it and stops it. [Test a users service](/docs/tinfra/first-test) explains each part.

## What a test looks like

A project gives each resource a name. Here `api` is a service that Tinfra starts with a command. The contract describes the responses the test expects.

```ts title="tinfra.config.ts" {18-28}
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

The test asks for `api` by name and receives a typed client:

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
```

The contract checks the shape of the exchange, not whether the answer is the right one. A contract might allow `200` with a user and `404` with an error message. If a bug returns Ada's profile for every ID, the response can still match the schema. The assertion is what catches the wrong user.

## Test a service that is already running

If you start the service yourself, you don't need a project. Point a client at its URL. Tinfra sends the request and leaves the process alone.

```ts title="running.test.ts"
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { http } from 'tinfra';

const api = http.client({ baseUrl: 'http://127.0.0.1:3000' });

test('a missing user returns 404', async () => {
  const response = await api.get('/users/nobody');
  assert.equal(response.status, 404);
});
```

A clean CI worker often has nothing listening. In that case, declare a `service` in `tinfra.config.ts` and bind it to a name such as `api`. The test asks for `api` instead of knowing a port or a startup command. Tinfra starts the process, waits for readiness and stops it when the run ends. You can also [bind a running service](/docs/tinfra/guides/resources) without giving Tinfra responsibility for stopping it.

The client and the lifecycle are independent choices: a raw request works against a managed process, and a typed client works against an existing URL. Decide separately whether the data needs to be [isolated per test](/docs/tinfra/examples/isolated-postgres).

## Find your guide

| You want to | Read |
|---|---|
| Test an HTTP API, with or without a contract | [Test an HTTP service](/docs/tinfra/guides/http-contracts) |
| Test PostgreSQL, MySQL, Redis or object storage | [Test databases and caches](/docs/tinfra/guides/storage) |
| Test pages with Playwright or Puppeteer | [Test a site in a browser](/docs/tinfra/guides/browser) |
| Call a gRPC service | [Call a gRPC method](/docs/tinfra/guides/rpc) |
| Generate a client from an OpenAPI document | [Generate a contract](/docs/tinfra/guides/generation) |
| Browse runnable projects | [Example projects](/docs/tinfra/examples/catalog) |
