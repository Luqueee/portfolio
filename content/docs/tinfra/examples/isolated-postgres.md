---
title: A PostgreSQL database per test
description: Copy a migrated PostgreSQL template for each test, so writes stay isolated without row-by-row cleanup.
group: Examples
order: 13
---

One test inserts a user. Another expects an empty table. Both should pass in either order, even if neither test deletes a row.

## Run the database example

Start Docker and use the [source checkout](/docs/tinfra/first-test) with dependencies installed. From the repository root, run `bun run example:database`. Use a disposable checkout: the script removes the example’s `.tinfra` directory when it finishes.

The command reads the database schema, prints the generated types, checks them against the database and runs the tests. In the schema, look for `created_at`. Postgres supplies its default, so the insert below only needs an ID and a name.

## Follow the write

```ts title="isolation.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

// Both tests find the migrated `users` table, and neither sees the row of the other.
test('writes to its own database', { needs: ['db'] }, async ({ db }) => {
  // `created_at` has a database default: it is not passed and comes back in the stored row.
  const ana = await db.client.insert('users', { id: 1, name: 'Ana' });
  expect(ana.created_at).toBeInstanceOf(Date);
  expect(await db.client.count('users')).toBe(1);
});

test('does not see the rows of another test', { needs: ['db'] }, async ({ db }) => {
  expect(await db.client.count('users')).toBe(0);
});

test(
  'a foreign key is enforced the same way on every database',
  { needs: ['db'] },
  async ({ db }) => {
    await expect(
      db.client.insert('memberships', { user_id: 99, team: 'core' }),
    ).rejects.toMatchObject({
      name: 'ConstraintViolation',
      kind: 'foreignKey',
    });
  },
);
```

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { docker, postgres, tinfra } from 'tinfra';
import { schema } from './schema';

const t = tinfra
  .use(docker())
  // `migrate` is your migration command: `tinfra introspect db` runs it on the fresh database
  // (with DATABASE_URL) before it reads the catalog.
  .bind(
    'db',
    postgres({
      migrate: [process.execPath, fileURLToPath(new URL('./migrate.ts', import.meta.url))],
    }),
    // Every test gets its own copy of the migrated database, removed when the test ends; the copy of a failed test is kept.
    { schema, isolate: 'test', keep: 'on-failure' },
  );

export default t;
```

```ts title="migrate.ts"
// Stands for your migration tool (Prisma, Drizzle, a SQL runner): it receives the database in DATABASE_URL.
import { Client } from 'pg';

const client = new Client({ connectionString: process.env['DATABASE_URL'] });
await client.connect();
await client.query(`
  CREATE TABLE IF NOT EXISTS users (
    id integer PRIMARY KEY,
    name text NOT NULL,
    bio text,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS memberships (
    user_id integer NOT NULL REFERENCES users (id),
    team text NOT NULL,
    active boolean NOT NULL DEFAULT true,
    PRIMARY KEY (user_id, team)
  );
`);
await client.end();
```

Compare the two calls to `count('users')`. The test that inserted Ana sees one row. The other sees zero. Neither assertion relies on which test ran first.

## Find the isolation boundary

Switch to `tinfra.config.ts` and find `isolate: 'test'`. Tinfra runs the migration on a template database and copies it for each test. The tests share the schema, including the foreign key on `memberships`, but each writes to its own copy.

The third test tries to create a membership for a user who doesn’t exist. Postgres rejects it. A fresh database still enforces the same constraints.

[Compare the database and cache isolation options](/docs/tinfra/guides/storage) or [read the complete project on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/database).
