---
title: Example projects
description: Browse and run example projects for HTTP services, databases, caches, browser tests and workspace runtimes.
group: Examples
order: 12
---

Each project below shows its test and the `tinfra.config.ts` that provides its dependencies. The GitHub link includes the supporting files.

Use Node 24 and Bun 1.5.0. Run `bun install --frozen-lockfile` and the `example:` commands from the repository root.

## Local services

### HTTP

Check a typed success response and a declared error against the users service. [View on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/http).

```sh
bun run example:http
```

```ts title="users.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

// Bind Vitest to the project; the callbacks get what `use` asks for.
const test = t.test(vitest);

test('returns a user that exists', { needs: ['api'] }, async ({ api }) => {
  expect(await api.client.call('getUser', { id: 'ada' })).toEqual({
    id: 'ada',
    name: 'Ada Lovelace',
  });
});

test('exposes a declared failure as data', { needs: ['api'] }, async ({ api }) => {
  const result = await api.client.result('getUser', { id: 'nobody' });
  expect(result.ok).toBe(false);
  expect(result.status).toBe(404);
});
```

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { http, tinfra, service } from 'tinfra';
import { z } from 'zod';

const user = z.object({ id: z.string(), name: z.string() });
const failure = z.object({ message: z.string() });

const contract = http.define({
  getUser: {
    method: 'GET',
    path: '/users/:id',
    params: z.object({ id: z.string() }),
    response: user,
    responses: { 200: user, 404: failure },
  },
});

const t = tinfra.bind(
  'api',
  service({
    command: [process.execPath, fileURLToPath(new URL('../servers/users.ts', import.meta.url))],
    ready: { type: 'http', path: '/health', timeoutMs: 5000 },
  }),
  // With a contract the test receives `api.client`, typed: operations, inputs and responses.
  { contract },
);

export default t;
```

### Node test

Inject the users service into Node’s built-in test runner instead of Vitest. [View on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/node-test).

```sh
bun run example:node-test
```

```ts title="users.test.ts"
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { nodeTest } from 'tinfra/node-test';
import t from '#project';

// Bind node:test to the project; the callbacks get what `needs` asks for.
const test = t.test(nodeTest);

test(
  'the service sees the database of the project',
  { needs: ['api', 'db'] },
  async ({ api, db }) => {
    assert.equal(await (await fetch(api.url)).text(), db.url);
  },
);

test('each test gets a fresh directory', { needs: ['scratch'] }, ({ scratch }) => {
  assert.equal(existsSync(scratch.dir), true);
});
```

```ts title="tinfra.config.ts"
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { external, tinfra, ref, service } from 'tinfra';

const t = tinfra
  // A database that already exists: borrowed, so Tinfra never starts or stops it.
  .bind('db', external({ url: 'postgres://localhost:5432/app' }))
  // A service that receives the database URL through its environment.
  .bind('api', ({ db }) =>
    service({
      command: [process.execPath, fileURLToPath(new URL('../servers/echo.ts', import.meta.url))],
      env: { DATABASE_URL: ref(db, 'url') },
      ready: { type: 'http', path: '/health', timeoutMs: 5000 },
    }),
  )
  // A value of the `test` scope: every test gets its own directory, removed afterwards.
  .value(
    'scratch',
    async () => {
      const dir = await mkdtemp(join(tmpdir(), 'tinfra-example-'));
      return { dir, [Symbol.asyncDispose]: () => rm(dir, { recursive: true, force: true }) };
    },
    { scope: 'test' },
  );

// `tinfra test` reads the project from the default export.
export default t;
```

### Bun test

Inject the users service into Bun’s test runner instead of Vitest. [View on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/bun-test).

```sh
bun run example:bun-test
```

```ts title="users.test.ts"
import { existsSync } from 'node:fs';
import { expect } from 'bun:test';
import { bunTest } from 'tinfra/bun-test';
import t from './tinfra.config';

// Bind Bun's test runner to the project; the callbacks get what `needs` asks for.
const test = t.test(bunTest);

test(
  'the service sees the database of the project',
  { needs: ['api', 'db'] },
  async ({ api, db }) => {
    expect(await (await fetch(api.url)).text()).toBe(db.url);
  },
);

