---
title: 'Test payment idempotency after a lost response'
description: 'Reproduce a billing reply that is lost after commit and verify that the retry leaves exactly one invoice and one order.'
group: Recipes
order: 210
seoTitle: 'Testing HTTP retries and idempotency with TypeScript | Tinfra'
---

Send an idempotency key with every write, make the receiving service enforce it in the database, and test by losing the first reply after the commit. The assertions must read the stored rows: exactly one invoice and one order. No real payment provider is involved.

A timeout does not say whether Billing did the work. If the client retries and Billing inserts again, the customer has two invoices.

## The flow

```text title="Flow"
test  ->  Checkout  ->  drop-reply proxy  ->  Billing  ->  PostgreSQL
  1. Checkout posts the order's invoice through the proxy.
  2. Billing commits the invoice and replies 201.
  3. The proxy drops that reply once. Checkout answers 502.
  4. The test retries with the same key.
  5. Billing returns the same invoice; Checkout stores the order.
```

The same steps in words: the first request fails with 502 although one invoice exists and no order does. The retry returns 201 with the same invoice ID, and then one invoice and one order exist.

## Run it

The example runs from a checkout with Bun 1.5.0, Node.js 24, Go 1.25 or newer and a Docker daemon. A clone follows `main`, which can differ from the version published on npm:

```sh title="Terminal"
git clone https://github.com/Luqueee/tinfra.git
cd tinfra
bun install --frozen-lockfile
bun run example:go-checkout
```

It runs the normal checkout, typed fixtures, the lost reply ([`retry.test.ts`](https://github.com/Luqueee/tinfra/blob/v{{tinfraVersion}}/examples/go-checkout/retry.test.ts)) and a Go test.

[tinfra-demo:lost-retry]

## Wrong and right

This excerpt is not in the repository. With no unique constraint and a plain insert, every retry writes a new invoice:

```sql title="Incorrect (illustration)"
INSERT INTO invoices (idempotency_key, total_cents) VALUES ($1, $2) RETURNING id;
```

The example declares `idempotency_key` as `UNIQUE` and reuses the row only when the total matches:

```sql title="Billing query in examples/go-checkout/go/main.go"
INSERT INTO invoices (idempotency_key, total_cents)
VALUES ($1, $2) ON CONFLICT (idempotency_key) DO UPDATE
SET idempotency_key = EXCLUDED.idempotency_key
WHERE invoices.total_cents = EXCLUDED.total_cents RETURNING id;
```

A reused key with a different total returns no row, and the service answers 409.

## What the test asserts

After the failure: one invoice, no order. After the retry and a further repeat: the same invoice ID, the same order, one of each. A changed total returns 409.

To see it fail, delete the `ON CONFLICT` clause (keep `RETURNING id`) in `go/main.go` and run again: the retry cannot insert the duplicate key, and the test fails on the expected 201.

## Limits

The proxy in this example is its own Go program that drops one reply. [`network()`](/docs/tinfra/guides/network-failures) does this and other faults without that code, but it is a preview. A real payment provider needs its own idempotency support; test against its sandbox too.
