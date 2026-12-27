---
title: 'Use Tinfra from a coding agent'
description: 'Follow an inspect, configure, generate, execute, verify and diagnose loop that uses only commands and APIs that exist in Tinfra.'
group: Get started
order: 28
seoTitle: 'Use Tinfra from a coding agent: inspect to diagnose | Tinfra'
---

Tinfra is a TypeScript toolkit that starts the services and databases an integration test needs. It is not a test runner: Vitest, `node:test` or `bun:test` run the assertions. Check [requirements](/docs/tinfra/requirements) first.

## Install the matching versions

```sh title="Terminal"
npm install --save-dev tinfra @tinfra/cli vitest@5
```

Keep `tinfra` and `@tinfra/cli` on one version. Check with `npm ls tinfra @tinfra/cli`.

## 1. Inspect

Read `package.json`, the lockfile, existing `tinfra.config.ts`, the start scripts and how each service chooses its port.

`tinfra add <path>` reads a project without running its code, shows what it found and asks before it writes. To preview, run it in a terminal and decline:

```sh title="Terminal"
npx tinfra add .
```

It has no dry-run flag, and without a terminal it stops unless you pass `--yes`. An agent without a terminal can preview with `inspect` and `plan` from Kit, which write nothing. Use `--yes` after you have reviewed the proposal, on a clean Git tree, and read the diff:

```sh title="Terminal"
npx tinfra add . --yes
git diff
git status --short
```

For scripted setup, [`@tinfra/kit`](/docs/tinfra/guides/kit) exposes `inspect`, `plan`, `validate`, `write` and `probe`. `probe` runs project commands, so allow them by name.

## 2. Configure

The published release needs [test inference](/docs/tinfra/guides/projects#how-tinfra-infers-what-a-test-uses) turned on. In the generated `tinfra.config.ts`, change `export default tinfra` to `export default tinfra.testing({ inferNeeds: true })` and leave the rest as it is.

Bind only what the tests use. Use `{port}` for service ports and `ref` for outputs passed between bindings. Do not invent options: the [public API](/docs/tinfra/reference/api) links the exact type reports. Loading `tinfra.config.ts` executes it.

## 3. Generate

Choose the command for the binding you found. Don't invent a schema, a contract or a file under `.tinfra/`.

| Input | Command | What to check |
|---|---|---|
| Supported HTTP source or OpenAPI document | `npx tinfra generate api` | [Import the generated contract](/docs/tinfra/guides/generation) and use its operation names. |
| Database with migrations | `npx tinfra introspect db` | Run against a disposable database. Use the generated schema to type the client. |
| Existing Compose stack | `npx tinfra compose stack compose.yaml` | Match the stack name to the config. |
| Live browser binding | `npx tinfra test --generate` | [Review the command and target](/docs/tinfra/guides/browser) with the operator. Observation requires interactive consent. |

Review the generated files before committing. `--check` compares offline. It cannot verify live browser evidence.

## 4. Execute

Pick one runner and import its adapter:

| Runner | Import in the test | Command |
|---|---|---|
| Vitest | `vitest` from `tinfra/vitest` | `npx tinfra test` |
| Node | `nodeTest` from `tinfra/node-test` | `npx tinfra test --runner=node:test` |
| Bun | `bunTest` from `tinfra/bun-test` | `npx tinfra test --runner=bun:test` |

`--only=a,b` starts those bindings and their dependencies.

## 5. Verify

A green run shows that the assertions passed, which can be too little. Before you report success:

- Change one expected value and confirm that the test fails, then restore it.
- Assert on persisted state (rows, keys) as well as status codes.
- For writes that can be retried, check for exactly one record. See [network failures](/docs/tinfra/guides/network-failures).
- Run the generation commands with `--check`.

## 6. Diagnose

```sh title="Terminal"
npx tinfra doctor
npx tinfra --verbose test
npx tinfra test --logs test-logs
```

`--logs` copies service logs and runner output to a directory. Only collect logs when needed. Add `--redact DATABASE_URL` with `--logs` to mask that variable's literal value in the files. Values shorter than eight characters, encoded values and console output are not covered. Review logs before sharing. Read [Diagnose a failed run](/docs/tinfra/guides/troubleshooting). With `docker()` registered, `npx tinfra clean` removes managed containers left by interrupted runs, not borrowed resources.

## Common mistakes

| Mistake | Correct |
|---|---|
| Importing `vitest` from `tinfra` | Import from `tinfra/vitest` |
| Running `vitest` directly for a test that receives bindings | `npx tinfra test` |
| Options that do not exist | Check the [API reports](https://github.com/Luqueee/tinfra/blob/v{{tinfraVersion}}/packages/tinfra/etc/index.api.md) |
| Assuming no Docker is needed | Container, database, cache and Compose resources need it |
| Different `tinfra` and `@tinfra/cli` versions | Install the same version |
| Treating `network()` as stable | It is a preview whose API can change in a minor version |

## Limits

Contracts read from source cover only the frameworks and patterns Tinfra knows. Compose support is a subset. `network()` breaks HTTP/1.1 calls only. Tinfra does not write assertions for you.

## Runnable examples

[HTTP](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/http), [PostgreSQL isolation](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/database), [containers](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/containers), [Compose](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/compose), [Go checkout](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/go-checkout) and [Kit](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/kit). See [Example projects](/docs/tinfra/examples/catalog) for requirements.
