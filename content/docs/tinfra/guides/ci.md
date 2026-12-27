---
title: 'Run integration tests in GitHub Actions'
description: 'Run tinfra test on a GitHub-hosted runner, check generated files and keep the logs of a failed run.'
group: Guides
order: 95
seoTitle: 'Run integration tests in GitHub Actions | Tinfra'
---

A GitHub-hosted `ubuntu-latest` runner has Docker, so container resources need no extra service block. Tinfra starts and removes them itself.

## Before you start

- `tinfra`, `@tinfra/cli` and `vitest` in `devDependencies`, with a committed `package-lock.json`.
- The tests pass locally with `npx tinfra test`.

## Add the workflow

```yaml title=".github/workflows/integration.yml"
name: integration
on: [push, pull_request]
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npx tinfra test
```

If a service is written in Go, add `actions/setup-go` before `npm ci`.

## Check generated files

If you commit contracts, database schemas or Compose types, add a step per generator you use, before the tests:

```yaml title=".github/workflows/integration.yml (steps)"
      - run: npx tinfra generate --check
      - run: npx tinfra introspect db --check
```

`test` also stops before it starts resources when local generated files are out of date.

## Secrets in logs

The example deliberately keeps service logs out of artifacts. To diagnose a failure with disposable credentials, use `npx tinfra test --logs test-logs --redact DATABASE_URL`. Redaction finds literal values of at least 8 characters in the files, not encoded values or console output. Review the files before sharing and restrict access and retention if you upload them.

When a test fails with `keep: 'on-failure'`, a run without a terminal does not wait. See [reproduce a CI failure](/docs/tinfra/guides/troubleshooting#reproduce-a-ci-failure).
