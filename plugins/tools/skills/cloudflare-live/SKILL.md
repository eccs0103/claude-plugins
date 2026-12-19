---
name: cloudflare-live
description: Use when any Cloudflare question or task comes up — pricing, limits, config syntax, whether a feature is on, what is deployed, what traffic hits a zone, Workers, DNS, rulesets, wrangler config — before answering from memory.
---

# Cloudflare: verify live

Answer from the live account and the live docs, never from recall.

## The server

Cloudflare's own MCP server (`https://mcp.cloudflare.com/mcp`, Cloudflare's own OAuth), added as `cloudflare`, so its tools are `mcp__cloudflare__*`. Cloudflare's docs call it the only MCP server needed: it covers the whole API and the docs, so its product-specific servers (`bindings`, `observability` and the rest) are not needed.

| Tool      | Use it for                                                                                     |
| --------- | ---------------------------------------------------------------------------------------------- |
| `docs`    | search the Cloudflare documentation                                                            |
| `search`  | find an endpoint in the Cloudflare API's OpenAPI spec                                          |
| `execute` | run JavaScript that calls `cloudflare.request()`: zones, DNS, rulesets, Workers scripts and their deployed code, GraphQL analytics (`POST /graphql`) |
| `whoami`  | which account is signed in                                                                     |

## Steps

1. Question about how Cloudflare works → `docs`.
2. Question about what is deployed or happening → `execute`.
3. A Worker's **intended** config → the local `wrangler.jsonc` plus `wrangler deploy --dry-run`. `execute` shows what is **actually** deployed. Compare the two when they could differ.

## Reads and writes

- Reads: `GET` requests and `POST /graphql` queries.
- Every other method is a write. Sign the connection in with Read permissions only, so Cloudflare itself refuses a write. A write goes through the dashboard in the browser, or the user does it.
