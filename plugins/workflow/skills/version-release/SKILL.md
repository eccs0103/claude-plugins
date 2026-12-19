---
name: version-release
description: Use when the user asks to release, bump the version, prepare a release, or update CHANGELOG.md and README.md from history, in any project and language.
---

# version-release

Derive user-facing release notes from committed git history, update every version reference in the project, rewrite `CHANGELOG.md` and `README.md`, verify the build, and hand the git commit off to the user.

**This skill is fully self-contained and ecosystem-agnostic.** It does not extend or depend on any other skill.

---

## Guardrails

Never run `git add`, `git commit`, `git tag`, `git push`, `npm publish`, or any equivalent publish command. Never invent changes — every bullet in the release notes must be traceable to an actual diff. Leave all git and publish operations to the user.

---

## Step 1 — Find the current version

### Primary anchor — the project's version record

Take the first that the history shows:

1. **Pure-semver commit subjects** (a release commit titled `1.4.0`):

   ```bash
   git log --pretty=%s | grep -E '^[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -1
   ```

2. **Tags:** `git describe --tags --abbrev=0`.
3. **The manifest** version (Secondary anchor below), or the top `CHANGELOG.md` heading.

### Secondary anchor — locate every in-tree version manifest

Grep the repo for the current version string to find all files that need updating. Do not assume any particular file exists — detect what is actually present:

| Ecosystem         | Where to look                                                                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| npm / VS Code ext | `package.json` `"version"` field; also `package-lock.json` if it exists                                                                                      |
| .NET              | `<Version>` or `<VersionPrefix>` in `*.csproj` or `Directory.Build.props` — **often absent in app repos** (version lives only in commit subject + CHANGELOG) |
| Python            | `pyproject.toml` `[project] version` or `__version__` in a source file                                                                                       |
| Rust              | `Cargo.toml` `[package] version`                                                                                                                             |
| Other             | A plain `VERSION` file, or **none** — commit subject is the sole record, which is fine                                                                       |

Search **every** file, never a list of extensions: a version also hides in HTML (`<meta name="generator">`), source constants, workflow files and deploy configs. `git grep` skips gitignored folders (`node_modules`, `dist`) by itself:

```bash
git grep -nF --untracked "<current-version>" -- . ':!*lock*' ':!CHANGELOG.md'
```

Record every location found. If nothing is found, the commit subject + CHANGELOG are the version — proceed without any manifest update.

---

## Step 2 — Determine the target version and commit range

Choose the mode that applies:

