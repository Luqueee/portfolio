---
title: Test a PostgreSQL or MySQL database
description: Give each test a private copy of a migrated PostgreSQL or MySQL database and query it with a client typed from your schema.
group: Guides
order: 40
---

Use `postgres()` or `mysql()` when a test asserts on rows. Tinfra starts the server in a container, applies your migrations and hands the test a typed client. For documents, see [Test a MongoDB database](/docs/tinfra/guides/mongodb). For keys, see [Test a Redis-compatible cache](/docs/tinfra/guides/cache). For buckets, see [Test object storage](/docs/tinfra/guides/object-storage).

## Before you start

- Docker running. The first run downloads the database image.
- A project with `"type": "module"` in `package.json`.
- These packages:

```sh title="Terminal"
npm install -D tinfra @tinfra/cli vitest@5 pg @types/pg
```

## Declare the database

`migrate` is your migration command. Tinfra runs it on the host with the database URL in `DATABASE_URL`, so a tool that reads that variable works as it is, for example `migrate: ['npx', 'prisma', 'migrate', 'deploy']`.

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { tinfra, docker, postgres } from 'tinfra';

export default tinfra.testing({ inferNeeds: true }).use(docker()).bind(
  'db',
  postgres({
    migrate: [process.execPath, fileURLToPath(new URL('./migrate.ts', import.meta.url))],
  }),
);
```

A script that creates one table stands in for your migration tool here:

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

## Generate the schema

Tinfra starts a fresh database, migrates it, reads its catalog and writes the schema file:

```sh title="Terminal"
npx tinfra introspect db
```

```text title="Output"
[success] Wrote …/.tinfra/db/schema.ts
```

The start of the path is your project directory. Commit the file and keep formatters from rewriting it.

## Turn on isolation

Import the schema and add the binding options. `isolate: 'test'` migrates a template database once and copies it for each test.

```ts title="tinfra.config.ts" {3,10}
import { fileURLToPath } from 'node:url';
import { tinfra, docker, postgres } from 'tinfra';
import { schema } from './.tinfra/db/schema';

export default tinfra.testing({ inferNeeds: true }).use(docker()).bind(
  'db',
  postgres({
    migrate: [process.execPath, fileURLToPath(new URL('./migrate.ts', import.meta.url))],
  }),
  { schema, isolate: 'test', keep: 'on-failure' },
);
```

| Option | Effect |
|---|---|
| `isolate: 'test'` | One database per test |
| `isolate: 'suite'` | One database per test file |
| `keep: 'on-failure'` | Keeps the copy of a failed test and lists its URL |

PostgreSQL isolation needs PostgreSQL 13 or later and a role that may create databases.

Without `isolate`, the server stays empty until introspection. Pass `migrateOn: 'start'` to `postgres()` when the server itself needs the schema, for example for a service that reads it.

## Write the test

```ts title="users.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('persists a user', async ({ db }) => {
  await db.client.insert('users', { id: 1, name: 'Ana' });
  expect(await db.client.get('users', 1)).toMatchObject({ name: 'Ana' });
  expect(await db.client.find('users', { name: 'Ana' })).toHaveLength(1);
});

test('starts empty', async ({ db }) => {
  expect(await db.client.count('users')).toBe(0);
});
```

```sh title="Terminal"
npx tinfra test
```

```text title="Output"
[start] Starting resources
[success] Ready: db
…
 Test Files  1 passed (1)
      Tests  2 passed (2)
```

The client has four methods:

| Method | Does |
|---|---|
| `get(table, key)` | One row by primary key. A composite key is an object: `get('memberships', { user_id: 1, team: 'core' })` |
| `find(table, filter)` | Rows whose columns equal the filter, ordered by primary key |
| `count(table, filter)` | Number of matching rows |
| `insert(table, row)` | Inserts and returns the stored row. Columns with a default can be omitted |

There is no update or delete. A broken constraint throws `ConstraintViolation` with a `kind` such as `foreignKey`. After a migration changes the schema, introspect again.

When a test fails, `keep: 'on-failure'` lists the database it kept:

```text title="Output"
[warn] Kept after failed tests:
  postgres://postgres:tinfra@127.0.0.1:33148/tinfra_61feb053494141cd_ce751b0410e5
```

In an interactive terminal, Tinfra then waits for Enter so you can connect. Without a terminal, as in CI, it does not wait and the session ends.

## Check for drift in CI

`--check` compares the committed schema with a freshly migrated database and writes nothing:

```sh title="Terminal"
npx tinfra introspect db --check
```

```text title="Output"
[success] Up to date …/.tinfra/db/schema.ts
```

## Use MySQL

Install `mysql2` instead of `pg`, replace `postgres` with `mysql` in the config and connect with `mysql2` in the migration:

```ts title="migrate.ts"
import { createConnection } from 'mysql2/promise';

const connection = await createConnection({
  uri: process.env.DATABASE_URL,
  allowPublicKeyRetrieval: true,
});
await connection.query('CREATE TABLE IF NOT EXISTS users (id int PRIMARY KEY, name text NOT NULL)');
await connection.end();
```

`allowPublicKeyRetrieval` lets a MySQL 8 client log in over loopback without TLS. Configure your own migration tool the same way. The test file is unchanged, and these limits apply:

- Isolation uses the `root` account and recreates tables, keys, foreign keys and defaults, then copies rows. Views, routines and triggers are not copied.
- `insert` needs a primary key, because Tinfra reads the row back after inserting it.
- `tinyint(1)` is a number, 0 or 1. `bigint` and `decimal` values arrive as strings.

## See it run

[tinfra-demo:real-infrastructure]

## Troubleshoot

If introspection fails, check that Docker is reachable and the database driver is installed, then read the migration's own error. If `--check` fails, run introspection again and review the difference. An isolation error can mean the role may not create databases.

For parallel files, follow [Isolate PostgreSQL databases in Vitest](/docs/tinfra/recipes/parallel-postgres-vitest); options are listed in the [public API](/docs/tinfra/reference/api) and Docker needs in [requirements](/docs/tinfra/requirements).

Complete projects: [PostgreSQL](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/database) and [MySQL](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/mysql). To run one, follow [A PostgreSQL database per test](/docs/tinfra/examples/isolated-postgres).
