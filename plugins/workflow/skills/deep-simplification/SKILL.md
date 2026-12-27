---
name: deep-simplification
description: Use when the user asks to simplify, for deep simplification, "deep-simplification", "delete as many instructions as possible", "same result with less code at any cost", or a deletion loop over a project, folder or file with behaviour kept exactly the same. Not for "entire" or "every gap" runs (entire-refactor).
---

# Deep Simplification

It works under the project's loaded rulesets and the proof method of `workflow:refactor` (*Proving behaviour identical*). It runs alone with its own loop below, or as the `approach` step of `entire-refactor`, which then owns the baseline, the ask rounds, the stop rule and the report.

**Goal: the same behaviour from the fewest instructions, at any cost.** Delete, replace or move as much code as possible, with fewer variables and less data, while behaviour stays exactly the same. "Finished" while one deletable instruction is left is not finished.

**Simplification is not only dead members and duplicates.** It is doing the same thing with fewer instructions at any cost: another algorithm or math that does the same or better, another design, an approach that just reads better. Those two checks are **the last in importance**; many checks matter more. A run that only swept dead code and duplicates has not simplified.

## The checks, most important first

Ask every question of every class and function, in this order. The first rows remove the most work; the last two are the leftovers once the design is right.

| #   | Check                     | The question                                                                                                                                                      | Example                                                                                                   |
| --- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| 1   | Another algorithm or math | Is there a formula, closed form, arithmetic or table lookup that gives the same output with fewer steps?                                                          | arithmetic instead of a search; one scan instead of two; a closed form instead of a loop                  |
| 2   | Another design            | Does a different approach make the code unnecessary: polymorphism instead of branches, a state object instead of flags, a stage pattern, inheriting a parent's default instead of repeating it? | `Aftermath extends Waiting` inherits the no-op methods instead of repeating them                          |
| 3   | One source of truth       | Is one fact stored, mirrored or derived in two places (two mappings, mirrored fields, a field next to a derivation)?                                               | one `#status` instead of six mirrored fields; `Observation` reads `match.holder` instead of re-deriving `side + 1` |
| 4   | Work done twice           | Is the same thing computed, fetched, scanned or cleared more than once?                                                                                           | two SQL subqueries with one filter merged into one `JOIN … GROUP BY` (one scan)                           |
| 5   | Another data shape        | Would a different structure (an index, a sorted order, a typed array, a precomputed table) make code vanish?                                                       | reaction masks tabulated once instead of testing every reaction per cell                                  |
| 6   | Platform or library       | Does the platform, stdlib or an installed library already do it?                                                                                                  | `??=`, `node:stream/consumers`, `structuredClone`                                                       |
| 7   | Reads better              | Is there a form that reads better with no more instructions?                                                                                                      | a guard clause instead of nested branches                                                                 |
| 8   | Dead code (late)          | Is a member, overload, field, export, store or guard never used?                                                                                                  | a constructor no one calls                                                                                |
| 9   | Duplicates (last)         | Is a method, block, rule or service written twice? Keep it once, at its owner.                                                                                     | the same CSS `user-select` trio in three rules                                                            |

### What each check looks for

