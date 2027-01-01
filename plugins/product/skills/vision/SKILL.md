---
name: vision
description: Use when the user asks for a project's product vision, product decisions or product rules, "product-vision", what the product promises or must never become, or to create, refresh, remaster or check docs/product/; also when a product decision is made, changed or rejected in conversation and should be recorded.
---

# Product vision

Keeps what a product promises in one folder, `docs/product/`, readable on any PC by anyone. The plugin's hooks load it into every session and subagent.

The folder is a **basis**: a few rules that together cover the whole product, each with its own question, no two speaking about the same thing. A decision is not a new rule. It is a sentence in the rule whose question it answers, so the folder grows in sentences and the set of rules stays.

## One home for each thing

| What was said                                     | Its only home                                         |
| ------------------------------------------------- | ----------------------------------------------------- |
| Who the product is for and why it exists          | `README.md`                                           |
| Decided, and it works today                       | a sentence in one rule, `rules/<topic>.md`            |
| Decided, and not built yet                        | the same, and the sentence starts with `Later:`       |
| Declined                                          | the same, as what the product does not do, and why    |
| Not decided: an idea, a maybe                     | `ROADMAP.md`                                          |
| What a word of the product means                  | `GLOSSARY.md`                                         |
| What a rule said before                           | git; no file keeps it                                 |
| How the product is built                          | not in this folder                                    |

## The box test

A product decision is a line you could print on the product's **box**: its landing page, store listing or promise to users. It passes when both hold:

1. **Users would notice** if it changed. Users are customers, visitors, players, contributors, or the callers of a service or library.
2. **It reads in user words and names no mechanism**: no code names, libraries, protocols, algorithms, thresholds or internal steps. In a language or library, what the caller types is user words.

Rewrite a failing candidate as the outcome the user gets: "sync uses WebSockets with no polling fallback" becomes "when the connection drops, the app says so and keeps working offline". No outcome left → drop it.

| Passes                                                                                | Fails                                                  |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Who it is for, what it promises, what it refuses to be                                | Stack, architecture, folder layout, API shape          |
| Openness: who may extend it and how little they must touch                            | How the extension point is coded                       |
| Experience: what users see, nothing changes without asking, what a missing part shows | Performance targets, rate caps, retries                |
| Business: price, license, budget, where it is offered                                 | Security mechanisms, hosting, deploy configuration     |
| Ideas declined, and why                                                               | Refactors, renames, migrations, bug fixes              |
| Direction: what is decided and not built, what is only an idea                        | Work rules for agents or the team                      |

## The text tests

Every sentence written into `docs/product/` passes all three:

1. **Said.** The user's words or a project source say it. A missing reason stays missing; a comparison, benefit or cost that nobody stated is not written.
2. **Stranger.** Someone with only the repository can follow the rule without asking. If something is missing, ask the user one short question.
3. **Inside.** What matters in a chat, an agent's memory, a local note or another PC is written out here in neutral words, never pointed at. Links go to files in the repository or public pages. Quotes, people's names, one person's money, machine or schedule, and local paths stay out.

A choice the user made among examples, your own recommendation, or an approved plan is not a decision by itself. The user calls it one, or you ask.

## Steps

1. **Format.** Find `docs/product/` from the git root. A `README.md` there without `format: 3` → remaster the folder first with [migrations.md](references/migrations.md), whatever the request was.
   **Done when** the folder is new or in format 3.

2. **Collect.** For a decision from the conversation, take the user's words. For a new folder or a refresh, read every source in [sources.md](references/sources.md).
   Whether a decision works today comes from the user's words ("built", "done", "now") or from the project itself. When neither tells, write it as working and ask in the report.
   **Done when** every candidate passed the box test and has its home from the table above.

3. **Place.** Read every rule. For each candidate, name the one rule whose question it answers, then sort it:

   | The candidate                                       | Do                                                                                                            |
   | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
   | is already said, in any words                       | write nothing                                                                                                 |
   | is one more item of a kind a rule already covers    | write nothing, and say which sentence covers it: "every setting is saved" covers a new setting                |
   | fits the rule                                       | add or sharpen a sentence there                                                                               |
   | contradicts a sentence of any rule                  | show the user that sentence, now and after, and wait for the yes before anything is written                   |
   | answers two questions                               | split it: one sentence in each rule                                                                           |
   | answers no rule's question                          | a new rule, once you can name a case that no rule reaches even with one more sentence                         |

   **Done when** every candidate has its row, and every contradiction its yes.

4. **Write** in the shapes of [formats.md](references/formats.md). A sentence that stops being true is changed or removed, never kept beside the new one. The *Neighbours* of every rule you touched still name where its questions end. An idea that became decided leaves the roadmap.

5. **Check.** Run `node "${CLAUDE_SKILL_DIR}/scripts/check.mjs" <project root>` and fix what it lists. It sees shapes, links and pointers; meaning is step 3. With no shell, compare each file you touched with formats.md.
   **Done when** it prints `no problems`.

6. **Report.** One line for each candidate: the rule it went to and the sentence, or why nothing was written. A new rule also names the case that no other rule reached. List every line that came from a private source, so the user can strike it before committing. On a new folder, offer the `AGENTS.md` section from formats.md. Change nothing outside `docs/product/` without a yes.