test('each test gets a fresh directory', { needs: ['scratch'] }, ({ scratch }) => {
  expect(existsSync(scratch.dir)).toBe(true);
});
```

```ts title="tinfra.config.ts"
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { external, tinfra, ref, service } from 'tinfra';

const t = tinfra
  // A database that already exists: borrowed, so Tinfra never starts or stops it.
  .bind('db', external({ url: 'postgres://localhost:5432/app' }))
  // A service that receives the database URL through its environment.
  .bind('api', ({ db }) =>
    service({
      command: [process.execPath, fileURLToPath(new URL('../servers/echo.ts', import.meta.url))],
      env: { DATABASE_URL: ref(db, 'url') },
      ready: { type: 'http', path: '/health', timeoutMs: 5000 },
    }),
  )
  // A value of the `test` scope: every test gets its own directory, removed afterwards.
  .value(
    'scratch',
    async () => {
      const dir = await mkdtemp(join(tmpdir(), 'tinfra-example-'));
      return { dir, [Symbol.asyncDispose]: () => rm(dir, { recursive: true, force: true }) };
    },
    { scope: 'test' },
  );

// `tinfra test` reads the project from the default export.
export default t;
```

### Object lifetimes

Compare a per-test scratch directory with a shared admin ID. [View on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/object).

```sh
bun run example:object
```

```ts title="session.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);
const seen: { admin?: string; scratch?: string } = {};

test(
  'the first test records what it was given',
  { needs: ['admin', 'scratch'] },
  ({ admin, scratch }) => {
    seen.admin = admin.id;
    seen.scratch = scratch;
  },
);

test(
  'the admin is shared, the scratch directory is not',
  { needs: ['admin', 'scratch'] },
  ({ admin, scratch }) => {
    expect(admin.id).toBe(seen.admin);
    expect(scratch).not.toBe(seen.scratch);
  },
);
```

```ts title="tinfra.config.ts"
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { external, tinfra, ref, service } from 'tinfra';

const t = tinfra
  // A database that already exists: borrowed, so Tinfra never starts or stops it.
  .bind('db', external({ url: 'postgres://localhost:5432/app' }))
  // A service that receives the database URL through its environment.
  .bind('api', ({ db }) =>
    service({
      command: [process.execPath, fileURLToPath(new URL('../servers/echo.ts', import.meta.url))],
      env: { DATABASE_URL: ref(db, 'url') },
      ready: { type: 'http', path: '/health', timeoutMs: 5000 },
    }),
  )
  // A value is something your tests need that Tinfra creates and cleans up for you; `scope` says how
  // often. `test`: a fresh one for every test, removed when the test ends (a scratch directory).
  .value('scratch', () => mkdtemp(join(tmpdir(), 'tinfra-example-')), {
    scope: 'test',
    dispose: (dir) => rm(dir, { recursive: true, force: true }),
  })
  // `session`: built once per worker and shared by all its tests, for what is costly to create
  // (here a stand-in for a user you log in with).
  .value('admin', () => ({ id: randomUUID(), name: 'admin' }), { scope: 'session' });

// `tinfra test` reads the project from the default export.
export default t;
```

For the Kit example, [copy and probe the greeter](/docs/tinfra/guides/kit) in a scratch directory. The guide writes a configuration file.

## Docker projects

Start Docker first. The first run downloads images. Use a disposable checkout: Compose and schema scripts clean up their example’s `.tinfra` directory.

### Containers

Share a Postgres container between a service and its tests. [View on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/containers).

```sh
bun run example:containers
```

```ts title="db.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

// Bind Vitest to the project; the callbacks get what `use` asks for.
const test = t.test(vitest);