**Mode A — New release** (the proposed new version doesn't appear as a CHANGELOG heading yet, or the user explicitly names a new version): the range is every commit after the last version whose heading already appears in CHANGELOG.

**Mode B — Fix an existing release** (the top CHANGELOG entry already matches the current version but the notes are missing or wrong): the range is every commit carrying that version subject (and any in-between) since the previous distinct version.

Find the previous distinct published version to bound the range. With pure-semver commit subjects:

```bash
# All pure-semver commit subjects in log order, deduplicated:
git log --pretty=%s | grep -E '^[0-9]+\.[0-9]+\.[0-9]+$' | awk '!seen[$0]++'
```

Consecutive commits with the same version subject are WIP commits for the same release — treat as one unit. The range start is the *last commit of the previous distinct version*:

```bash
git log --oneline --format="%H %s" | grep -m1 "^[a-f0-9]* <PREV_VERSION>$"
```

Then list every commit in the range:

```bash
git log --oneline --format="%H %s" <prev-hash>..HEAD
```

With tags, the range is `<previous tag>..HEAD`.

---

## Step 3 — Read and classify every diff in the range

```bash
git diff --stat <prev-hash> HEAD          # aggregate overview
git show --stat <hash>                    # per-commit file list
git show <hash>                           # full diff for a commit
git diff <prev-hash> HEAD -- <file>       # confirm a specific change
```

Classify every change as one of:

- **User-facing** — added, renamed, removed, or changed a publicly visible surface: public API exports, HTTP endpoints, CLI flags/commands, config keys, public types or type signatures, runtime behaviour observable from outside the project, new modules or packages. **These become changelog bullets.**
- **Internal-only** — build config, tooling, test-only files, formatting, refactors that don't touch the public surface, CI changes. **These produce no bullets.**

When uncertain, check whether the diff touches `export` statements, public method signatures, or documented behaviour in source files (not test files).

---

## Step 4 — Infer the version bump and confirm with the user

### Post-1.0 (standard SemVer)
- Breaking change → bump **major** (e.g. 1.4.0 → 2.0.0)
- Additive features only → bump **minor** (e.g. 1.4.0 → 1.5.0)
- Bug fixes / patches only → bump **patch** (e.g. 1.4.0 → 1.4.1)

### Pre-1.0 (common practice for libraries not yet at 1.0)
- Any breaking change → bump **minor** (e.g. 0.11.x → 0.12.0)
- Additive features and/or fixes only → bump **patch** (e.g. 0.11.1 → 0.11.2)

**Propose the version number to the user and wait for confirmation before writing anything.** If fixing an already-documented version, confirm whether to overwrite the existing CHANGELOG entry.

---

## Step 5 — Write the files

### Version manifest(s)

Update the version field in **every location found in Step 1**. If no manifest exists, skip this sub-step — the commit subject is the version of record.

- `package.json` → set `"version"` only; do not touch other fields.
- `package-lock.json` → update the root `"version"` and `"packages"."".version` entries if the file exists; do not regenerate it.
- `.csproj` / `Directory.Build.props` → update `<Version>` or `<VersionPrefix>` only.
- Any other manifest found → update its version field only.

### `CHANGELOG.md`

Insert a new section at the very top (above all existing entries), or replace the existing entry for that version if one already exists. Match the format the file already uses. A new file, or one with no clear format, uses this one:

**Default entry format:**

```markdown
## X.Y.Z (DD.MM.YYYY)
- Added `Api.Name(arg)` — short description of what it gives the consumer.
- Added [module-name](./path/to/file) module.
- `Existing.api()` now does X instead of Y — describe the externally observable change.
- **Breaking:** Removed `Foo.bar`. Use `Baz.qux` instead.
- **Breaking:** Renamed `OldName` to `NewName`. Update all imports/references.
```

Default rules:
- Date in `DD.MM.YYYY` format (European dots, zero-padded).
- Flat bullet list — no sub-headings (no "Added / Changed / Fixed" sections).
- Order: additions → behaviour changes → breaking changes last.
- All API names, types, and code in backticks.
- New modules/files linked as `[name](./repo-relative/path)`.
- Breaking changes **always** include what to use instead (migration path).
- Only user-facing changes; internal-only diffs produce no bullet.

### `README.md`

For each user-facing change in the diffs, update the corresponding hand-written section:

- **Removed API/command/endpoint** — delete the paragraph or item that documents it.
- **Renamed API/class/command** — find-and-replace old name with new in prose and code examples.
- **New API/command/endpoint** — add a description in the relevant section matching surrounding style.
- **Changed signature/behaviour** — update example and prose to match.

Do **not** touch dynamic version badges (shields.io or equivalent — they update automatically).

After editing, report any README section that documents something changed by the diffs but that you couldn't confidently auto-sync (complex prose needing human judgment), so the user can review those manually.

### Don't-forget — catch stale version references

Re-grep **every** file for the *old* version string to confirm nothing stale remains (same command as Step 1, never narrowed to a list of extensions):

```bash
git grep -nF --untracked "<old-version>" -- . ':!*lock*' ':!CHANGELOG.md'
```

Each hit is either a reference to update or a third-party version that only happens to match (a dependency's own `3.0.0`): name which one it is. The `package-lock.json` root entries are checked by hand (below), since the pathspec skips lock files.

Also check for project-specific release-tied references that vary by ecosystem:
- npm: `package-lock.json` root `version` + `packages."".version`
- VS Code extensions: `package.json` publisher/version already handled; check `CHANGELOG.md` format matches VS Code marketplace conventions if relevant
- .NET: assembly version attributes in source if any; NuGet `.nuspec` if one exists
- Docs-site configs, API-collection version vars, deploy manifests — scan for anything that pins the version string explicitly

Report anything ambiguous or project-specific that needs human attention.

---

## Step 6 — Verify the build, then hand off

Run the project's success check, through its own entrypoint in this order: a compose file (`docker compose up --build`), then the launch configuration's build task, then the manifest script. Manifest scripts by ecosystem:

- `package.json` with a `"test"` script → `npm test`
- `package.json` with only a `"build"` script → `npm run build`
- `*.slnx` / `*.sln` → `dotnet test <solution-file>`
- `*.csproj` (no solution) → `dotnet test <project-file>` or `dotnet build` if no tests
- `Makefile` → `make test` or `make build`
- Other ecosystems → use the equivalent documented test/build command

The command must exit `0`. If it fails, diagnose and fix before reporting done.

Then present (do not execute) the git commands the user should run to finalise the release:

```
git add <every file you changed>
git commit -m "<the subject the project uses for releases, for example X.Y.Z>"
```

List the exact files changed in the `git add` line. Summarise what was written and flag anything that still needs manual attention.
