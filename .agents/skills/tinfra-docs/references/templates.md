# Page templates

Keep the section order. Leave a section out only when the page has nothing true to put in it; never fill a section with generic text to make it complete.

Title and lead come from the frontmatter (`title`, `description`). The body starts with prose or with the first `##`.

## Tutorial

The reader learns by doing one complete thing that works. You are responsible for their success, so every step must work exactly as written on a fresh setup.

1. **Title.** The outcome: "Test a users service".
2. **Description.** What the reader will have done at the end. "Run a TypeScript integration test against a local users service, break an assertion and restore it."
3. **Before you start.** Exact prerequisites: tools and versions, whether Docker is needed, network access on first run.
4. **Steps.** One `##` per step, imperative ("Run the example"). Each step: a context sentence that says why or what happens, the code, then what the reader sees when it worked. Put the most likely failure for that step right after it.
5. **Finish.** The last step proves the result or cleans up. Then stop; the site adds the pager. No recap.

Don't explain concepts beyond one sentence. Link to the page that does.

## How-to

The reader already knows what they want. Get them there with the fewest steps.

1. **Title.** Imperative verb plus object: "Test an HTTP service".
2. **Lead paragraph.** Which resource or client does the job and when to choose it. One to three sentences that add to the description.
3. **Before you start.** Prerequisites: Docker, packages to install, a running endpoint.
4. **Steps.** Same rhythm as a tutorial: context, code, expected result, likely failure. Optional steps start with "Optional:".
5. **Verify.** The command whose output proves the task worked, with that output.
6. **Clean up** if the task leaves something running or on disk.
7. **Troubleshoot** failures that don't belong to one step: exact error text or symptom as the heading, cause, fix.

## Concept

The reader wants a correct mental model, usually to make a decision or to debug.

1. **Title.** A noun phrase or a question the page answers. Never "Overview".
2. **Lead paragraph.** What the page explains, in terms of something the reader does.
3. **Sections** that each answer one question ("Who starts the server?"). Definitions in plain words, the reason things are built this way, and what follows for the reader.
4. **Try it** (optional): one short example that makes the idea visible, with its output.
5. **Blockquotes** for scope and for where the model breaks ("Session values are not shared across worker processes").

No numbered procedures. No marketing claims; a concept page sells nothing.

## Reference

The reader is looking something up mid-task. Be complete, exact and boring.

1. **Title.** The thing: "CLI", or the symbol in code font.
2. **One line** on what it is, and how to invoke or import it.
3. One `##` per command or symbol, each with:
   - The signature or usage line exactly as in the source, in a `text` or `ts` fence.
   - Every flag, parameter or field: name, type, default, one sentence of meaning, from the source and its doc comments.
   - One runnable example with its result.
   - What fails: exit status, error code or thrown error type.

No narrative and no advice beyond one sentence per field. Update the page when the usage string or API report changes.

## Catalog

1. **Lead paragraph.** What each entry contains and the shared prerequisites.
2. `##` per requirement group (no Docker, Docker, browser or virtual machine), `###` per project.
3. A table with one row per project: the GitHub link, what the test proves, extra requirements and the run command. Don't paste whole example files; an explanation worth keeping belongs in a guide.

## Troubleshooting

1. **Lead.** How to narrow the failure (`tinfra --verbose test path/to/file.test.ts`).
2. `##` per area, ordered as a run goes: configuration, startup, responses, artifacts, cleanup.
3. Each entry: the exact message or symptom, the cause in one or two sentences, the fix, and how the reader confirms it.

## Landing page (`index.md`)

1. What Tinfra is, in two sentences, with the one fact that sets it apart.
2. The fastest path to a passing test, as one copyable block.
3. One short project and test.
4. Links grouped by intent, each saying what the reader will do there.

## Page skeleton

````markdown
---
title: <Title>
description: <One sentence that names the outcome.>
group: <Get started | Guides | Examples | Reference>
order: <unique integer>
---

<Which resource or client does the job, in one or two sentences.>

## Before you start

- <exact prerequisite>

## <Imperative step>

<Context: why this step, or what it does.>

```sh title="Terminal"
<command>
```

<What the reader sees when it worked.>

```text title="Output"
<real output>
```

> <Situation>: <what to do about it.>
````

There is nothing else to register. The sidebar, search and pager are built from the frontmatter.
