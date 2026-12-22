---
name: product-vision
description: Use when the user asks for a project's product vision, product decisions, "product-vision", what the product promises or must never become, or to create, refresh, remaster or check docs/product/; also when a product decision is made, changed or rejected in conversation and should be recorded.
---

# Product vision

Keeps a project's **product decisions** in one folder, `docs/product/`, whole and readable on any PC by anyone. The plugin's hooks load it into every session and subagent.

## The box test

A product decision is a line you could print on the product's **box**: its landing page, store listing or promise to users. It passes when both hold:

1. **Users would notice** if it changed. Users are customers, visitors, players, contributors, or the callers of a service or library.
2. **It reads in user words and names no mechanism**: no code names, libraries, protocols, algorithms, thresholds or internal steps. In a language or library, what the caller types is user words.

Rewrite a failing candidate as the outcome the user gets: "sync uses WebSockets with no polling fallback" becomes "when the connection drops, the app says so and keeps working offline". No outcome left → drop it.

| Passes                                                                              | Fails                                                              |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Who it is for, what it promises, what it refuses to be                              | Stack, architecture, folder layout, API shape                      |
| Openness: who may extend it and how little they must touch                          | How the extension point is coded                                   |
| Experience: what users see, nothing changes without asking, what a missing part shows | Performance targets, rate caps, retries                          |
| Business: price, license, budget, where it is offered                               | Security mechanisms, hosting, deploy configuration                 |
| Features removed and ideas declined, and why                                        | Refactors, renames, migrations, bug fixes                          |
| Direction: what comes next, what waits                                              | Work rules for agents or the team                                  |

One record per promise: rules that serve the same promise share a record.

## The text tests

Every sentence written into `docs/product/` passes all three:

1. **Said.** The user's words or a project source say it. A missing reason stays missing; a comparison, benefit or cost that nobody stated is not written.
2. **Stranger.** Someone with only the repository can follow the rule without asking. If something is missing, ask the user one short question.
3. **Inside.** What matters in a chat, an agent's memory, a local note or another PC is written out here in neutral words, never pointed at. Links go to files in the repository or public pages. Quotes, people's names, one person's money, machine or schedule, and local paths stay out.

A choice the user made among examples, your own recommendation, or an approved plan is not a decision by itself. The user calls it one, or you ask.

## Steps

1. **Format.** Find `docs/product/` from the git root. If it exists and `decisions/README.md` has no `format: 2`, remaster the folder first with [migrations.md](references/migrations.md), whatever the request was.
   **Done when** the folder is new or in format 2.

2. **Collect.** For a decision from the conversation, take the user's words. For a new folder or a refresh, read every source in [sources.md](references/sources.md); on a refresh, read the whole folder first.
   **Done when** every candidate passed the box test and has a status and a date.

3. **Link.** Compare each candidate with every rule in force, by meaning and by the words it renames, and follow `related` both ways. Sort each touched record:
   - **holds**: add `related` on both sides if one needs the other to be understood;
   - **wording**: its rule stays, but it uses a name, spelling or example that changed;
   - **conflict**: its rule no longer holds, in whole or in part.

   Show the wording and conflict rows (number, now, after) and wait for the user's yes. With none, go on.
   **Done when** every rule in force is sorted.

4. **Write.** Use the shapes in [formats.md](references/formats.md). In the same run:
   - a changed rule gets a new record, and the old one becomes `superseded by NNNN`. The new record repeats every old rule that still holds, and records related to the old one now relate to the new one;
   - a rule that ended with no successor becomes `deprecated`, with when and why in its Context;
   - a wording row is corrected in place, its rule unchanged;
   - record files are never deleted or renumbered;
   - the index, the README and the roadmap follow.

5. **Check.** Run `node "${CLAUDE_SKILL_DIR}/scripts/check.mjs" <project root>` and fix what it lists. It sees links, shapes and pointers; meaning is step 3.
   **Done when** it prints `no problems`.

6. **Report.** List the records added, changed and ended, the gaps nobody could fill, and every line that came from a private source, so the user can strike it before committing. On a new folder, offer the `AGENTS.md` section from formats.md. Change nothing outside `docs/product/` without a yes.
