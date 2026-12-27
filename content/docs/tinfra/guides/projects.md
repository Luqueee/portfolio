---
title: Use your test runner
description: Declare named dependencies once and use the same project with Vitest, Node's test runner or Bun's.
group: Guides
order: 8
---

When several tests need the same service, declare it once in a project and ask for it by name in each test. The configuration describes the environment; your test still makes the assertions. You can also use a client without a project when you already have a running endpoint.

## Build the dependency graph

Run `bun run example:object` at the checkout root. Despite the database URL, this example uses only a local echo service. It passes a string through the environment and checks the value over HTTP; it does not connect to Postgres.

```ts title="tinfra.config.ts"
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { external, tinfra, ref, service } from 'tinfra';

const t = tinfra
  // A database that already exists: borrowed, so Tinfra never starts or stops it.
  .bind('db', external({ url: 'postgres://localhost:5432/app' }))
  // A service that receives the database URL through its environment.
  .bind('api', ({ db }) =>
    service({
      command: [process.execPath, fileURLToPath(new URL('../servers/echo.ts', import.meta.url))],
      env: { DATABASE_URL: ref(db, 'url') },
      ready: { type: 'http', path: '/health', timeoutMs: 5000 },
    }),
  )
  // A value is something your tests need that Tinfra creates and cleans up for you; `scope` says how
  // often. `test`: a fresh one for every test, removed when the test ends (a scratch directory).
  .value('scratch', () => mkdtemp(join(tmpdir(), 'tinfra-example-')), {
    scope: 'test',
    dispose: (dir) => rm(dir, { recursive: true, force: true }),
  })
  // `session`: built once per worker and shared by all its tests, for what is costly to create
  // (here a stand-in for a user you log in with).
  .value('admin', () => ({ id: randomUUID(), name: 'admin' }), { scope: 'session' });

// `tinfra test` reads the project from the default export.
export default t;
```

```ts title="users.test.ts"
import { existsSync } from 'node:fs';
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

// Bind Vitest to the project; the callbacks get what `needs` asks for.
const test = t.test(vitest);

test(
  'the service sees the database of the project',
  { needs: ['api', 'db'] },
  async ({ api, db }) => {
    expect(await (await fetch(api.url)).text()).toBe(db.url);
  },
);

test('each test gets a fresh directory', { needs: ['scratch'] }, ({ scratch }) => {
  expect(existsSync(scratch)).toBe(true);
});
```

```ts title="session.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);
const seen: { admin?: string; scratch?: string } = {};

test(
  'the first test records what it was given',
  { needs: ['admin', 'scratch'] },
  ({ admin, scratch }) => {
    seen.admin = admin.id;
    seen.scratch = scratch;
  },
);

test(
  'the admin is shared, the scratch directory is not',
  { needs: ['admin', 'scratch'] },
  ({ admin, scratch }) => {
    expect(admin.id).toBe(seen.admin);
    expect(scratch).not.toBe(seen.scratch);
  },
);
```

1. Default-export the builder from `tinfra.config.ts`. The CLI loads it before Vitest starts, so keep runner imports in the test file.
2. Give each binding a distinct name. `ref(db, 'url')` connects a specific output to a consumer. It is not the eventual URL. Tinfra resolves it when starting the consumer.
3. Declare the names each callback uses in `needs`. A dependency needed to start a service is not automatically a property of the callback.
4. Use a value for an in-process object and provide `dispose` when it owns a resource. Run the scope tests together: the second sees the same admin ID and a different scratch path. Do not rely on a session value being a singleton across worker processes. The `db` binding is borrowed: Tinfra passes its URL along but does not start or stop it.

## Compose helpers with `pipe`

When a project is assembled from helper functions that each add bindings, `pipe` lists them in the order they apply instead of nesting them inside out:

```ts
import { docker, external, tinfra } from 'tinfra';
import type { Bindings, Tinfra } from 'tinfra';

const withDb = <B extends Bindings>(t: Tinfra<B>) =>
  t.bind('db', external({ url: process.env.DATABASE_URL ?? '' }));
const withCache = <B extends Bindings>(t: Tinfra<B>) =>
  t.bind('cache', external({ url: process.env.REDIS_URL ?? '' }));

export default tinfra.use(docker()).pipe(withDb).pipe(withCache);
```

`pipe(fn)` calls `fn` once, synchronously, with the same immutable project and returns whatever `fn` returns; it changes nothing itself. Each step is type-checked against the result of the previous one, so a helper that needs a binding the earlier steps did not add is a compile error, and the final project exposes every binding the steps added.

## Fail the run when a simulator was not used

When a project replaces a dependency with a simulator and redirects a service to it, a redirect that silently stops working lets the run pass against the real dependency or against nothing. Declare with `expect` that the binding must have been used:

```ts
import { service, tinfra } from 'tinfra';

export default tinfra.bind(
  'discord',
  service({ command: ['node', 'simulator.js'], ready: { type: 'http', path: '/health' } }),
  {
    expect: {
      // The simulator counts what it receives; any resource can be asked in its own way.
      used: async ({ url }) => (await (await fetch(`${url}/requests`)).json()).length > 0,
      reason: 'the Core never reached the simulator',
    },
  },
);
```

