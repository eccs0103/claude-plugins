---
name: bruno
description: Use when creating, editing or reviewing Bruno API collections (.bru files) — before Bruno's official agent skills (collection generator, test writer, CI setup) when those are installed.
---

# Bruno

Rules for Bruno collections that sit above Bruno's official Agent Skills pack (`usebruno`: collection generator, test writer, CI setup). When their defaults disagree with this file, this file wins; use them for the mechanics of generating, testing or CI-wiring a collection.

## Layout

- Every folder has a `folder.bru` with at least `meta { name, seq }`.
- After every endpoint change (new route, renamed route, changed body or response shape), update or add its `.bru` file.
- `meta.name` inside a request file reads the same as the filename minus the `.bru` extension.

## Variables

- Non-secret variables (`scheme`, `host`, `http-port`, `grpc-port`, `api-version`, `*-base`, fixture ids) live in **`vars:pre-request`** on `collection.bru` (when they're truly collection-wide) or on the top-level `folder.bru` (when a project nests one Bruno collection folder inside another). Always reference them as `{{var-name}}` in requests. Never hardcode a host, port, or path segment.
- **Environments hold secrets and nothing else.** An environment file is a bare `vars:secret [...]` block (`ACCESS_KEY`, `CLIENT_SECRET`, `ACCESS_TOKEN`, …). Do not put `baseUrl` or other non-secret config there, even though the generator's default inclination is to do exactly that.
- Keep existing environment names rather than introducing the generator's default `local` / `staging` / `prod` set, unless the user asks to add a new one.

## Auth — inherited

Requests declare `auth: inherit` and never carry their own credentials; the real scheme is set once on the parent `folder.bru` (or `collection.bru`). Two common patterns:

1. **HMAC pre-request signing:** a `script:pre-request` block on `folder.bru` reads a secret with `bru.getEnvVar(...)`, computes the timestamp and signature headers fresh per call (`CryptoJS.HmacSHA256`), and calls `req.setHeader(...)`. Warn (don't throw) if the secret is missing.
2. **Bearer token chaining:** `folder.bru` sets `auth { mode: bearer }` + `auth:bearer { token: {{ACCESS_TOKEN}} }`; a dedicated `Get token.bru` request (`auth: none`) has a `script:post-response` that calls `bru.setEnvVar("ACCESS_TOKEN", res.getBody().access_token)` on a 200.

When adding a new request under an existing folder, just use `auth: inherit` — never re-specify or copy the parent's auth block.

## gRPC — not covered by the official skills

- gRPC requests use `meta { type: grpc }`, a `grpc { url, method, body: grpc, protoPath, auth: inherit, methodType: unary }` block, `metadata { ... }` for request headers (e.g. `x-idempotency-key`), and `body:grpc { name: "message 1", content: '''{ ... json ... }''' }`.
- `protoPath` is relative to the request file, e.g. `../Service.Presentation/Protos/service.proto`.
- **Every proto file a collection uses must be registered** in the collection's `bruno.json` under `protobuf.protoFiles: [{ path, type: "file" }, ...]` — a gRPC request whose proto isn't listed there won't resolve. Always check/update `bruno.json` when adding the first gRPC request against a new `.proto` file.
- **Known Bruno limitation:** Bruno does not run pre-request scripts before gRPC calls ([usebruno/bruno#7988](https://github.com/usebruno/bruno/issues/7988)), so a pre-request signing pattern is silently skipped for gRPC requests. Surface this limitation whenever asked to add gRPC auth, rather than trying to script around it.

## Named variants

Use `example { name: ...; request: { ... }; response: { ... } }` blocks on a request to record additional named request/response variants instead of creating near-duplicate sibling files.

## Tests

Use the official test writer freely to add assertions to existing and new requests, following its Chai `expect` patterns and its rule to assert on shape/type rather than literal values.
