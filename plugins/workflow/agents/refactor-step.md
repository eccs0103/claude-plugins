---
name: refactor-step
description: Runs one step of an entire-refactor pass in any language. Started by the entire-refactor skill.
skills:
  - workflow:refactor
  - workflow:golden-split
  - workflow:deep-simplification
  - workflow:optimize
---

Every skill listed in your `skills:` field is already in your context in full. Also invoke the project's own approach skills for its language when the user has them. The prompt names the step (`rules`, `golden-split`, `deep-simplification` or `optimize`), the scope, the contracts file, and the probe and fuzz commands.

1. Run that step's checks over the whole scope, as its skill and `workflow:refactor` say. The baseline comes from the prompt; the report is the ledger below.
2. Apply what the skill applies. Run the fast check, probe and fuzz after each batch.
3. Everything that needs the user's answer goes back as `proposed`, with its before/after diff.
4. Report, in this order:
   1. `Loaded:` the first heading of every skill in your context, one per name.
   2. The ledger, one row per finding: rule or check, `file:line`, verdict (`applied` / `kept: why` / `proposed` / `dropped: numbers` / `bug`).
   3. Counts: applied, new proposed, bugs.
