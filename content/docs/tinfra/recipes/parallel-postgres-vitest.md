---
title: 'Isolate PostgreSQL databases in parallel Vitest tests'
description: 'Run two Vitest files in parallel against one PostgreSQL server with the same primary keys and no conflicts.'
group: Recipes
order: 200
seoTitle: 'Isolated PostgreSQL databases per test with Vitest | Tinfra'
---

Give each test its own copy of a migrated database. In Tinfra that is one binding option, `isolate: 'test'`: migrations run once into a template and each test gets a `CREATE DATABASE … TEMPLATE` copy.

Tests that share tables fail intermittently when Vitest runs files in parallel: both insert user `1`, or one counts the other's rows. Cleaning up with `TRUNCATE` does not help while another file is running.

## Requirements

Node.js 24, a running Docker daemon and permission to create databases (the default container user has it).

```sh title="Terminal"
npm init -y
npm pkg set type=module
npm install --save-dev tinfra @tinfra/cli vitest@5 pg @types/pg
```

## Declare the database

Start without a schema, so that Tinfra can read one from the migrated database:

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { docker, postgres, tinfra } from 'tinfra';

export default tinfra.testing({ inferNeeds: true }).use(docker()).bind(
  'db',
  postgres({
    migrate: [process.execPath, fileURLToPath(new URL('./migrate.ts', import.meta.url))],
  }),
);
```

```ts title="migrate.ts"
import { Client } from 'pg';

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query('CREATE TABLE IF NOT EXISTS users (id integer PRIMARY KEY, name text NOT NULL)');
} finally {
  await client.end();
}
```

```sh title="Terminal"
npx tinfra introspect db
```

This writes `.tinfra/db/schema.ts`. Now replace the config with the typed, isolated binding:

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { docker, postgres, tinfra } from 'tinfra';
import { schema } from './.tinfra/db/schema';

export default tinfra.testing({ inferNeeds: true }).use(docker()).bind(
  'db',
  postgres({
    migrate: [process.execPath, fileURLToPath(new URL('./migrate.ts', import.meta.url))],
  }),
  { schema, isolate: 'test' },
);
```

## Write two files that would collide

```ts title="ana.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('stores Ana as user 1', async ({ db }) => {
  await db.client.insert('users', { id: 1, name: 'Ana' });
  expect(await db.client.count('users')).toBe(1);
});
```

```ts title="bea.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('stores Bea as user 1', async ({ db }) => {
  await db.client.insert('users', { id: 1, name: 'Bea' });
  expect(await db.client.count('users')).toBe(1);
});
```

```sh title="Terminal"
npx tinfra test
```

The summary reports 2 passed files and 2 passed tests. Vitest runs the files in parallel by default.

## Break it

Remove `isolate: 'test'` from the binding, keep `schema` and add `migrateOn: 'start'` next to `migrate` in `postgres()`. Run `npx tinfra test` again. Both files now use one database, and the second insert of user `1` violates the primary key. Restore the original config before continuing.

## See isolation in a larger example

The repository example below also checks a foreign key. Its tests share one file, unlike the two-file recipe above.

[tinfra-demo:isolated-postgres]

## Trade-offs

A copy costs more than a transaction rollback, and services that use the database are started again for each test. `isolate: 'suite'` shares one copy per file. Rollback is cheaper when your test and code use one connection. See [isolation strategies](/docs/tinfra/concepts#database-isolation-strategies) and [PostgreSQL and MySQL reference](/docs/tinfra/guides/storage). The [database example](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/database) is a complete project. For isolation errors, read [Diagnose a failed run](/docs/tinfra/guides/troubleshooting).
