---
name: cloudflare-waf-blocklist
description: Use when the user pastes a Cloudflare "Top paths" report or a list of probe paths that got through, says "block these paths", asks why a real file of their site answers 403, or asks to add, remove or check paths in a zone's scanner-blocking WAF custom rules.
---

# Cloudflare WAF blocklist

A zone blocks scanner probes with 403 through WAF custom rules. The user's `blocklist.json` is the only source of their expressions; the script builds them, so the rules are never edited by hand in the dashboard.

> **Extends:** `tools:cloudflare-live` (live account, read-only connection). Invoke it first.

## The principle

A term may only name a path that can never be a real file or page of the user's sites, now or later.

| Allowed                                                                                   | Never                                                                                     |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Foreign technology: PHP, WordPress, Spring, Laravel, n8n (`/rest/`), LiteLLM, Exchange, Jenkins, routers | Generic words: `/app.js`, `/config.js`, `/settings.json`, `/status`, `/health`, `/info`, `/login`, `/console`, `/debug`, `/api/config`, `/logs/`, `/backup` |
| Secrets that are never published: key files, service accounts, `.env`, private keys       | A shape gate like "every .js outside /assets/": it blocked `coi-worker.js`, `service-worker.js`, `manifest.json`, `/examples/*.json` (2026-11-19 → 26) |
| Repository-only files: `package.json`, `tsconfig.json`, `CLAUDE.md`, `Dockerfile`, `Gemfile` | Anything under `/assets/`, `/data/`, `/icons/`, `/shaders/`, `/examples/`, `/controllers/`, or a root worker or manifest |
| Encoding and traversal tricks: `%2e`, `%00`, `//`, `/;`, `*`, `[`                         | `/.well-known/` files (security.txt), `/cdn-cgi/`                                      |

Generic probes stay 404: nothing is served there, and a future page must never be blocked.

## Files

| File                | What it is                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------- |
| `blocklist.json`    | The user's own file, kept with the user: zone, ruleset, rule names, guards, exceptions and every term, grouped by kind and reason |
| `scripts/rule.ts`   | `build` packs the terms into the rules' expressions ≤ 4,000 chars each (the dashboard's cap; the docs say 4,096) and checks every served file under `--roots`; `test` checks single paths; `snippet` writes the 30-day traffic check |

`blocklist.json` shape: `zone`, `ruleset`, `rules` (rule names, one expression each), `keep` (other rules left alone), `guards`, `except`, and the term groups `extensions`, `exact`, `patterns`, `raw` (each an object of reason → terms). `--roots` lists the folders whose child projects (those with a `wrangler.jsonc`) are the sites to protect, separated by the system path delimiter; each site is checked through its built `dist/client`.

Limits: no regex on the Free plan, `split()` is not allowed in WAF rules, 5 custom rules per zone. Certificates on the zone validate by DNS TXT, so no ACME path needs an exemption.

Term kinds: `extensions` (in a set, cheap), `exact` (whole path, in a set, cheap), `patterns` (`wildcard`, case-insensitive, about 40 chars each), `raw` (encoded path). Prefer an extension or exact entry over a pattern whenever the probe only appears at the root.

## Steps

1. **Collect.** Take the user's pasted paths. Then read the last 7 days of eyeball 404s (GraphQL `httpRequestsAdaptiveGroups`, `requestSource: "eyeball"`, `edgeResponseStatus_in: [404]`) for what else slipped through.
2. **Classify each path** against the principle. Generic → leave it at 404 and say so. Foreign, secret, repository-only, encoding → add it to the right group in `blocklist.json`.
3. **Check single paths:** `MSYS_NO_PATHCONV=1 node "${CLAUDE_SKILL_DIR}/scripts/rule.ts" test --blocklist <file> /new/path /a-real-file.js` (in Git Bash the variable stops `/path` turning into `C:/Program Files/Git/path`).
4. **Build:** `node "${CLAUDE_SKILL_DIR}/scripts/rule.ts" build --blocklist <file> --roots <folders> --out <temporary folder>`. Done when it exits 0: no `BLOCKED REAL FILE`, no `OVERFLOW`. Read every `review` line (paths in project source code). A project without `dist/client` is not checked: build it first or say so.
5. **Traffic check:** `node "${CLAUDE_SKILL_DIR}/scripts/rule.ts" snippet --blocklist <file> --out <temporary folder>`, then run the file's content as `mcp__cloudflare__execute` code with the account that owns the zone. `falseBlocks` must hold only probes (every 200/304 row there is a real file: stop). Report `coverage`.
6. **Overflow.** If the rules cannot hold the terms, never add another rule. Count unique hits per term over 30 days, remove terms another term already covers by structure (`*/awstats*` under `*/aws*`), and show the user what was removed.
7. **Ask.** Show added and removed terms, both lengths, coverage. Wait for an explicit yes.
8. **Write** (on the yes only), through the dashboard in the browser: the MCP connection is read-only. Keep every other rule (`keep` in the JSON).
   - Open the zone's Security → Security rules → Custom rules → the rule. Write a fill script from `expressions.json`, so the exact text goes in: it does `page.locator('textarea[name="filterExpression"]').fill(expression)` and reads the value back. Check "N / 4000 characters", then click Save. To delete a rule, open its row's "…" menu and click Delete by mouse position (Playwright sees the menu item as never stable), then Delete in the dialog.
   - Then GET the ruleset and compare length and content of both expressions with `expressions.json`.
9. **Verify live:** `curl -s -o /dev/null -w "%{http_code}"` on a few real files of each site (200), on two new probes (403) and on a generic probe such as `/app.js` (404).
10. **Record** the date, the expression lengths and the coverage where the project keeps such notes.

## Common mistakes

| Mistake                                                     | Fix                                                                                          |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Editing the rule in the dashboard                           | The next build overwrites it; edit `blocklist.json`                                          |
| Writing a JSON pattern through a shell `node -e "…"`         | Shells eat backslashes (`*\\**` became `***`, which matches everything); edit the file with the Edit tool |
| Filtering "what slipped through" by `securityAction == "unknown"` | AI Labyrinth labels many 404s `link_maze_injected`; filter by status instead          |
| Reading data without `requestSource: "eyeball"`             | Internal Cloudflare rows look like outages                                                   |
| A new root file in a site (`/sw.js`, `/feed.xml`)            | Run `build` after adding it: it lists every served file a term would block                   |
