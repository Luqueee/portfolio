---
title: What is Tinfra?
description: Test real services, isolated databases and HTTP failures from TypeScript with Vitest, node:test or bun:test.
group: Get started
order: 10
seoTitle: 'Tinfra documentation: integration testing in TypeScript'
---

Tinfra is an open-source toolkit for integration testing. Name the resources a test needs and Tinfra starts them, waits for readiness and stops them after the run. The program under test can be written in any language. No hosted account is required.

[Explore runnable examples](/docs/tinfra/examples/catalog) or [follow a checkout retry](/docs/tinfra/recipes/retry-after-lost-response#demo-lost-retry) without installing anything.

## Run your first test

You need Node.js 24 and access to the npm registry. You don't need Docker. Run this in any directory that has no `tinfra-demo` folder:

```sh title="Terminal"
npx tinfra create demo
```

It creates `tinfra-demo`, installs it and runs one test:

```text title="Output"
[start] Starting resources
[success] Ready: service
✔ greets over HTTP (24.547518ms)
ℹ tests 1
…
ℹ pass 1
ℹ fail 0
…
[success] Demo ready in tinfra-demo. Run cd tinfra-demo && npm test to try it again.
```

Check [requirements and compatibility](/docs/tinfra/requirements) before adding it to a project. Source and releases are on [GitHub](https://github.com/Luqueee/tinfra) and [npm](https://www.npmjs.com/package/tinfra). Coding agents can start at [Use Tinfra from a coding agent](/docs/tinfra/ai-agents) or the [Markdown index](https://luqueee.dev/docs/tinfra/llms.txt).

[Run your first test](/docs/tinfra/first-test) reads the three files it wrote and breaks the test on purpose.

## What a project and a test look like

In the [demo source](/docs/tinfra/first-test#demo-hello), `tinfra.config.ts` names a process `service`. The test asks for `service` and gets its URL as `service.url`. Tinfra chooses a free port, so another run can use the same test.

If you start the server yourself, you don't need a project: [point a client at its URL](/docs/tinfra/guides/http-contracts#send-a-raw-request). Tinfra does not stop a process it did not start.

## Find your guide

| You want to | Read |
|---|---|
| Test an HTTP API, with or without a contract | [Test an HTTP service](/docs/tinfra/guides/http-contracts) |
| Share one service between several tests | [Share services between tests](/docs/tinfra/guides/projects) |
| Test PostgreSQL or MySQL | [Test a PostgreSQL or MySQL database](/docs/tinfra/guides/storage) |
| Test MongoDB | [Test a MongoDB database](/docs/tinfra/guides/mongodb) |
| Test Redis or a compatible cache | [Test a Redis-compatible cache](/docs/tinfra/guides/cache) |
| Test files in object storage | [Test object storage](/docs/tinfra/guides/object-storage) |
| Test pages with Playwright or Puppeteer | [Test a site in a browser](/docs/tinfra/guides/browser) |
| Call a gRPC service | [Call a gRPC method](/docs/tinfra/guides/rpc) |
| Generate a client from your service or an OpenAPI document | [Generate a contract](/docs/tinfra/guides/generation) |
| Look up a command or flag | [CLI](/docs/tinfra/reference/cli) |
| Isolate PostgreSQL in parallel Vitest runs | [Isolate PostgreSQL databases](/docs/tinfra/recipes/parallel-postgres-vitest) |
| Test a retry after a lost response | [Test retries and lost responses](/docs/tinfra/guides/network-failures) |
| Test a Go or mixed-language backend | [Test a Go backend](/docs/tinfra/recipes/go-backend), [polyglot services](/docs/tinfra/recipes/polyglot-services) |
| Run a Compose file | [Run Docker Compose services](/docs/tinfra/guides/compose) |
| Run in CI | [GitHub Actions](/docs/tinfra/guides/ci) |
| Compare with other tools | [Testcontainers](/docs/tinfra/compare/testcontainers), [Compose](/docs/tinfra/compare/docker-compose), [Supertest](/docs/tinfra/compare/supertest) |
| Browse runnable projects | [Example projects](/docs/tinfra/examples/catalog) |
