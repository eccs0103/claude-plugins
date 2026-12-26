---
name: dotclaude-refactor
description: Use when the user asks to remaster, clean up, refactor or improve the claude files (~/.claude — CLAUDE.md, rules, skills, hooks, settings, memories), or asks whether they repeat themselves, load right, or could be scripted. Moving text from own skills into plugins is inheritance:pull-up.
---

# Claude files refactor

A remaster of `~/.claude`: every fact in its one best home, every rule with a load path that cannot be skipped, and scripts instead of prose wherever a step is mechanical. It is golden-split for instructions.

## Standing rules

| Rule | Detail |
| ---- | ------ |
| Own skills only | Vendored and plugin skills are never edited; the user's own ones are. |
| Nothing loses its load path | A rule moved out of CLAUDE.md must load by itself where it is needed: a path rule or an Extends line. A description alone is not enough. |
| Nothing is lost | Every rule sentence removed from one place is found in its new home (check it). Memories keep history, marked as history. |
| No machine is hardcoded | When several machines share the files, machines live in one data file that scripts read. |
| Standard files | Project docs use README, CONTRIBUTING, CHANGELOG, ROADMAP, SECURITY; checklists are `docs/<topic>-checklist.md`. |
| Plain words | Short sentences, numbered steps, tables. The user is a human reader. |
| Git only on a chat ask | Answers on the review page do not count. Ask in chat for each git command (`git mv`, `git rm --cached`, a commit). |

## Steps

1. **Load** the skill-writing skills the user has (for example `superpowers:writing-skills`) before any skill edit.
2. **Read the docs live**, never from recall: `https://code.claude.com/docs/en/` → `memory`, `skills`, `hooks`, `best-practices`, `settings`. Note what changed since the last remaster (sizes, limits, new frontmatter or hook events). **Done when** each limit used below has its source.
3. **Health check:** the user's own check script when there is one (`tools:dotclaude-sync`). **Done when** every FAIL and WARN is on the review list.
4. **Three read-only audits** (Explore agents in parallel, or by hand):
   - CLAUDE.md and rules vs every own skill: duplicates, contradictions, drift, task-only sections, skills too big or too small, history and quotes.
   - Settings, hooks and scripts: prose steps that a script could do, stale settings, rules that should be hooks.
   - Every memory folder: global-looking facts, method-shaped memories, machine pairs, broken links, stale lines, oversized files.
   **Done when** each audit has file:line evidence for every finding.
5. **Load matrix:** one row per work type (TS / C# / Go / Bruno edit, framework file, browser action, skill edit, refactor or release request, memory edit, Cloudflare, toolchain, long job, new PC) with what makes its rules load today. **Done when** every row names a mechanism.
6. **Review page** (`tools:showing-examples`): one section per area, only rows that change, the load matrix first; each conflict shown as the code each side produces. **Done when** the user has answered every row.
7. **Apply in this order:** git asks → new homes first (skills, rules, scripts) → CLAUDE.md → skills → scripts and hooks → settings → memories. Edit with the Edit or Write tool, never `sed` or `node -e` on Markdown (backticks and `$` break). **Done when** every answered row is applied or reported as changed.
8. **Verify** (below). **Done when** every check passes.
9. **Finish:** run any sync the user keeps; offer a commit in chat.

## Load mechanisms, strongest first

| Mechanism | Loads when | Use for |
| --------- | ---------- | ------- |
| CLAUDE.md | every session | the laws and rules every task needs |
| `rules/*.md` with `paths:` | a matching file is read or edited (paths relative to the working folder) | rules tied to file types (framework, project docs, skill chains) |
| Skill description | the model picks it | everything else; never the only path for a rule that must not be skipped |
| An `Extends:` line plus the `inheritance` plugin | the parent loads | a child skill's additions to a plugin skill |

A skill is re-attached after compaction with only its first ~5,000 tokens: keep each own SKILL.md under ~18 KB without table padding, rules first, history out.

## Verify

| Check | How |
| ----- | --- |
| Health | the check script prints no FAIL or WARN |
| Hooks | every hook has a throwaway test project that triggers it, and every case passes |
| Sizes | CLAUDE.md and every own SKILL.md measured before → after |
| No loss | every removed rule sentence found in its new home |
