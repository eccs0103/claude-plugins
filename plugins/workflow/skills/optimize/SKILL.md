---
name: optimize
description: Use when the user asks to optimize code, make code faster, run a performance pass, or cut frame, tick, request, GPU or CPU time, in any project and language, with the output kept the same. Page loading and Core Web Vitals are a separate web-performance task.
---

# Optimize

The project's loaded rulesets and detectors apply, and every edit still obeys them. It runs alone, or as the speed part of the `finish` step of `entire-refactor`, which then owns the baseline, the ask rounds and the report.

**Goal: the same output in less time, proven by numbers.** Better math where the algorithm is weak; machine-level fixes where good math runs slow. A change without a measurement is not an optimization.

## Rules

| Rule                                   | Detail                                                                                                                                       |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Output identical                       | Bit-identical by default (probe hash). A float tolerance (for example ≤ 1e-6 per value on GPU output) only when the user sets it for this pass; index-only changes stay hash-identical. |
| Hot paths only                         | Code that runs per frame, tick, request, or item of a full scan. Elsewhere, readability wins.                                                  |
| Find where the time goes first         | Time each stage or layer before choosing a fix. A latency-bound GPU kernel does not get faster from fewer math ops.                            |
| Any approach, however large            | Another algorithm, math, data shape or runtime technique is allowed, never required; with the structure and the output unchanged it passes the measurement gate like any other candidate. |
| Structure changes are asked            | A candidate that changes the structure (types, files, layers, how parts connect) is asked one item at a time and applied only after an explicit yes for that item. |
| Result changes are asked most explicitly | A candidate whose output differs even slightly, or anything users can notice (added latency, lower quality, a changed load time), gets its own question with the exact output diff, never bundled, and is applied only after a yes for that item. Plan approval never counts. |
| Project skills win                     | A project skill's limit beats a detector.                                                                                                   |
| Bugs are reported                      | A slow path that is also wrong goes on the Bugs list; fixing it changes behaviour.                                                            |

## Detectors

| Detector                                           | Fix                                                                     |
| -------------------------------------------------- | ----------------------------------------------------------------------- |
| Work before an early exit that does not need it    | Move the exit first (no side effect or random draw may move with it)    |
| Work whose input did not change (silence, an idle feature, a disabled model) | Skip it and reuse the last result, proven identical       |
| Validation repeated per item of a scan             | Validate once per scan                                                  |
| Lookup constant per kind or type                   | Precompute a table                                                      |
| Index math and bounds checks per neighbour         | Precomputed neighbour lists in the same order                           |
| Division or modulo per element in an inner loop    | Advance incrementally; compute once per outer step                      |
| Allocation per call                                | Reuse a buffer or a scratch object                                      |
| A loop-invariant value computed inside the loop    | Hoist it                                                                |
| A better complexity class (`deep-simplification` check 1) | Applied here when it is not also simpler                          |
| One fixed size or variant for every workload (tile, batch, chunk) | Measure each workload size; choose per call only when the numbers say so |

## Procedure

1. **Baseline.** Success check, probe, and the hot-path timing baseline (`workflow:refactor` → *Proving behaviour identical*). Record the devices when hardware matters. **Done when** all are green and recorded.
2. **Profile.** Time each hot path by stage. **Done when** every hot path has its share of the total.
3. **Candidates.** For the largest shares, first look for another algorithm or approach that removes the cost (deep-simplification checks 1–2), then run the detectors over the hot paths, largest share first. **Done when** every hot path has its list, empty included.
4. **Measurement gate,** per candidate:
   1. State the bar before measuring (for example "−3% on the tick, or drop").
   2. Make it a tiny diff, measured alone: snapshot the tree before and after it.
   3. Benchmark both in alternating rounds; report min and median (or best p10 for noisy ticks).
   4. Prove the output identical (probe hash, or the user's tolerance).
   5. A structural candidate is prototyped in a temporary folder first and enters the project only above its bar.

   **Done when** every candidate is applied or dropped with its numbers.
5. **Verify.** Full success check, probe identical, timings re-measured on every device. **Done when** all match the baseline output and the gains hold.
6. **Report.** One before → after table per hot path, one row per device, with % change. Then the ledger: applied, dropped (numbers and reason: "within noise", "exact but invisible in the tick", "slower", "over the tolerance"), asked, bugs. Record the numbers where the project keeps them (roadmap or memory). **Done when** every candidate has a row.

## Common mistakes

| Mistake                                              | Correction                                                        |
| ---------------------------------------------------- | ----------------------------------------------------------------- |
| An "optimization" claimed without numbers            | Measure alone, alternate rounds, report min and median            |
| Several candidates measured together                 | One diff per measurement; otherwise a loss hides behind a win     |
| A micro-gain that is invisible in the real tick      | Drop it, keep its row with the numbers                            |
| A faster path that adds lines and is within noise    | Drop it                                                           |
| Tuning from one device's numbers                     | Every listed device, or say which ones were not run               |
| Timing while another process loads the machine       | Report "not comparable" and re-run                                |