test('the database is a real Postgres', { needs: ['db'] }, ({ db }) => {
  expect(db.url).toMatch(/^postgres:\/\//);
});

test('the service reads the same database', { needs: ['api', 'db'] }, async ({ api, db }) => {
  expect(await (await fetch(api.url)).text()).toBe(db.url);
});
```

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { docker, postgres, tinfra, ref, service } from 'tinfra';

const t = tinfra
  // How containers are run: `via: 'cli'` (default) uses the `docker` command, `'api'` uses dockerode.
  .use(docker())
  // A real Postgres, owned by the session: started before the tests, removed after them.
  .bind('db', postgres({ image: 'postgres:17' }))
  .bind('api', ({ db }) =>
    service({
      command: [process.execPath, fileURLToPath(new URL('../servers/echo.ts', import.meta.url))],
      env: { DATABASE_URL: ref(db, 'url') },
      ready: { type: 'http', path: '/health', timeoutMs: 5000 },
    }),
  );

export default t;
```

### Compose

Generate and check bindings before running a stack. Requires the Docker Compose plugin. [View on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/compose).

```sh
bun run example:compose
```

```ts title="stack.test.ts"
import { connect } from 'node:net';
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('the cache is a real Redis on a random port', { needs: ['cache'] }, async ({ cache }) => {
  expect(cache['port']).not.toBe('6379');
  const reply = await new Promise<string>((resolve, reject) => {
    const socket = connect(Number(cache['port']), cache['host'], () => socket.write('PING\r\n'));
    socket.once('data', (data) => resolve(data.toString()));
    socket.once('error', reject);
  });
  expect(reply).toBe('+PONG\r\n');
});
```

```ts title="tinfra.config.ts"
import { compose, tinfra } from 'tinfra';

// The explicit name keeps the generated type at .tinfra/stack/infra.ts; tinfra generate writes it.
const t = tinfra.use(compose('./compose.yaml', { name: 'stack' }));

export default t;
```

### Postgres

Run migrations once and give each test a separate database. [View on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/database).

```sh
bun run example:database
```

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

### MySQL

Introspect a MySQL 8 schema and check that writes stay isolated. [View on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/mysql).

```sh
bun run example:mysql
```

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
import { docker, mysql, tinfra } from 'tinfra';
import { schema } from './schema';

const t = tinfra
  .use(docker())
  // `migrate` is your migration command: `tinfra introspect db` runs it on the fresh database
  // (with DATABASE_URL) before it reads the catalog.
  .bind(
    'db',
    mysql({
      migrate: [process.execPath, fileURLToPath(new URL('./migrate.ts', import.meta.url))],
    }),
    // Every test gets its own copy of the migrated database, removed when the test ends; the copy of a failed test is kept.
    { schema, isolate: 'test', keep: 'on-failure' },
  );

export default t;
```

### Redis, Valkey and Dragonfly

Run the same key-value operations against three engines. [View on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/cache).

```sh
bun run example:cache
```

```ts title="cache.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test(
  'the same client works on Redis, Valkey and Dragonfly',
  {
    needs: ['redis', 'valkey', 'dragonfly'],
  },
  async (env) => {
    for (const { client } of [env.redis, env.valkey, env.dragonfly]) {
      await client.set('session:1', 'ana');
      await client.set('session:2', 'bea', { ttlSeconds: 60 });
      expect(await client.get('session:1')).toBe('ana');
      expect(await client.get('session:9')).toBeUndefined();
      expect(await client.count('session:*')).toBe(2);
      expect(await client.delete('session:1')).toBe(true);
      expect(await client.exists('session:1')).toBe(false);
    }
  },
);
```

```ts title="tinfra.config.ts"
import { docker, dragonfly, redis, valkey, tinfra } from 'tinfra';

// One driver serves every server of the Redis protocol; `store: true` gives each a typed `client`.
// `fresh: 'test'` starts a new server for every test and removes it when the test ends, so the
// data of a test (and of a service that used the server) never reaches another.
const t = tinfra
  .use(docker())
  .bind('redis', redis(), { store: true, fresh: 'test' })
  .bind('valkey', valkey(), { store: true, fresh: 'test' })
  .bind('dragonfly', dragonfly(), { store: true, fresh: 'test' });

export default t;
```

### Go checkout

Retry a lost billing reply after commit and verify there is only one invoice and one order. Requires Go. [View on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/go-checkout).

```sh
bun run example:go-checkout
```

```ts title="checkout.test.ts"
import assert from 'node:assert/strict';
import { nodeTest } from 'tinfra/node-test';
import t from '#project';
import { persisted } from '#persisted';

const test = t.test(nodeTest);

