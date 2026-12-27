---
title: 'Run Docker Compose services from tests'
description: 'Start the services of a Compose file for a test session, read their random ports and remove them afterwards.'
group: Guides
order: 75
seoTitle: 'Manage Docker Compose services from TypeScript tests | Tinfra'
---

`compose()` reads your Compose file and makes each service a binding. `tinfra test` starts the stack with `docker compose up --wait` under its own project name, publishes random host ports and removes it with `down -v`.

## Before you start

- Docker with the Compose plugin.
- `"type": "module"` in `package.json`.

```sh title="Terminal"
npm install --save-dev tinfra @tinfra/cli vitest@5
```

## Declare the stack

```yaml title="compose.yaml"
services:
  cache:
    image: redis:7
    ports: ['6379:6379']
    healthcheck:
      test: ['CMD', 'redis-cli', 'ping']
      interval: 1s
      retries: 20
```

Generate the service names and ports from the YAML before importing the type. This does not start Docker. Add `--check` to compare without writing.

```sh title="Terminal"
npx tinfra compose stack compose.yaml
```

```ts title="tinfra.config.ts"
import { compose, tinfra } from 'tinfra';
import type { Infra } from './.tinfra/stack/infra';

export default tinfra.testing({ inferNeeds: true }).use(compose<Infra>('./compose.yaml', { name: 'stack' }));
```

## Test a session in Redis

Use the host and port that Compose assigned to `cache`, not `localhost:6379`. The healthcheck already tests `PING`. The test below checks that a session resolves to the right user and that signing out removes it.

```ts title="stack.test.ts"
import { keyValueClient, redisDriver } from 'tinfra';
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('a session can be revoked', async ({ cache }) => {
  const url = `redis://${cache.host}:${cache.port}`;
  await using sessions = await keyValueClient(redisDriver, { url });

  await sessions.set('session:abc', 'user:42');
  expect(await sessions.get('session:abc')).toBe('user:42');

  await sessions.delete('session:abc');
  expect(await sessions.get('session:abc')).toBeUndefined();
});
```

`await using` closes the client even if an assertion fails. Tinfra removes the stack at the end of the run.

```sh title="Terminal"
npx tinfra test
```

## Readiness and ports

A service is ready when its healthcheck passes. Without one, Tinfra checks its published ports over TCP, which can succeed before the program answers. A pinned host port such as `5432:5432` is replaced with a random one, so two sessions do not collide. Each binding has `host`, `port` for the first published port and `port<container>` for each one.

## Supported keys

`image`, `ports`, `environment`, `depends_on`, `healthcheck`, `command` and `labels`. Anything else is an error that names the service and key, including `build` without an image, `profiles`, `extends`, `network_mode: host`, `privileged`, host bind mounts, `secrets` and `configs`.

The [repository example](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/compose) adds a worker that depends on Redis. If you only need Redis, [bind it directly](/docs/tinfra/guides/cache) to get `cache.client` without a Compose file.
