---
name: desktop-check
description: Use when a Windows desktop program or dialog misbehaves — wrong look, error message, greyed or missing button, blank window, crash, freeze, won't start, slow — or when about to ask the user for a screenshot or to click through a program. Web pages go to tools:browser-check, VS Code to tools:vscode-check.
---

# Desktop check

It is to every other Windows program what `tools:browser-check` is to web pages: look yourself, in the user's own program, and leave it as it was.

Waiting for the user's screenshots slows everything down.

## Steps

1. **Say in the first reply that you can look at the window yourself**, then look: `image` for how it looks, `tree` for its exact text and disabled buttons. Read the logs in the same turn.
2. **Find the cause** from both together. A window shows the symptom; the log usually names the cause.
3. **Before `press` or `fill`, name the button or field and get a yes**, unless the user already asked for that action. Reading is free.
4. **After the fix, capture the same window again.** Done means the new image shows the problem gone.
5. **Delete the images** and close only what you opened.


## The window script

`pwsh -NoProfile -File "${CLAUDE_SKILL_DIR}/scripts/window.ps1" <action>`. It works on a window covered by others and leaves the mouse alone. `-Title` is any part of the title that matches one window.

| Action | Gives | Arguments |
| ------ | ----- | --------- |
| `list` | every open window: process and title | |
| `image` | a PNG of one window; open it with Read | `-Title -Path <scratchpad>/x.png` |
| `tree` | each control: type, name, id, enabled, what it can do | `-Title` |
| `press` | presses a button, checkbox, tab or menu | `-Title -Name <Id or Name from the tree>` |
| `fill` | replaces the text of a field | `-Title -Name -Text` |

**Privacy:** an image or a tree holds everything the window shows. Take only the program being fixed, never the whole screen. Test on Character Map or Calculator: Notepad reopens the user's unsaved notes.

## Which source for which problem

| Problem | Look at |
| ------- | ------- |
| Wrong look, error dialog, missing or grey button | `image`, `tree` |
| Crash | Application log: `Application Error` 1000, `.NET Runtime` 1026, `Windows Error Reporting` 1001; `%LOCALAPPDATA%\CrashDumps` |
| Freeze | `Get-Process` → `Responding`, CPU over two samples; Application log: `Application Hang` 1002 |
| Won't start | start it from the terminal to see its output and exit code; System log; its services |
| Slow PC | `Get-Counter` for CPU, disk, memory; `Get-Process` sorted |
| No network | `Get-NetTCPConnection -OwningProcess`; a firewall that asks per program (simplewall) blocks new programs first |
| Wrong setting | its files in `%APPDATA%`, `%LOCALAPPDATA%`, `%PROGRAMDATA%`; its registry key |
| Worked before | Reliability records (`Win32_ReliabilityRecords`): what was installed or updated just before |
| Driver, device, blue screen | `Get-PnpDevice`, System log, `C:\Windows\Minidump` |

## Limits

Tested 2026-12-24 on Character Map (classic), Calculator (modern), a pop-up dialog of another window, and test windows for the rows below.

| Case | Result | What to do |
| ---- | ------ | ---------- |
| Minimized window | Works: the script shows it for about a second without taking the focus, then minimizes it again | Nothing |
| Program running as administrator | `image` and `press` are refused with an error; `tree` gives the texts but not what a control can do | With a yes for that program, run the script through `Start-Process pwsh -Verb RunAs`: `image` and `press` then work |
| 3D picture in a window | `image` showed the frame and a black 3D area; only a copy of the screen showed it | Logs, or the user's `Win+Shift+S` |
| Window protected from capture | `image` is fully black; `tree` and `press` work | Read the `tree` |
| Full-screen game | Not tested | Logs first; correct this row when met |
| UAC prompt | Appears on a locked screen once UAC is at its default level | Say in chat what it is for; the user answers it |
| Lock screen | Not tested: it would lock the user out | The user unlocks |
| Drag, right-click, keyboard shortcuts | Need the real mouse or keyboard: never | The user does it |
| Motion, sound, flicker | A picture cannot show it | Several images, or ask the user |

## Searched on 2026-12-24

| Place | Verdict |
| ----- | ------- |
| Claude Code's built-in computer use | CLI is macOS only; on Windows it needs the Claude Desktop app |
| Microsoft `winapp` CLI (`winapp ui`) | Official, MIT, public preview; also does real clicks and keys. Telemetry unchecked. Installing it needs a yes; it then replaces `window.ps1` |
| `CursorTouch/Windows-MCP` | Community; needs Python 3.14, telemetry on by default |
