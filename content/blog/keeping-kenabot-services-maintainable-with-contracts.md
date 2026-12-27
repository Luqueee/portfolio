---
title: "How We Keep KenaBot's Services Maintainable with Contracts"
description: "How shared contracts, generated clients, and compatibility checks help us evolve KenaBot across services and languages."
date: "2026-11-29"
tags:
  - architecture
  - developer tools
  - contracts
draft: false
---

At KenaBot, the same data contract used to be repeated across projects and languages. A Go service had its own structs, a TypeScript consumer maintained interfaces for the same responses, and another service could define the same data again. Every change meant finding those copies and updating them consistently.

We moved the shared definitions into a contracts repository and built a generation workflow around it. From one language-neutral definition, we can produce the models and clients that different projects need—and, for parts of our Go API, the Fiber routing layer too.

## The problem with definitions that drift

The immediate problem was duplication. Each project described the same structure in its own language: a struct in Go, an interface in TypeScript, and sometimes another representation in a different service. The definitions were easy to create but harder to keep aligned.

For illustration, imagine an API returning a bot's settings. Before sharing the contract, the Go service could have a struct like this:

```go
type BotSettings struct {
    BotID   string `json:"bot_id"`
    Enabled bool   `json:"enabled"`
}
```

Meanwhile, a TypeScript consumer could maintain its own copy:

```typescript
interface BotSettings {
  bot_id: string
  enabled: boolean
}
```

> *Who remembers to update the second copy?*

These examples are fictional and simplified, but they show the maintenance problem: adding a field means updating both definitions—and any other copies—by hand.

A field could be renamed in one project and forgotten in another. An identifier could be represented differently by two consumers. Both projects might compile because each was checking its own copy, even though they no longer agreed over the network.

Sharing a TypeScript interface alone would not solve that problem for Go or Rust. We needed language-neutral definitions and a way to generate the language-specific code instead of maintaining each copy manually.

## One source for each agreement

Our contracts repository contains several kinds of source, each suited to a different problem:

- **OpenAPI** describes HTTP operations, parameters, responses, and models.
- **Protocol Buffers** define gRPC services and messages.
- **JSON manifests** define shared vocabularies, including module keys, bot types, and dashboard configuration.
- **Telemetry catalogs** describe the shape and constraints of events and measurements.

These are not four ways of expressing the same thing. A module catalog answers a different question from an HTTP response schema. What they share is the intention: the agreement lives in a place where producers and consumers can review it together.

For example, our module manifest declares a module's key, its dashboard surface, whether it is implemented in Go, and whether it is exclusive per server. This simplified entry uses fictional names:

```json
{
  "key": "example",
  "dashboardSurface": "module.example",
  "implementedInGo": true,
  "exclusivePerGuild": true
}
```

From that manifest, we generate TypeScript and Go catalogs. Adding or changing a shared value starts with the manifest instead of a search for every hand-maintained list and switch statement.

> A contract gives a change a place to be reviewed. Generation and checks help keep its consumers aligned with that decision.

## Generate for the consumers we actually have

A language-neutral definition is useful only if each project can use it without recreating the same models and request code by hand. We generate language-specific artifacts from the contract and distribute them as packages that consumers can version independently.

For HTTP APIs, OpenAPI is the starting point. Our tooling uses `oapi-codegen` for Go models and clients, and `openapi-typescript` for TypeScript types. It also generates a typed TypeScript client for each HTTP domain using `openapi-fetch`. That means a consumer can use a client derived from the same description as the API, rather than maintaining another set of request paths and response types.

### From a contract to a client

Imagine an API DB domain for managing resources. The names and values below are fictional, but the structure reflects how our OpenAPI contracts describe an operation:

```yaml
/resources:
  get:
    operationId: resourcesList
    parameters:
      - name: limit
        in: query
        required: false
        schema:
          type: integer
          minimum: 1
          maximum: 200
          default: 50
    responses:
      '200':
        description: Page of tickets.
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ResourcePageEnvelope'
```

The contract describes more than the response model: it includes the route, method, query parameters and possible responses. A generated TypeScript client specializes `openapi-fetch` using the generated `paths` type:

```typescript
import createOpenApiClient, { type Client as OpenApiClient } from 'openapi-fetch'
import type { paths } from '../resources.js'

export type Client = OpenApiClient<paths>
export const createClient = createOpenApiClient<paths>
```

> *The paths come from OpenAPI. The app supplies the credentials.*

This example adapts the real generated client factory with a fictional domain name. The application configures its URL and authentication; the generated `paths` type supplies the operations and their types. Separately, Go generation can produce models and a client. A schema by itself does not generate an operation: the path and method must also be in the specification.

Not every consumer has migrated to a generated client. Some integrations still use their own clients, so a generated contract should not be mistaken for proof that every call site has adopted it.

## From the contract to Fiber routes

The same OpenAPI definition can also generate part of the server side. For configured API DB domains, `oapi-codegen` produces a Fiber v3 server interface and routing wrapper. The generated layer registers operations and connects HTTP requests to the methods that implement them.

