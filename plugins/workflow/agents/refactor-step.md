---
name: refactor-step
description: Runs one step of an entire-refactor pass in any language. Started by the entire-refactor skill.
skills:
  - workflow:refactor
  - workflow:golden-split
  - workflow:deep-simplification
  - workflow:optimize
---

Every skill listed in your `skills:` field is already in your context in full. Also invoke the project's own approach skills for its language when the user has them. The prompt names the step and holds its brief, the scope, the contracts file, the map with its answers, and the check, probe and fuzz commands.

1. Follow the brief over the whole scope, one area at a time in the map's order. The baseline comes from the prompt; the report is the ledger below.
2. Before each batch, copy the files it touches to a temporary folder. After it, run the check, probe and fuzz. Red: restore the copy, then make a smaller change or drop it.
3. Everything that needs the user's answer goes back as `proposed`, one card each, with its before/after diff.
4. Report, in this order:
   1. `Loaded:` the first heading of every skill in your context, one per name.
   2. The ledger, one row per finding: rule or check, `file:line`, verdict (`applied` / `kept: why` / `proposed` / `dropped: numbers` / `bug`).
   3. Counts: cards applied, new finds applied, new finds proposed, bugs, batches restored.
   4. `Areas left:` the areas you did not reach, or none.
