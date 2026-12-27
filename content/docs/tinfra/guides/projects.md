---
title: Share services between tests
description: Declare services and values once in a project, then list the ones each test needs.
group: Guides
order: 80
---

Put a resource in `tinfra.config.ts` when several tests use it. A test that only talks to a server you already started needs no project: [send a raw request](/docs/tinfra/guides/http-contracts#send-a-raw-request).

## Before you start

You need Node.js 24. No Docker. In an empty directory:

```sh title="Terminal"
npm init -y
npm pkg set type=module
npm install --save-dev tinfra@0.6.1 @tinfra/cli@0.6.1 vitest@5
```

Save a service that answers with the database URL it received, so a test can see it:

```ts title="server.ts"
import { createServer } from 'node:http';

const server = createServer((req, res) => {
  res.end(req.url === '/health' ? 'ok' : (process.env.DATABASE_URL ?? ''));
});

server.listen(0, '127.0.0.1', () => {
  const address = server.address();
  if (address !== null && typeof address === 'object')
    console.log(`TINFRA_READY http://127.0.0.1:${address.port}`);
});
```

## Declare the bindings

`db` is `external`: it already exists, so Tinfra passes its URL on and never starts or stops it. Nothing in this example connects to it, so you need no database. `value` creates an object in the test process, with a scope and an optional `dispose`.

```ts title="tinfra.config.ts"
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { external, ref, service, tinfra } from 'tinfra';

export default tinfra
  .bind('db', external({ url: 'postgres://localhost:5432/app' }))
  .bind('api', ({ db }) =>
    service({
      command: [process.execPath, fileURLToPath(new URL('./server.ts', import.meta.url))],
      env: { DATABASE_URL: ref(db, 'url') },
      ready: { type: 'http', path: '/health', timeoutMs: 5000 },
    }),
  )
  // A new directory for every test, removed when the test ends.
  .value('scratch', () => mkdtemp(join(tmpdir(), 'tinfra-scratch-')), {
    scope: 'test',
    dispose: (dir) => rm(dir, { recursive: true, force: true }),
  })
  // Built once per worker and shared by its tests.
  .value('admin', () => ({ id: randomUUID() }), { scope: 'session' });
```

`ref(db, 'url')` is not the URL yet: Tinfra resolves it when it starts `api`. A value that returns an object with `Symbol.asyncDispose` cleans itself up without `dispose`.

## Ask for bindings in a test

A callback receives only the names in `needs`. `api` depends on `db`, but a test gets `db` only when it lists it.

```ts title="users.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('the service received the database URL', { needs: ['api', 'db'] }, async ({ api, db }) => {
  expect(await (await fetch(api.url)).text()).toBe(db.url);
});
```

The second file shows the two scopes:

```ts title="session.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);
const seen: { admin?: string; scratch?: string } = {};

test('records what it was given', { needs: ['admin', 'scratch'] }, ({ admin, scratch }) => {
  seen.admin = admin.id;
  seen.scratch = scratch;
});

test('shares the admin, not the directory', { needs: ['admin', 'scratch'] }, ({ admin, scratch }) => {
  expect(admin.id).toBe(seen.admin);
  expect(scratch).not.toBe(seen.scratch);
});
```

```sh title="Terminal"
npx tinfra test
```

```text title="Output"
[start] Starting resources
[success] Ready: db, api
…
 Test Files  2 passed (2)
      Tests  3 passed (3)
```

A `session` value is not a singleton across worker processes.

## Start only some bindings

A file argument chooses which tests run. `--only` chooses which bindings Tinfra starts, with what they depend on.

```sh title="Terminal"
npx tinfra test session.test.ts --only=admin,scratch
```

```text title="Output"
[start] Starting resources
[success] Ready: no resources
…
      Tests  2 passed (2)
```

A test that needs a binding you left out fails with `The host did not acquire: db, api; add them to its names`. Check its `needs` and the `--only` list.

## Optional: split a large project with `pipe`

When helper functions each add bindings, `pipe` lists them in the order they apply instead of nesting the calls:

```ts title="tinfra.config.ts"
import { docker, external, tinfra } from 'tinfra';
import type { Bindings, Tinfra } from 'tinfra';

const withDb = <B extends Bindings>(t: Tinfra<B>) =>
  t.bind('db', external({ url: process.env.DATABASE_URL ?? '' }));
const withCache = <B extends Bindings>(t: Tinfra<B>) =>
  t.bind('cache', external({ url: process.env.REDIS_URL ?? '' }));

export default tinfra.use(docker()).pipe(withDb).pipe(withCache);
```

`pipe(fn)` calls `fn` once, synchronously, with the same immutable project and returns what `fn` returns. A helper that needs a binding the earlier steps did not add is a compile error.

## Optional: fail the run when a simulator was not used

If you replace a dependency with a simulator and the redirect to it stops working, the run can still pass. `expect` makes it fail.

```ts title="tinfra.config.ts"
import { service, tinfra } from 'tinfra';

export default tinfra.bind(
  'discord',
  service({ command: ['node', 'simulator.js'], ready: { type: 'http', path: '/health' } }),
  {
    expect: {
      // Here the simulator lists what it received at /requests.
      used: async ({ url }) => (await (await fetch(`${url}/requests`)).json()).length > 0,
      reason: 'the Core never reached the simulator',
    },
  },
);
```

With a test that never reaches the simulator, the test passes and the run exits with status 1:

```text title="Output"
      Tests  1 passed (1)
…
[error] Binding "discord" was expected to be used during the session, but it was not: the Core never reached the simulator
```

Tinfra calls `used` once, after the tests and before it releases the resource, with the resource's outputs. The rules:

| Case | Result |
|---|---|
| The binding was not started in this run | No check |
| A test already failed | No check; only the test failure is reported |
| `used` returns `false` or throws | The run fails; a thrown error is shown as the cause |
| `used` has not settled within `expect.timeoutMs` (positive integer, 30000 by default) | Counts as not verified |
| `start()` or `session()` instead of `tinfra test` | The check runs when the scope closes; `session.close({ failed: true })` skips it |

Outputs are never printed. `expect` cannot be combined with `isolate`, `fresh` or a dependency on one of them.

Next: [use `node:test` or `bun:test`, or a plain script](/docs/tinfra/guides/runners).
