---
title: Test object storage
description: Point a test at an S3-compatible endpoint you run and write, read and delete an object with the AWS SDK.
group: Guides
order: 44
---

Tinfra has no object-storage resource and no bucket client. `external()` hands your test the URL of a store that already runs, and the test uses that store's SDK.

## Before you start

- A project with `"type": "module"` in `package.json`.
- These packages:

```sh title="Terminal"
npm install -D tinfra@0.6.1 @tinfra/cli@0.6.1 vitest@5 @aws-sdk/client-s3
```

## Start a test store

Any S3-compatible test endpoint works. To get one with Docker, start S3Mock:

```sh title="Terminal"
docker run -d --rm --name s3 -p 127.0.0.1:9090:9090 adobe/s3mock
```

S3Mock takes a few seconds to accept connections.

## Declare the endpoint

```ts title="tinfra.config.ts"
import { external, tinfra } from 'tinfra';

const url = process.env.S3_ENDPOINT;
if (!url) throw new Error('Set S3_ENDPOINT to a test object store');

export default tinfra.bind('objects', external({ url }));
```

Keep the check: with an empty endpoint, the AWS SDK sends the requests to AWS.

## Write the test

The test creates its own bucket and removes it, because Tinfra neither isolates nor deletes anything in a borrowed store.

```ts title="objects.test.ts"
import { randomUUID } from 'node:crypto';
import {
  S3Client,
  CreateBucketCommand,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteBucketCommand,
} from '@aws-sdk/client-s3';
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

const test = t.test(vitest);

test('stores an object', { needs: ['objects'] }, async ({ objects }) => {
  const client = new S3Client({ endpoint: objects.url, region: 'us-east-1', forcePathStyle: true });
  const Bucket = `tinfra-${randomUUID()}`;
  const Key = 'hello.txt';
  await client.send(new CreateBucketCommand({ Bucket }));
  try {
    await client.send(new PutObjectCommand({ Bucket, Key, Body: 'hello' }));
    const object = await client.send(new GetObjectCommand({ Bucket, Key }));
    expect(await object.Body?.transformToString()).toBe('hello');
  } finally {
    try {
      await client.send(new DeleteObjectCommand({ Bucket, Key }));
      await client.send(new DeleteBucketCommand({ Bucket }));
    } finally {
      client.destroy();
    }
  }
});
```

The AWS SDK reads credentials from the environment. S3Mock accepts any pair:

```sh title="Terminal"
S3_ENDPOINT=http://127.0.0.1:9090 AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test npx tinfra test
```

```text title="Output"
[start] Starting resources
[success] Ready: objects
…
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

`Ready: objects` does not mean the store answered: Tinfra does not check a borrowed endpoint. A store that is down fails inside the test with `connect ECONNREFUSED`. Bucket naming rules and path-style support differ between providers. If cleanup fails, read the provider's logs and remove the leftover bucket. Never point a test that deletes data at production.

## Clean up

```sh title="Terminal"
docker stop s3
```

To have Tinfra start and remove the store itself, put it in a Compose file and [use the stack](/docs/tinfra/guides/resources#use-a-compose-file). `down -v` also deletes its volumes. The [borrowed resources example](https://github.com/Luqueee/tinfra/tree/main/examples/object) shows `external` without object storage.
