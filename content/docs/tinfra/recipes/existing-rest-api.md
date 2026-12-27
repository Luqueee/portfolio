---
title: 'Test an existing REST API without changing its source'
description: 'Point tests at an API you already run, or let Tinfra start it on a free port and stop it afterwards.'
group: Recipes
order: 240
seoTitle: 'Test an existing REST API without modifying it | Tinfra'
---

Treat the API as a black box: give Tinfra its start command and port variable, or give the tests its URL. Its source imports nothing from Tinfra either way.

## Start it for the tests

Use Node.js 24 and an app in `api/` whose `npm start` listens on `PORT`. The example reads a product and checks the price. With your own service, change the route and expected result in the test. Otherwise save these two files:

```json title="api/package.json"
{
  "private": true,
  "type": "module",
  "scripts": { "start": "node server.js" }
}
```

```js title="api/server.js"
import { createServer } from 'node:http';

createServer((request, response) => {
  if (request.url === '/products/42') {
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ id: 42, cents: 2500 }));
  } else {
    response.writeHead(404).end();
  }
}).listen(Number(process.env.PORT ?? 3000), '127.0.0.1');
```

From the directory **above** `api/`, let `add` read the start script and write `tinfra.config.ts`. The first two commands are for an empty test project.

```sh title="Terminal"
npm init -y
npm pkg set type=module
npm install --save-dev tinfra @tinfra/cli vitest@5
npx tinfra add api
```

Review the proposed command and port before accepting. Tinfra generates the service binding, not the assertion.

The published release needs [test inference](/docs/tinfra/guides/projects#how-tinfra-infers-what-a-test-uses) turned on. In the generated `tinfra.config.ts`, change `export default tinfra` to `export default tinfra.testing({ inferNeeds: true })` and leave the rest as it is.

```ts title="api.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('returns the price in cents', async ({ api }) => {
  const product = await fetch(`${api.url}/products/42`);
  expect(product.status).toBe(200);
  expect(await product.json()).toEqual({ id: 42, cents: 2500 });
});
```

```sh title="Terminal"
npx tinfra test api.test.ts
```

Expect one passing test. Change the expected price to `25` to check that the test catches a unit mismatch even when the status is 200.

## Ports and lifecycle

`{port}` is replaced with a free port, so a second run or a dev server on 3000 does not collide. If the program chooses its own port, have it print `TINFRA_READY http://127.0.0.1:<port>`. A fixed `port` works but can already be taken. Tinfra stops the process group when the run ends, also after a failure.

## Test one that already runs

Skip `add` and run Vitest directly if another process owns the server.

```ts title="missing-product.test.ts"
import { expect, test } from 'vitest';
import { http } from 'tinfra';

const client = http.client({ baseUrl: process.env.API_URL ?? 'http://127.0.0.1:3000' });

test('returns 404 for an unknown product', async () => {
  const response = await client.get('/products/999');
  expect(response.status).toBe(404);
});
```

With the sample API, start it in another terminal with `node api/server.js`, then run:

```sh title="Terminal"
npx vitest run missing-product.test.ts
```

Tinfra does not start, reset or stop this server, and its data is shared with everything else that uses it.

To type the calls, [import its OpenAPI 3.1 document](/docs/tinfra/guides/generation#import-an-openapi-or-protobuf-file). Supertest may be simpler when you can import a Node.js app object; see [Tinfra and Supertest](/docs/tinfra/compare/supertest).
