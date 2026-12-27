---
title: Container options
description: The options of container resources, their outputs and the choice of container engine.
group: Reference
order: 520
---

`container(options)` from `tinfra` describes a container that Tinfra starts for the session and removes afterwards. For the steps, see [Manage resources](/docs/tinfra/guides/resources).

## Options

Give exactly one of `image` or `build`.

| Option | Default | Meaning |
|---|---|---|
| `image` | | Image to run |
| `build` | | `{ context, dockerfile?, target?, args? }`. `dockerfile` defaults to `Dockerfile`, `target` to the last stage. Build time does not count against the readiness timeout |
| `pull` | `missing` | Pull policy for `image`. Not allowed with `build` |
| `port` | | Container port published on `127.0.0.1` at a random host port |
| `hostPort` | random | Fixed host port for `port`. Sessions that run together collide on it |
| `network` | own network | `'host'`, see below |
| `env` | | Environment. Values can be references to other resources |
| `command` | image command | Replaces the image command |
| `ready` | TCP, 30 s | `{ type: 'tcp' }`, `{ type: 'exec', command }` or `{ type: 'http', path, status? }`, each with `timeoutMs?` |
| `afterReady` | | Async function run after readiness and before dependents, for a seed. A failure fails the resource |
| `expose` | | Functions that build extra outputs from `{ host, port }` |
| `binds` | | Host path to container path. Add `:ro` for read-only |
| `volumes` | | Container paths that get an anonymous volume, deleted with the container |
| `capDrop`, `capAdd` | | Capability names without `CAP_`. Drops apply first, so `ALL` plus a few is an allowlist |
| `stopTimeout` | | Seconds between SIGTERM and kill |

A relative host path in `binds` is resolved against the working directory. A host path that does not exist fails before the container is created.

Outputs are `host`, `port`, `address` and one per `expose` key.

Built-in resources such as `postgres()` accept `image`, `pull`, `port`, `hostPort`, `env`, `command` and `ready.timeoutMs`. Their readiness probe cannot be replaced.

## Host networking

`network: 'host'` is for a container that must reach the host's `127.0.0.1` or listen on a fixed host port. Nothing is published: `port` is the port the program listens on, and `hostPort` is rejected. It needs a Linux Docker engine, because on Docker Desktop the host is a virtual machine. Concurrent sessions collide on a fixed port.

```ts title="tinfra.config.ts"
import { container, tinfra, docker } from 'tinfra';

export default tinfra.use(docker()).bind(
  'proxy',
  container({
    image: 'nginx:stable-alpine',
    network: 'host',
    port: 18081,
    env: { PROXY_PORT: '18081' },
    binds: { './proxy.conf': '/etc/nginx/templates/default.conf.template:ro' },
    capDrop: ['ALL'],
    capAdd: ['NET_BIND_SERVICE', 'CHOWN', 'SETGID', 'SETUID'],
    volumes: ['/var/cache/nginx'],
    stopTimeout: 30,
  }),
);
```

The image fills `${PROXY_PORT}` into the template when it starts:

```text title="proxy.conf"
server {
  listen ${PROXY_PORT};
  location / { return 200; }
}
```

## Docker connection

| Call | Talks to Docker through |
|---|---|
| `docker()` | The `docker` command, with your `docker login` credentials. `binary` names another executable |
| `docker({ via: 'api', connection })` | The Engine API. `connection` takes `socketPath`, or `host`, `port` and `protocol`. Without it, `DOCKER_HOST` or the default socket |
| `testcontainers()` | The Testcontainers library, loaded on first use |

The first container that `docker()` starts also starts a reaper (`testcontainers/ryuk`) with the Docker socket mounted. If the process dies, `kill -9` included, the reaper removes the containers. Where the socket cannot be mounted, the first start fails: pass `docker({ reaper: false })`, and then only a clean exit removes containers.