// Both tests reuse the key with a different total. A shared database would return 409.
for (const totalCents of [2500, 4200]) {
  test(`creates a ${totalCents}-cent order in its own database`, async ({ checkout, sql }) => {
    const purchase = { key: 'checkout', totalCents };
    const result = await checkout.client.result('createOrder', {
      headers: { 'idempotency-key': purchase.key },
      body: { totalCents },
    });
    assert.equal(result.status, 201);
    assert.deepEqual(await persisted(sql), {
      invoices: [{ invoiceId: result.data.invoiceId, ...purchase }],
      orders: [{ ...result.data, ...purchase }],
    });
  });
}
```

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { docker, postgres, http, tinfra, ref, service } from 'tinfra';
import type { Ref } from 'tinfra';
import { Pool } from 'pg';
import { z } from 'zod';
import { schema } from '#schema';

const contract = http.define({
  createOrder: {
    method: 'POST',
    path: '/orders',
    input: {
      headers: z.object({ 'idempotency-key': z.string().min(1) }),
      body: z.object({ totalCents: z.number().int().positive().max(2_147_483_647) }),
    },
    responses: {
      201: z.object({ orderId: z.number().int(), invoiceId: z.number().int() }),
      400: z.object({ error: z.string() }),
      409: z.object({ error: z.string() }),
      500: z.object({ error: z.string() }),
      502: z.object({ error: z.string() }),
    },
  },
});

const cwd = fileURLToPath(new URL('./go/', import.meta.url));
const ready = { type: 'http', path: '/health', timeoutMs: 120_000 } as const;
const checkoutService = (databaseUrl: Ref<'url'>, billingUrl: Ref<'url'>) =>
  service({
    cwd,
    command: ['go', 'run', '-mod=readonly', '.', 'checkout'],
    env: {
      PORT: '{port}',
      DATABASE_URL: databaseUrl,
      BILLING_URL: billingUrl,
      PGSSLMODE: 'disable',
    },
    ready,
  });

const t = tinfra
  .testing({ inferNeeds: true })
  .use(docker())
  .bind(
    'db',
    postgres({
      image: 'postgres:17',
      // The Go binary owns the DDL; `migrate` applies it without starting a service.
      migrate: [
        'env',
        'PGSSLMODE=disable',
        'go',
        '-C',
        'go',
        'run',
        '-mod=readonly',
        '.',
        'migrate',
      ],
    }),
    { isolate: 'test', schema },
  )
  .bind('billing', ({ db }) =>
    service({
      cwd,
      command: ['go', 'run', '-mod=readonly', '.', 'billing'],
      env: { PORT: '{port}', DATABASE_URL: ref(db, 'url'), PGSSLMODE: 'disable' },
      ready,
    }),
  )
  .bind('drop-reply', ({ billing }) =>
    service({
      cwd,
      command: ['go', 'run', '-mod=readonly', '.', 'drop-reply'],
      env: { PORT: '{port}', BILLING_URL: ref(billing, 'url') },
      ready,
    }),
  )
  .bind('checkout', ({ db, billing }) => checkoutService(ref(db, 'url'), ref(billing, 'url')), {
    contract,
  })
  .value('sql', ({ db }) => new Pool({ connectionString: db.url }), {
    scope: 'test',
    needs: ['db'],
    dispose: (pool) => pool.end(),
  });

export default t;

export const lostReply = t.with({
  checkout: ({ db, 'drop-reply': proxy }) => checkoutService(ref(db, 'url'), ref(proxy, 'url')),
});
```

For the Go test path alone, run `bun run example:go-checkout:go-test`.

## Browser and workspace fixtures

Follow each project’s README for setup. The root scripts do not install the application dependencies, download Chromium or build machine images.

### Next.js

Compare a reviewed model with a server-rendered page in Chromium. [View on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/next-ssr).

