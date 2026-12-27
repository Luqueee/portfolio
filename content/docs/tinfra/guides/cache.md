---
title: Test a Redis-compatible cache
description: Run tests against a fresh Redis, Valkey or Dragonfly server and assert on its keys with a built-in client.
group: Guides
order: 42
---

`redis()`, `valkey()` and `dragonfly()` start a server that speaks the Redis protocol. With `store: true`, the test gets a `client` for it, so you install no Redis library.

## Before you start

- Docker running.
- A project with `"type": "module"` in `package.json`.

```sh title="Terminal"
npm install -D tinfra @tinfra/cli vitest@5
```

## Declare the cache

`fresh: 'test'` starts a separate server for each test, and for services that depend on it. `'suite'` starts one per test file. Without `fresh`, tests in a session share keys.

```ts title="tinfra.config.ts"
import { tinfra, docker, redis } from 'tinfra';

export default tinfra.testing({ inferNeeds: true }).use(docker()).bind('cache', redis(), { store: true, fresh: 'test' });
```

For another engine, replace `redis()` with `valkey()` or `dragonfly()`.

> The server has no password and listens on `127.0.0.1` for one session: `redis({ password: '...' })` requires one. Keep it out of logs.

## Write the test

```ts title="cache.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('stores a session', async ({ cache }) => {
  await cache.client.set('session:1', 'ana', { ttlSeconds: 60 });
  expect(await cache.client.get('session:1')).toBe('ana');
  expect(await cache.client.count('session:*')).toBe(1);
  expect(await cache.client.delete('session:1')).toBe(true);
});

test('starts empty', async ({ cache }) => {
  expect(await cache.client.count()).toBe(0);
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

`Ready: no resources` is expected here: with `fresh: 'test'`, no server exists before a test asks for one.

## Run files in parallel

With `fresh: 'test'`, tests in parallel files cannot read each other's keys, at the cost of a container start per test. `fresh: 'suite'` costs one per file and lets tests in that file share keys; give keys a per-test prefix there.

[Cache client](/docs/tinfra/reference/cache-client) lists every method, including expiry, logical databases and publish/subscribe. The [cache example](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/cache) runs one test against all three engines.
