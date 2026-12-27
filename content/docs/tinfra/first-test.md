---
title: Run your first test
description: Create a demo project from npm, read its test, break it, then add Tinfra to a service of your own.
group: Get started
order: 20
---

## Before you start

- Node.js 24 with npm
- Access to the npm registry
- No Docker, no account

## Create the demo

`create demo` writes a small project, installs it and runs its test with `node:test`.

```sh title="Terminal"
npx tinfra create demo
```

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

> If `tinfra-demo` already exists: the command stops with `Cannot create demo: … already exists; nothing was overwritten`. Run it from another directory.

## Read the three files

The service is a greeter that listens on the port in `PORT`:

```js title="service/server.js"
import { createServer } from 'node:http';

createServer((_, response) => response.end('Hello, Tinfra!'))
  .listen(Number(process.env.PORT ?? 3000), '127.0.0.1');
```

The project names it `service`. Tinfra replaces `{port}` with a free port and waits until that port accepts a TCP connection.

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

The test asks for `service` by name and reads its `url`:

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

## Make the test fail

In `greeting.test.ts`, change the expected `'Hello, Tinfra!'` to `'Hello, world!'`. Then run the test from inside the project:

```sh title="Terminal"
cd tinfra-demo
npm test
```

`npm test` runs `tinfra test --runner=node:test`. It exits with status 1:

```text title="Output"
[start] Starting resources
[success] Ready: service
✖ greets over HTTP (26.677936ms)
…
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  + actual - expected

  + 'Hello, Tinfra!'
  - 'Hello, world!'
…
[error] node --test failed with exit code 1
```

Put `'Hello, Tinfra!'` back and `npm test` reports `pass 1` again. Start the tests with `tinfra test`, which `npm test` does here: the runner on its own has no service to talk to.

## Test a service of your own

In your repository, say the service is in `api/`, has a `start` script and reads `PORT`. From the repository root, install Tinfra. The second command turns the root package into an ES module, which `tinfra.config.ts` needs.

```sh title="Terminal"
npm install --save-dev tinfra@0.6.1
npm pkg set type=module
```

`add` reads the files in `api/`, shows what it found and asks before it writes. It does not run your code. To skip the question, pass `--yes`:

```sh title="Terminal"
npx tinfra add api --yes
```

```text title="Output"
[info] api  service  (starts via npm run start (package.json))
[info]   process: npm run start (package.json)
[info]   port: Tinfra's free port goes in PORT
[info] Files to write: tinfra.config.ts
[success] Declared "api" in …/tinfra.config.ts. Try: tinfra test --only=api
```

`add` writes no tests. Save this one next to `tinfra.config.ts`, with a path and status that your service answers:

```ts title="api.test.ts"
import assert from 'node:assert/strict';
import { nodeTest } from 'tinfra/node-test';
import t from './tinfra.config.ts';

const test = t.test(nodeTest);
test('api answers', { needs: ['api'] }, async ({ api }) => {
  const response = await fetch(api.url);
  assert.equal(response.status, 200);
});
```

```sh title="Terminal"
npx tinfra test --runner=node:test api.test.ts
```

```text title="Output"
[start] Starting resources
[success] Ready: api
✔ api answers (10.360965ms)
ℹ tests 1
…
ℹ pass 1
ℹ fail 0
```

> To use Vitest instead: install `@tinfra/cli@0.6.1` and `vitest@5` as development dependencies, import `vitest` from `tinfra/vitest` and drop `--runner`. Without `@tinfra/cli` in the project, 0.6.1 fails with [`Cannot find package 'vitest'`](/docs/tinfra/guides/troubleshooting#cannot-find-package-vitest).

## Optional: run the repository examples

The [example projects](/docs/tinfra/examples/catalog) run from a source checkout, which also needs Git and Bun 1.5.0:

```sh title="Terminal"
git clone https://github.com/Luqueee/tinfra.git
cd tinfra
bun install --frozen-lockfile
bun run example:http
```

The last command builds the checkout, then runs two tests against a users service:

```text title="Output"
[start] Starting resources
[success] Ready: api
…
 Test Files  1 passed (1)
      Tests  2 passed (2)
```

Next: [check the responses against a contract](/docs/tinfra/guides/http-contracts#declare-a-contract).
