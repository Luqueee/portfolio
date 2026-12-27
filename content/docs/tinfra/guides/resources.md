---
title: Manage resources
description: Start local services, containers and Compose stacks for tests, or borrow ones that already run.
group: Guides
order: 70
---

Bind what a test needs, then destructure the names in the test callback. Tinfra starts dependencies first and releases what it started. Declaring a project starts nothing. For databases and caches, start with [Test a PostgreSQL or MySQL database](/docs/tinfra/guides/storage), [Test a MongoDB database](/docs/tinfra/guides/mongodb) or [Test a Redis-compatible cache](/docs/tinfra/guides/cache).

## Before you start

- Docker running, for `container`, `postgres` and Compose. `external`, `value` and `service` don't need it.
- A project with `"type": "module"` in `package.json`.

```sh title="Terminal"
npm install -D tinfra @tinfra/cli vitest@5
```

## Start a service next to a database

Register `docker()` before you bind a container. `ref` passes the database URL to the service and makes the service wait for the database.

```ts title="tinfra.config.ts"
import { tinfra, ref, service, docker, postgres } from 'tinfra';

export default tinfra
  .testing({ inferNeeds: true })
  .use(docker())
  .bind('db', postgres({ image: 'postgres:17' }))
  .bind('api', ({ db }) =>
    service({
      command: ['node', 'server.js'],
      env: { DATABASE_URL: ref(db, 'url'), PORT: '{port}' },
      ready: { type: 'http', path: '/health' },
    }),
  );
```

The service has to listen on `PORT` and answer `/health` with a 2xx status. It also reports which database it was pointed at, by name, without the credentials in the URL:

```js title="server.js"
import { createServer } from 'node:http';

createServer((request, response) => {
  if (request.url === '/database') {
    return response.end(new URL(process.env.DATABASE_URL).pathname);
  }
  response.writeHead(request.url === '/health' ? 200 : 404).end();
}).listen(Number(process.env.PORT), '127.0.0.1');
```

```ts title="api.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);
test('API gets the database of this run', async ({ api, db }) => {
  const response = await fetch(`${api.url}/database`);
  expect(await response.text()).toBe(new URL(db.url).pathname);
});
```

```sh title="Terminal"
npx tinfra test
```

```text title="Output"
[start] Starting resources
[success] Ready: db, api
…
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`command` is an argument array, not a shell command. `cwd` and `env` configure the process. Tinfra stops its process group at the end.

Instead of `{port}`, a service can print `TINFRA_READY http://127.0.0.1:<port>` or declare a fixed `port`. A worker that listens on nothing takes `ready: { type: 'started' }` and has no `url` output.

A service has 30 seconds to become ready. When the check fails, the run names the resource and the last response:

```text title="Output"
[start] Starting resources
[error] Resource api failed during ready
  caused by: "api" was not ready within 3000 ms (last: http /nope returned 404)
```

This run had `path: '/nope'` and `timeoutMs: 3000`. Check the command, the health path and, for containers, the image and Docker access. Raise `ready.timeoutMs` only when the program needs longer.

## Run any image

For an image without a built-in resource, use `container`. PostgreSQL, MySQL, MongoDB, Redis, Valkey and Dragonfly have their own, with typed clients. `expose` builds outputs from the published address.

```ts title="tinfra.config.ts"
import { container, tinfra, docker } from 'tinfra';

export default tinfra.testing({ inferNeeds: true }).use(docker()).bind(
  'web',
  container({
    image: 'nginx:alpine',
    port: 80,
    ready: { type: 'http', path: '/' },
    expose: { url: ({ host, port }) => `http://${host}:${port}` },
  }),
);
```

A test that destructures `web` reads `web.url`, `web.host`, `web.port` and `web.address`. The host port is random, so sessions can run side by side. A program that runs once and exits is a `job()`, not a container.

[Container options](/docs/tinfra/reference/container-options) covers Dockerfile builds, host networking, mounts, capabilities and the Docker connection. The [containers example](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/containers) shares one Postgres between a service and its tests.

## Borrow what already runs

`external` passes its values to the test. Tinfra does not start, check, reset or stop that system. `value` builds something in the test process and disposes of it.

```ts title="tinfra.config.ts"
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { external, tinfra } from 'tinfra';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Set DATABASE_URL to the database the tests use');

export default tinfra
  .testing({ inferNeeds: true })
  .bind('db', external({ url }))
  .value('scratch', () => mkdtemp(join(tmpdir(), 'tinfra-')), {
    scope: 'test',
    dispose: (dir) => rm(dir, { recursive: true, force: true }),
  })
  .value('settings', () => ({ mode: 'test' }), { scope: 'session' });
```

A `test` value is created for each test. A `session` value is built once per worker and shared. A value declares what it depends on with `needs`. Don't log URLs that carry credentials, and use a disposable environment for tests that write to a borrowed system. The [object example](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/object) combines `external`, a service and values.

## Use a Compose file

`compose` makes each service of your file a binding. This needs the Docker Compose plugin.

```yaml title="compose.yaml"
services:
  cache:
    image: redis:7
    ports: ['6379:6379']
    healthcheck:
      test: ['CMD', 'redis-cli', 'ping']
      interval: 1s
      retries: 20
  worker:
    image: busybox:1.36
    command: sleep 3600
    depends_on:
      cache:
        condition: service_healthy
```

```ts title="tinfra.config.ts"
import { compose, tinfra } from 'tinfra';

export default tinfra.testing({ inferNeeds: true }).use(compose('./compose.yaml', { name: 'stack' }));
```

Generate the service types, then check them without writing:

```sh title="Terminal"
npx tinfra compose stack compose.yaml
npx tinfra compose stack compose.yaml --check
```

Tinfra writes `.tinfra/stack/infra.ts`; `tinfra generate` writes it too. A test then asks for `cache` and reads `cache.host` and `cache.port`. A published port also appears as `port<container>`. The run uses `docker compose up --wait` with its own project name and random host ports, then `down -v`. Add a health check when a started container is not yet a ready program. [Run Docker Compose services from tests](/docs/tinfra/guides/compose) has a complete test and the supported keys.

## Share or isolate state

A resource lives for the whole session, so tests share its state. PostgreSQL and MySQL take `isolate`. Container resources, MongoDB included, take `fresh`:

| Binding option | Scope of the copy |
|---|---|
| `isolate: 'test'` or `'suite'` | A copy of the migrated database per test or test file |
| `fresh: 'test'` or `'suite'` | A new container per test or test file |

Tinfra releases resources in reverse dependency order, also after errors and cancellation. It never cleans up borrowed systems, and binding a shared database to a project does not isolate it. A fixed port can already be taken. What survives a killed process depends on the container engine; `docker()` removes its containers with a [reaper](/docs/tinfra/reference/container-options#docker-connection).
