---
title: 'Test a Go backend with TypeScript'
description: 'Start a Go HTTP server from a TypeScript test on a free port and assert on its response.'
group: Recipes
order: 220
seoTitle: 'How to test a Go backend with TypeScript | Tinfra'
---

Declare the Go program as a `service` with `command: ['go', 'run', '.']`, pass it a free port and wait on a health route. The test calls it over HTTP, so the Go code imports nothing from Tinfra.

## Requirements

Node.js 24 and Go 1.25 or newer. No Docker.

```sh title="Terminal"
npm init -y
npm pkg set type=module
npm install --save-dev tinfra @tinfra/cli vitest@5
```

## The server

```go title="api/main.go"
package main

import (
	"fmt"
	"log"
	"net/http"
	"os"
)

func main() {
	http.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {})
	http.HandleFunc("GET /price", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		fmt.Fprint(w, `{"cents":2500}`)
	})
	log.Fatal(http.ListenAndServe("127.0.0.1:"+os.Getenv("PORT"), nil))
}
```

```text title="api/go.mod"
module example.com/api

go 1.25
```

## The project and test

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { service, tinfra } from 'tinfra';

export default tinfra.testing({ inferNeeds: true }).bind('api', service({
  cwd: fileURLToPath(new URL('./api/', import.meta.url)),
  command: ['go', 'run', '.'],
  env: { PORT: '{port}' },
  ready: { type: 'http', path: '/health', timeoutMs: 120_000 },
}));
```

```ts title="price.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('returns the price', async ({ api }) => {
  const response = await fetch(`${api.url}/price`);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ cents: 2500 });
});
```

```sh title="Terminal"
npx tinfra test
```

The first `go run` compiles, which is why the readiness timeout is 120 seconds.

## Break it

Change `2500` in `main.go` and run again: the `toEqual` assertion fails. If the run reports that `api` was not ready, run `go run .` in `api/` with `PORT=3000` and read the compile error.

## Next

Gin and Fiber services can [generate a typed contract](/docs/tinfra/guides/generation) from source. To run existing `go test` functions against Tinfra databases, see the `go-test.test.ts` file in the [Go checkout example](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/go-checkout). To run Go and Node together, see [polyglot services](/docs/tinfra/recipes/polyglot-services).
