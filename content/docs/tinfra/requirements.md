---
title: 'Requirements and compatibility'
description: 'Check which runtime, test runner and tools each Tinfra feature needs before you install it.'
group: Get started
order: 15
seoTitle: 'Tinfra requirements: Node.js, Vitest, Docker and Go | Tinfra'
---

Use Node.js 24 for the published CLI examples. The examples work with the published release because their configs turn on [test inference](/docs/tinfra/guides/projects#how-tinfra-infers-what-a-test-uses). Compare the installed version (`npm ls tinfra`) with the release npm installs by default (`npm view tinfra version`). A checkout of `main` can include unreleased code. Use the [tagged examples](/docs/tinfra/examples/catalog) to reproduce a result.

## Runtime and runners

| You use | You need |
|---|---|
| `npx tinfra create demo` | Node.js 24 with npm, access to the npm registry. No Docker |
| Vitest | `vitest` 5 and `@tinfra/cli`, the same version as `tinfra`, as development dependencies |
| `node:test` | `tinfra test --runner=node:test` |
| `bun:test` | Bun 1.5.0 or newer on your `PATH` |

Your project needs `"type": "module"` in `package.json`, because `tinfra.config.ts` is an ES module.

## Features that need other tools

| Feature | Needs |
|---|---|
| `service()`, `job()`, `external()`, `value`, `http.client`, `network()` | Nothing beyond Node.js and the program you start |
| `container()`, `postgres()`, `mysql()`, `mongo()`, `redis()`, `valkey()`, `dragonfly()` | A reachable Docker daemon |
| `compose()` | Docker with the Compose plugin |
| A Go service or Gin and Fiber sources | Go 1.25 or newer |
| Browser tests | The driver SDKs ship with Tinfra. Chromium may download on first use. Check [browser prerequisites](/docs/tinfra/guides/browser#before-you-start) for system libraries and other engines. |
| PostgreSQL or MySQL migrations | Tinfra includes its drivers. If your migration imports `pg` or `mysql2`, declare that package in your own project too. |

The demo's lack of Docker does not extend to database or container resources.

## Install

```sh title="Terminal"
npm install --save-dev tinfra @tinfra/cli vitest@5
```

Next: [run your first test](/docs/tinfra/first-test).
