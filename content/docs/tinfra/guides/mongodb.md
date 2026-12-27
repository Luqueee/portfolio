---
title: Test a MongoDB database
description: Give each test a fresh MongoDB server and assert on its documents with a built-in client.
group: Guides
order: 41
---

`mongo()` starts MongoDB in a container. With `documents`, the test gets a `client` for one database, so you install no MongoDB library.

## Before you start

- Docker running. The first run downloads the `mongo:7` image.
- A project with `"type": "module"` in `package.json`.

```sh title="Terminal"
npm install -D tinfra @tinfra/cli vitest@5
```

## Declare the database

`fresh: 'test'` starts a separate server for each test. `'suite'` starts one per test file.

```ts title="tinfra.config.ts"
import { tinfra, docker, mongo } from 'tinfra';

export default tinfra.testing({ inferNeeds: true }).use(docker()).bind('db', mongo(), {
  documents: { database: 'app' },
  fresh: 'test',
});
```

The server has no password and is reachable on `127.0.0.1`. To create a root user, pass both fields: `mongo({ username: 'app', password: 'secret' })`.

## Write the test

```ts title="users.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('stores a user', async ({ db }) => {
  const ana = await db.client.insert('users', { name: 'Ana' });
  expect(await db.client.get('users', { name: 'Ana' })).toEqual(ana);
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
[success] Ready: no resources
…
 Test Files  1 passed (1)
      Tests  2 passed (2)
```

`Ready: no resources` is expected: no server exists before a test asks for one.

Without `fresh`, the tests share one server and the second test fails:

```text title="Output"
 FAIL  users.test.ts > starts empty
AssertionError: expected 1 to be +0 // Object.is equality
```

`isolate` does not work with MongoDB. Use `fresh` instead:

```text title="Output"
[error] Resource "db" cannot be isolated: this kind of resource cannot isolate itself
```

## Validate documents

A [Standard Schema](https://standardschema.dev) per collection types `insert`, `get` and `find`, and checks what is written and read. This one uses Zod (`npm install -D zod`).

```ts title="tinfra.config.ts"
import { tinfra, docker, mongo } from 'tinfra';
import { z } from 'zod';

export default tinfra.testing({ inferNeeds: true }).use(docker()).bind('db', mongo(), {
  documents: {
    database: 'app',
    collections: { users: z.object({ _id: z.string().optional(), name: z.string() }) },
  },
  fresh: 'test',
});
```

Inserting a document without `name` then fails the test:

```text title="Output"
DatabaseError: The document for users does not match its schema: name: Invalid input: expected string, received undefined
```

## Client methods and limits

| Method | Returns |
|---|---|
| `get(collection, filter)` | The first match in `_id` order, or `undefined` |
| `find(collection, filter?)` | Matches in `_id` order |
| `count(collection, filter?)` | Number of matches |
| `insert(collection, document)` | The stored document, with `_id` |

- There is no update, delete or aggregation, and Tinfra runs no migrations.
- A filter compares top-level fields by equality with a string, number, boolean or `null`. Operators and dotted paths are rejected.
- A generated `_id` comes back as a hex string, and you can filter by that string.
- Only a server that Tinfra starts has a client. An `external` MongoDB has none: connect with your own driver.
