---
title: Run a web server
description: Start an HTTP service in a guest and reach it from your computer.
group: Guides
order: 5
---

Start Python's built-in HTTP server in a machine from a Node script, and open it from your computer through a forwarded port.

## Before you start

- Node 24 or later, for `await using`
- Linux x86-64 with read and write access to `/dev/kvm`. On an Apple Silicon Mac or Windows x86-64, [install a host](/docs/nestlet/installation) (0.7.3 or later on a Mac), set `NESTLET_SOCKET` to its socket or pipe and use an SDK newer than 0.8.2

## Write the script

In a new directory, install the SDK from npm.

```sh title="Terminal 1"
npm install nestlet
```

npm 11 may warn that `protobufjs` has an install script it didn't run. You can ignore it: the SDK doesn't need that script.

Save this as `server.mts`. Node 24 runs `.mts` files directly, without a build step or a `package.json` setting.

```ts title="server.mts"
import { Machine, Network } from 'nestlet';
import { createInterface } from 'node:readline/promises';

await using machine = await Machine.start(
  { image: 'python:3.13-alpine' },
  { network: Network.nat(), forward: 8080 },
);
await machine.spawn(['python3', '-m', 'http.server', '8080', '--bind', '0.0.0.0']);
console.log(`Serving on http://127.0.0.1:${machine.forward!.port}/`);

const input = createInterface({ input: process.stdin, output: process.stdout });
try {
  await input.question('Press Enter to stop. ');
} finally {
  input.close();
}
```

`Machine.start` boots a `python:3.13-alpine` machine with NAT and asks for guest port 8080 to be forwarded to a free port on `127.0.0.1`. `machine.forward` holds that port; it is only set when you ask for a forward, hence the `!`. `spawn` starts the server and returns without waiting for it to exit. The prompt keeps the script, and so the machine, alive until you press Enter.

> Its own runtime: SDK 0.7 runs the machine from your script's own process, with the engine that npm installs next to it. You don't need the `nestlet` CLI, and the machine doesn't appear in `nestlet ps`. To use a host you installed instead, set `NESTLET_SOCKET` to the path of its socket.

> `unsupported-capability`? `Machine start failed: unsupported-capability` means the host in `NESTLET_SOCKET` can't provide NAT: install `passt` there, or remove `"nat": false` from its `host.json`.

## Start the server

Run the script and leave this terminal open. The first run pulls the image.

```console title="Terminal 1"
$ node server.mts
Serving on http://127.0.0.1:37015/
Press Enter to stop.
```

The port after `127.0.0.1:` changes on every run.

## Open it from your computer

In a second terminal, request the address the script printed, with your port in place of `PORT`. Python takes a few seconds to start listening, so let curl retry.

```console title="Terminal 2"
$ curl -sS --retry 10 --retry-all-errors http://127.0.0.1:PORT/
curl: (56) Recv failure: Connection reset by peer
curl: (56) Recv failure: Connection reset by peer
<!DOCTYPE HTML>
<html lang="en">
…
```

The resets come before the server is listening: the port is forwarded as soon as the machine starts. Once Python is up, curl prints its directory listing.

If the resets never stop, check that the server binds to `0.0.0.0`. A server that listens only on the guest's `127.0.0.1` can't be reached through the forward.

> Network access: the forwarded port listens on `127.0.0.1` only. The machine can open outbound connections, including to your local network, but can't reach services that listen only on your computer's `127.0.0.1`.

## Stop the server

Press Enter in the first terminal. When the script ends, `await using` destroys the machine, and the SDK stops its runtime and closes the port. Ctrl-C cleans up the same way.