| #   | Look for                                                                                                                                                                         | Replace with                                                                                                                                                      | Proof                                                       |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 1   | a loop that accumulates a series; per-component `x`/`y`/`z` code; mirrored branches for left/right or up/down; repeated wrap-around fixes; range sums recomputed per query; float where the domain is integer (or the reverse) | closed form (`n * (n + 1) / 2`); vector or matrix ops; one branch plus a sign or mirror; `((value % size) + size) % size`; prefix sums; the right number type | identity holds on the fuzz range, overflow and rounding edges included |
| 1   | nested scans for a lookup; sorting repeatedly; ad-hoc reachability or grouping; hand-rolled dependency ordering; pairwise interval checks; the same sub-result recomputed          | `Map`/`Set` index; keep order or binary search; BFS, union-find; topological sort; sweep line; memo or DP table                                                    | same output on fuzz; complexity class before → after        |
| 2   | a `switch` on type or kind; feature envy; boolean parameters that select behaviour; inheritance used only to share code (inheriting a parent's default is check 2's cut, not this); flag soup (several booleans tracking one process); callback chains; hand-rolled retry or timeout | a polymorphic method per kind; the logic moved to the data owner; two methods or a strategy object; composition; a state enum plus a transition table; `async`/`await`; one helper owned by the right type | golden-split edge questions answer yes; branch count before → after |
| 3, 5 | booleans whose combinations are partly invalid; parallel arrays kept in sync; a stored value that can be derived; two nullable fields that are null together; a `switch` mapping a kind to constants; string keys for a closed set | one enum or state; one array of records; a getter; one nullable object; a lookup table owned by the type; an enum or class                                        | invalid states can no longer be constructed                 |
| 6   | hand-rolled code the runtime, platform or an installed library already ships                                                                                                     | TS: `Array.from({ length })`, `Map.groupBy`, iterator helpers, `structuredClone`, `Intl`, `URL`, `AbortController`; CSS over JS: `:has()`, container queries, `<dialog>`; C#: LINQ, records, pattern matching; Go: `slices`, `maps`; the installed library's typed surface, read every time | the library's semantics match the contract on every edge case |
| 7   | nested conditionals; manual index loops off the hot path                                                                                                                         | guard clauses; iterator helpers or array methods                                                                                                                  | branch count before → after                                 |
| 8   | special cases for empty, one item or the first call that the general path already handles; parameters with one value at every call site; config that never changes; defensive checks for states the invariant forbids; speculative generality | delete the special case; inline the value; prove the invariant, then delete the check; an empty collection or a real domain value            | readers searched; invariant written in the contract; fuzz covers the edge cases |
| 9   | near-duplicate functions that differ by a constant or a step                                                                                                                     | one parameterized function                                                                                                                                        | fuzz on both old call sites                                 |

An instruction is a statement, declaration, branch, loop, member, field, duplicate block, file or stored datum that does work. The measure is instructions removed, never lines. Every candidate a check finds still passes this table:

| A cut (do it)                                                               | Not a cut (never do it)                                         |
| --------------------------------------------------------------------------- | --------------------------------------------------------------- |
| any check above that removes instructions, or reads better at the same count | folding a named local into its one use                          |
| a query, scan or loop merged when it computes the same result                | inlining a named constant or static (`static #color` stays)     |
| N mirrored fields replaced by one source                                     | joining statements or lines; shorter names                      |
| a subclass inheriting the parent's default (no-op methods) instead of repeating it | a new abstraction that saves fewer instructions than it adds    |
|                                                                             | an override that states the type's own contract (`ToString`, `Equals`, `Accept`) removed because its body equals the parent's today: the parent can change on its own |
| custom code replaced by a platform, stdlib or library call                   | a speed trick that adds instructions (Ask, never Apply)         |

## Rewrite from the contract

Trimming lines inside the old body finds small wins; re-deriving a module from **what it computes** finds the big ones. For every module, from the largest contract-to-code gap down:

1. **Contract,** from the public surface and the callers, never from the body:

   | Field        | Content                                                                     |
   | ------------ | --------------------------------------------------------------------------- |
   | Inputs       | types, ranges, who calls it and how often                                   |
   | Outputs      | values, effects, order guarantees                                           |
   | Invariants   | what is always true before and after                                        |
   | Side effects | I/O, storage, DOM, timers, randomness (seeded or not)                       |
   | Edge cases   | empty, one, maximum, negative, missing, concurrent, the first and last call |

   A contract much shorter than the code is the strongest candidate signal.
2. **Fresh rewrite** in a temporary folder: the simplest program that satisfies the contract, under the same rulesets, without looking at the old body. Then compare:
   - The fresh one is smaller: the difference is accidental complexity, and it is the candidate.
   - The fresh one misses something the old one does: the contract was incomplete. Add the duty and rewrite again. A requirement found this way is why the old code exists; write it down, and it often deserves to become one clearly named method.
3. **Checks 1–9** on both versions, then prove equivalence with probe and fuzz. A difference drops the candidate, becomes an Ask result when the gain is worth the change, or goes to the Bugs list when the contract shows the old code was wrong.

## Stop points (only two)

