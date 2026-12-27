---
title: Diagnose a failed run
description: Find the cause of a failed tinfra run from the error text it printed.
group: Reference
order: 530
---

Narrow the failure to one file and add the stack:

```sh title="Terminal"
npx tinfra --verbose test path/to/file.test.ts
```

Read the first error and any cleanup error separately: a cleanup error matters, but it may not be why the test failed. Remove environment values, request headers and application logs before you share output.

## Configuration and runner

### Cannot resolve entry module tinfra.config.ts

There is no `tinfra.config.ts` in the current directory. Change to the directory that has it, or create one with [`tinfra add`](/docs/tinfra/reference/cli#add).

### Failed to resolve "tinfra"

The full message says `This package is ESM only but it was tried to load by require`. The package that holds `tinfra.config.ts` is not an ES module. Run `npm pkg set type=module` and run the test again.

### config must export or return an object

`tinfra.config.ts` has no default export. Export the project with `export default`.

### Cannot find package 'vitest'

The path in the message points into an npm or Bun cache. The command downloads `@tinfra/cli` into that cache, where it cannot see your `vitest`. Install both in the project, then run again:

```sh title="Terminal"
npm install --save-dev @tinfra/cli vitest@5
```

The `node:test` runner does not need this.

### Run these tests with tinfra test: it acquires the project resources

You started the test file with `vitest` or another runner directly. Use `npx tinfra test`, with `--runner=node:test` or `--runner=bun:test` to match the adapter.

### Bun is required to run tests with --runner=bun:test

No `bun` is on `PATH`. Install Bun, or use `--runner=vitest` or `--runner=node:test`.

### Unknown option

`Unknown option --x` or a bare `Usage: tinfra …` means the command does not accept that argument. Compare it with the [CLI reference](/docs/tinfra/reference/cli).

## Bindings

### Unknown binding

`Unknown binding "api"` means no binding has that name. Check the spelling in the test callback and `--only`, and which `tinfra.config.ts` you loaded.

### The host did not acquire

The message is `The host did not acquire: <names>; add them to its names`. A test needs a binding that `--only` left out. Add the names to `--only`, or run only the files that don't need them.

### Resource dependency cycle

`Resource dependency cycle: a -> b -> a` shows the loop of `ref` edges. Move what both need into a separate binding. A delay does not fix it.

### A callback does not receive a binding

A test gets only what its callback destructures. A service that reads a database URL does not give the database to the test.

`Binding "api" is inferred only by tinfra test, for a test declared in the same file` means the test was not analyzed. Declare the test in the test file and run it with `tinfra test`, without `inferNeeds: false` in the config, or get the binding with `await use('api')`. See [what Tinfra can analyze](/docs/tinfra/guides/projects#how-tinfra-infers-what-a-test-uses).

## Startup

First tell a process that exits from one that never becomes ready. A running container is not proof of readiness.

### Missing executables

The lines below it name the binding and the program. Install it, or fix the service's `PATH`. [`tinfra doctor`](/docs/tinfra/reference/cli#doctor) runs the same check without starting anything.

### Service exited

`Resource api failed during ready` followed by `caused by: Service exited (code 1, signal null)`: the process ended. Its own output is printed above the error. Check the command, working directory and required environment.

### was not ready within

`"api" was not ready within 2000 ms (…)`: the process is running but the readiness check never passed. The end of the line says which part:

| Text | Check |
|---|---|
| `(last: tcp ECONNREFUSED)` | Does it listen on the port Tinfra gave it, such as `PORT: '{port}'`? |
| `(last: http /nope returned 404)` | Is the health path right, and does it answer without login? |
| `(http: no ready marker)` | The service has no `port` setting and never printed `TINFRA_READY <url>` |

Raise `ready.timeoutMs` only if the service is slow to start.

### Could not start the container reaper

Docker is not reachable. The last `caused by:` line says why, for example `failed to connect to the docker API at unix:///…`. Check `docker info`. For Compose, check `docker compose version`; also check the image is available.

### No container platform is available

A `container`, database or cache resource is declared without the Docker plugin. Add it with `tinfra.use(docker())`.

For SSH workspaces, check the host alias and remote Docker access as the same user that runs the test. A remote container cannot reach a service on your laptop at its own `localhost`.

## Responses

### HTTP request failed with status

An `HttpStatusError`: `client.call` got a status that is not success. To assert a declared failure, use `client.result`.

### HTTP response did not match its declared schema

An `HttpValidationError`. Compare status, content type and body with the operation in the contract. Fix the service or the contract; don't cast the response. `HTTP response was not valid JSON` is the same check one step earlier.

For gRPC, check the method descriptor, endpoint, transport credentials and deadline.

## Generated files

### Generated files are out of date

`tinfra generate --check` or `tinfra test` found files that differ from their source; `test` says `missing or out of date`. Run `tinfra generate`, review the diff, commit. Compare with the same source inputs and options as before.

### is out of date. Run tinfra introspect

The database catalog differs from `.tinfra/<name>/schema.ts`. Check which migrations ran, then run `tinfra introspect <name>` and review the column types.

### Refusing to overwrite

`Refusing to overwrite docs/api.json: it was not generated by tinfra`: a handwritten or edited file sits where a generated one goes. Move it, or change the output path.

### Expected one mounted POST

The Express source defaults to `method: 'POST'`. Set the route's method in `operation`. See [Generate a contract](/docs/tinfra/guides/generation#declare-the-source).

For server-rendered pages, a saved observation is evidence of one run. A stale fixture does not prove a page is still reachable.

## After the tests

### was expected to be used during the session

A binding with `expect` was never used, usually because the redirect to a simulator stopped working. See [Fail the run when a simulator was not used](/docs/tinfra/guides/projects#optional-fail-the-run-when-a-simulator-was-not-used).

### No container platform is registered

`tinfra clean` needs `tinfra.use(docker())` in the project. For leftover containers on a remote host, run cleanup on that host.

### A test passes alone but fails in the suite

Look for shared session values, a database without isolation and hard-coded ports. Make mutable values `test`-scoped, or allocate unique keys and dispose of them. Session values are not singletons across worker processes. A borrowed database is never a safe place for destructive cleanup: identify what the test owns before you delete anything.

## Reproduce a CI failure

1. Pin the runtime and install from the lockfile. In a Tinfra checkout, build before you run the CLI.
2. Provide only what the tests need, such as a browser or a Docker daemon, with isolated services and test credentials.
3. Run `generate`, `compose` or `introspect` with `--check` and the same inputs as in development.
4. Run `tinfra test` with the same runner, and keep the diagnostics even if cleanup also fails. [`--logs`](/docs/tinfra/reference/cli#test) saves them.
5. After an interrupted run, identify leftover resources before you run [`tinfra clean`](/docs/tinfra/reference/cli#clean).
