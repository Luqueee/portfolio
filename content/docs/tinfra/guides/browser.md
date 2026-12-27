---
title: Test a site in a browser
description: Declare a page's elements once and assert on a running site through a typed browser client backed by Playwright or Puppeteer.
group: Guides
order: 50
---

Use `webClient` when a test has to click and type. You declare the pages and their elements in a web contract, and the test refers to them by name. The steps follow the [Next.js SSR example](https://github.com/Luqueee/tinfra/tree/main/examples/next-ssr).

## Before you start

- An application that starts with a command and listens on a known port. The example uses Next.js on port 3100.
- A project with `"type": "module"` in `package.json`.

```sh title="Terminal"
npm install -D tinfra@0.6.1 @tinfra/cli@0.6.1 vitest@5
```

On first Chromium use, the driver reuses a compatible local or cached browser, or downloads the revision it is pinned to. The download needs network access. Missing operating-system libraries are not installed. Puppeteer uses Chromium, and `PUPPETEER_EXECUTABLE_PATH` selects its executable. Firefox and WebKit need an explicit Playwright installation.

## Declare the page

Each element has an ID for your test and a locator: role and name, label, test ID or text, in that order of preference. There is no CSS or positional locator.

```json title="web-contract.json"
{
  "version": 1,
  "protocol": "web",
  "pages": [
    {
      "id": "home",
      "path": "/",
      "provenance": { "kind": "declared", "source": "web-contract.json" },
      "elements": [
        {
          "id": "name",
          "provenance": { "kind": "declared", "source": "web-contract.json" },
          "locator": { "by": "label", "label": "Your name" }
        },
        {
          "id": "greet",
          "provenance": { "kind": "declared", "source": "web-contract.json" },
          "locator": { "by": "role", "role": "button", "name": "Greet" }
        },
        {
          "id": "greeting",
          "provenance": { "kind": "declared", "source": "web-contract.json" },
          "locator": { "by": "testId", "id": "greeting" }
        }
      ]
    }
  ]
}
```

## Bind the client

`clientScope: 'test'` gives each test its own browser client, while the service runs for the whole session.

```ts title="tinfra.config.ts"
import { tinfra, service, playwright, webClient } from 'tinfra';

export default tinfra.bind(
  'site',
  service({
    command: ['npm', 'run', 'dev'],
    port: 3100,
    ready: { type: 'http', path: '/', timeoutMs: 60_000 },
  }),
  {
    source: { kind: 'web', path: 'web-contract.json' },
    clientScope: 'test',
    client: webClient({ driver: playwright(), model: 'site', root: new URL('.', import.meta.url) }),
  },
);
```

## Generate the model

```sh title="Terminal"
npx tinfra generate site
```

```text title="Output"
[success] Generated .tinfra/site/registry.d.ts, .tinfra/site/tinfra-manifest.json, .tinfra/site/web.json, .tinfra/site/web.ts
```

Generation does not start the application. Don't edit these files. `npx tinfra generate site --check` reports whether they match the contract.

## Write the test

```ts title="home.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

t.test(vitest)('greets after hydration', { needs: ['site'] }, async ({ site }) => {
  const home = await site.client.open('home');
  expect(await home.text('greeting')).toBe('Hello, stranger!');
  await home.fill('name', 'Ada');
  await home.click('greet');
  expect(await home.text('greeting')).toBe('Hello, Ada!');
});
```

```sh title="Terminal"
npx tinfra test home.test.ts
```

```text title="Output"
[start] Starting resources
[success] Ready: site
…
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

With Playwright, `fill` waits for an input to become enabled, so a field that is disabled until hydration needs no extra wait. Each `open` returns an isolated page. For server rendering, also `fetch(site.url)` and assert on the HTML: a hydrated page does not show what the server sent.

## Static routes and observed pages

Tinfra can also collect pages and elements from route files or from the running application. See [Discover pages from an application](/docs/tinfra/guides/web-discovery).
