---
name: refactor
description: Use when the user asks to refactor, "do refactoring" or "bring the code to the rules" in a file, folder or project, rules only. For every step at once (structure, simplify, speed) use entire-refactor.
---

# Refactor

This skill holds the **procedure**: how to audit an existing project against its rulesets, mend every violation, and prove nothing broke. The **rules** stay in the loaded approach skills and the user's instructions (`CLAUDE.md`, `AGENTS.md`), and are never restated here. The audit list is built from whatever rulesets are loaded, so a rule added tomorrow joins the next run without editing any refactor skill.

The loaded skills plus the user's instructions are the ruleset. A rule that lives only in another language's skill is not in the ruleset and is never applied. With nothing loaded, the *Universal detectors* below are the ruleset.

---

## Guardrails

- **Behaviour stays identical.** A fix that changes what the program does at runtime is *Semantic* (see Step 4) and is proposed, not applied.
- **Type relations stay.** An is-a relation (base class, interface) is design. A duplicate or shadowed member inside a hierarchy is fixed within that hierarchy, or proposed; the relation itself is kept.
- **Uniform surface.** A change covers the whole family it belongs to: every sibling type, every site of the pattern, every member of the helper family. Every finding names its universal form and its coverage (`covered / total`); anything less than the whole family is not made. A new member earns its place by serving the whole surface, the way `instanceof` serves every type; a member with one consumer is a one-off. Code keeps the primary syntax its family already uses, so siblings read alike and later edits copy the right form. A spot that breaks its family's shape for a measured cost (speed, allocations, a language limit) stays inside its class, keeps the public API unchanged, and carries the project's marker for kept exceptions (none defined: a ledger row with its number); a sweep keeps a marked spot as it is, and its form is never copied to the siblings.
- **Frozen surfaces keep their identifiers.** A package's public API, wire and serialised names (`$type` strings, JSON tags, DB columns, protobuf fields, route paths), persisted keys, and anything a project doc (`CONTRIBUTING.md`, `README.md`) declares as contract. A rule violation on a frozen surface is listed in the ledger, never renamed.
- **Generated, vendored and data directories are untouched:** `node_modules`, `dist`, `bin`, `obj`, `vendor`, migrations, lockfiles, and anything a project `CLAUDE.md` marks as never-modify (for example `resources/data`).
- **The user's words win.** "Only naming" narrows the run to that rule; "apply everything" promotes Semantic and cross-file Structural findings to applied.

---

## Procedure

Every step ends on a completion criterion. The step is done when the criterion holds, not before.

### Step 1 — Baseline

Run the project's success check: build, then every test, through the project's own entrypoint, in this order: a compose file, a launch configuration, then the project's own script. Use the project's scripts, never the underlying compiler directly.

**Done when** the command and its exit code are written down. A red baseline stops the run: report the failure and ask. Refactoring on red hides which change broke what.

### Step 2 — Build the audit list

The audit list is one row per rule, drawn from:

1. The user's instructions (`CLAUDE.md`, `AGENTS.md`): every rule that states a checkable requirement.
2. Every skill in the loaded chain. Take each **Pre-Write Checklist** item where a skill has one; otherwise each rule heading or bullet that states a checkable requirement.
3. The project's own `CLAUDE.md` and contributor docs, for frozen surfaces and local overrides.
4. The *Universal detectors* below.

**Done when** every row names its source and no rule from a loaded skill is missing from the list.

### Step 3 — Sweep

Find every violation of every row across the scope: git-tracked files of the leaf's language, minus the excluded directories. Mechanical rules use a search, the compiler or a throwaway script (the leaf gives the recipes). Judgment rules (naming, design) use a candidate search and a verdict on each candidate.

Work **per rule**, jumping through search results. Read a file only where a rule hit it.

**Done when** every row has a count, zero included, and every non-zero row has `file:line` for each finding.

**Coverage gate.** Before Step 5, write one table with a row per in-scope file and a column per rule, each cell a count or `0`. A file with an empty cell has not been swept, and the run fails until it has one. The scope is every file the user did not exclude by name: framework copies, configs, workers, Node entries and dev plugins are in scope like any page script (their fixes may be *proposed*, but they are swept).

