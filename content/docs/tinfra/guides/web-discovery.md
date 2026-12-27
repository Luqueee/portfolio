---
title: Discover pages from an application
description: Collect route evidence from source files or a running application and compare it with your web contract.
group: Guides
order: 52
---

Discovery gives you evidence about an application. It does not declare pages, and it does not prove that a route is reachable. To write a test, see [Test a site in a browser](/docs/tinfra/guides/browser).

## List routes without starting the app

In the project directory, run:

```sh title="Terminal"
npx tinfra discover-web
```

For the [Next.js example](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/next-ssr) it prints:

```json title="Output"
{
  "level": "N1",
  "routeEvidence": [
    {
      "subject": "/",
      "route": {
        "pattern": "/",
        "parameters": []
      },
      "file": "app/page.tsx",
      "provenance": {
        "kind": "static",
        "source": "app/page.tsx"
      }
    }
  ],
  "diagnostics": [],
  "conflicts": []
}
```

It reads Next.js App Router and React Router v7 Framework route files and configuration. Dynamic routing, rewrites and custom roots can be incomplete.

With exactly one supported target and no web source in the config, `tinfra generate` writes this evidence under `.tinfra/web-discovery/`. Several targets need an explicit web contract. `--type web` selects web discovery, not a target.

## Add evidence to a contract

Copy the entries you want into `routeEvidence` of your contract. `routeAssociations` links a declared `pageId` to an evidence `subject` and `source`. Declare the page's route yourself, for example `{ "pattern": "/users/:id", "parameters": ["id"] }`. Generation reports conflicting, ambiguous and unmatched evidence in `routeDiagnostics` and never rewrites a declared route. Facts it cannot turn into a locator stay as diagnostics.

## Observe the running application

Give the binding a driver instead of a contract path: `source: { kind: 'web', driver: 'playwright' }`, or `'puppeteer'`. The binding must be a `service` with an explicit command, `cwd`, fixed port and HTTP readiness check. [Test a site in a browser](/docs/tinfra/guides/browser) has a complete config and test. Then run:

```sh title="Terminal"
npx tinfra test --generate
```

`tinfra test --generate` asks for consent in the terminal before it starts that service and a separate browser. Without a terminal, or when you decline, it fails. `tinfra generate` does not observe: for a site with no Next.js or React Router route files it fails with `No supported web target found`.

> Before you consent: page JavaScript and network requests run normally, so observation can change data or disclose it.

Observation does not see requests that the server makes while rendering. What it records is evidence, not a declared model.

Reusing a saved observation requires complete static route coverage and matching files, hashes and manifest. Even then, `tinfra test` warns that it did not verify the live application. `tinfra generate --check` stays offline and cannot certify live evidence. With the plain Node server in the browser guide, both commands report stale files because there is no supported static route tree. Use `tinfra test --generate` for each run, or choose a declared contract for CI.

Examples: [React Router SSR](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/react-router-ssr) and [observed SSR](https://github.com/Luqueee/tinfra/tree/v{{tinfraVersion}}/examples/observed-ssr).

## Observe an application that already runs

`observeWebAdapter` takes a target and a consent callback. It does not stop the application, click, fill or submit. With the [browser guide's server](/docs/tinfra/guides/browser#start-from-a-page) running, this script prints what it observes:

```ts title="observe.ts"
import { observeWebAdapter, playwright, resolveWebDiscovery } from 'tinfra';

const observer = observeWebAdapter(playwright(), {
  target: 'http://127.0.0.1:3100/',
  consent: () => process.argv.includes('--yes'),
});
const { evidence, diagnostics } = await resolveWebDiscovery([observer], {
  cwd: process.cwd(),
  signal: AbortSignal.timeout(60_000),
  levelCap: 'N1',
});
console.log(evidence, diagnostics);
```

```sh title="Terminal"
node observe.ts --yes
```

Without `--yes` the callback declines and no browser starts. These `limits` can be changed:

| Limit | Default |
|---|---|
| `pages` | 25 attempted navigations |
| `depth` | 2 links from the target |
| `timeMs` | 30000, including browser launch |
| `elements` | 200 per page |
| `links` | 100 per page |

`containsProtected` filters protected text, but visible names and paths can still hold sensitive data.
