---
title: Share services between tests
description: Declare services and values once in a project, then take the ones each test uses.
group: Guides
order: 80
---

Put a resource in `tinfra.config.ts` when several tests use it. A test that only talks to a server you already started needs no project: [send a raw request](/docs/tinfra/guides/http-contracts#send-a-raw-request).

## Before you start

You need Node.js 24. No Docker. In an empty directory:

```sh title="Terminal"
npm init -y
npm pkg set type=module
npm install --save-dev tinfra @tinfra/cli vitest@5
```

Save a service that answers with the address of the inventory system it was given, so a test can see it:

```ts title="server.ts"
import { createServer } from 'node:http';

createServer((req, res) => {
  res.end(req.url === '/health' ? 'ok' : (process.env.INVENTORY_URL ?? ''));
}).listen(Number(process.env.PORT), '127.0.0.1');
```

## Declare the bindings

`inventory` is `external`: it stands for a system that already runs, so Tinfra passes its URL on and never starts or stops it. Nothing in this example calls it, so nothing has to listen there. `value` creates an object in the test process, with a scope and an optional `dispose`.

```ts title="tinfra.config.ts"
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { external, ref, service, tinfra } from 'tinfra';

export default tinfra
  .testing({ inferNeeds: true })
  .bind('inventory', external({ url: 'http://localhost:4000' }))
  .bind('api', ({ inventory }) =>
    service({
      command: [process.execPath, fileURLToPath(new URL('./server.ts', import.meta.url))],
      // Tinfra replaces {port} with a free port and builds api.url from it.
      env: { INVENTORY_URL: ref(inventory, 'url'), PORT: '{port}' },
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

`ref(inventory, 'url')` is not the URL yet: Tinfra resolves it when it starts `api`. A value that returns an object with `Symbol.asyncDispose` cleans itself up without `dispose`.

## Ask for bindings in a test

A callback receives the names it destructures. `api` depends on `inventory`, but a test gets `inventory` only when it destructures it.

```ts title="users.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('the service received the inventory URL', async ({ api, inventory }) => {
  expect(await (await fetch(api.url)).text()).toBe(inventory.url);
});
```

The second file shows the two scopes:

```ts title="session.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);
const seen: { admin?: string; scratch?: string } = {};

test('records what it was given', ({ admin, scratch }) => {
  seen.admin = admin.id;
  seen.scratch = scratch;
});

test('shares the admin, not the directory', ({ admin, scratch }) => {
  expect(admin.id).toBe(seen.admin);
  expect(scratch).not.toBe(seen.scratch);
});
```

```sh title="Terminal"
npx tinfra test
```

```text title="Output"
[start] Starting resources
[success] Ready: inventory, api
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

A test that uses a binding you left out fails with `The host did not acquire: inventory, api; add them to its names`. Check the names its callback destructures and the `--only` list.

## How Tinfra infers what a test uses

`tinfra test` reads the test files before it starts anything. It starts the bindings their callbacks destructure, with their dependencies. `--only` overrides that selection.

Inference is off by default in the published release. The configs in these docs turn it on with `.testing({ inferNeeds: true })`, placed right after `tinfra`. Without it, name the bindings of each test in its options, as in `test('name', { needs: ['api'] }, async ({ api }) => {})`.

Tinfra reads the source without running it, so:

- Import `vitest`, `nodeTest` or `bunTest` by name from its `tinfra/…` entry, and register tests in the test file with `const test = t.test(vitest)` or `t.test(vitest)(…)`.
- Pass each callback inline and destructure its first parameter, with no rest element or computed name.
- Only direct calls, `.only` and `.skip` are analyzed.
- Don't reuse the name `test` for another variable or parameter in that file.

A callback that destructures only `use` acquires bindings while it runs. A `needs` on a value in `tinfra.config.ts` is a different setting: it names what the value depends on, and you still write it.

## Use Tinfra in a monorepo

Keep one `tinfra.config.ts` at the root and give each service its package directory as `cwd`. `npx tinfra add services/api` adds a binding for that folder, named after it. Run `tinfra` from the directory that holds the config, and use `--only=api` to start one service with its dependencies. See [polyglot services](/docs/tinfra/recipes/polyglot-services).

## Add a database and a cache

Chain one `bind` per resource. `docker()` is what starts the containers, so register it first. Docker has to be running.

```ts title="tinfra.config.ts"
import { docker, postgres, redis, tinfra } from 'tinfra';

export default tinfra.testing({ inferNeeds: true }).use(docker()).bind('db', postgres()).bind('cache', redis());
```

If the database already runs somewhere, bind its URL with `external` instead. Tinfra starts and stops nothing, so there is no `docker()`, and a missing URL stops the run:

```ts title="tinfra.config.ts"
import { external, tinfra } from 'tinfra';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Set DATABASE_URL to the database the tests use');

export default tinfra.testing({ inferNeeds: true }).bind('db', external({ url }));
```

## Optional: reuse a step with `pipe`

You don't need `pipe` to declare resources. It helps when you want to name a step once and apply it in a chain: `project.pipe(fn)` returns `fn(project)`. This config is equivalent to `.bind('db', postgres()).bind('cache', redis())`:

```ts title="tinfra.config.ts"
import { docker, postgres, redis, tinfra } from 'tinfra';

export default tinfra
  .testing({ inferNeeds: true })
  .use(docker())
  .bind('db', postgres())
  .pipe((project) => project.bind('cache', redis()));
```

## Optional: fail the run when a simulator was not used

If you replace a dependency with a simulator and the redirect to it stops working, the run can still pass. `expect` makes it fail.

```ts title="tinfra.config.ts"
import { service, tinfra } from 'tinfra';

export default tinfra.testing({ inferNeeds: true }).bind(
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
