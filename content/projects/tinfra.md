[Run your first test](/docs/tinfra/first-test/) with Node.js 24 and npm registry access. No Docker required for this demo.

```sh
npx tinfra create demo
```

[Explore examples](/docs/tinfra/examples/catalog/) · [npm](https://www.npmjs.com/package/tinfra) · [AI-friendly docs](https://luqueee.dev/docs/tinfra/llms.txt)

The demo starts a local HTTP server. The database, cache and Compose examples start containers and require Docker. Use `external` to connect to a service you already run instead.

Demos: [hello](/docs/tinfra/first-test/#demo-hello), [a database per test](/docs/tinfra/recipes/parallel-postgres-vitest/#demo-isolated-postgres), [real infrastructure](/docs/tinfra/guides/storage/#demo-real-infrastructure), [lost reply and retry](/docs/tinfra/recipes/retry-after-lost-response/#demo-lost-retry) and [polyglot services](/docs/tinfra/recipes/polyglot-services/#demo-polyglot).

## The setup around the test

The interesting part of an integration test is usually a few lines. The rest is everything around it: start a database, wait until it really accepts connections, run the migrations, start the service with the right URL, and clean it all up, also when the test fails.

Tinfra is a TypeScript toolkit that turns that part into a declaration. You describe what your tests need, and it starts it, waits for it, connects it and releases it. The services themselves can be written in any language: one of the examples tests two Go services with PostgreSQL.

## It adapts to your project, not the other way round

What I think sets Tinfra apart is that you do not have to reshape your codebase to start using it. Your services do not import anything from Tinfra, your test runner stays, and there is no required first step. You choose how much of it you want:

[tinfra-diagram:adoption]

The smallest version is a client inside a test you already have. There is no configuration file, and the service can be one you started yourself:

```ts
import { http } from 'tinfra';

const api = http.client({ baseUrl: 'http://127.0.0.1:3000' });
const response = await api.get('/users/1');
```

These are not steps you have to climb in order, and they mix. One service can have a generated contract while another is only a URL. A contract can cover a single operation, and `fetch` keeps working for the rest. If you already have a client that you like, you can bind that one instead of Tinfra's.

It does have needs of its own. To start a service, Tinfra has to know its command, how to give it a port and when it is ready. Reading contracts from code only works with the frameworks and patterns it knows. When yours is not one of them, you use another level for that service and leave its code as it is.

The rest of this article goes from the simple parts to the more complete ones.

## Declare what the test needs

`tinfra test` reads each test callback to see which names it destructures.

The project lives in `tinfra.config.ts`. This example assumes you have a `server.js` that reads `DATABASE_URL` and `PORT`, exposes `/health` and serves a product catalog. For a complete project, [start with a working API](/docs/tinfra/recipes/existing-rest-api/).

```ts
import { docker, postgres, ref, service, tinfra } from 'tinfra';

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

`ref(db, 'url')` is not a string. It is a typed reference that is resolved once the database is running, and it is also how Tinfra knows that `api` comes after `db`. A typo in the output name does not compile.

A test asks for what it wants by name:

```ts
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('unknown products return 404', async ({ api }) => {
  const response = await fetch(`${api.url}/products/999`);
  expect(response.status).toBe(404);
});
```

It never mentions the database, because the dependency is already declared.

## Start in order, release in reverse

Before starting anything, Tinfra checks the whole graph. A cycle, or a reference to something that does not exist, fails there, with no containers running yet.

[tinfra-diagram:lifecycle]

Resources that do not depend on each other start in parallel. A resource counts as started when its readiness check passes, not when its process exists. If one fails, Tinfra stops starting new ones and releases what it had already acquired.

A cleanup error does not hide the original one: you get the failure that caused the problem, with the cleanup failures attached to it.

Not everything has to be started by Tinfra. `external({ url })` borrows something that already exists, and Tinfra will never reset or stop it.

## What starts the containers

`docker()` in the configuration is the engine, and it is a separate choice from the resources. The same `postgres()` works with any engine that Tinfra supports:

[tinfra-diagram:engines]

- `docker()` runs the `docker` command you already have, with your own login. `docker({ via: 'api' })` talks to the Docker Engine API instead, for machines without the command.
- `testcontainers()` starts them through the Testcontainers library.

All three pass the same set of conformance checks, so changing engine should not change what a test sees. Containers publish random ports on `127.0.0.1`, and two runs do not fight over port 5432.

There are ready-made resources for PostgreSQL, MySQL, MongoDB, Redis, Valkey and Dragonfly. For anything else, `container()` takes an image or builds a `Dockerfile`.

If your project already has a Compose file, `compose('./compose.yaml')` turns each of its services into something a test can ask for. Tinfra reads the file to know the names and ports, and the real `docker compose` starts it, under a project name of its own for each session. It supports a subset of Compose. An option it does not support, such as `privileged`, is an error and is never skipped.

Your own services do not need a container at all. `service()` starts a normal process, which is what `api` does above.

## One set of services, many test processes

Test runners split files across worker processes. Starting a database in each one would be slow, so `tinfra test` starts the shared resources once, in its own process.

[tinfra-diagram:processes]

Workers only receive plain text, such as URLs. Each one loads the configuration again and builds its own clients from those values, so no live connection has to cross from one process to another.

The core does not depend on a test runner. Vitest, `node:test` and Bun's runner are separate integrations, and the same project can be started from a normal script.

## A private database for each test

Sharing a server is fast. Sharing its data is how tests start depending on the order they run in. Adding `isolate: 'test'` to the database binding separates the two:

[tinfra-diagram:isolation]

> *Migrations run once. Every test gets its own copy.*

Your migrations run once, against a template that no test touches. Each test then gets its own copy. With PostgreSQL that is a native `CREATE DATABASE … TEMPLATE`, so the migrations do not run again for every test.

The detail that makes this useful is what happens to the services. If `api` uses that database, each test also gets its own `api` process, connected to its own copy. Otherwise the test would look at one database while the service wrote to another. That is more processes in exchange for real isolation; `isolate: 'suite'` shares the copy within a file when that is enough.

With `keep: 'on-failure'`, the database of a failed test is kept, and Tinfra waits for you to look inside before removing it.

## The contract comes from the service

A hand-written client can keep compiling after the service it describes has changed. Tinfra goes the other way: it reads the service and writes the contract, meaning which routes exist, what they accept and what they answer.

You say where the code is and which operations you want. For a Gin service in `orders/`, start with this `tinfra.config.ts`:

```ts
import { service, tinfra } from 'tinfra';

export default tinfra.testing({ inferNeeds: true }).bind(
  'orders',
  service({
    cwd: 'orders',
    command: ['go', 'run', '.'],
    env: { PORT: '{port}' },
    ready: { type: 'http', path: '/health' },
  }),
  {
    source: {
      kind: 'gin',
      root: './orders',
      operations: [{ id: 'createOrder', method: 'POST', path: '/orders' }],
    },
    openapi: 'docs/orders.yaml',
  },
);
```

`npx tinfra generate orders` finds that route without starting the service. For a complete example, [generate a client from an Express route](/docs/tinfra/guides/generation/). Each kind of source gives different evidence:

[tinfra-diagram:sources]

In the Go service, the request is a normal struct:

```go
type CreateOrder struct {
	SKU      string `json:"sku" binding:"required"`
	Quantity int    `json:"quantity" binding:"required,min=1,max=10"`
}
```

And this is what reaches the contract, limits included:

```json
{
  "type": "object",
  "properties": {
    "quantity": { "type": "integer", "minimum": 1, "maximum": 10 },
    "sku": { "type": "string", "minLength": 1 }
  },
  "required": ["quantity", "sku"]
}
```

Reading code has limits, and Tinfra does not guess. When it cannot prove what a route does, it stops and points to the line. Express is the strictest case: it has no declared schemas, so only text fields that the handler checks itself are accepted. A TypeScript annotation is not enough, because nothing enforces it at runtime.

## OpenAPI, in both directions

OpenAPI can be the input. If a service already has its documents, they are the source and its language stops mattering:

```ts
const source = {
  kind: 'openapi',
  files: ['openapi/orders.yaml', 'openapi/users.yaml'],
  roots: ['./openapi'],
} as const;
```

Several files become one contract, and two operations with the same `operationId` are an error that names both files. Only OpenAPI 3.1 is accepted. Parts that Tinfra cannot represent are rejected too, unless you list them in `ignore`, so nothing disappears without you knowing.

It can also be the output. The `openapi: 'docs/orders.yaml'` line in the Go example writes an OpenAPI document from the code, next to the contract. Tinfra refuses to overwrite a document it did not generate.

There is a difference between the two. A contract read from code follows the code. One read from OpenAPI is only as true as the document, so the thing that catches a wrong document is calling the real service.

## From the contract to a client

Generation writes `.tinfra/orders/contract.ts` with the types, schemas and operations. Add `import { contract } from './.tinfra/orders/contract.ts';` to the config. In the last argument to `bind`, put `contract,` next to `source` and `openapi`. Keep `source` so Tinfra can check for changes.

The test now receives a client with one function per operation:

```ts
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('creates an order', async ({ orders }) => {
  const created = await orders.client.createOrder({
    body: { sku: 'tea', quantity: 2 },
  });

  expect(created.status).toBe(201);
});
```

The file does not contain the code that makes requests. Tinfra builds the client from it when the service is ready and its URL is known. That client checks both sides: `quantity: 50` fails before anything is sent, and a reply that does not match its schema fails even if the status is right. A declared error, such as a 400, is a normal result that the test can inspect.

HTTP is not the only kind of client:

[tinfra-diagram:clients]

- **gRPC:** the source is a compiled Protobuf descriptor. Tinfra generates the message types and a client for unary and streaming methods.
- **Databases:** `tinfra introspect db` starts the database, runs your migrations and reads the resulting tables. The client is small on purpose, to insert and look up rows in a test. It is not an ORM.
- **Redis and MongoDB:** they have small clients of their own, with nothing to generate.
- **Browser:** [generate a page model from the running site](/docs/tinfra/guides/browser/) and drive it with Playwright or Puppeteer.

A contract can also be written by hand with a library such as Zod, or skipped. `api.url` and `fetch` are always enough.

## When the service changes

The generated files are committed, so a change in the API appears in the diff of the pull request. The remaining problem is forgetting to generate them again.

[tinfra-diagram:contracts]

For example, rename the JSON field `quantity` to `units` in the Go request struct and run the tests without generating:

```text
[error] Generated files are missing or out of date:
.tinfra/orders/contract.ts, docs/orders.yaml. Run tinfra generate.
```

`tinfra test` stops there, before starting any resource. `tinfra generate --check` does only that comparison, which makes it a good fit for CI.

It does not replace the tests. The contract knows the shape of a reply, not whether the order was really saved.

## What if the reply never arrives?

Most tests check that things work when the network does. A more uncomfortable question is what your application does when the payment went through but the answer got lost.

[tinfra-diagram:network]

`network()` stands between your application and the services it calls. You describe what a client does and what must be true at the end. Tinfra first checks that the scenario works, and then repeats it while breaking one call at a time:

```ts
import { network } from 'tinfra';
import { expect } from 'vitest';

// Inside a test: startShop, buy and chargesOf belong to your application.
await using net = await network({ services: { bank: 'http://localhost:4001' } });
await startShop({ BANK_URL: net.url.bank });

await net.survives({
  example: { total: 4200 },
  run: (id, order) => buy(id, order),
  check: async (id, order) => expect(await chargesOf(id)).toEqual([order.total]),
});
```

A shop that charges twice when a reply is lost fails this test. It also fails if the application never used the network it was given, because then nothing was tested. This is the newest part of Tinfra and still a preview. [Test retries and lost responses](https://luqueee.dev/docs/tinfra/guides/network-failures/) has a runnable case.

## Even after `kill -9`

Cleanup code does not run in a process that has been killed. With the Docker engine, Tinfra starts a small helper, Testcontainers' Ryuk, before the first container.

[tinfra-diagram:recovery]

The helper watches a connection to the Tinfra process. The operating system closes that connection however the process dies, and the helper then removes the containers that belong to it. As a second safety net, each new session removes containers whose owner is provably gone, and leaves alone any it is not sure about.

## Where it stands

Tinfra is published on npm and still experimental, so its API can change before 1.0. It needs Node.js 24, plus Docker for anything that runs in a container.

It does not write your tests. `tinfra add .` inspects an existing project without running its code and proposes a configuration, but deciding what is worth checking is still your job.

Services can also run away from your machine, on a remote Docker host over SSH, or inside a microVM. One of those options is [Nestlet](/projects/nestlet), my own VM runtime, although that adapter is still pinned to one of its earlier versions.

[Read the documentation](https://luqueee.dev/docs/tinfra/) · [Explore the examples](https://luqueee.dev/docs/tinfra/examples/catalog/) · [Read the source](https://github.com/Luqueee/tinfra)
