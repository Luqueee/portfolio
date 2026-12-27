---
title: 'How Tinfra works'
description: 'Understand resources, bindings, lifecycle, isolation, contracts and clients, and where integration tests sit next to end-to-end tests.'
group: Get started
order: 25
seoTitle: 'How Tinfra works: integration tests, isolation and lifecycle | Tinfra'
---

Tinfra manages what a test needs. Your test runner still finds tests, runs them and reports assertions.

## Resources, bindings and dependencies

A resource describes something a test uses: a `service()` process, a `container()`, a `postgres()` server or an `external()` system that already runs. A binding gives a resource or value a name in the project exported by `tinfra.config.ts`.

A dependency is declared, not scripted. `ref(db, 'url')` in a service's `env` passes the database URL to the service and makes Tinfra start the database first. A test destructures bindings in its callback; their dependencies start too.

## Lifecycle

Independent resources start in parallel. A resource is ready when its readiness check passes, not when its process exists. If one fails, Tinfra stops starting others and releases what it acquired, in reverse dependency order. It does not stop or reset anything `external`.

Under `tinfra test`, shared resources start once in the CLI process and test workers receive their outputs as text. See [Share services between tests](/docs/tinfra/guides/projects).

## Contracts and clients

A contract lists operations with their inputs and responses. A client bound to it validates both directions. You can write the contract by hand, [generate it from source code or OpenAPI](/docs/tinfra/guides/generation), or skip it and use `url` with `fetch`. Databases and caches have their own small clients for arranging and asserting state.

## Test runners

`tinfra/vitest`, `tinfra/node-test` and `tinfra/bun-test` are adapters. Pick the one that matches `--runner`; see [Use node:test or Bun](/docs/tinfra/guides/runners).

## Integration tests and end-to-end tests

An integration test runs your code against a real dependency, such as a service against PostgreSQL, and asserts on the response and the stored rows. An end-to-end test drives the whole product the way a user does, usually through a browser against a deployed or full local stack.

A narrow integration test can help locate a defect: if Billing commits but Checkout never sees the reply, you can inspect both tables. An end-to-end test can also cover routing, UI and deployment configuration. Tinfra can [drive a browser](/docs/tinfra/guides/browser) but a local run does not verify a deployment.

## Database isolation strategies

| Strategy | Works when | Cost |
|---|---|---|
| Roll back a transaction per test | Test and code share one connection | A service in another process commits on its own connection, so rollback does not undo it |
| Truncate tables between tests | Tests run one at a time on the database | Parallel tests see each other's rows |
| Unique keys or tenant per test | Every query filters by it | One missed filter leaks state |
| A database per test from a template | You can create databases | A copy per test; `isolate: 'test'` does this |
| A server per test | Tests need separate server state | A container start per test; `fresh: 'test'` does this |

Next: [isolate PostgreSQL databases in parallel Vitest runs](/docs/tinfra/recipes/parallel-postgres-vitest).
