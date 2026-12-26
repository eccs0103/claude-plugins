---
name: dotclaude-sync
description: Use when ~/.claude is (or should become) a git repo shared by several machines, when setting up or repairing a PC, adding a new machine, adding a service or MCP, when an MCP server or plugin is missing or fails to connect, when a skill exists on one machine but not another, or when a question depends on what syncs between machines.
---

# Claude home sync

`~/.claude` is a git repo shared by every machine the user works on. Every PC is just one machine in `~/.claude/machines.json`. Nothing in scripts or skills names a PC.

## machines.json

| Key        | Holds                                                                                              |
| ---------- | -------------------------------------------------------------------------------------------------- |
| `machines` | one entry per PC: `name`, `home` (user folder), `roots` (folders that hold projects)               |
| `aliases`  | pairs of project paths (relative to a root) that are the same project under different names        |

- **The current machine** is the entry whose `home` equals the user folder of the running process.
- **A memory folder's name** is the project path with every non-letter, non-digit character turned into `-` (`D:/Projects/Shop` → `D--Projects-Shop`). So `roots` alone tell which memory folders belong to which machine.
- **The same project on two machines** pairs by its path under a root: equal, or one ends with the other (`Work/Client/Shop` ↔ `Shop`), or listed in `aliases`.
- A project exists on a machine only if the user works on it there. A missing folder is normal.

## What syncs

| Syncs (git)                                                                                                   | Does not sync                                                                                   |
| ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `CLAUDE.md`, `rules/`, `skills/`, `hooks/`, `commands/`, `agents/`, `docs/`, `settings.json`, `keybindings.json`, `machines.json`, `projects/*/memory/` | `plugins/` (each machine installs them; `enabledPlugins` records which), `~/.claude.json` (holds `mcpServers`), `.credentials.json`, environment variables, `state/`, `skills/synced/` (the account's built-in skills: every paid account gets the same set) |

- The repo's `.gitignore` keeps out everything machine-specific: `history.jsonl`, `cache/`, `sessions/`, `projects/**` except `projects/*/memory/`, `plugins/`, `.credentials.json`, `state/` and the other runtime folders.
- Vendored skills (copies of other people's skills) live in `skills/`, so they sync but never auto-update. Plugins never need git: each machine installs them once and their marketplaces update them.
- **A plugin skill missing on one machine:** compare `settings.json` → `enabledPlugins` with `plugins/cache/` before assuming it was deleted. Example: the `mattpocock-skills` plugin's `grill-me` / `grill-with-docs` are user-only stubs (`disable-model-invocation: true`) calling `grilling`, so `grill-me` never appears in the model's skill list, by design.
- **A plugin that bundles an MCP server can undercut the official server's permissions.** The Atlassian plugin shipped a server duplicating the official one with no tool-permission controls. Prefer the vendor's own server when it enforces least privilege.

## Claude Code independent of the account

With more than one account, or to keep Code's setup on the PC:

- `settings.json` → `env.ENABLE_CLAUDEAI_MCP_SERVERS: "false"` hides every claude.ai connector in Code. They stay on the account and in the web client. Cost: Claude Docs is gone in Code (it exists only as a connector).
- Every service is a local MCP server in `~/.claude.json` instead. Its login is stored on the PC, not in the account.
- Still tied to the account: published artifacts, claude.ai chats and projects, scheduled cloud tasks.
- Also per account: Anthropic's feature switches, so a new feature can exist under one account and not under the other on the same PC. Compare `cachedGrowthBookFeatures` in `~/.claude.json` after logging in to each, before blaming settings or plugins. Only read it: the next refresh overwrites an edit.

## Adding a service: the integration ladder

Take the highest rung that works:

1. **Vendor's official remote MCP server** (`claude mcp add -s user --transport http <name> <url>`, then `/mcp` to log in). Works under every account.
2. **Official marketplace plugin.** Vendor-made, auto-updating, one install per machine.
3. **Custom MCP entry** (a local stdio server). Last resort.

- Never take a rung that needs an OAuth App registered on the third-party side. A scoped, revocable token is better. When a vendor's server refuses automatic client registration, a Desktop OAuth client of the user's own is the one exception; the user keeps its secret.
- A self-hosted service has its own address (a company GitLab's MCP is on its own host, not gitlab.com).
- Similar names are not the same thing: claude.ai's "GitHub Integration" is repository access for Projects and the web client. It is not an MCP connector and never appears in Claude Code.
- **Least privilege:** read-only scopes unless the task needs a write. List what is needed and stop there. Prefer a service's read-only endpoint over token scope alone.
- **Sort its tools** before first use: read tools into `settings.json` → `permissions.allow`, write tools into `deny` when the user keeps MCP read-only, and a tool that does both into `allow`, on a read-only credential so the service refuses the write.

## New machine

1. Clone the repo into `~/.claude`.
2. Add the machine to `machines.json`: `name`, `home`, `roots`.
3. `claude plugin marketplace add anthropics/claude-plugins-official`, plus every marketplace in `settings.json` → `extraKnownMarketplaces`; then `claude plugin install <name>@<marketplace>` for every entry in `enabledPlugins`.
4. Set each required secret **without putting it in a command line or shell history**:
   ```powershell
   $secure = Read-Host -AsSecureString 'GITHUB_PERSONAL_ACCESS_TOKEN'
   [Environment]::SetEnvironmentVariable('GITHUB_PERSONAL_ACCESS_TOKEN', (ConvertFrom-SecureString $secure -AsPlainText), 'User')
   ```
   Then restart Claude Code **and its host** (VS Code, Windows Terminal): Windows hands a process its environment only at launch, and a new terminal inherits the host's stale one.
5. Remote MCP servers: add each with `claude mcp add`, then log in with `/mcp`. Pick the narrowest permissions the login offers (Read only when the user keeps MCP read-only). A secret that a command needs is read with `Read-Host -AsSecureString` in a real window, never typed into the chat.
6. Browser checks: skill `tools:browser-check` → *Setup*.
