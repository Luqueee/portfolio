---
title: 'Tinfra and Supertest'
description: 'Choose between calling an in-process Node.js app and testing services that run as their own processes.'
group: Compare
order: 320
seoTitle: 'Tinfra vs Supertest | Tinfra'
---

[Supertest](https://github.com/forwardemail/supertest) (7.3.2) makes HTTP assertions against a Node.js `http.Server` or request function, and binds it to a temporary port itself. Tinfra starts what a test needs and leaves the assertions to you. For an app you can import, Supertest is simpler.

In an empty directory:

```sh title="Terminal"
npm init -y
npm pkg set type=module
npm install --save-dev vitest@5 supertest @types/supertest
```

```ts title="supertest.test.ts"
import { createServer } from 'node:http';
import request from 'supertest';
import { test } from 'vitest';

const app = createServer((_, response) => response.end('ok'));

test('answers ok', async () => {
  await request(app).get('/').expect(200, 'ok');
});
```

```sh title="Terminal"
npx vitest run supertest.test.ts
```

| | Supertest | Tinfra |
|---|---|---|
| Target | A Node.js server or handler in the test process, or a URL | A process, container or URL |
| Setup | Import the app | Declare a project |
| Databases and services | Not managed | Managed, with isolation |
| Other languages | Only by URL | Started from a command |
| Assertions | Chained `expect` | Your runner's, plus contract validation |
| Network faults | No | `network()` (preview) |

Use both if you like: Tinfra starts the database and its client arranges state, while Supertest asserts against your imported app. Use Tinfra's [`service`](/docs/tinfra/recipes/existing-rest-api) when the program must run as it does in production, or is not Node.js.
