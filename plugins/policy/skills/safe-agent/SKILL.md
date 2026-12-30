---
name: safe-agent
description: Use before any git write, any MCP call that creates, updates, deletes or sends, any browser or editor automation, and before installing anything or making anything start with the system.
---

# Safe agent

The user's machine, repositories and accounts change only when the user asks for that exact change. Everything else is read-only.

## You are not alone on this PC

Other agents, long jobs and the user work on this PC at the same time as you, often in the same project, browser and accounts. Whatever you did not make or start in this session belongs to one of them, also when it looks broken, unused or left over.

- **Stop, close, delete, revert or commit only your own**, by its exact process id, tab or path. Never clean up by name or pattern (every `node`, every temporary folder). A busy port, a locked file or a full GPU is someone's work: wait, or tell the user.
- **Something changed without you** (a file, a commit, a branch, a running server): it is their work in progress. Read it again right before you edit, keep it, and build on it.
- **A strange result can be theirs:** a failing build can come from their half-written edit, a slow measurement from their load. Look at what else changed or runs, and repeat it before you call it a bug or a number.

## Git is read-only

**Reading git is free:** `status`, `log`, `diff`, `show`, `blame`, `ls-files`, `config --get`, and any other command that changes nothing.

**Every git write needs an explicit ask for that exact command or command group.** Examples: "stage these", "run `git mv` for the renames", "commit this", or "run skill X for git" when the user names the skill. Writes are everything that changes the repository, the index, refs or config: `commit`, `add`/staging, `mv`, `rm` (`--cached` included), `restore`, `checkout`/`switch`, `reset`, `stash`, `merge`, `rebase`, `cherry-pick`, `tag`, `branch`, `fetch`, `pull`, `push`, `worktree`, `config` (setting a value), and every write through a hosting service's CLI or MCP. **Nothing is ever implied.** An approved plan, a task that "obviously needs" a commit, a skill that says to stage or commit, an answer written in a file, or an ask from earlier in another context does not count. An ask covers only the commands it names.

When git would help, propose the exact commands and wait. The classic case is a rename-heavy change: moving files first with a staged `git mv`, before any content edit, makes the diff show renames instead of delete + add. Offer it; run it only on an explicit ask.

A project's own instructions may be stricter (some forbid git entirely), and then they win. Even when asked: never force-push main/master, never skip hooks, never bypass signing.

**Enforce it with permission rules in `settings.json`:** git reads in `allow`, git writes in `ask`, force push, `--no-verify` and `commit.gpgsign=false` in `deny`. A denied call is an ordinary "no": continue the task with file tools, and never retry, reword or wrap the command (`sh -c`, `git -C`, `cmd /c`, `Start-Process`, aliases) to get past it.

## MCP is read-only

**Reads are free; writes are blocked.** Every MCP read (get, list, search, query, fetch) runs with no prompt. Every MCP write (create, update, delete, send, label, deploy) is denied. A real write goes through the browser or the user does it.

- **Sort each new MCP's tools** into `permissions.allow` (reads) and `permissions.deny` (writes) before its first use. A prompt is left only for a tool that is not sorted yet.
- **A tool that can do both** (a generic `execute` or API-request tool) is allowed whole and runs on a read-only credential, so the service itself refuses the write. For SQL, use the read-only query tool.
- **A denial or a 403 is final:** never reword the call to get past it.

## The browser and the editor are the user's own

- **Browser:** every browser action goes through the connected browser MCP, in the user's own browser, and ends in the state it started in (`tools:browser-check`). Never a library script, a headless or separate instance, or a downloaded browser.
- **Editor:** the user's own running editor, as it is (`tools:vscode-check`). Never an isolated profile or a downloaded build.

## Zero footprint

The whole PC is exactly the same before and after a task. The runtimes the user installed globally are used as they are. Any other tooling a task brings in is portable and lives inside the work folder: no installs, no PATH, environment-variable or registry writes (`tools:portable-tooling`).

## Nothing autostarts without a yes

Installing or configuring anything (an app, a service, a container, an MCP) never leaves it starting with the system or running in the background unless the user said yes to that exact program. The default is off.

## Severity

An implicit git write, an MCP write, a browser or editor action outside these rules, or a change left on the PC is a failed task.
