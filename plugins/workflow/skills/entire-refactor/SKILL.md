---
name: entire-refactor
description: Use when the user asks to refactor, simplify or close every code gap with the whole chain at once (structure, approach, speed, bugs, rules) across an entire project, folder or layer, in any language, with behaviour kept identical — "entire refactor", "entire-refactor", "refactor the entire code", "simplify the entire code", "maximum simplify", "fix every gap", "golden split and simplify everything". Also covers "simplify only" and "audit only" runs of the same scope.
---

# Entire Refactor

An orchestrator of skills: `map(); ask(); while (someStepIsAwake) { goldenSplit(); approach(); library(); finish(); }`. **Large changes first, style last.** A name polished in a class that is about to be split is wasted work. **Same behaviour, the least and simplest code that produces it.** Each step runs in a fresh subagent with its whole skill chain preloaded, so no skill is skipped or cut by compaction. This skill owns only the map, the loop, the baseline, the ask rounds and the report.

## Modes

| User says                                    | Steps                                                       |
| -------------------------------------------- | ----------------------------------------------------------- |
| (default) entire refactor                    | map → golden-split → approach → library → finish            |
| "simplify only"                              | map → golden-split → approach → finish, its rules part only |
| "audit only", "check", "report"              | map, then every step once: no edits, everything proposed    |
| one area ("only naming", "only optimize")    | that step or part alone                                     |

## Guardrails

| Rule                                                                | Consequence                                                                     |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Behaviour identical                                                 | Probe hash and differential fuzz equal to the baseline after every batch        |
| Green after every batch                                             | Before a batch, copy the files it touches to a temporary folder. A red check restores that copy, and the change is made again smaller, or dropped with its reason |
| At most four agents per pass                                        | One agent per step, one at a time. A large scope is walked area by area by the same agent |
| Structure changes have their own yes                                | Every split, merge or move of a type or file is one card. Approving the plan, or another card, is not that yes |
| Primary points and roadmap seams stay                               | A change that breaks one is not made, however much code it saves                |
| Frozen surfaces (wire, persisted, public API)                       | Proposed, never edited                                                          |
| A bug is reproduced, then asked                                     | Its fix changes the result, so it needs its own yes with the exact output before and after |
| The user may stage while you work                                   | Diff against `HEAD`, not the index                                              |

## Step 1 — Pick the agent

| The project is                                       | Agent (`subagent_type`) |
| ---------------------------------------------------- | ----------------------- |
| A stack the user has their own refactor agent for    | that agent              |
| Anything else                                        | `workflow:refactor-step` |
| Several of the above                                 | each one, on its own part of the scope, within the four per pass |

The `library` step runs only when the user has an agent of their own for the project's house library. An agent's `skills:` field is its chain. **Done when** every part of the scope has its agent.

## Step 2 — Understand and baseline (main chat, once)

1. Read the project's memories, `CLAUDE.md`, docs and roadmap.
2. Write to a temporary contracts file: the **primary points** (architecture, runtime splits, determinism rules, wire and persisted names, framework copies, every seam the roadmap needs, what the `library` step owns) and one **contract** line per module (inputs → outputs, invariants, side effects, hot paths).
3. Baseline: success check, probe, fuzz and hot-path timings (`workflow:refactor` → *Proving behaviour identical*; invoke it here for it). Red stops the run.

**Done when** every module in scope has a contract line and the baseline is green, deterministic and recorded.

## Step 3 — Map and ask (once)

1. Start the golden-split agent with the `map` brief below. It edits nothing.
2. Show the map to the user as cards, one per split, merge or move, all in one round, together with every other question that can be known now.
3. Write each answer beside its card in the map file. Refused cards stay there, marked, so no later pass proposes them again.
4. Continue the **same** agent with the answers and the `golden-split` brief: it already holds the code.

**Done when** every class and file in scope has a verdict and every card has an answer.

## Step 4 — The loop

