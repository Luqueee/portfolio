---
title: 'Test microservices written in different languages'
description: 'Start a Go service and a Node.js service that calls it, wired by URL, and assert through the Node.js one.'
group: Recipes
order: 230
seoTitle: 'Test microservices in different languages | Tinfra'
---

Services that talk over HTTP can be tested from one TypeScript project: declare each with its own start command and pass URLs with `ref`. Tinfra starts the dependency first. The language of a service does not matter to the test.

## Requirements

Node.js 24 and Go 1.25 or newer. No Docker. Use the `api/` Go server and `go.mod` from [Test a Go backend](/docs/tinfra/recipes/go-backend#the-server).

```sh title="Terminal"
npm init -y
npm pkg set type=module
npm install --save-dev tinfra @tinfra/cli vitest@5
```

## The Node.js service

```ts title="shop.ts"
import { createServer } from 'node:http';

createServer(async (request, response) => {
  if (request.url === '/health') return void response.end();
  if (request.url !== '/total') return void response.writeHead(404).end();

  try {
    const price = await fetch(`${process.env.PRICING_URL}/price`);
    if (!price.ok) return void response.writeHead(502).end();
    const item = await price.json();
    if (!Number.isInteger(item?.cents)) return void response.writeHead(502).end();
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ total: item.cents * 2 }));
  } catch {
    response.writeHead(502).end();
  }
}).listen(Number(process.env.PORT), '127.0.0.1');
```

## Wire and test

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { ref, service, tinfra } from 'tinfra';

export default tinfra
  .testing({ inferNeeds: true })
  .bind('api', service({
    cwd: fileURLToPath(new URL('./api/', import.meta.url)),
    command: ['go', 'run', '.'],
    env: { PORT: '{port}' },
    ready: { type: 'http', path: '/health', timeoutMs: 120_000 },
  }))
  .bind('shop', ({ api }) =>
    service({
      command: [process.execPath, fileURLToPath(new URL('./shop.ts', import.meta.url))],
      env: { PORT: '{port}', PRICING_URL: ref(api, 'url') },
      ready: { type: 'http', path: '/health' },
    }),
  );
```

```ts title="order.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('the shop totals two items', async ({ shop }) => {
  const response = await fetch(`${shop.url}/total`);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ total: 5000 });
});
```

```sh title="Terminal"
npx tinfra test
```

Asking for `shop` also starts `api`. The test expects two items at 2500 cents each. To break the wiring, replace `ref(api, 'url')` with `'http://127.0.0.1:1'`. The shop still passes its healthcheck, but `/total` returns 502 instead of 200.

## Follow a checkout across two Go services

The walkthrough uses a different project. TypeScript drives Checkout and Billing against a real PostgreSQL database. The shared dependency is a database rather than a pricing endpoint.

[tinfra-demo:polyglot]

A larger case with two Go services and PostgreSQL is the [Go checkout example](/docs/tinfra/recipes/retry-after-lost-response). Services in another monorepo package work the same way through `cwd`; see [monorepos](/docs/tinfra/guides/projects#use-tinfra-in-a-monorepo).
