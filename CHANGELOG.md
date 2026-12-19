## 1.3.0 (20.12.2026)
- Added `uniform-basis` to [policy](./plugins/policy/skills/uniform-basis/SKILL.md), loaded first into every session and subagent: similar things share one shape, every solution is the fewest independent primitives that cover every case, and every design answer carries its proof (coverage and independence tables).
- **workflow** `refactor`: the *Uniform surface* guardrail now points to `policy:uniform-basis` and keeps only its refactor-specific part.

## 1.2.0 (20.12.2026)
- Added [policy](./plugins/policy/): `safe-agent`, `standard-first` and `working-agreement`, each loaded into every session and subagent by its own hook.
- Added [inheritance](./plugins/inheritance/): your own skill extends a plugin skill with `> **Extends:** <plugin>:<skill>`; every session learns which of your skills to load with each parent, and the child wins where they differ.
- Added [workflow](./plugins/workflow/): `refactor`, `entire-refactor` (with the `refactor-step` agent), `deep-simplification`, `golden-split`, `optimize`, `ordering`, `user-traverse`, `version-release`, `lf-convert`, `layered-stash`, `atomic-commits`, `long-job-watch`.
- Added [code](./plugins/code/): `core`, `ts`, `cs`, `go`, `aspnet`, `web`, `bruno`; each language skill extends `code:core`.
- Added [tools](./plugins/tools/): `browser-check`, `browser-sites`, `vscode-check`, `portable-tooling`, `windows-cleanup`, `cloudflare-live`, `cloudflare-waf-blocklist`, `dotclaude-sync`, `dotclaude-refactor`, `showing-examples`.
- Added [adaptive-extender](./plugins/adaptive-extender/): `rules` for projects built on the adaptive-extender library.

## 1.1.0 (05.12.2026)
- **product-vision** loads only the decisions that bind: the vision, the rules in force, and the declined and open ideas. Superseded and deprecated records stay on disk but are no longer loaded, and record links shrink to their number. A 32-decision project now loads 4,221 characters instead of 11,005.
- **product-vision** stays within Claude Code's 10,000-character hook limit at any size: a large project falls back to the rules in force, then to one line per accepted record, so no rule is ever cut. Before, a project over the limit reached agents as a 2,000-character preview.
- Existing `docs/product/` folders work as they are; nothing to migrate.
- Added update steps: `/plugin marketplace update eccs0103`, or turn on auto-update for the marketplace.

## 1.0.1 (22.11.2026)
- **product-vision** now shows "Loading product decisions..." while its hooks run.
- Added install steps for new users: what to install first, the one-step install command, where to type it in Claude Desktop, and what to do on the first run.

## 1.0.0 (21.11.2026)
- Added the **product-vision** plugin: a skill that collects a project's product decisions into `docs/product/`, and hooks that inject them into every session and subagent.
