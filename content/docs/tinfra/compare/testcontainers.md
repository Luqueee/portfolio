---
title: 'Tinfra and Testcontainers for Node.js'
description: 'Compare what each manages and decide which fits your integration tests.'
group: Compare
order: 300
seoTitle: 'Tinfra vs Testcontainers for Node.js | Tinfra'
---

Testcontainers for Node.js starts containers from your code. Tinfra declares a graph of resources, which can be containers, host processes or external systems, and hands them to your tests. They overlap on containers, and Tinfra can use Testcontainers as its engine with `testcontainers()`.

Facts about Testcontainers refer to version 12.2.4 and its [documentation](https://node.testcontainers.org/).

| | Testcontainers for Node.js | Tinfra |
|---|---|---|
| Starts containers | Yes, with many ready-made modules | Yes: PostgreSQL, MySQL, MongoDB, Redis, Valkey, Dragonfly and any image |
| Starts host processes | No | `service()` |
| Node.js | 22.22 or newer | 24, or 26 or newer |
| Container runtimes | Docker; [Podman and others](https://node.testcontainers.org/supported-container-runtimes/) with configuration | `docker()`, `testcontainers()` |
| Test runner | Any; you write setup, often in Vitest [`globalSetup`](https://vitest.dev/config/globalsetup) | Adapters for Vitest, `node:test`, `bun:test` |
| Database isolation | PostgreSQL [snapshot and restore](https://node.testcontainers.org/modules/postgresql/), or one container per test | A copy per test with `isolate` |
| Cleanup after a killed process | Ryuk | Ryuk, with `docker()` |
| Typed clients | No; use your driver | Contracts and database clients |
| Network faults | [Toxiproxy module](https://node.testcontainers.org/modules/toxiproxy/) | `network()` (preview), HTTP only |

## The same database, two ways

With Docker running, in an empty directory:

```sh title="Terminal"
npm init -y
npm pkg set type=module
npm install --save-dev vitest@5 @testcontainers/postgresql pg @types/pg
```

```ts title="testcontainers.test.ts"
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import pg from 'pg';
import { expect, test } from 'vitest';

test('queries PostgreSQL', async () => {
  await using container = await new PostgreSqlContainer('postgres:17').start();
  const client = new pg.Client({ connectionString: container.getConnectionUri() });
  await client.connect();
  try {
    expect((await client.query('select 1 as n')).rows).toEqual([{ n: 1 }]);
  } finally {
    await client.end();
  }
}, 120_000);
```

```sh title="Terminal"
npx vitest run testcontainers.test.ts
```

The Tinfra version is in [Isolate PostgreSQL databases in Vitest](/docs/tinfra/recipes/parallel-postgres-vitest): more configuration up front, and a copy per test without your own setup code.

## When to choose Testcontainers

You need one or two containers, a module Tinfra does not have, snapshots, TCP-level faults, a Node.js 22 runtime, or Testcontainers libraries in other languages.

## When to choose Tinfra

Tests need services and databases wired together, processes started from source, per-test copies across those services, or typed clients. Tinfra is experimental and younger, with more concepts to learn, and its API can change before 1.0.