```ts title="home.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);
const renderId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test('renders fresh server values and initial semantics', { needs: ['site'] }, async ({ site }) => {
  const first = await fetch(site.url);
  expect(first.ok).toBe(true);
  const html = await first.text();
  const firstId = html.match(/data-testid="render-id">([^<]+)<\/p>/)?.[1];
  expect(firstId).toMatch(renderId);
  expect(html).toContain('<h1>Server-rendered Next.js</h1>');
  expect(html).toContain('Your name</label>');
  expect(html).toContain('Hello, stranger!');

  const second = await fetch(site.url);
  expect(second.ok).toBe(true);
  const secondId = (await second.text()).match(/data-testid="render-id">([^<]+)<\/p>/)?.[1];
  expect(secondId).toMatch(renderId);
  expect(secondId).not.toBe(firstId);

  const home = await site.client.open('home');
  expect(await home.text('heading')).toBe('Server-rendered Next.js');
  expect(await home.text('renderId')).toMatch(renderId);
  expect(await home.text('greeting')).toBe('Hello, stranger!');
});

test('hydrates greetings and isolates open pages', { needs: ['site'] }, async ({ site }) => {
  const home = await site.client.open('home');
  const other = await site.client.open('home');
  await home.fill('name', '  Ada  ');
  await home.click('greet');
  expect(await home.text('greeting')).toBe('Hello, Ada!');
  expect(await other.text('greeting')).toBe('Hello, stranger!');
  await home.fill('name', '   ');
  await home.click('greet');
  expect(await home.text('greeting')).toBe('Hello, stranger!');
});

test('starts each test with a fresh greeting', { needs: ['site'] }, async ({ site }) => {
  const home = await site.client.open('home');
  expect(await home.text('greeting')).toBe('Hello, stranger!');
});
```

```ts title="tinfra.config.ts"
import { tinfra, service, playwright, webClient } from 'tinfra';

const t = tinfra.bind(
  'site',
  service({
    command: ['npm', 'run', 'dev'],
    port: 3100,
    ready: { type: 'http', path: '/', timeoutMs: 60_000 },
  }),
  {
    source: { kind: 'web', path: 'web-contract.json' },
    clientScope: 'test',
    client: webClient({ driver: playwright(), model: 'site', root: new URL('.', import.meta.url) }),
  },
);

export default t;
```

### React Router

Use the generated model to fill out a form and check the greeting. [View on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/react-router-ssr).

```ts title="home.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);
const renderId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test(
  'renders fresh server values and initial semantics',
  { needs: ['routerSite'] },
  async ({ routerSite: site }) => {
    const first = await fetch(site.url);
    expect(first.ok).toBe(true);
    const html = await first.text();
    const firstId = html.match(/data-testid="render-id">([^<]+)<\/p>/)?.[1];
    expect(firstId).toMatch(renderId);
    expect(html).toContain('<h1>Server-rendered React Router</h1>');
    expect(html).toContain('Your name</label>');
    expect(html).toContain('Hello, stranger!');
    expect(html).toMatch(/<input\b[^>]*\bdisabled=""/);
    expect(html).toMatch(/<button\b[^>]*\bdisabled=""/);

    const second = await fetch(site.url);
    expect(second.ok).toBe(true);
    const secondId = (await second.text()).match(/data-testid="render-id">([^<]+)<\/p>/)?.[1];
    expect(secondId).toMatch(renderId);
    expect(secondId).not.toBe(firstId);

    const home = await site.client.open('page-root');
    expect(await home.text('element-heading-server-rendered-react-router')).toBe(
      'Server-rendered React Router',
    );
    expect(await home.text('element-testid-render-id-5299cf847daf')).toMatch(renderId);
    expect(await home.text('element-testid-greeting-18f6b0200b6f')).toBe('Hello, stranger!');
  },
);

test(
  'hydrates greetings and isolates open pages',
  { needs: ['routerSite'] },
  async ({ routerSite: site }) => {
    const home = await site.client.open('page-root');
    const other = await site.client.open('page-root');
    await home.fill('element-textbox-your-name', '  Ada  ');
    await home.click('element-button-greet');
    expect(await home.text('element-testid-greeting-18f6b0200b6f')).toBe('Hello, Ada!');
    expect(await other.text('element-testid-greeting-18f6b0200b6f')).toBe('Hello, stranger!');
    await home.fill('element-textbox-your-name', '   ');
    await home.click('element-button-greet');
    expect(await home.text('element-testid-greeting-18f6b0200b6f')).toBe('Hello, stranger!');
  },
);

test(
  'starts each test with a fresh greeting',
  { needs: ['routerSite'] },
  async ({ routerSite: site }) => {
    const home = await site.client.open('page-root');
    expect(await home.text('element-testid-greeting-18f6b0200b6f')).toBe('Hello, stranger!');
  },
);
```

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { tinfra, service, playwright, webClient } from 'tinfra';

