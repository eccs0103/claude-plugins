---
name: layered-stash
description: Use when the user says "layered stash", "stash in layers" or names this skill, or asks to split uncommitted work into stash entries they pop, check and commit one at a time.
---

# Layered stash

The user reviews a big change one kind of change at a time. They pop the top stash entry, read its diff, commit it, and pop the next. The ask "do layered stash" authorizes the git commands of this procedure and nothing else: never commit, branch or push.

## A layer

1. One kind of change, named by its own words: `Layer 1: Keywords static and this`, `Layer 2: Rename rules and nodes`, `Layer 3: Script types`.
2. Split by lines and even symbols, not by files: one file may give lines to several layers.
3. Order: foundations first (renames, new words), then the feature, then what follows it (headers, snapshots), then tests, then docs. Layer 1 is popped first.
4. Each layer builds on the ones before it. Tests may stay red between layers; the build should not, so build every state.

## Procedure

Git's own commands only; every file lives in a temporary folder outside the project, and the project is touched only at step 6.

1. **Plan** the layers as a table: layer, kind of change, files or lines. Show it in the report.
2. **States.** Extract `git archive HEAD` into a scratch folder. Apply layer 1, copy the folder as state 1, apply layer 2, and so on. A file whole in one layer is copied from the project; a mixed file is written by hand for each state. The last state must equal the project's working tree.
3. **Build** every state (`dotnet build`, `npm run build`, …).
4. **Trees.** For each state: `GIT_INDEX_FILE=<scratch>/index git --work-tree=<state> add -A`, then `git write-tree`. Prove the last tree equals the working tree's tree (the same two commands on the project).
5. **Entries.** For layer k, base tree T(k-1), layer tree Tk (T0 is `HEAD^{tree}`):
   - `B = git commit-tree T(k-1) -p HEAD -m base`
   - `I = git commit-tree T(k-1) -p B -m index`
   - `W = git commit-tree Tk -p B -p I -m "Layer k: …"`
   - `git stash store -m "On <branch>: Layer k: …" W`: VS Code lists only entries whose message starts with `On <branch>: ` (its regex `(WIP\s)?on\s([^:]+):\s`), as `git stash push` writes them
   Store the last layer first and layer 1 last, so layer 1 is on top.
6. **Clean** the project back to HEAD, as `git stash push` would: `git restore --staged --worktree .` and delete the new untracked files of the layers. Ignored files stay.
7. **Prove** with `git stash list` and `git stash show -p stash@{0}`: the top shows layer 1 only.

## Gotchas

| Seen                                                                 | Do                                                                                     |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| A state does not build: callers still use a changed signature        | The lines a caller must change to compile go into the layer that changes the signature |
| `sed` on lines full of `\"` and `\n` silently matches nothing        | Check every state with `diff` against the one before; write mixed files with Edit      |
| `git restore --staged --worktree .` also deletes files that were only staged as new | Expected: they live in the entries; list `git status` after cleaning            |

## Why entries are built this way

Each entry's base is the previous layer's state, so a pop after the previous layer was committed is a clean apply showing only its own layer. Plain `git stash push` per state bases every entry on HEAD and conflicts where layers touch neighbouring lines.

## Report

The layer table, the stash list, and one line: "Pop `stash@{0}`, check, commit, repeat."
