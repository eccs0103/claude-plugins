---
name: atomic-commits
description: Use when the user asks to commit their uncommitted work as separate commits, "group changes", "commit in atomic steps", or to split mixed changes in one file into separate commits.
---

# Atomic commits

Running this skill is the user's explicit ask, in the repository they named, for every git write its steps use: `add`, `apply --cached`, `hash-object -w`, `update-index` and `commit`. Nothing is pushed.

The goal is an **atomic** history: each commit holds exactly one change, and its title says how much that change matters.

## Steps

### 1. Read the state

- `git status -sb --porcelain=v1 -uall` for the file list, `git diff` (and `--cached`) for the content, `git log -1 --format=%s` for the last version.
- When the status line says `behind`, or the user may have committed elsewhere, ask the user to pull first: two clones numbering from the same last version produce duplicate versions.
- Anything already staged was staged by the user on purpose: ask whether it is one change before folding it into a commit.

Done when every changed path has been read in full.

### 2. Split into changes

A **change** is one coherent update: one rule, one feature, one fix, one memory topic, one upstream refresh of vendored files. Read the diffs, not the file names: one file can hold several changes (two unrelated rules added to one file), and one change can span many files (a fact plus its index line; a vendored refresh with renames across folders).

Rate each change by its **weight**, which decides the version bump. Use the repository's own convention when its history or docs show one; otherwise:

| Weight | Bump | Changes |
|---|---|---|
| high | major (`2.3.0` → `3.0.0`) | a breaking change: a rule, contract or public surface added, changed or removed |
| medium | minor (`2.3.0` → `2.4.0`) | a feature or a new piece of content |
| low | patch (`2.3.0` → `2.3.1`) | fixes, typo or wording fixes, data and state updates, vendored refreshes |

A change that mixes weights takes the highest.

Done when every changed line belongs to exactly one change and every change has a weight.

### 3. Stage one change

Stage only the current change, picking the method by how it sits in its files:

- **Whole files**: `git add -- <paths>`; use `add -A -- <folder>` when the change deletes or renames files inside a folder, so renames stay renames.
- **Separate hunks of one file**: write `git diff -U0 -- <file>` to a patch in a temporary folder, keep only the change's hunks (each starts at an `@@` line), then `git apply --cached --unidiff-zero <patch>`.
- **Changes on the same or adjacent lines**: build the file as it should be after this change alone (`git show HEAD:<file>` into a temporary folder, then apply this change to that copy), then `blob=$(git hash-object -w --path=<file> <copy>)` and `git update-index --cacheinfo 100644,$blob,<file>`.

The patch and blob methods write only the index: the working tree keeps every change, and the rest shows up as unstaged for the next commit.

Done when `git diff --cached` shows this change and nothing else.

### 4. Commit it

- Version: the last version bumped by the change's weight, when the repository versions its commits (the last version is in `git log -1 --format=%s`); otherwise none.
- Title: the repository's own commit-title convention; otherwise `<version> - <description>`, for example `2.4.0 - parser: accept trailing commas`. The description names the area and what changed.
- Body: what changed and why, written from the diff (dates, quotes and decisions it records), then the attribution trailer the session's instructions give.
- `git commit -F -` with a quoted heredoc, so backticks and `$` survive.

Then go back to step 3 for the next change.

## Finish

Done when `git status --porcelain` is empty, or lists only paths the user said to leave out. Report the commits as a table (version, title, weight). Pushing is a separate ask: offer `git push`, and run it only when the user says so.