const t = tinfra.bind(
  'routerSite',
  service({
    command: ['npm', 'run', 'dev'],
    cwd: fileURLToPath(new URL('.', import.meta.url)),
    port: 3101,
    ready: { type: 'http', path: '/', timeoutMs: 60_000 },
  }),
  {
    source: { kind: 'web', driver: 'playwright' },
    clientScope: 'test',
    client: webClient({
      driver: playwright(),
      model: 'routerSite',
      root: new URL('.', import.meta.url),
    }),
  },
);

export default t;
```

### Observed SSR

Inspect a browser discovery fixture alongside its saved observation. No root example script. [View on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/observed-ssr).

```ts title="home.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const id = (html: string) => html.match(/data-testid="render-id">([^<]+)<\/p>/)?.[1];

t.test(vitest)(
  'reuses an observed model for hydrated SSR',
  { needs: ['site'] },
  async ({ site }) => {
    const html = await (await fetch(site.url)).text();
    const first = id(html);
    expect(html).toMatch(/<input\b[^>]*\bdisabled=""/);
    expect(html).toMatch(/<button\b[^>]*\bdisabled=""/);
    const second = id(await (await fetch(site.url)).text());
    expect(first).toBeTruthy();
    expect(second).toBeTruthy();
    expect(second).not.toBe(first);
    const page = await site.client.open('page-root');
    expect(await page.text('element-testid-render-id-5299cf847daf')).toBeTruthy();
    // Playwright's fill waits for the input to become enabled after hydration.
    await page.fill('element-textbox-your-name', 'Ada');
    await page.click('element-button-greet');
    expect(await page.text('element-testid-greeting-18f6b0200b6f')).toBe('Hello, Ada!');
  },
);
```

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { tinfra, service, playwright, webClient } from 'tinfra';

const t = tinfra.bind(
  'site',
  service({
    command: ['npm', 'run', 'dev'],
    cwd: fileURLToPath(new URL('.', import.meta.url)),
    port: 3198,
    ready: { type: 'http', path: '/', timeoutMs: 60_000 },
  }),
  {
    source: { kind: 'web', driver: 'playwright' },
    clientScope: 'test',
    client: webClient({ driver: playwright(), model: 'site', root: new URL('.', import.meta.url) }),
  },
);

export default t;
```

### OCI workspace

Use the same HTTP assertions for a local executable and a Linux KVM guest. Prepare the workload and input file first. [View on GitHub](https://github.com/Luqueee/tinfra/tree/main/examples/oci-workspace-http).

```ts title="health.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('returns the configured greeting', { needs: ['api'] }, async ({ api }) => {
  expect(await api.client.call('health')).toBe('hello from Tinfra');
});
```

```ts title="tinfra.config.ts"
import { http } from 'tinfra';
import { nestlet, workspaces } from '@tinfra/workspaces';
import { tinfra, service } from 'tinfra';
import { z } from 'zod';

const env = { EXTRA: JSON.stringify('hello from Tinfra') };
const port = 8080;
const input = process.env.TINFRA_NESTLET_INPUT;
const command = process.env.TINFRA_OCI_HTTP_WORKLOAD;

function application() {
  if (input !== undefined) {
    return workspaces(nestlet(input))(
      { imageId: 'http', argv: ['/workload', 'serve-http'], guestTcpPort: port, env },
      { readyPath: '/health' },
    );
  }
  if (!command) {
    throw new Error(
      'Set TINFRA_NESTLET_INPUT for KVM or TINFRA_OCI_HTTP_WORKLOAD for a local process.',
    );
  }
  return service({
    command: [command, 'serve-http'],
    env,
    port,
    ready: { type: 'http', path: '/health' },
  });
}

const contract = http.define({ health: { method: 'GET', path: '/health', response: z.string() } });

export default tinfra.bind('api', application(), { contract });
```

See [browser discovery](/docs/tinfra/guides/browser) and [workspace requirements](/docs/tinfra/guides/workspaces).