Per pass, run each awake step in order. The prompt holds: the step's brief copied from this table, the scope, the paths of the contracts file and the map, the check, probe and fuzz commands, and the answers that belong to this step.

| Step           | Brief                                                                                                                                                                                                                                                                                   |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `map`          | Follow golden-split steps 2 and 3 over the whole scope, largest class first. Add every large approach change you can already see that alters structure. Return the map: areas in working order, a verdict for every class and file, and one card per split, merge or move with its evidence, the files it touches, and lines now → expected. No edits. |
| `golden-split` | Apply every card with a yes, whole, area by area in the map's order. Then judge every class again. A new structure change goes back as a card.                                                                                                                                      |
| `approach`     | Run deep-simplification: rewrite each module from its contract, checks 1–7 before 8–9. Any algorithm or approach that keeps the structure and the result is applied, however large.                                                                                                  |
| `library`      | Replace hand-written code with the house library, and bring its rules to every file.                                                                                                                                                                                              |
| `finish`       | Three parts in this order. **Speed:** optimize. **Bugs:** reproduce each one with a failing probe and return its fix as a card. **Rules:** the refactor procedure over every file, last, because the earlier parts are done moving code.                                             |

After each agent returns:

1. **Check its `Loaded:` line** against the agent's `skills:` list. A missing skill means the step did not run under its rules: stop and tell the user.
2. Run the check, probe and fuzz yourself: equal to the baseline.
3. Add its ledger rows and its **new finds** to the run's ledger.

After each pass, ask about all new cards in one round, then decide who rests.

### When a step rests

**New finds** are the changes the step found by itself in this pass: applied plus newly proposed. Work on a card the user already answered is not a find.

| At the end of a pass                                                   | The step                        |
| ---------------------------------------------------------------------- | ------------------------------- |
| Its new finds are one fifth of its own first pass or fewer, zero included | rests: the next pass skips it  |
| It reported areas it did not reach                                     | stays awake and starts with them |
| It rests, and a later yes gives it work                                | wakes for one pass              |

Compare a step only with itself, and each part of `finish` (speed, bugs, rules) by itself too: fifty renames would hide one large split. A rested part is left out of the next `finish` brief. **Done when** every step rests.

Example, new finds per pass: golden-split 9, 2, 1 and rules 43, 20, 0. Golden-split rests after pass 3 (1 of 9), and so do the rules (0 of 43): the run ends without a pass that only confirms.

## Step 5 — Verify and report

1. Full success check, probe identical, fuzz identical, and the app driven in a browser when it has a UI (old and new side by side at the same viewport when a view changed).
2. Report:
   1. One before → after table with % change: lines, classes, files, functions, branches, and timings per hot path (one row per device when hardware matters). Only real measured numbers.
   2. New finds per step and pass, and what made each step rest.
   3. The ledger: applied / kept (why) / dropped (numbers) / proposed, one row per finding.
   4. **Bugs** found, with the fix you would apply.
   5. Files whose identity survived a rename, with the `git mv` you would offer.
   6. The project's file-map memory, when it keeps one, updated to the new class map.

**Done when** all checks are identical to the baseline and all six parts are delivered.

## Common mistakes

| Mistake                                                       | Correction                                                         |
| ------------------------------------------------------------- | ------------------------------------------------------------------ |
| Style first, "to leave less for the later steps"              | Style is the last part of `finish`; earlier it lands on code that moves or goes |
| A pass of renames and hoists reported as an entire refactor   | The map's cards are the work; the report starts with the classes they changed |
| Running a step in the main chat "because it is small"         | Every step runs in its agent; that is the guarantee of full rules  |
| Trusting an agent report without its `Loaded:` line           | No line, or a missing skill: the step is redone                    |
| More agents for a large scope                                 | The same agent, area by area; what it did not reach opens the next pass |
| Running on until a pass finds nothing                         | Each step rests at one fifth of its first pass                     |
| Fixing forward on red                                         | Restore the batch's copy, then a smaller change                    |