1. The cut makes a hot path slower (engines, per-frame loops, per-tick code). A loop-invariant hoist such as `const end = starts[cell + 1]` stays.
2. The cut breaks the house approach: the user's instructions and loaded rules, a framework or shared file (proposed only), a frozen surface (wire names, persisted keys, routes).

## Classes

| Class | Meaning                                                                   | Handling                                                                                                                        |
| ----- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Apply | identical behaviour, every rule kept, structure unchanged; any other algorithm, math or approach qualifies, however large | edit                                                                                                                            |
| Ask   | a rule bends, or the **structure** changes (types, files, layers, how parts connect; a rewrite that crosses files) | one item at a time: the before/after, wins and costs, then a short question; applied only after an explicit yes for that item  |
| Ask result | the **result** changes, even slightly (almost the same output, production SQL, wire behaviour) | the most explicit ask: its own question with the exact output diff, never bundled with anything; applied only after a yes for that item |
| Drop  | failed the proof, reads worse, or slower on a hot path                    | kept in the report with the reason                                                                                              |
| Stop  | hits a stop point, or the user said keep; a spot already marked `// Not simplified:` is a stop point | a `// Not simplified: <reason>` comment at the spot, so later runs read it instead of re-proposing                               |

Large changes are allowed, never required: the size of a change decides nothing, only structure and result do. Plan approval is never the yes an Ask needs. A card of the entire-refactor map that was answered yes is that yes, for that card.

Before asking, find out **why the code exists** (git log -S, project memory, roadmap). The user will ask "why do we need that?", so bring the history with the question.

## Procedure

1. **Load** the project's refactor rules and their chain through the Skill tool (inside an entire-refactor agent they are already preloaded). Read the installed library surface (its type declarations) before the first pass.
2. **Gate 0, baseline.** Run the full success check, then the probe, fuzz and hot-path timing baseline (`workflow:refactor` → *Proving behaviour identical*).
3. **Pass.** Read every in-scope file whole; for every module, rewrite from the contract and ask checks 1–9 in order, then the leaf's detectors. The mechanical aids (a dead-member scan, the compiler with `--noUnusedLocals`, a CSS selector-versus-markup scan) cover only checks 8–9; a clean scan says nothing about checks 1–7.
4. **Prove what the probe can't reach** with the differential fuzz (queries included) from the same section.
5. **After each batch,** all of these hold: the fast check, probe hash equal, fuzz equal, the leaf's success check green, and the hot-path timing within noise.
6. **Ask round** for the pass, then mark every Stop with its comment.
7. **Next pass from the first file,** because each cut opens new ones. The loop ends when one full pass gives 0 Apply and 0 new Ask. Inside an entire-refactor agent, make one full pass and return: that skill decides whether another one runs.
8. **UI touched:** drive it in a browser on a scratch origin, both orientations, a full flow (start, finish, restart). Inside an entire-refactor agent, list the touched views instead; entire-refactor's Step 5 runs the check.
9. **Report** one row for **every** module in scope, not only the promising ones: module, contract (one line), check(s), instructions before → after, proof (probe, fuzz cases), verdict (Apply / Ask outcome / Stop reason / Drop reason). Then instructions removed per file and gates passed. Record finished work where the project keeps it (roadmap or its done-memory).

## Red flags: you are about to fail

| Thought                                | Reality                                                               |
| -------------------------------------- | --------------------------------------------------------------------- |
| "No dead members, no duplicates: done" | Those are checks 8 and 9, the least important. Run 1–7 first         |
| "The unused-locals scan is clean"      | It covers only dead code; it says nothing about algorithm or design  |
| "The design is given, I only trim"     | Another design that needs less code is the biggest cut. Look for it  |
| "The diff is −300 lines, great"        | Count instructions removed. Lines prove nothing                       |
| "This local is used once, fold it"     | Not a cut. Leave it                                                   |
| "I'll trim the old body"               | Rewrite from the contract first, then compare                         |
| "Only tests use it, delete it silently" | Ask, with why it was added; keep the proof the test gives             |
| "It's a guard against bad input"       | Trust-boundary guards stay (Stop with a comment)                      |
| "I passed it, no need to note why"     | Every passed candidate gets its `Not simplified:` comment             |
| "One more pass would find nothing"     | Run it. Finished means a pass found 0                                 |
