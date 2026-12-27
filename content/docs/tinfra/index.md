---
title: Introduction
description: Tinfra is a TypeScript toolkit for integration tests that run in your own test runner.
group: Get started
order: 10
---

You name what a test needs, and Tinfra starts it, waits until it is ready and stops it after the run. The assertions stay in Vitest, `node:test` or `bun:test`, and the program under test can be written in any language. There is no hosted account.

## Run your first test

You need Node.js 24 and access to the npm registry. You don't need Docker. Run this in any directory that has no `tinfra-demo` folder:

```sh title="Terminal"
npx tinfra create demo
```

It creates `tinfra-demo`, installs it and runs one test:

```text title="Output"
[start] Starting resources
[success] Ready: service
✔ greets over HTTP (24.547518ms)
ℹ tests 1
…
ℹ pass 1
ℹ fail 0
…
[success] Demo ready in tinfra-demo. Run cd tinfra-demo && npm test to try it again.
```

[Run your first test](/docs/tinfra/first-test) reads the three files it wrote and breaks the test on purpose.

## What a project and a test look like

A project gives each resource a name. Here `service` is a process that Tinfra starts from a command, on a free port:

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { tinfra, service } from 'tinfra';

export default tinfra.bind('service', service({
  command: ['node', 'server.js'],
  cwd: fileURLToPath(new URL('./service', import.meta.url)),
  env: { PORT: '{port}' },
  ready: { type: 'tcp' },
}));
```

A test lists the names it wants in `needs`:

```ts title="greeting.test.ts"
import assert from 'node:assert/strict';
import { nodeTest } from 'tinfra/node-test';
import t from './tinfra.config.ts';

const test = t.test(nodeTest);
test('greets over HTTP', { needs: ['service'] }, async ({ service }) => {
  const response = await fetch(service.url);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'Hello, Tinfra!');
});
```

If you start the server yourself, you don't need a project: [point a client at its URL](/docs/tinfra/guides/http-contracts#send-a-raw-request). Tinfra does not stop a process it did not start.

## Find your guide

| You want to | Read |
|---|---|
| Test an HTTP API, with or without a contract | [Test an HTTP service](/docs/tinfra/guides/http-contracts) |
| Share one service between several tests | [Share services between tests](/docs/tinfra/guides/projects) |
| Test PostgreSQL or MySQL | [Test a PostgreSQL or MySQL database](/docs/tinfra/guides/storage) |
| Test MongoDB | [Test a MongoDB database](/docs/tinfra/guides/mongodb) |
| Test Redis or a compatible cache | [Test a Redis-compatible cache](/docs/tinfra/guides/cache) |
| Test files in object storage | [Test object storage](/docs/tinfra/guides/object-storage) |
| Test pages with Playwright or Puppeteer | [Test a site in a browser](/docs/tinfra/guides/browser) |
| Call a gRPC service | [Call a gRPC method](/docs/tinfra/guides/rpc) |
| Generate a client from your service or an OpenAPI document | [Generate a contract](/docs/tinfra/guides/generation) |
| Look up a command or flag | [CLI](/docs/tinfra/reference/cli) |
| Browse runnable projects | [Example projects](/docs/tinfra/examples/catalog) |
