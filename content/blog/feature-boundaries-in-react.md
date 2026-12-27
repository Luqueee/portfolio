---
title: "How We Enforce Frontend Rules for AI Coding Agents"
description: "Inside KenaBot’s React dashboard: how we guide coding agents with task-specific instructions, check their output with TypeScript and give them a concrete fix when a rule fails."
date: "2026-12-26"
tags:
  - architecture
  - React
  - developer tools
draft: false
---

Ask a coding agent to show a validation error under a field in KenaBot’s dashboard. Suppose it writes this:

```tsx
{error && <p role="alert">{error}</p>}
```

> *Valid JSX. Wrong place for the alert.*

It compiles. The error appears. Our architecture check fails.

We put that exact `role="alert"` in a shared component. We want the agent to use it, even if the nearest form in the repo shows a different way to do it.

There are two places where we can influence that decision. Before the agent writes code, we can show it how we build forms. Once it has written the code, we can check the actual JSX. Here's how we do both, and what happens when the agent gets it wrong.

## Give the agent a way to find the right component

Our `AGENTS.md` has a table that maps tasks to reading material. A request to change a form points the agent to our dashboard UI skill and component guide. Creating a feature points it to a different skill that owns the directory structure and public entry points. The public website has its own instructions because we don't want the agent copying dashboard controls into it.

The UI skill tells the agent to start with a catalog generated from the components themselves. Alongside each shared pattern we keep a short note explaining when to use it. For the field in this example, the choice depends on what the message means:

- A single validation error belongs in `InlineError` with `variant="field"`.
- An error that needs a background or several lines can use `ErrorBox`.
- An ordinary status update belongs in `InlineMessage`.

The agent can then open the component and check its actual props. That matters because the catalog answers *which component*, while the TypeScript definition answers *how to call it*. We don't maintain a second copy of every prop in the agent instructions.

## Turn a design decision into a check

“Keep forms consistent” is hard to test. We narrowed that down to a decision we could verify: **which file is allowed to set `role="alert"` directly?**

Our `pnpm arch:check` script parses TypeScript and JSX. For this rule, it knows which file implements the shared error components. Everywhere else in scope, a literal alert role produces a `raw-alert` violation.

Here's a simplified version of the JSX visitor for the most common case. `file` is the path relative to the repo root, and `report` records the violation for the baseline comparison below.

```typescript
const owner = 'packages/ui/src/components/patterns/feedback/InlineError.tsx'

function visit(node: ts.Node) {
  if (
    file !== owner &&
    ts.isJsxAttribute(node) &&
    node.name.getText() === 'role' &&
    node.initializer &&
    ts.isStringLiteral(node.initializer) &&
    node.initializer.text === 'alert'
  ) {
    report('raw-alert', file)
  }
  ts.forEachChild(node, visit)
}
```

The real check also covers `role={"alert"}` and inline spreads like `{...{ role: "alert" }}`. We test those forms alongside cases that should pass, including a CSS selector containing `[role="alert"]`. Searching for the string would flag the selector too.

When the check fails, the diagnostic names the shared components and their import path. The agent has enough information to make a focused edit and run the same command again. For our example, the change is one line:

```diff
- {error && <p role="alert">{error}</p>}
+ {error && <InlineError variant="field">{error}</InlineError>}
```

[![A coding agent reads the UI guide and proposes JSX. A raw alert fails the check. The diagnostic points to InlineError, and the agent can edit and rerun the check.](/images/blog/feature-boundaries-in-react/agent-loop.webp)](/images/blog/feature-boundaries-in-react/agent-loop.webp)

The shared component still renders a paragraph with `role="alert"`. It also knows how to position the message under a control in a settings row without changing the height of the row. Now an agent adding a field doesn't have to rediscover those layout details.

There's a limit to this rule. Deleting the role would also silence this particular diagnostic. It wouldn't make the error accessible. We still need to review what the user sees and what assistive technology announces.

## What about the code the agent copies from?

Our first architecture check found **1,653 existing violations**. Of those, 1,327 were imports reaching into feature internals. Those numbers describe the codebase, not how many mistakes an AI made. We don't need to know who wrote an import to decide whether we'll accept another one like it.

We saved counts by violation in a baseline. Each run compares the current counts with the saved ones in both directions:

```typescript
for (const [id, count] of current) {
  if (count > (baseline.get(id) ?? 0)) reportNew(id)
}

for (const [id, count] of baseline) {
  if (count > (current.get(id) ?? 0)) reportStale(id)
}
```

> *The second loop stops old mistakes from coming back.*

Suppose the agent fixes an old import in one file and copies the same pattern into another. The total hasn't changed. The new file still fails because its violation wasn't in the baseline.

The second loop also fails the check when an old allowance is no longer needed. We run `pnpm arch:prune` and commit the smaller baseline with the fix. Otherwise the agent could put the old import back tomorrow without tripping the check.

That let us enforce the rules immediately. We redirected 1,094 imports through separate browser and server entry points in the first pass. Other cases required changing who owned the code. For instance, we moved the sidebar into the application shell so shared UI didn't have to import features. Between November 11 and 13, we worked the baseline down to zero.

## The same idea at monorepo scale

When we later split the frontend into `web` and `builder`, we needed to answer a different question. What should an agent do if it finds exactly the component it needs in the other app?

We tell it to move reusable code into a shared package. Then we check the dependency direction. Neither app can import the other, even if the target exports a perfectly good public API.

[![Web and builder can both import shell. Features can use the UI package, but a shared button cannot import a feature.](/images/blog/feature-boundaries-in-react/frontend-workspace.webp)](/images/blog/feature-boundaries-in-react/frontend-workspace.webp)

The checker maps each source file to a layer by its most specific path, resolves its imports and looks up the allowed destinations. Here's a small excerpt of the policy:

```json
{
  "core": ["i18n"],
  "ui": ["i18n", "core"],
  "features": ["i18n", "core", "ui"]
}
```

Say an agent moves a button into `ui` and leaves an import of a dashboard feature inside it. The move looks right in the file tree. The check rejects the import, even if it's only a TypeScript type. For a button that triggers a dashboard action, the feature can pass an `onClick` handler instead. If the component really does need the feature, it may belong there after all.

We used this map before the split to check dependencies in the old directory tree. The same map then drove the script that moved files and rewrote imports. Today the package direction rule has no baseline exceptions.

## What happens if the agent skips the instructions?

An agent can miss a guide, skip a local command or write a change that looks fine in the browser. Our CI verification runs the architecture check's own test cases and then checks the repository. It doesn't need the agent's conversation or a claim that the instructions were followed.

That distinction guides what we put in each place. The UI skill explains how to choose between an error and a status message. The checker can tell us where a raw alert was introduced. A reviewer still needs to decide whether the form should have shown an error in the first place.
