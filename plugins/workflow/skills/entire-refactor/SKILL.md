---
name: entire-refactor
description: Use when the user asks to refactor, simplify or close every code gap with the whole chain at once (rules, golden split, simplify, speed) across an entire project, folder or layer, in any language, with behaviour kept identical — "entire refactor", "entire-refactor", "refactor the entire code", "simplify the entire code", "maximum simplify", "fix every gap", "golden split and simplify everything". Also covers "simplify only" and "audit only" runs of the same scope.
---

# Entire Refactor

An orchestrator of skills: `while (true) { rules(); goldenSplit(); deepSimplification(); optimize(); }` until one full pass finds nothing. **Same behaviour, the least and simplest code that produces it.** Each step runs in a fresh subagent with its whole skill chain preloaded, so no skill is skipped or cut by compaction. This skill owns only the loop, the baseline, the ask round and the report.

## Modes

| User says                                    | Steps in the loop                                         |
| -------------------------------------------- | --------------------------------------------------------- |
| (default) entire refactor                    | rules → golden-split → deep-simplification → optimize     |
| "simplify only"                              | rules → golden-split → deep-simplification                |
| "audit only", "check", "report"              | every step once, as audit: no edits, everything proposed  |
| one area ("only naming", "only optimize")    | that step alone                                           |

## Guardrails

| Rule                                                                | Consequence                                                                     |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Behaviour identical                                                 | Probe hash and differential fuzz equal to the baseline after every step         |
| Primary points and roadmap seams stay                               | A change that breaks one is not made, however much code it saves                |
| Frozen surfaces (wire, persisted, public API)                       | Proposed, never edited                                                          |
| A bug found is reported, never silently fixed                       | It goes on the Bugs list for the user                                           |
| The user may stage while you work                                   | Diff against `HEAD`, not the index                                              |

## Step 1 — Pick the agent

| The project is                                       | Agent (`subagent_type`) |
| ---------------------------------------------------- | ----------------------- |
| A stack the user has their own refactor agent for    | that agent              |
| Anything else                                        | `workflow:refactor-step` |
| Several of the above                                 | each one, on its own part of the scope |

An agent's `skills:` field is its chain. **Done when** every part of the scope has its agent.

## Step 2 — Understand and baseline (main chat, once)

1. Read the project's memories, `CLAUDE.md`, docs and roadmap.
2. Write to a temporary contracts file: the **primary points** (architecture, runtime splits, determinism rules, wire and persisted names, framework copies, every seam the roadmap needs) and one **contract** line per module (inputs → outputs, invariants, side effects, hot paths).
3. Baseline: success check, probe, fuzz and hot-path timings (`workflow:refactor` → *Proving behaviour identical*; invoke it here for it). Red stops the run.

**Done when** every module in scope has a contract line and the baseline is green, deterministic and recorded.

## Step 3 — The loop

For each step of the mode, in order, run the agent through the Agent tool (one at a time; they edit the same files) with: the step name, the scope, the contracts file path, the probe and fuzz commands, and the user's approvals from the last ask round.

After each agent returns:

1. **Check its `Loaded:` line** against the agent's `skills:` list. A missing skill means the step did not run under its rules: stop and tell the user.
2. Check that the probe and fuzz still equal the baseline.
3. Add its ledger rows to the run's ledger.

After each full pass:

4. **Ask round:** the agents cannot ask, so the main chat asks the user about every new `proposed` row. Approved rows go to the next pass.
5. **Stop** when one full pass returns 0 applied and 0 new proposed. Otherwise run the next pass from the first step.

**Done when** a full pass finds nothing.

## Step 4 — Verify and report

1. Full success check, probe identical, fuzz identical, and the app driven in a browser when it has a UI (old and new side by side at the same viewport when a view changed).
2. Report:
   1. One before → after table with % change: lines, classes, files, functions, branches, and timings per hot path (one row per device when hardware matters). Only real measured numbers.
   2. The ledger: applied / kept (why) / dropped (numbers) / proposed, one row per finding.
   3. **Bugs** found, with the fix you would apply.
   4. Files whose identity survived a rename, with the `git mv` you would offer.
   5. The project's file-map memory, when it keeps one, updated to the new class map.

**Done when** all checks are identical to the baseline and all five parts are delivered.

## Common mistakes

| Mistake                                                       | Correction                                                         |
| ------------------------------------------------------------- | ------------------------------------------------------------------ |
| Running a step in the main chat "because it is small"         | Every step runs in its agent; that is the guarantee of full rules  |
| Trusting an agent report without its `Loaded:` line           | No line, or a missing skill: the step is redone                    |
| Stopping after the first pass                                 | Stop only on a pass that finds nothing                             |
| Two agents at once on the same files                          | One step at a time                                                 |
| Fixing a bug found along the way                              | Behaviour changes: report it in the Bugs list                      |