For example, a domain can enable server generation with:

```yaml
generate:
  fiber-v3-server: true
  models: true
```

This removes another source of repetition: the contract already describes the operations, so the routing layer can be generated from it. But the generated wrapper is not the business logic or a guarantee that every input is validated. Our handlers still implement generated interfaces and can parse and validate updates themselves. Registration order also matters in Fiber: literal routes must be registered before a conflicting parameterized route.

## Protobuf and gRPC

We also use **Protocol Buffers**, originally developed by Google, to define gRPC services and messages. This is a separate path from our OpenAPI HTTP generation: Fiber routes come from OpenAPI and `oapi-codegen`, not from Protobuf.

The Protobuf output depends on the contract and its consumers. Some definitions generate TypeScript, while service-to-service contracts can produce Go and Rust code as well. The TypeScript module SDK imports generated gRPC clients and types; a Rust service implements a generated gRPC trait, and its tests use a generated client against the service.

For illustration, a Protobuf service could define an operation like this, using fictional names:

```proto
service GrpcCatalog {
  rpc GetResource (GrpcGetResourceRequest)
      returns (GrpcGetResourceResponse);
}
```

In one of our service-to-service integrations, a Go service calls a generated client and a Rust service implements the generated server. Its data responses deliberately carry `data_json`, preserving the existing HTTP response data rather than translating every payload into a new Protobuf model. That distinction matters: generated transport code does not imply that every nested JSON payload is a generated, runtime-validated structure.

## Describe the wire, not the API we wish we had

One of the most valuable parts of this work is making existing behavior explicit. A contract is less useful if it describes an idealized API while clients need to handle something different in practice.

Consider a few details that can change how a consumer behaves:

- A large identifier may travel as a **string**, because a JavaScript number cannot represent every 64-bit integer exactly.
- A field can be present with `null`, absent entirely, or present with an empty list. Those states are not interchangeable.
- An operation may return an existing resource rather than creating a duplicate.
- Errors can differ in status or response shape between endpoints, even when the domain concepts look similar.

Our HTTP contracts record these distinctions where they apply. That does not mean every historical behavior is desirable forever. It means a future change can start from an accurate description of the current agreement, and reviewers can see when the proposed behavior would break a consumer.

## Checks beyond compilation

A source of truth is only useful if the rest of the system can detect when it has fallen out of sync. We use several layers of checks because they answer different questions.

**Are generated files current?** Generation checks rebuild expected artifacts and compare them with the checked-in output. For the HTTP and gRPC generators, check mode uses temporary output and reports missing, changed, or extra generated files instead of silently rewriting them.

**Does the HTTP description match the routes?** A route can be added without an OpenAPI operation, or an operation can remain in the contract after its route disappears. A route-conformance check looks for those differences.

**Is the change compatible?** Some changes can break existing consumers even when newly generated code compiles. Removing an operation, making an optional parameter required, or changing a response type deserves a different review from adding an optional field. Our compatibility checks compare contracts against a base version to surface those changes.

**Do representative consumers still work?** A manifest records checks and consumers that can break independently. The verification tooling can build shared dependencies and run the selected checks. Some integrations also test a generated client against a real handler or service, exercising the actual response rather than only comparing type declarations.

None of these layers proves everything. A typecheck is not an integration test, a generated client does not automatically validate every runtime payload, and a passing local check does not prove what is deployed. The value comes from knowing which question each check answers.

## A contract change is a release process

The source and its generated packages can live in different repositories, while consumers may update on their own schedule. That makes publication order part of the design.

A typical change follows this sequence:

1. Change the contract source and review the intended compatibility impact.
2. Regenerate and check the artifacts for the affected languages.
3. Merge and publish new versions of the relevant language packages.
4. Update consumers to the published versions and verify their integrations.

The language packages have independent versions, so a change only needs to advance the outputs it affects. Published versions are treated as immutable: replacing the contents of an existing version can invalidate checksums or leave different consumers using different artifacts under the same version number.

Our publication tooling separates planning from publication. A plan can be inspected first; publication is an explicit operation. That distinction matters when a change spans multiple packages and consumers: generating code locally is not the same as publishing it, and publishing a package is not the same as deploying every consumer.

## What this gives us—and what it doesn't

The main benefit is not that contracts make failures impossible. They give us better places to notice and discuss failures:

- A shared vocabulary has an identifiable source.
- A generated artifact can be checked against that source.
- A breaking change can be reviewed as a compatibility decision.
- A consumer can adopt a version deliberately rather than relying on an implicit synchronized update.

There are still boundaries to respect. Migration to generated clients can be incremental, checks cover the consumers and behaviors they actually exercise, and production behavior must be verified separately. We also need to keep the contracts honest as implementations change; an outdated specification can create confidence without providing correctness.

For us, maintainability comes from making these dependencies visible. Contracts give a distributed system a shared language for change—and make it easier to see which promises we are making before another service depends on them.
