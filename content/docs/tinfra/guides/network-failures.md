---
title: 'Test retries and lost responses'
description: 'Break one HTTP call at a time with network() and check that a retry does not duplicate work.'
group: Guides
order: 32
seoTitle: 'Test HTTP retries after a lost response in TypeScript | Tinfra'
---

`network()` puts a local address in front of each service your application calls. `survives` runs your scenario, then repeats it with two clients at once, with one call broken at a time and with small changes to the input. Your `check` must hold after each attempt. It needs no project file and no Docker.

> `network()` is a preview: its API may change in a minor version.

## What gets broken

| Attempt | What happens |
|---|---|
| `twice at once` | Two clients run with the same `id` and data |
| `unreachable` | The service never receives the call and the caller gets no response |
| `reply lost` | The service completes the call and the caller gets no response. Not tried for `GET`, `HEAD`, `OPTIONS` |
| `error 503` | The service never receives the call and the caller gets status 503 |

When a client sees a failure after a broken call, it tries once more with the same `id`.

## Catch a duplicate write

This pair of files needs only Node.js 24. Billing is a function that stands in for a service. The first test passes a key; the second omits it and `survives` rejects with `Fragile`, whose message lists the broken attempts.

```ts title="shop.ts"
export function createBilling() {
  const invoices: string[] = [];
  const keys = new Set<string>();
  // Stands in for Billing: it writes once per idempotency key.
  const handle = async (request: Request) => {
    const order = await request.text();
    const key = request.headers.get('idempotency-key');
    if (key === null || !keys.has(key)) invoices.push(order);
    if (key !== null) keys.add(key);
    return Response.json({}, { status: 201 });
  };
  const invoicesFor = (order: string) => invoices.filter((entry) => entry === order).length;
  return { handle, invoicesFor };
}

export function createCheckout(billingUrl: string, { sendKey }: { sendKey: boolean }) {
  return async (order: string): Promise<Response> => {
    try {
      const reply = await fetch(`${billingUrl}/invoices`, {
        method: 'POST',
        body: order,
        headers: sendKey ? { 'idempotency-key': order } : {},
      });
      return new Response(null, { status: reply.ok ? 201 : 502 });
    } catch {
      return new Response(null, { status: 502 });
    }
  };
}
```

```ts title="network.test.ts"
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Fragile, network } from 'tinfra';
import { createBilling, createCheckout } from './shop.ts';

async function scenario(sendKey: boolean) {
  const billing = createBilling();
  await using net = await network({ services: { billing: billing.handle } });
  const checkout = createCheckout(net.url.billing, { sendKey });
  return await net.survives({
    run: (id) => checkout(id),
    check: (id) => assert.equal(billing.invoicesFor(id), 1),
    patience: 100,
  });
}

test('with a key, billing writes one invoice', { timeout: 60_000 }, async () => {
  await scenario(true);
});

test('without a key, a lost reply writes two invoices', { timeout: 60_000 }, async () => {
  await assert.rejects(scenario(false), (error) => {
    assert.ok(error instanceof Fragile);
    assert.match(error.message, /billing did POST \/invoices, but its reply was lost/);
    console.log(error.message);
    return true;
  });
});
```

```sh title="Terminal"
npm init -y
npm pkg set type=module
npm install --save-dev tinfra
node --test network.test.ts
```

Both tests pass. The printed report of the second one includes these lines, among a table, timings and the message of each failed `check`:

```text title="Output (excerpt)"
✗ scenario: billing did POST /invoices, but its reply was lost
    The client saw 502, tried again and got 201
```

## Point it at a running service

Pass an address instead of a function: `network({ services: { billing: 'http://localhost:4001' } })`, then give `net.url.billing` to your application. Addresses must be on this machine. For an application that already has its addresses, fix them with `ports: { billing: 4101 }`.

## Describe the scenario

| Field | Meaning |
|---|---|
| `run(id, data)` | What the client does. It fails when it throws or returns a `Response` that is not `ok` |
| `check(id, data)` | What must be true in the end. It fails when it throws or returns `false` |
| `example`, `variants` | Input data. With `example`, up to `changes` variations are tried, 100 by default |
| `given(id, data)` | Creates what must exist first; nothing is broken there |
| `patience` | Milliseconds the application may take to recover, 5000 by default |
| `seed` | Repeats the small changes of an earlier report |
| `signal` | Stops the attempts, for example on a test timeout |

Raise the runner's timeout: the default of 5 seconds in most runners is too short for a full run.

## Limits

Only HTTP/1.1 calls with complete bodies are broken: no streaming, WebSocket, gRPC or database connections. One call is broken per attempt. A scenario that fails with nothing broken, or an application that never calls `url`, rejects with `scenario_failed`. Attempts leave their data behind. A passing run does not prove there are no defects.

The [Go checkout example](/docs/tinfra/recipes/retry-after-lost-response) tests a lost reply with its own proxy and does not use `network()`. Signatures: [network source](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/packages/tinfra/src/protocols/network).
