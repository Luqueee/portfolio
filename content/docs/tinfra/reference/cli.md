---
title: CLI
description: Every command and option of the tinfra command line, with exit statuses.
group: Reference
order: 500
---

`tinfra` is the command of the `tinfra` package. It runs the matching version of `@tinfra/cli` through the package manager that launched it (`npm exec`, `pnpm dlx` or `bun x`), so the first run needs registry access. `@tinfra/cli` installed on its own is the same command named `tinfra-cli`.

```text
tinfra [--verbose] <command> [options]
```

| Command | Does |
|---|---|
| [`create demo`](#create-demo) | Creates a demo project and runs its test |
| [`add`](#add) | Declares a project in `tinfra.config.ts` |
| [`test`](#test) | Starts resources and runs tests |
| [`doctor`](#doctor) | Looks for required executables |
| [`generate`](#generate) | Writes generated files, or checks them |
| [`introspect`](#introspect) | Writes a database schema |
| [`compose`](#compose) | Writes bindings from Compose files |
| [`discover-web`](#discover-web) | Prints web route evidence |
| [`clean`](#clean) | Removes containers left by interrupted runs |

| Global option | Meaning |
|---|---|
| `--verbose` | Debug logging and, for errors, stack traces |
| `--help`, `-h` | Prints the usage line and starts nothing, wherever it appears |

Run commands from the directory that holds `tinfra.config.ts`; `create demo` and `add` are the exceptions. Loading the configuration executes it, so run these only in projects you trust.

| Exit status | Meaning |
|---|---|
| 0 | Success |
| 1 | Failure: a test, a check, a resource or the arguments |
| 130 | Interrupted by `SIGINT` or `SIGTERM` |

An error prints its message and one `caused by:` line per cause.

## create demo

```text
tinfra create demo
```

Creates `./tinfra-demo`, installs it with npm, pnpm or Bun according to how you launched the command, with install scripts off, and runs its test with `node:test`. It takes no options.

Fails with `Cannot create demo: <path> already exists; nothing was overwritten`.

## add

```text
tinfra add <path> [--yes] [--run=local|container]
```

| Argument | Meaning |
|---|---|
| `<path>` | The project to declare, relative to the current directory; `.` for the current one |
| `--yes` | Writes without asking. A low-confidence result is reported and not written |
| `--run=local` | Starts it as a process |
| `--run=container` | Builds and runs its Dockerfile |

Without `--run`, a Dockerfile wins over a local start. `add` reads files and runs no project code. It creates `tinfra.config.ts` or extends it with one binding named after the folder; a taken name gets a suffix such as `api-2`. If the existing file cannot be extended, it prints the binding to add by hand. For required variables it cannot set, it can write names into `.env.example`, which Tinfra does not load. A library or an unrecognized project changes nothing.

Without a terminal and without `--yes`, it fails with `tinfra add has a question to ask: run it in a terminal or pass --yes`. The config it writes does not turn on [test inference](/docs/tinfra/guides/projects#how-tinfra-infers-what-a-test-uses). See [the walkthrough](/docs/tinfra/first-test#test-a-service-of-your-own).

## test

```text
tinfra test [--runner=vitest|node:test|bun:test] [--only=<binding>,...] [--generate]
            [--type web] [--output <path>]
            [--logs <dir> [--keep-logs <n>] [--redact <NAME>,...]] [file...]
```

| Option | Default | Meaning |
|---|---|---|
| `--runner=…` | `vitest` | The runner. The test file must import the matching adapter. Only the `=` form is accepted |
| `--only=a,b` | all | Starts only these bindings and what they depend on |
| `--generate` | off | Generates before running |
| `--type web` | | Selects web generation; see [browser testing](/docs/tinfra/guides/browser) |
| `--output <path>` | project setting | Output root for generated files |
| `--logs <dir>` | off | Copies each service log to `<dir>/<run id>/<service>.log` and the runner's output, without colors, to `test.log` |
| `--keep-logs <n>` | 10 | Runs to keep in `<dir>` |
| `--redact <NAMES>` | none | Writes `<NAME>` in place of those environment variables' values in every log file |
| `file...` | runner's discovery | Test files to run |

`--keep-logs` and `--redact` work only with `--logs`. Logs are written when the run ends, passed or failed. Console output does not change. Redaction skips values shorter than 8 characters, with a warning, and finds only the literal value, not an encoded one. Without `--redact`, logs can contain secrets.

`test` checks required executables and local generated files before it starts a resource. Live web observation asks for consent because it runs application code, and fails without a terminal.

## doctor

```text
tinfra doctor [--only=<binding>,...]
```

Looks up the executables that services declare with `requires`, for example `service({ requires: [{ bin: 'mp3val', hint: 'sudo apt install mp3val' }], … })`, and starts nothing.

```text title="Output"
✗ api needs `mp3val` in PATH → sudo apt install mp3val
[error] 1 required executable(s) not found
```

It exits 1 if any is missing, else prints `All required executables were found`. It searches the service's literal `env.PATH`, or else this process's `PATH`; a `PATH` built from other resources cannot be known in advance, so the process one is used. A `bin` with a path separator is checked as a path. Windows `PATHEXT` is honoured. `tinfra test` makes the same check and fails with code `missing_binary`.

## generate

```text
tinfra generate [name] [--type web] [--output <path>] [--check]
```

| Argument | Meaning |
|---|---|
| `name` | One source binding or generator; all of them if omitted |
| `--type web` | Web models |
| `--output <path>` | Output root |
| `--check` | Compares and writes nothing; exits 1 on a difference |

```text title="Output"
[success] Generated .tinfra/api/contract.ts, docs/api.json
[success] Up to date: api
```

With no sources it prints `Nothing to generate: this config has no sources`. An unknown name fails with `Unknown source binding or generator: <name>`. See [Generate a contract](/docs/tinfra/guides/generation).

## introspect

```text
tinfra introspect <name> [--check]
```

Reads the catalog of the database binding `<name>` and writes `.tinfra/<name>/schema.ts`. For a database Tinfra creates, it runs the `migrate` command first. An external database must be reachable and already initialized. The schema is not a migration.

```text title="Output"
[success] Wrote …/.tinfra/db/schema.ts
```

With `--check`, a difference fails with `<path> is out of date. Run tinfra introspect <name>.`

## compose

```text
tinfra compose <name> <file>... [--output <path>] [--check]
```

Derives bindings from one or more Compose files and writes `.tinfra/<name>/infra.ts`, without loading the project or starting containers. Use the same name, file order and `--output` to check.

```sh title="Terminal"
npx tinfra compose stack compose.yaml
npx tinfra compose stack compose.yaml --check
```

```text title="Output"
[success] Wrote …/.tinfra/stack/infra.ts
[success] Up to date …/.tinfra/stack/infra.ts
```

## discover-web

```text
tinfra discover-web
```

Prints static route evidence for the current directory as JSON. It takes no options. Read `diagnostics` and `conflicts` before you pick routes for [browser tests](/docs/tinfra/guides/browser).

```json title="Output"
{
  "routeEvidence": [],
  "diagnostics": [],
  "conflicts": []
}
```

## clean

```text
tinfra clean
```

Removes managed containers that interrupted runs left behind, and prints `Nothing to remove` or `Removed <n> container(s) left by runs that ended without cleaning up`. The project must register `docker()`, otherwise it fails with `No container platform is registered: tinfra.use(docker())`. It does not delete generated files, other containers, remote SSH workspaces or external infrastructure.

## Run from a checkout

In a clone of the repository, which follows `main` and can differ from the published package, build once and define the command for the current terminal:

```sh title="Terminal"
bun install --frozen-lockfile
bun run build
checkout="$PWD"
tinfra() { node "$checkout/packages/cli/dist/commands/bin.js" "$@"; }
```

The signatures behind these commands are in the [API report](https://github.com/Luqueee/tinfra/blob/v{{tinfraVersion}}/packages/tinfra/etc/index.api.md).
