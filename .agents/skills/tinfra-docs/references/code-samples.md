# Code samples

Readers copy code first and read prose second. A sample that fails as written costs more trust than any sentence.

## Where samples come from

A sample is either a file from `examples/` in the Tinfra repository at `HEAD`, or code you ran yourself. There is no third kind.

- Copy example files verbatim. If you trim one, keep it complete enough to run, and run the trimmed version.
- A test that does `import t from './tinfra.config'` is useless without that file. Show the config on the same page, before or after the test, or in one sentence name the earlier block that is that config. Show other local files it loads too (a migration, a server).
- Examples import `tinfra` by its public name. Never use a relative path into `packages/`.
- An example may start a helper such as `../servers/users.ts`. Show it, or say that the sample runs inside the checkout.

## Run from a clean copy

Never run in the user's checkout: scripts build into it and some delete `.tinfra` directories. Export `HEAD` to a temporary directory:

```sh
copy=$(mktemp -d)
git -C /data/projects/tinfra archive HEAD | tar x -C "$copy"
cd "$copy"
bun install --frozen-lockfile
bun run example:http
```

The `example:` scripts are in the root `package.json`; each one builds the checkout first.

A checkout runs the code at `HEAD`, not what readers install. When a page tells the reader to install from npm, also run it against the published package in an empty directory:

```sh
cd "$(mktemp -d)"
version=$(npm view tinfra version)
npx -y "tinfra@$version" create demo
```

`create demo` writes `tinfra-demo` with a `node:test` project. Replace its files with the sample's and run `npx tinfra test --runner=node:test` there. For a Vitest sample, install a Vitest inside the range that `npm view tinfra peerDependencies` prints, install `@tinfra/cli` at the same version as `tinfra`, and drop the `--runner` flag. Without `@tinfra/cli` in the project, 0.6.1 fails with `Cannot find package 'vitest'`.

A test file run with plain `vitest` fails, because `tinfra test` is what acquires the resources. Show `tinfra test` or the example script, never `vitest`.

## Versions and requirements

Take them from `package.json` at `HEAD` and from the published manifest, not from memory:

| Requirement | Where it is declared |
|---|---|
| Bun version for a checkout | `packageManager` in the root `package.json`, also `.bun-version` |
| Vitest and `@grpc/grpc-js` ranges | `peerDependencies` in `packages/tinfra/package.json` |
| Nestlet and Microsandbox versions | `peerDependencies` in `packages/workspaces/package.json` |
| Node.js | No `package.json` declares `engines`. Use `README.md`, `examples/README.md` and the versions in `.github/workflows/ci.yml` |

For published ranges, run `npm view tinfra peerDependencies` or `npm view @tinfra/workspaces peerDependencies`.

## Docker

Say whether Docker is needed before the first command. Raw clients, `service()`, `external()`, and the `http`, `object`, `node-test`, `bun-test` and `kit` examples don't need it. `docker()` resources (`container()`, `postgres()`, `mysql()`, `redis()` and the like) and `compose()` do, and Compose also needs its plugin. The `containers`, `compose`, `database`, `mysql`, `cache` and `go-checkout` examples need Docker; `go-checkout` also needs Go. The first run downloads images.

## Every sample

- **Run it before you publish it.** Paste output from that run.
- **Complete for its purpose.** Show imports. If the sample depends on a previous step, say so in the sentence before it.
- **Introduce it.** One sentence before the block says what it does or where it goes. Don't repeat the code in prose.
- **Realistic values.** Real image names (`postgres:17`), real ports, real paths. No `foo`, `bar`, `my-thing`. Use `example.com` for domains.
- **Placeholders** are `UPPER_SNAKE`, and the sentence before the block says what to replace each one with. Don't use placeholders where a real working value exists.
- **Minimal.** Leave out options the step doesn't need.
- **No real secrets.** Read credentials from the environment, as in `process.env.DATABASE_URL`.

## Fences on the site

````markdown
```ts title="users.test.ts" {8-9}
```
````

- The language comes first. `ts`, `sh`, `json`, `yaml`, `sql` and `text` are used; `src/components/docs/code-block.tsx` highlights what `highlight.js/lib/common` knows and shows the rest as plain text.
- `title="…"` is the block header: a file name, or `Terminal`, `Output`. Without it, `sh`, `bash`, `shell` and `console` blocks say Terminal and others show the language.
- `{1,3-4}` marks lines. Line numbers count from the first line of the block, so recount after an edit.
- The copy button copies the whole block. In command blocks write no `$` prompt and no output; put output in its own `text` block.
- Several files are consecutive fences, each with its title.

## Output

Run the command, then paste what it printed. `bun run example:http` also prints build output; trim it and keep the lines that show what happened:

```text title="Output"
[start] Starting resources
[success] Ready: api
…
 Test Files  1 passed (1)
      Tests  2 passed (2)
```

- Mark trimmed lines with `…`. Never write or reword an output line.
- Say which parts vary (ports, IDs, timings, temporary paths).
- If the expected result is that nothing is printed, say so.
- When the step is meant to fail, run the failing version and show that output.