### Step 4 — Classify

| Class          | Examples                                                                                                               | Handling                                                          |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| **Mechanical** | names, syntax bans, top-level bindings to class members, hoists, debug leftovers, hand-wrapped lines                   | applied                                                           |
| **Structural** | guard clauses, extracting small functions, moving behaviour onto its type                                              | applied when contained in one file; cross-file moves are proposed |
| **Semantic**   | absence and fabricated defaults, error handling, `Math.floor` vs `Math.trunc`, anything that changes runtime behaviour | proposed only                                                     |

A finding on a frozen surface is *proposed* whatever its class.

**Done when** every finding carries a class.

### Step 5 — Fix by rule

One rule per pass. Pass order, so each pass leaves less for the next: **the leaf's Pass 0 when it has one → syntax bans → names → globals and constants → language patterns → structural → formatter** (`gofmt`, `dotnet format`) **last**.

After each pass run the fast check (typecheck or compile) and fix forward until green. Count what changed.

**Done when** each applied class has been through its pass and the fast check is green after each one.

### Step 6 — Verify

Run the full success check from Step 1, then re-run every detector.

**Done when** the success check is green and every row reads `0 remaining` or `kept: <reason>`. Valid reasons: frozen surface, external API name, a documented project exception, or a language-imposed form.

### Step 7 — Report the ledger

```
| Rule (source)                          | Found | Fixed | Kept (why)               | Proposed          |
| Guard clauses (universal)              |    12 |    12 | 0                        | 0                 |
| Dead member or export (universal)      |     6 |     5 | 1 (public API)           | 0                 |
| Absence (universal)                    |     4 |     0 | 0                        | 4 (needs a call)  |
```

Add the baseline and final success-check results, then list each Proposed item with the fix you would apply.

**Audit-only mode.** When the user asks to check, audit or report, stop after Step 4 and deliver the ledger with `Fixed` empty and everything in `Proposed`. No file changes.

---

## The naming pass

A naming rule judged by feel runs as a worklist plus a verdict on each name.

1. **Collect** every name a declaration introduces: locals, parameters, fields, properties, methods, object-literal keys, CSS custom properties, authored JSON keys, shell and config names. The leaf lists the declaration forms of its language.
2. **Judge** each candidate with the loaded naming rule. Write one verdict per name. Leave alone: names owned by the platform or a library (`getElementById`, `baseURI`) and frozen surfaces.
3. **Rename** each failing name the way the naming rule says.
4. **Apply** each rename to every reference in one edit pass, with word boundaries. Check that the new name does not collide in any scope where the old one was visible.
5. **Confirm** with the fast check.

---

## Proving behaviour identical

Every refactor kind proves behaviour with this one method.

- **Existing tests** count as proof when they cover the touched classes. Otherwise use throwaway probes in a temporary folder outside the project, deleted afterwards.
- **What a probe does:** it drives the touched classes through their public surface with seeded inputs (an LCG), error messages included, and hashes every output (FNV-1a over the raw bytes).
  - Time-driven code gets a fake clock: override the time source, and for a worker, use a wrapper module that sets the clock and then imports the real worker.
  - Hash relative values only. Absolute timestamps change per process or page load.
