---
name: golden-split
description: Use when the user says "golden split", marks a project or folder for it, asks about god classes, one-method splinter classes or how classes are grouped into files, and before planning any change that adds or moves classes or files.
---

# Golden Split

The project's loaded rulesets and the guardrails of `workflow:refactor` apply unchanged; step 6 below runs the detectors on the touched files.

**Before design, not only for refactors.** Any plan that introduces or moves classes or files loads this skill first and states its class and file verdicts, so new code lands on the golden edge instead of waiting for a later refactor. Names the user gives in a request are examples: choose better ones under the loaded naming rules.

The scope is what the user marked: a project, a folder, a layer. "Class" means the language's unit of behaviour over data: a TS or C# class or record, a Go type with its methods.

## The golden edge

A class is **golden** when it sits on the edge between two failures:

- **God class**: it carries two ideas. Pull one more duty in from a neighbour and it gets worse.
- **Splinter**: one idea is spread over two classes, or a class owns nothing of its own. A class per action is as wrong as a class per subsystem.

Two questions per class, both must answer *yes*:

1. **Add test:** if the nearest neighbour's duty moved in, would this class now hold two ideas?
2. **Remove test:** if any method or field group moved out, would one idea end up split across two classes, or leave a remainder that owns no data?

Single responsibility means *one reason to change*, never *one method*.

## Class signals

| Signal                                                                                                                          | Verdict                                                           |
| ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| The caller passes it the same inputs on every call, so it owns no data (`tax.read(price, country, date, rate)` from a facade) | splinter: merge the parts into the class that owns those inputs   |
| The caller asks A for data only to hand it to B about A's own output (`print(report.build(data), report.columns)`)                  | B's logic belongs on A                                            |
| One method, one caller, no state the caller couldn't hold (a 15-line `report()` wrapper)                                        | merge into the caller, when it is the caller's own duty           |
| After construction it only holds fields that another class uses (a pair of buffers someone else encodes)                        | give it the behaviour over those fields (`encode()`), or merge it |
| A constant that tunes class X is declared in caller Y                                                                           | move the constant to X                                            |
| Two ways to read one fact (`Cart.size` and `Order.count`)                                                                    | keep one                                                          |
| Field groups used by disjoint method groups; two independent clocks, sources or reasons to change                               | god class: split along the data seam                              |
| Data with different lifetimes (one connection shared by ten requests vs per-request state)                                          | a real seam: keep them split                                      |
| It owns state, has more than one operation, and merging it with any neighbour would mix unrelated concerns                      | golden: keep                                                      |
| A record or other data carrier whose fields other classes run logic on (`Parameter` before `Accepts`)                    | anemic: move that logic onto it                                   |
| A C# `static` class of pure functions on one idea (`Mangler`, `TypeHelper`): C# has no free functions                    | a static class on one idea: judge the idea, not the missing data  |
| A C# `partial` class spread over files (`Runtime` before it became `GlobalModule` and `SystemModule`)                    | a split hidden as one class: each part becomes its own class      |
| A `partial` that a source generator requires (`[GeneratedRegex]`, `[LibraryImport]`; `Lexer`)                            | language-imposed: keep                                            |

Merge into the class that owns the data. A merged class keeps its name unless the name no longer fits what it holds (a "Spectra" class that now also yields a waveform gets renamed). Frozen surfaces from the refactor guardrails keep their names and shapes.

## File signals

- **Same file** when a class is used only by one other class as part of that class's concept. The helper stays unexported (a step record inside its graph).
- **Same file** when the classes are a family of sibling variants (layers, shader passes, commands, tools).
- **Same place** for two things of one kind: two shared-buffer views live side by side, not in two layers.
- **Own file** for everything else. The approach chain's folder layers (`models/`, `services/`, …) still decide the folder. A file never spans two folder layers or two runtimes (main thread vs worker entry).

Fewer files is a result, never the target.

## Length

**A split ends with fewer lines than before.** Measure each one: the lines of every file it touches, before and after.

| A split that ends longer | Do |
| ------------------------ | -- |
| First                    | Look at what grew. Usually it is wrapping (imports, headers, blank lines, declarations), not working code: put classes with one user back into that user's file, merge the thin ones, and measure again |
| Still longer             | Undo it and show it as its own card: lines before and after, what grew, and why the split is worth it |
| The user says yes        | The yes covers that one split and nothing else |
| More than 3 for every 100 splits | The splitting itself is wrong: stop, go back to the verdicts, and split again |

Example: 4 files became 16 and 3001 lines became 3332. Working code changed by −3; imports, blank lines, brackets, declarations and region marks grew by 334. The classes were right and the files were not.

## Procedure

Every step ends on its criterion.

1. **Baseline.** Run the project's success check (build + tests) and record the exit codes. Build the behaviour proof (`workflow:refactor` → *Proving behaviour identical*) and record its baseline. *Done when both are green and recorded; red stops the run.*
2. **Inventory.** For every class in scope, list its fields, public operations, callers (by search) and file. *Done when no class in scope is missing.*
3. **Verdicts.** Run the two edge questions and the signal table on each class, and the file signals on each file. *Done when every class and file has a verdict (keep / merge into / split into / move to) and the signal that fired.*
4. **Plan.** Show the verdict tables, the file map after the change, and the known issues you will not fix. Cross-file moves are the point of this skill, so the approved plan authorizes them. Inside an entire-refactor agent the plan is the map: one card per split, merge or move, answered one by one before the first edit. A card with a yes is applied whole, across files too; a refused one is left as it is. *Done when the user approves.*
5. **Apply, one area at a time** (models → core services → runtime and workers → view → wiring and settings → styles):
   - Move bodies verbatim. Diff each moved class body against its source and require it to be identical.
   - Then make the planned change.
   - Then run the fast check and the probe. Red: restore the files as they were before this split, and make it again in smaller steps.
   - Then measure its length (*Length* above).

   *Done when each area typechecks, its probe matches the baseline, and no split is longer without its own yes.*
6. **Sweep.** Run the loaded refactor rules' detectors on every touched file, plus `workflow:refactor` → *Universal detectors*. *Done when every hit is fixed or kept with a reason.*
7. **Verify.** Run the full success check plus every probe. *Done when everything is identical to the baseline.*
8. **Report.**
   - Counts: classes before → after, files before → after, net lines.
   - A merged table with the signal behind each merge, and the kept list with why each is already golden.
   - Plan deviations, and known issues not fixed.
   - Files whose identity survived a rename, with the `git mv` you would offer.
9. **Memory.** When the project keeps a file-map memory, update it to the new class map.

## Common mistakes

| Mistake                                                         | Correction                                                     |
| --------------------------------------------------------------- | -------------------------------------------------------------- |
| Splitting until each class has one method ("one job per class") | One reason to change; run the remove test                      |
| A god class kept because "it is one idea", with no test shown   | Write down both edge questions with the field groups each method uses |
| One file per class by habit                                     | A class with one user stays in that user's file                |
| A facade that forwards the same arguments to N parts            | The facade owns the inputs; the parts become its private state |
| Merging classes with different data lifetimes to cut file count | A lifetime difference is a seam; file count is a result        |
| Moving code and editing it in the same step                     | Verbatim move, diff, then change                               |
| A probe that hashes absolute time and "fails" on unchanged code | Hash relative values; prove determinism first                  |
| Renaming everything touched                                     | Rename only a merged class whose name no longer fits           |
