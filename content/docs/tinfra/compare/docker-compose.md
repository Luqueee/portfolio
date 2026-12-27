---
title: 'Tinfra and Docker Compose'
description: 'Decide whether to keep your Compose file, run it from tests or declare resources in TypeScript.'
group: Compare
order: 310
seoTitle: 'Tinfra vs Docker Compose for integration tests | Tinfra'
---

[Docker Compose](https://docs.docker.com/compose/) describes and runs a multi-container application. It does not know about tests. Tinfra [runs a Compose file from tests](/docs/tinfra/guides/compose) and can also declare resources in TypeScript, so the two combine. This comparison uses the [Compose 5.8.1 CLI](https://github.com/docker/compose/releases/tag/v5.8.1) with Docker running.

| | Docker Compose | Tinfra |
|---|---|---|
| Describes | Containers, networks, volumes | Containers, host processes, external systems, values |
| Waits for readiness | With `depends_on` and [`condition: service_healthy`](https://docs.docker.com/compose/how-tos/startup-order/); otherwise only that the container runs | Readiness check per resource |
| Ports | As written in the file | Random host ports per test session |
| Per-test state | You script it | `isolate`, `fresh` |
| Test runner | None | Adapters |
| Typed clients, network faults | No | Contracts; `network()` (preview) |
| Features supported | All of Compose | A [subset of keys](/docs/tinfra/guides/compose#supported-keys) when run through Tinfra |

```sh title="Terminal"
# Use a disposable project: down -v deletes its named and anonymous volumes.
export COMPOSE_PROJECT_NAME="integration-$$"
trap 'docker compose down -v' EXIT
docker compose up --wait && npm test
```

That script is enough when one stack serves a whole run, tests clean their own data and fixed ports are free. It also works for any language and is what many teams already know.

Choose Tinfra when tests in one run need separate databases, the program under test starts from source next to the containers, or you want cleanup tied to the test run. Keep Compose alone when you need `build`, `profiles`, mounts, `secrets` or other keys outside the subset.
