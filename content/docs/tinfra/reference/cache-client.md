---
title: Cache client
description: The methods of the client that Tinfra gives a test for a Redis, Valkey or Dragonfly binding with store enabled.
group: Reference
order: 510
---

A binding declared with `store: true` has a `client` of type `KeyValueClient`. For setup, see [Test a Redis-compatible cache](/docs/tinfra/guides/cache).

## Keys

Keys are non-empty strings and values are strings. Patterns take `*` and `?`.

| Method | Returns |
|---|---|
| `get(key)` | The value, or `undefined` |
| `set(key, value, { ttlSeconds? })` | Nothing. Replaces the value and its lifetime. `ttlSeconds` is a whole number of at least 1 |
| `delete(key)` | `true` when the key existed |
| `exists(key)` | Whether the key exists |
| `count(pattern?)` | Number of matching keys |
| `keys(pattern?, { limit?, partial? })` | Matching keys in the server's order |
| `ttl(key)` | Seconds left, `null` for a key that never expires, `undefined` for a missing key |

`keys` fails with an error coded `keys_truncated` when more than `limit` keys (default 1000) match. With `partial: true` it returns the first `limit` keys.

## Logical databases

```ts
await using other = await cache.client.database(2);
```

`database(n)` returns a client for database `n` of the same server (Redis `SELECT`). Calls with the same `n` share one connection, which closes when the last of those clients is disposed, or with the client that made them. It rejects an invalid number and a server without numbered databases.

## Publish and subscribe

| Method | Returns |
|---|---|
| `publish(channel, message)` | Number of subscribers that received it. A message nobody listens to is not kept |
| `channels(pattern?)` | Subscribed channels that match. Pattern subscriptions are not listed |
| `subscribe(channels)` | Messages to read once with `for await`. Accepts names and patterns (`*`, `?`, `[...]`) |

`subscribe` resolves once the server confirms, so a message published next is delivered. Delivery is at most once. A reader that falls 10 000 messages behind gets an error. `await using` ends the subscription.
