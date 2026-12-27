---
title: Use node:test or Bun
description: Run the same project with Node's test runner, Bun's test runner or a plain script.
group: Guides
order: 85
---

The project file does not change between runners. The adapter you import in the test file and the `--runner` flag must match; Vitest is the default.

| Runner | Adapter | Command |
|---|---|---|
| Vitest | `vitest` from `tinfra/vitest` | `tinfra test` |
| Node | `nodeTest` from `tinfra/node-test` | `tinfra test --runner=node:test` |
| Bun | `bunTest` from `tinfra/bun-test` | `tinfra test --runner=bun:test` |

## Before you start

Use the `server.ts` and `tinfra.config.ts` of [Share services between tests](/docs/tinfra/guides/projects#declare-the-bindings). Keep each runner's test files in their own folder: without file arguments, one runner also picks up the files of the others.

## Run with Node's test runner

Keep runner imports in test files, not in the config: the CLI loads the config first. Node needs the `.ts` extension in the import.

```ts title="node/users.test.ts"
import assert from 'node:assert/strict';
import { nodeTest } from 'tinfra/node-test';
import t from '../tinfra.config.ts';

const test = t.test(nodeTest);

test('the service received the database URL', { needs: ['api', 'db'] }, async ({ api, db }) => {
  assert.equal(await (await fetch(api.url)).text(), db.url);
});
```

```sh title="Terminal"
npx tinfra test --runner=node:test node/users.test.ts
```

```text title="Output"
[start] Starting resources
[success] Ready: db, api
✔ the service received the database URL (11.598204ms)
ℹ tests 1
…
ℹ pass 1
ℹ fail 0
```

## Run with Bun's test runner

This needs `bun` on your `PATH`. Tinfra starts `bun test --isolate`, so every file gets its own scopes. Bun's per-test options (`timeout`, `retry`, `repeats`) go next to `needs`.

```ts title="bun/users.test.ts"
import { expect } from 'bun:test';
import { bunTest } from 'tinfra/bun-test';
import t from '../tinfra.config';

const test = t.test(bunTest);

test(
  'the service received the database URL',
  { needs: ['api', 'db'], timeout: 10_000 },
  async ({ api, db }) => {
    expect(await (await fetch(api.url)).text()).toBe(db.url);
  },
);
```

```sh title="Terminal"
npx tinfra test --runner=bun:test bun/users.test.ts
```

```text title="Output"
[start] Starting resources
[success] Ready: db, api
bun test v1.5.0 (9749a871a)

 1 pass
 0 fail
…
```

## Start a project from a script

`start` acquires the names you list, and what they depend on, without a test runner. `await using` releases them when the script ends.

```ts title="script.ts"
import t from './tinfra.config.ts';

await using env = await t.start(['api', 'db']);
console.log(await (await fetch(env.api.url)).text());
```

```sh title="Terminal"
node script.ts
```

```text title="Output"
postgres://localhost:5432/app
```

Await the work that depends on the services inside the script; they stop when `env` goes out of scope. The [Go checkout example](https://github.com/Luqueee/tinfra/tree/main/examples/go-checkout) uses explicit sessions to test a lost reply and a retry.
