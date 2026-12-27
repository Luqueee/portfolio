---
title: Test a site in a browser
description: Generate a typed page model from a running site and assert on it through a browser client backed by Playwright or Puppeteer.
group: Guides
order: 50
---

Use `webClient` when a test has to click and type. Tinfra opens your running site once, with your consent, records its pages and elements, and generates a typed client from what it found. You write no selectors.

## Before you start

You need Node.js 24 and an interactive terminal for the consent prompt. In an empty directory:

```sh title="Terminal"
npm init -y
npm pkg set type=module
npm install -D tinfra @tinfra/cli vitest@5
```

On first Chromium use, the driver reuses a compatible local or cached browser, or downloads the revision it is pinned to. The download needs network access. Missing operating-system libraries are not installed. Puppeteer uses Chromium, and `PUPPETEER_EXECUTABLE_PATH` selects its executable. Firefox and WebKit need an explicit Playwright installation.

## Start from a page

Any server that listens on a fixed port works. This one serves a labelled input, a button and a paragraph with a test ID:

```ts title="server.ts"
import { createServer } from 'node:http';

const page = `<!doctype html>
<html lang="en">
  <head><title>Greeter</title></head>
  <body>
    <label for="name">Your name</label>
    <input id="name">
    <button type="button">Greet</button>
    <p data-testid="greeting">Hello, stranger!</p>
    <script>
      document.querySelector('button').onclick = () => {
        const name = document.querySelector('input').value;
        document.querySelector('p').textContent = 'Hello, ' + name + '!';
      };
    </script>
  </body>
</html>`;

createServer((_req, res) => {
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.end(page);
}).listen(3100, '127.0.0.1');
```

## Bind the client

`source` names a browser driver instead of a contract file. Observation needs a `service` with an explicit command, `cwd`, fixed port and HTTP readiness check. `clientScope: 'test'` gives each test its own browser client.

```ts title="tinfra.config.ts"
import { fileURLToPath } from 'node:url';
import { playwright, service, tinfra, webClient } from 'tinfra';

const root = new URL('.', import.meta.url);

export default tinfra.testing({ inferNeeds: true }).bind(
  'site',
  service({
    command: ['node', 'server.ts'],
    cwd: fileURLToPath(root),
    port: 3100,
    ready: { type: 'http', path: '/', timeoutMs: 60_000 },
  }),
  {
    source: { kind: 'web', driver: 'playwright' },
    clientScope: 'test',
    client: webClient({ driver: playwright(), model: 'site', root }),
  },
);
```

## Write the test

The test refers to elements by the IDs the observation generates:

IDs come from what the browser saw, and `.tinfra/site/web.json` lists them after the first run. For this page:

| Element | ID |
|---|---|
| The page at `/` | `page-root` |
| Input labelled "Your name" | `element-textbox-your-name` |
| "Greet" button | `element-button-greet` |
| `data-testid="greeting"` | `element-testid-greeting-18f6b0200b6f` |

```ts title="home.test.ts"
import { expect } from 'vitest';
import { vitest } from 'tinfra/vitest';
import t from './tinfra.config';

t.test(vitest)('greets by name', async ({ site }) => {
  const home = await site.client.open('page-root');
  const greeting = 'element-testid-greeting-18f6b0200b6f';
  expect(await home.text(greeting)).toBe('Hello, stranger!');
  await home.fill('element-textbox-your-name', 'Ada');
  await home.click('element-button-greet');
  expect(await home.text(greeting)).toBe('Hello, Ada!');
});
```

## Observe and run

```sh title="Terminal"
npx tinfra test --generate home.test.ts
```

Tinfra shows the command it will start and the target URL, and waits for you to type `yes`. It starts the service and a separate browser, follows links without clicking or filling anything, writes the model under `.tinfra/site/` and runs the test. Expect one passing test. `tinfra generate` does not observe a running site.

> Before you consent: page JavaScript and network requests run normally, so observation can change data or disclose it.

For this plain Node server, **keep `--generate` on subsequent runs**. There are no framework route files to check offline. Without that flag, `tinfra test` reports stale generated files even immediately after a passing run. Review `.tinfra/site/web.json` for the IDs discovered on your own page. Don't edit generated files.

With Playwright, `fill` waits for an input to become enabled, so a field that is disabled until hydration needs no extra wait. Each `open` returns an isolated page. For server rendering, also `fetch(site.url)` and assert on the HTML: a hydrated page does not show what the server sent.

## When you need a non-interactive test

For CI without an interactive terminal, use a declared contract instead. The [Next.js example](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/next-ssr) pairs a [contract file](https://github.com/Luqueee/tinfra/blob/v{{tinfraVersion}}/examples/next-ssr/web-contract.json) with `source: { kind: 'web', path: 'web-contract.json' }`. In that project, `npx tinfra generate site` builds the model offline and `npx tinfra generate site --check` detects drift. Use the IDs from that contract, not the observed IDs above.

## Static routes and observed pages

Tinfra can also list routes from Next.js and React Router source files without starting the app. See [Discover pages from an application](/docs/tinfra/guides/web-discovery). For framework setups with a browser test, see the [Next.js SSR](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/next-ssr) and [observed React Router SSR](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/observed-ssr) examples.