`used` receives the outputs of the resource and returns whether it was used. Tinfra calls it once, after the tests and before releasing the resource, and only if that binding was started in the run. If it returns `false` or throws, `tinfra test` exits with a non-zero code and prints `Binding "discord" was expected to be used during the session, but it was not: the Core never reached the simulator`; a thrown error is shown as its cause. When a test already failed, only that failure is reported and the check is skipped. Outputs are never printed. `expect` cannot be combined with `isolate`, `fresh` or a dependency on one of them. With `start()` or `session()` the check runs when the scope closes; `session.close({ failed: true })` skips it. A check that has not settled within `expect.timeoutMs` (a positive integer in milliseconds, 30 000 by default) counts as not verified, so a hung probe cannot block the release.

## Use Node's test runner

Run `bun run example:node-test` from the root. The CLI starts the environment and passes outputs to the test processes. `nodeTest` binds the callbacks to Node. Match the adapter to the launcher: `tinfra test --runner=node:test`. The example's `#project` alias comes from its own `package.json`; use your config's relative import in a project without that alias.

```ts title="tinfra.config.ts"
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { external, tinfra, ref, service } from 'tinfra';

const t = tinfra
  // A database that already exists: borrowed, so Tinfra never starts or stops it.
  .bind('db', external({ url: 'postgres://localhost:5432/app' }))
  // A service that receives the database URL through its environment.
  .bind('api', ({ db }) =>
    service({
      command: [process.execPath, fileURLToPath(new URL('../servers/echo.ts', import.meta.url))],
      env: { DATABASE_URL: ref(db, 'url') },
      ready: { type: 'http', path: '/health', timeoutMs: 5000 },
    }),
  )
  // A value of the `test` scope: every test gets its own directory, removed afterwards.
  .value(
    'scratch',
    async () => {
      const dir = await mkdtemp(join(tmpdir(), 'tinfra-example-'));
      return { dir, [Symbol.asyncDispose]: () => rm(dir, { recursive: true, force: true }) };
    },
    { scope: 'test' },
  );

// `tinfra test` reads the project from the default export.
export default t;
```

```ts title="users.test.ts"
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { nodeTest } from 'tinfra/node-test';
import t from '#project';

// Bind node:test to the project; the callbacks get what `needs` asks for.
const test = t.test(nodeTest);

test(
  'the service sees the database of the project',
  { needs: ['api', 'db'] },
  async ({ api, db }) => {
    assert.equal(await (await fetch(api.url)).text(), db.url);
  },
);

test('each test gets a fresh directory', { needs: ['scratch'] }, ({ scratch }) => {
  assert.equal(existsSync(scratch.dir), true);
});
```

## Use Bun's test runner

Run `bun run example:bun-test` from the root, with Bun on your `PATH`. `bunTest` binds the callbacks to `bun:test`; launch it with `tinfra test --runner=bun:test`, which starts `bun test --isolate` so every file gets its own scopes. Bun's per-test options (`timeout`, `retry`, `repeats`) go next to `needs`. The configuration is the same as in the Node example.

```ts title="users.test.ts"
import { existsSync } from 'node:fs';
import { expect } from 'bun:test';
import { bunTest } from 'tinfra/bun-test';
import t from './tinfra.config';

// Bind Bun's test runner to the project; the callbacks get what `needs` asks for.
const test = t.test(bunTest);

test(
  'the service sees the database of the project',
  { needs: ['api', 'db'] },
  async ({ api, db }) => {
    expect(await (await fetch(api.url)).text()).toBe(db.url);
  },
);

test('each test gets a fresh directory', { needs: ['scratch'] }, ({ scratch }) => {
  expect(existsSync(scratch.dir)).toBe(true);
});
```

## Run a subset

From `examples/object`, run `node ../../packages/cli/dist/commands/bin.js test users.test.ts` after building the checkout. A filename restricts which tests the runner executes; `--only` restricts which environment bindings Tinfra acquires. If a selected test cannot find a binding, check both its `needs` and the `--only` selection. Use a fresh project for a different dependency graph instead of changing shared outputs mid-test.

## Without a test runner

Use [`withSession`](https://github.com/Luqueee/tinfra/blob/main/packages/tinfra/etc/index.api.md) for a script that needs to acquire a complete environment, run an asynchronous callback and clean up before returning. Await work that depends on the session inside the callback; don't return a client that expects the service to remain alive. The [Go checkout example](https://github.com/Luqueee/tinfra/tree/main/examples/go-checkout) uses explicit sessions to test a lost reply and a retry.

Exact signatures are in the API reports for the [Vitest adapter](https://github.com/Luqueee/tinfra/blob/main/packages/tinfra/etc/vitest.api.md), [Node adapter](https://github.com/Luqueee/tinfra/blob/main/packages/tinfra/etc/node-test.api.md), [Bun adapter](https://github.com/Luqueee/tinfra/blob/main/packages/tinfra/etc/bun-test.api.md) and [project operations](https://github.com/Luqueee/tinfra/blob/main/packages/tinfra/etc/index.api.md).
