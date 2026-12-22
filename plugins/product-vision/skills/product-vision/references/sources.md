# Sources

Read them in this order. When two disagree, the earlier source wins; within one source, the newest dated statement wins, and the older one may be a `superseded` or `deprecated` record. Below about 200 files and 100 commits read inline; above that, split sources 1–3, 4–5 and 6–8 over three parallel Explore subagents.

| #   | Source                  | Where                                                                                                                                                                                                        |
| --- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Agent memory            | `~/.claude/projects/<slug>/memory/`: `MEMORY.md`, then every file. The slug is the project's absolute path with every character that is not a letter or digit turned into `-`                                  |
| 2   | Agent instruction files | `CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md` (every level), `GEMINI.md`, `.github/copilot-instructions.md`, `.cursor/rules/`, `.cursorrules`, `.windsurfrules`, `.clinerules`, `.kiro/steering/`, `.specify/memory/constitution.md`, `agent-os/product/` |
| 3   | Human docs              | `README*`, `CONTRIBUTING*`, `ROADMAP*`, `docs/**`, `LICENSE*`, `SECURITY*`, `PRIVACY*`, `TERMS*`, root planning notes. An existing decision log (`docs/adr/`, `decisions/`…) is linked, never copied             |
| 4   | History notes           | `CHANGELOG*`, `HISTORY*`, `RELEASES*`, `NEWS*`                                                                                                                                                               |
| 5   | Git                     | Dates and endings: first commit, tags, `archive/*` and `legacy/*` branches, reverts, deleted feature folders (`git log --diff-filter=D --name-only`)                                                          |
| 6   | Manifests, store text   | Name, description, keywords, `private`, license, web manifest, store listing, page `<title>`                                                                                                                 |
| 7   | Product surface         | What users see and choose: interface text, settings and defaults, modes, flags, error and "unavailable" messages, help pages, the items outside authors may add                                              |
| 8   | Issue tracker           | Requests, and issues closed as "won't fix"                                                                                                                                                                   |

## What a signal means

| Signal                                                                          | Decision it points to                                                                |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| A contributor guide for one kind of item, with an example item                  | Openness: anyone adds one by touching only that item. Confirm that adding one needs no core edit |
| Something every user shares: a global score, a public feed                      | The experience is collective                                                         |
| "never", "always", "must", "only" about what users see, keep or decide          | An experience rule                                                                   |
| A feature removed in the changelog or a reverted one                            | `deprecated` if it shipped, `rejected` if it never did                               |
| An idea called declined or "do not propose again"                               | `rejected`                                                                           |
| A mode or flag for one group                                                    | Who sees what                                                                        |
| A stated budget or refused cost                                                 | A business constraint                                                                |
| A sibling project that feeds or consumes this one                               | What users get from the relation                                                     |
| A plan or an idea                                                               | `proposed` or the roadmap, never `accepted`                                          |

- **Products with no screen** (services, libraries, command lines): the users are callers and operators. Keep the outcome they rely on ("a reward is granted at most once"), drop the mechanism.
- **One word can name two things**: a `plugins/` folder may hold build tooling. Decide by who the item is for.
- **Other projects**, and skills installed on the machine, are read only when this project points to them.

## Candidate row

| Decision (user words) | Status | Date | Where it is said | Private |
| --------------------- | ------ | ---- | ---------------- | ------- |

*Private* is `yes` when only agent memory, local notes or a chat say it. End with the sources found absent. This table is working material and never goes into `docs/product/`.
