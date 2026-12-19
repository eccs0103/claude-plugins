---
name: vscode-check
description: Use before opening, launching or driving VS Code for any reason — testing a VS Code extension, capturing colours or suggestions, typing in an editor, checking a theme, running Code.exe or the code command — and when about to pass --user-data-dir, --extensions-dir, --profile or --extensionTestsPath, or to download a VS Code build.
---

# VS Code check

It is to VS Code what `tools:browser-check` is to the browser: the user's own program, as it is, left as it was. A window with an empty profile is a completely different VS Code from the user's.

## The rule

**Channel:** the user's running VS Code, with its own profile, theme, settings and extensions, started the normal way. `scripts/drive.ts` opens one more window in it. Every ready way was searched and is worse (below); a better ready way replaces the script: propose it, never install it unasked.

**Never ask the user to start VS Code in a special way** (a terminal command, a port, a changed shortcut).

Never:

- `--user-data-dir`, `--extensions-dir`, `--profile`, `--disable-extensions`: each one makes a different VS Code;
- `--extensionTestsPath`: it needs a separate instance while the user's is open;
- a downloaded VS Code (`@vscode/test-electron`, `.vscode-test/`), a portable or web build, Playwright on `Code.exe`.

**Footprint: everything ends as it started.** The window closes itself. Nothing is written to settings (`getConfiguration().update` is banned), keybindings, profiles, recent lists by hand, or installed extensions. No file or folder of the user is opened, edited or saved: only untitled documents that the check made.

**A window in the user's own VS Code was not available? Stop and say so.** An isolated window is not a fallback; it changes only on the user's explicit confirmation.

## Steps

1. **Try without a window first.** A language server runs over IPC from its built file (`Process.fork(server, ["--node-ipc"])`). Suggestions, hovers, hints, diagnostics, formatting, folding, settings and versions are all checked there. A window is only for what VS Code itself does: colours, wrapping and auto-closing, activation, real typing.
2. **Say one line before the window opens:** why a check without a window is not enough, and that the window takes the focus from what the user is typing. Open it once: put every case in one check, never one window per case or an old and a new window in a loop.
3. **Write the check** as `check.js` in a new temporary folder: `exports.check = async (vscode, tools) => { … return result; }`. `tools.open(text, language)` opens an untitled document, `tools.close()` drops it, `tools.wait(milliseconds)` waits.
4. **Run** `node "${CLAUDE_SKILL_DIR}/scripts/drive.ts" <folder with check.js> [extension folder]` (Windows; Node 22.6 or later runs the `.ts` file directly). The result is printed as JSON. The extension is copied into the temporary folder first, so the user's running F5 window of the same project is never reloaded.
5. **An old and a new build** are compared over IPC, or in two runs, after saying so.
6. **Delete the scratch folder.**

## Searched on 2026-11-30

Do not search these again and do not install a rejected one. Each was read on its official page or README.

| Place | Found | Verdict |
| ----- | ----- | ------- |
| `code.claude.com/docs/en/vs-code` | Anthropic's VS Code extension with the built-in `ide` MCP: `127.0.0.1`, a fresh token per start. Tools for the model: `getDiagnostics`, `executeCode` | not a channel for driving a window: an extension and a UI |
| `playwright.dev/mcp`, Connect via CDP endpoint | the installed `@playwright/mcp` by Microsoft connects with `--cdp-endpoint`; "Works with … Electron apps". VS Code must be started with `--remote-debugging-port` every time; nothing in `argv.json` does it (1.146: the option is not in `main.js`), and any local program can then control VS Code. Never connected | dropped: a permanent debug port open to any local program |
| `code.visualstudio.com`, Testing Extensions | from the command line only when no other instance of Code is running, else a launch configuration (F5) | not the case while the user's VS Code is open |
| `microsoft/playwright-mcp`, `--extension` | for Edge and Chrome only | cannot |
| Claude Code's built-in computer use | macOS only in the CLI, by its users' reports; the docs page was not read | not available here |
| Windows desktop MCP servers (`CursorTouch/Windows-MCP`, `sbroenne/mcp-windows`, …) | community; mouse, keyboard, PowerShell, registry over the whole PC | rejected: far more than VS Code |
| `nabheet.vscode-ide-mcp` | 54 tools, any command, terminal and file writes, no token by default, starts with VS Code; 3 stars, 656 installs | rejected: writes and autostarts; no typing tool |
| `juehang/vscode-mcp-server` | 12 tools, shell commands, no authentication, last release January 2026 | rejected |
| `vscode-tmgrammar-test` | checks grammar colours from the command line; recommended by `vscode-textmate` | ready for colours; installing needs a yes |

## Facts

| Fact | What to do |
| ---- | ---------- |
| Opening an `extensionDevelopmentPath` that already has a window reloads that window | The script always uses a copy under another path |
| A development window with no folder argument reopens the folder of the last one | Pass no folder: a folder argument would change what the user's next F5 opens. Never touch that folder |
| The running instance starts the window, so environment variables of the command do not reach it | The script passes everything by files |
| A dirty untitled document asks to be saved when the window closes | `tools.close()` after each document |
| `vscode.executeCompletionItemProvider` also returns word suggestions and the user's other extensions | Filter by label or detail; take language answers from the server over IPC |
| `_workbench.captureSyntaxTokens` needs a file on disk | Write it in the scratch folder and open it by its path |
| A language other than the one under test needs a moment to load | `tools.wait(700)`, and run the case again before believing a difference |

## Red flags: stop

| Thought | Reality |
| ------- | ------- |
| "An isolated window is safer for the user's settings" | Safe means changing nothing, in the user's own VS Code |
| "The memory or an old plan uses `--user-data-dir`" | Both are older than this rule |
| "VS Code refuses tests while another instance is open" | Right: that is why the driver exists |
| "Only for one capture" | One window is what the user saw |
