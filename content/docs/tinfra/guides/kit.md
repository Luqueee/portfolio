---
title: Automate project setup
description: Use @tinfra/kit to inspect a project, review startup evidence and prepare a runnable Tinfra configuration.
group: Guides
order: 11
---

Use `@tinfra/kit` to prepare a Tinfra configuration for an existing project without guessing how it starts. Inspection collects evidence; you choose what to run and remain responsible for reviewing it. Inspection does not trust project scripts or grant permission to execute them.

## Try the greeter

From the checkout root, work on a disposable copy because this script writes a configuration and starts Node. Expect the final line to name `greeter` as ready.

```sh
bun run build
sample=$(mktemp -d)
cp -R examples/kit/sample/. "$sample/"
bun examples/kit/setup.ts "$sample"
```

```ts title="setup.ts"
// The script an assistant writes once to set a project up: read the facts, decide, write the
// configuration, check that it starts. Run it with `bun examples/kit/setup.ts <project>`.
import { join, resolve } from 'node:path';
import { inspect, plan, probe, validate, write } from '@tinfra/kit';

const dir = resolve(process.argv[2] ?? 'examples/kit/sample');

// 1. Facts: what the project looks like. Nothing is chosen here, and no project code runs.
const facts = await inspect(dir);
console.log(`${facts.classification.kind}: ${facts.classification.evidence.join('; ')}`);
console.log('starts:', facts.starts.map((start) => start.via).join(', '));
console.log('required:', facts.requiredEnv.join(', ') || '(none)');

// 2. Judgment, which is the assistant's: `npm start` is the real entry point, `PORT` is the
// server's port, and `GREETING` is plain configuration (a credential would use `secret(...)`).
const manifest = plan().service('greeter', {
  command: ['node', 'server.js'],
  env: { PORT: '{port}', GREETING: 'hello' },
  ready: { type: 'http', path: '/', timeoutMs: 10_000 },
});

// 3. Validate, then write: an existing configuration is extended, never regenerated.
const problems = validate(manifest);
if (problems.length > 0) {
  for (const problem of problems)
    console.error(`${problem.code}: ${problem.message} (${problem.hint})`);
  process.exit(1);
}
const written = await write(manifest, join(dir, 'tinfra.config.ts'));
console.log(`${written.status}: ${written.file}`);

// 4. Probe: start it for real. It runs project code, so the commands are allowed by name.
const result = await probe(manifest, { root: dir, allow: ['node'], deadlineMs: 30_000 });
if (!result.ok) {
  for (const problem of result.problems)
    console.error(
      `${problem.name} ${problem.code}: ${problem.message}\n  ${problem.hint}\n${problem.logTail ?? ''}`,
    );
  process.exit(1);
}
console.log(`ready: ${result.ready.join(', ')}`);
```

The script prints the classification and candidate starts, writes `tinfra.config.ts` in the copy, then probes the greeter. A validation problem stops it before writing; a failed probe prints a hint and any available log tail instead of reporting readiness.

## Review before writing

- `inspect` reads files without running project code. Compare classification evidence, candidate starts, port settings and required variable names against the project's README. The presence of a lockfile is not permission to install or run anything.
- `plan` describes how to start the chosen service. Use `{port}` for a dynamically assigned port. For fixed ports, check the working directory and port availability; don't combine a fixed port with a `{port}` substitution.
- `validate` reports problems with hints. Fix those before `write`, then review the resulting file. Keep credentials outside the manifest and configuration source.
- `probe` actually runs the allowed commands. Allow only commands you have reviewed, set a deadline and use a trusted disposable environment. If readiness fails, compare the command, working directory, environment and health path with the application. Inspect logs locally; they may contain sensitive application data.

## Compare a frontend start plan

For a supported fixed-port plan, use `serviceFromStartPlan(start, projectRoot)` to construct a service spec. Review `compareStartPlan(start, spec, projectRoot)` for differences and fields it cannot verify. It does not evaluate existing configuration or prove the service will start. A manager conflict, an ambiguous port or an escaping working directory requires an explicit decision before probing.

Signatures are in the [Kit API report](https://github.com/Luqueee/tinfra/blob/main/packages/kit/etc/index.api.md). For pages, see [web discovery](/docs/tinfra/guides/browser#static-routes-and-observed-pages).