- **Baseline:** a clean working tree is HEAD, so the probe runs on it before the first edit. A dirty tree needs the untouched commit: `git archive HEAD | tar -x -C <temporary folder>/head` is a read-only git command. Link `node_modules` (or the language's equivalent) as a junction or symlink, and run the copy with the project's own command on its configured port while the real one is stopped (stopping a server you did not start needs the user's yes). Leave the user's working tree and git state alone: no stash, no worktree.
- **Compiled languages** need no link: build the archived copy in the temporary folder. The project's own runs are often proof enough when they compare output byte for byte before and after.
- **One probe for both sides,** through an adapter that tolerates the old and the new shape. Bundlers reject a literal `import()` of a path missing on one side, so build such paths from runtime strings.
- **Trust the baseline only after determinism:** run it twice in separate processes or page loads, and require identical results.
- **Hot paths** get a timing baseline too: minimum of several runs. When another process loads the machine (check the process list), report the timing as not comparable instead of trusting it.
- **Clean up:** stop exactly what you started (a stopped `npm` task can leave its child server alive, so check the port). Remove the junction as a link before deleting the copy. Delete every probe and fuzz file.

### Differential fuzz

The probe proves fixed scenarios. The fuzz proves the whole input space a module's contract names.

1. **Generator:** a seeded LCG produces inputs inside the contract's ranges, and every edge case from the contract is listed explicitly before any random case is drawn.
2. **Stateful code:** generate a random sequence of public operations (create, mutate, query, dispose), not single calls; hash the observable state after each operation.
3. **Two sides:** run the old copy and the working tree under the same seed, through the one-probe adapter above.
4. **Size:** at least 10,000 cases or operations per module, more for math and algorithm changes; time-driven code uses the fake clock.
5. **On mismatch:** print the seed and the first differing input; reproduce it with that seed alone; decide whether it is a dropped candidate or a bug in the old code (a bug is reported, never silently fixed).
6. **Queries** the probe can't reach run old and new side by side on the same rows in a local database (wrangler `getPlatformProxy` for D1), edge cases included (no rows, a missing row), and the query plan still uses the same index.

---

## Universal detectors

These say where to look and how to classify. A loaded rule that says otherwise wins.

| Rule                      | Where to look                                                                                                                                                                                                                                                                                                                                                                                                                               | Class                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Guard clauses             | `else` after `return` or `throw`, nesting three deep or more                                                                                                                                                                                                                                                                                                                                                                                | Structural                                       |
| Small functions           | a function doing more than one job; a comment banner separating phases inside it                                                                                                                                                                                                                                                                                                                                                            | Structural                                       |
| No anemic models          | a type that is only fields and getters, with its logic living in callers                                                                                                                                                                                                                                                                                                                                                                    | Structural (single file) / proposed (cross-file) |
| Absence                   | fabricated defaults (`?? ""`, `?? 0`, `= default!`, `!`, `return default;`, sentinel returns)                                                                                                                                                                                                                                                                                                                                               | Semantic                                         |
| Debug leftovers           | `console.log`, `fmt.Println`, `Console.WriteLine` and similar on production paths                                                                                                                                                                                                                                                                                                                                                           | Mechanical                                       |
| Dead member or export     | every getter, method, field and export with zero readers (search each one)                                                                                                                                                                                                                                                                                                                                                                  | Mechanical                                       |
| Wider than its readers    | every member, accessor half (`get` / `set`), type and export whose readers (search each one) all sit in a narrower place than its access: own class → `private`, own file → file scope, own assembly → `internal`; narrow to the tightest access that covers every reader: C# `private` / `private set`, TS `#member` or no export, Go lower-case; a member read only by tests is narrowed too, and its tests go through the public surface | Mechanical (a published API: proposed)           |
| Dead guard                | a condition made impossible by validation upstream; prove the invariant, then delete                                                                                                                                                                                                                                                                                                                                                        | Structural                                       |
| Duplicate shape           | the same loop, scan, guard or try/catch twice: one owner, on the class whose duty it is                                                                                                                                                                                                                                                                                                                                                     | Structural                                       |
| Two ways to read one fact | a static and an instance getter, or a field and a derivation, for the same value                                                                                                                                                                                                                                                                                                                                                            | Structural                                       |
| Forwarding wrapper        | a method that only forwards, or only spawns and returns: inline it                                                                                                                                                                                                                                                                                                                                                                          | Structural                                       |
| One-purpose parameter     | a parameter read only to derive one fact available elsewhere                                                                                                                                                                                                                                                                                                                                                                                | Structural                                       |
| Repeated declarations     | duplicated CSS or config blocks; merge only when the merged form reads better                                                                                                                                                                                                                                                                                                                                                               | Structural                                       |
| Standard-over-custom      | a hand-written helper that duplicates a platform or library one                                                                                                                                                                                                                                                                                                                                                                             | Structural                                       |
