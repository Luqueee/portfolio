---
title: Call a gRPC method
description: Call a method of a running gRPC service from TypeScript with its protobuf descriptor and inspect the status when it fails.
group: Guides
order: 60
---

`grpc.client` calls a gRPC service without changes to the server. It is built on grpc-js and is separate from the HTTP contract client.

## Before you start

- A running gRPC service and its `.proto` file. The steps use this one, listening on `127.0.0.1:50051`:

```proto title="proto/example.proto"
syntax = "proto3";

package example.v1;

service ExampleService {
  rpc Get(GetRequest) returns (Item);
}

message GetRequest {
  string id = 1;
}

message Item {
  string id = 1;
  string name = 2;
}
```

- These packages, and `"type": "module"` in `package.json`:

```sh title="Terminal"
npm install -D tinfra@0.6.1 @grpc/grpc-js@1.14.3 @bufbuild/protobuf@2 @bufbuild/buf @bufbuild/protoc-gen-es@2
```

## Generate the descriptor

```yaml title="buf.gen.yaml"
version: v2
plugins:
  - local: protoc-gen-es
    out: gen
```

```sh title="Terminal"
npx buf generate proto
```

The command prints nothing and writes `gen/example_pb.js` with its types.

## Call the method

```js title="get.js"
import { grpc } from 'tinfra';
import { ExampleService } from './gen/example_pb.js';

await using client = grpc.client({
  baseUrl: 'http://127.0.0.1:50051',
  security: { kind: 'insecure' },
});

const method = client.bind(ExampleService.method.get);
const response = await method.call({ id: '123' }, { timeoutMs: 5000 });
console.log(response);
```

```sh title="Terminal"
node get.js
```

A service that knows item `123` answers with it:

```text title="Output"
{ '$typeName': 'example.v1.Item', id: '123', name: 'Ana' }
```

`call` resolves to the decoded response and throws `UnaryCallError` when the call fails. `await using` disposes the client; without it, call `await client[Symbol.asyncDispose]()`.

## Inspect a failure

`result` returns status, headers and trailers also when the call fails. Add this to `get.js`:

```js title="get.js"
const result = await method.result(
  { id: 'missing' },
  {
    timeoutMs: 5000,
    signal: AbortSignal.timeout(6000),
    metadata: { authorization: ['Bearer example'], 'request-bin': [new Uint8Array([0, 255])] },
  },
);
console.log(result.status, result.headers, result.trailers);
if ('error' in result) console.error(result.error, result.decodeError);
else console.log(result.data);
```

For a service that answers `NOT_FOUND`, the output starts:

```text title="Output"
{ code: 5, message: 'no such item' } {} {
  'content-type': [ 'application/grpc+proto' ],
…
Error: 5 NOT_FOUND: no such item
```

Metadata maps a key to an array of strings or bytes. A failed result can still hold decoded data, and `decodeError` reports a decoding failure on its own.

## Choose the transport

| Connection | Options |
|---|---|
| Plain text, trusted endpoint only | `baseUrl: 'http://…'`, `security: { kind: 'insecure' }` |
| TLS | `baseUrl: 'https://…'`, `security: { kind: 'tls', ca?, cert?, key? }` |
| Unix socket, local POSIX service | `socketPath: '/run/user/1000/service.sock'` instead of `baseUrl`, `security: { kind: 'insecure' }` |

A client `cert` and `key` go together. Credentials in the URL are rejected. A `socketPath` must be absolute, has no TLS and no TCP fallback, and does not work on Windows. File permissions control who can connect.

If the connection fails, check that the URL scheme matches the security kind, the certificate and key pair, that the service is up and the socket permissions.

## Streaming and generated clients

Client, server and bidirectional streaming methods bind the same way and use `open` instead of `call`. See [ADR 0019](https://github.com/Luqueee/tinfra/blob/main/docs/decisions/0019-grpc-streaming-clients.md). Deadlines, cancellation, metadata and disposal work the same.

To generate clients, `importDescriptorSet` turns a compiled descriptor set into an RPC contract and `generateClients` writes the client files. The set must include the files and method definitions of the selected methods. Generated clients have `call` for unary methods and `open` for streaming ones. See [Generate typed clients](/docs/tinfra/guides/generation).

Tinfra has no Kafka, MQTT or WebSocket client, and a Redis resource URL is not a generated protocol client. Use the protocol's own library; Tinfra can still [start and stop the server](/docs/tinfra/guides/resources).
