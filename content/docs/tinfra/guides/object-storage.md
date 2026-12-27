---
title: Test object storage
description: Start an S3-compatible store for a test run and write and read an object with the AWS SDK.
group: Guides
order: 44
---

Tinfra has no object-storage resource and no bucket client, but `container()` runs any image and the test uses the store's own SDK. Here the store is [S3Mock](https://github.com/adobe/S3Mock).

## Before you start

- Docker running.
- A project with `"type": "module"` in `package.json`.
- These packages:

```sh title="Terminal"
npm install -D tinfra @tinfra/cli vitest@5 @aws-sdk/client-s3
```

## Declare the store

`container()` starts S3Mock on a free port and waits until it answers. `value` builds one S3 client per worker and destroys it afterwards.

```ts title="tinfra.config.ts"
import { S3Client } from '@aws-sdk/client-s3';
import { container, docker, tinfra } from 'tinfra';

export default tinfra
  .testing({ inferNeeds: true })
  .use(docker())
  .bind(
    'objects',
    container({
      image: 'adobe/s3mock',
      port: 9090,
      ready: { type: 'http', path: '/' },
      expose: { url: ({ host, port }) => `http://${host}:${port}` },
    }),
  )
  .value(
    's3',
    ({ objects }) =>
      new S3Client({
        endpoint: objects.url,
        region: 'us-east-1',
        forcePathStyle: true,
        // S3Mock accepts any pair. These are not real credentials.
        credentials: { accessKeyId: 'test', secretAccessKey: 'test' },
      }),
    { scope: 'session', needs: ['objects'], dispose: (client) => client.destroy() },
  );
```

## Write the test

The container and its objects are removed when the run ends, so the test has nothing to delete. A random bucket name keeps tests apart while they share the store.

```ts title="objects.test.ts"
import { randomUUID } from 'node:crypto';
import { CreateBucketCommand, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('stores an object', async ({ s3 }) => {
  const Bucket = `tinfra-${randomUUID()}`;
  const Key = 'hello.txt';
  await s3.send(new CreateBucketCommand({ Bucket }));
  await s3.send(new PutObjectCommand({ Bucket, Key, Body: 'hello' }));
  const object = await s3.send(new GetObjectCommand({ Bucket, Key }));
  expect(await object.Body?.transformToString()).toBe('hello');
});
```

```sh title="Terminal"
npx tinfra test
```

```text title="Output"
[start] Starting resources
[success] Ready: objects
…
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

Bucket naming rules and path-style support differ between providers, so S3Mock does not prove your provider accepts the same calls.

## Use a store that already runs

To test against a real provider or a shared test store, borrow it with `external` instead of starting a container. Keep the check: with an empty endpoint, the AWS SDK sends the requests to AWS.

```ts title="tinfra.config.ts"
import { external, tinfra } from 'tinfra';

const url = process.env.S3_ENDPOINT;
if (!url) throw new Error('Set S3_ENDPOINT to a test object store');

export default tinfra.testing({ inferNeeds: true }).bind('objects', external({ url }));
```

Create the client from `objects.url` and leave `credentials` out, so the SDK reads them from the environment. Tinfra neither checks, isolates nor cleans a borrowed store: the test must delete the objects and buckets it creates, and a store that is down fails inside the test. Never point a test that deletes data at production.
