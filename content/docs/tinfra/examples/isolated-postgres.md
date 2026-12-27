---
title: A PostgreSQL database per test
description: Run two tests that write to the same table without seeing each other's rows, then remove the isolation and watch one fail.
group: Examples
order: 410
---

One test inserts a user. Another expects an empty table. Both pass in either order, and neither deletes a row.

## Before you start

- Docker running. The first run downloads the PostgreSQL image.
- Node 24, or 26 or newer, and Bun 1.5.0.
- A disposable clone, because the script deletes the example's `.tinfra` directory when it ends. It follows `main`, which can differ from the version published on npm:

```sh title="Terminal"
git clone https://github.com/Luqueee/tinfra
cd tinfra
bun install --frozen-lockfile
```

## Run the example

The script builds the packages, reads the schema from a migrated database, checks it and runs the tests.

```sh title="Terminal"
bun run example:database
```

It prints the generated schema, then:

```text title="Output"
[success] Ready: db
…
 Test Files  2 passed (2)
      Tests  4 passed (4)
```

In the schema, `users.created_at` has `"default": true`. PostgreSQL fills it, so the test below inserts only an ID and a name.

## Read the two tests

Both ask for `db`, in `examples/database/isolation.test.ts`. The file also passes `{ needs: ['db'] }` to each test. It is left out here, because a config with `.testing({ inferNeeds: true })` does not need it:

```ts title="isolation.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('writes to its own database', async ({ db }) => {
  // `created_at` has a database default: it is not passed and comes back in the stored row.
  const ana = await db.client.insert('users', { id: 1, name: 'Ana' });
  expect(ana.created_at).toBeInstanceOf(Date);
  expect(await db.client.count('users')).toBe(1);
});

test('does not see the rows of another test', async ({ db }) => {
  expect(await db.client.count('users')).toBe(0);
});
```

The first counts one row and the second counts zero. A third test in the file inserts a membership for a user who does not exist, and PostgreSQL rejects it: the copies keep their foreign keys.

## Share the database and watch it fail

In `examples/database/tinfra.config.ts`, change `isolate: 'test'` to `isolate: 'suite'`, so the tests of one file share a copy. Run the script again.

```text title="Output"
 FAIL  isolation.test.ts > does not see the rows of another test
AssertionError: expected 1 to be +0 // Object.is equality
…
      Tests  1 failed | 3 passed (4)
…
[warn] Kept after failed tests:
  postgres://postgres:tinfra@127.0.0.1:33196/tinfra_a8457b0252de43a3_a312200372c9
```

The second test now sees Ana. In a terminal, Tinfra waits so you can connect to the kept database: press Enter to finish. Restore `isolate: 'test'` and all four tests pass.

To set this up in your own project, follow [Test a PostgreSQL or MySQL database](/docs/tinfra/guides/storage).
