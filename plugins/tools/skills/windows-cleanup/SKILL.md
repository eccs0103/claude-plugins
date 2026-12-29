---
name: windows-cleanup
description: Use when the user asks to clean, debloat, speed up (RAM, network) or de-telemetry a Windows PC, asks "what are all these processes", wants control over autostart or network access, or says a drive is full, wants disk space back, or wants leftovers of uninstalled programs, dead entries and hidden trash removed, including on a new PC.
---

# windows-cleanup

A method for taking back a Windows machine. Scripts live next to this file (`${CLAUDE_SKILL_DIR}`); copy them into a work folder on the target machine (e.g. `Downloads\pc-cleanup\`) and run them from there.

## The two rules (defaults until the user sets their own)

| Rule                         | Meaning                                                                                                                                                                                                                                         |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Autostart only with consent  | Nothing starts with Windows unless the user said yes to that exact program. Default for every autostart is **off**. |
| Nothing in the background    | Programs go online only while the user has them open. No auto-updaters for apps unless the user wants them. The firewall (simplewall) alone decides who goes online: no metered-connection or bandwidth-limit tricks. With `svchost.exe` blocked, Windows Update runs by ticking simplewall's "Windows Update service" and "Windows Update Delivery service" system rules, updating, then unticking: Delivery Optimization runs inside svchost and can choke the connection. Apps the user opened and keeps in the tray stay there. |
| The OS does the work         | Never leave anything that has to be started by hand. **Manual** only when Windows or the app starts the service itself (verify by launching the app); cheap services a project depends on stay automatic, only their telemetry and network exposure are cut; occasional helpers start on their trigger, not at logon. |

## Workflow

1. **Scan, read-only.** Get Sysinternals Autoruns (Microsoft, tier 1) into the work folder: `https://download.sysinternals.com/files/Autoruns.zip` → `<work>\tools\autoruns\`, and check `Get-AuthenticodeSignature autorunsc64.exe` is Valid, Microsoft Corporation. `inventory.ps1 -output <folder>\before -autorunsc <work>\tools\autoruns\autorunsc64.exe` writes `totals.csv`, `processes.csv` (path, signer, parent, private RAM, remote IPs), `services.csv`, `tasks.csv`, `autoruns.csv` (every autostart location `autorunsc -a *` knows, with signer and enabled state), `store-tasks.csv` (Store startup tasks), `programs.csv`, `appx.csv`. The script removes the EULA flag autorunsc writes to HKCU when it was not there before. Also read `\Memory\Pool Nonpaged Bytes` and listening ports (`Get-NetTCPConnection -State Listen`).
2. **Explain and review.** One review page: a table, one row per non-core item — what it is in plain words, RAM, network, proposed action. Explain every name the user asks about (Killer, igfx, conhost, …). Research unknowns; never guess. Nothing changes before the user answers.
3. **Change list.** Put the approved actions into `changes.json` (an object of these lists): `registry` (value `null` deletes), `services` (`Automatic`, `AutomaticDelayedStart`, `Manual`, `Disabled`), `tasks` (`path` + optional `name`, wildcards allowed), `files` (append a line, restart a service), `defender`, `commands` (uninstallers, `pnputil`). Dry-run that every service/task/file resolves before elevating.
4. **Apply, elevated.** `Start-Process pwsh -Verb RunAs -File apply.ps1 -folder <folder>` (the user clicks UAC). It creates a restore point (aborts if it can't), writes `backup-<time>.json` with every original value, applies, then checks ping and DNS. `restore.ps1` undoes everything except uninstalls (those need the restore point).
5. **Confirm.** Check uninstalls really removed their folders, launch every app whose service went Manual.
6. **Guards.**
   - **simplewall** (`github.com/henrypp/simplewall`, verify the setup's SHA-256 against the release's `.sha256`): whitelist mode, spy blocklist on (default), update/extra blocklists **off** (they block Windows Update and Azure). Pre-write `%APPDATA%\Henry++\simplewall\profile.xml` (`<root type="3" version="5">`, `<apps><item path=… is_enabled="true"/>`, `<rules_config>` enabling "Windows Update service", "Windows Update Delivery service", "Microsoft account") **before** `simplewall.exe -install -silent`, and always include the Claude CLI, node, git, pwsh — otherwise the session cuts itself off. Self-test after enabling (allowed app reaches the internet, `curl.exe` is blocked) and run `-uninstall -silent` on failure. Its logon task (`/minimized`, highest privileges) is created only after the user says yes to simplewall at logon, like any other autostart.
   - **AutostartGuard** (`guard.ps1` → `C:\Program Files\AutostartGuard\`, never a folder that ordinary programs can change: the task runs as administrator, so a changed file there would give administrator rights without a prompt; editing `allowed.json` or `rejected.json` needs administrator rights), after the user's yes to it at logon: logon + every 15 min task (`conhost --headless pwsh -File guard.ps1`, highest privileges). First run saves the baseline `allowed.json`; afterwards every new Run value, Startup shortcut, non-`\Microsoft\Windows\` task with triggers, auto-start non-system service or Store startup task gets a Yes/No dialog. No → disabled the native way (StartupApproved, disabled task, Manual service) and remembered in `rejected.json`, so a comeback is blocked silently.
   - Settings → System → Notifications → "Startup App Notification" on (`HKCU\…\Notifications\Settings\Windows.SystemToast.StartupApp\Enabled = 1`).
7. **Verify.** Reboot, 2 min idle, `inventory.ps1 -output <folder>\after -autorunsc <same autorunsc64.exe>`, present a before → after table with % change (RAM used, non-paged pool, processes, auto-start services, active tasks, processes with connections, listening ports).

## Always keep

Defender, Windows Update (UsoSvc, wuauserv, BITS), Windows Firewall + BFE (simplewall needs BFE), GPU/audio/thermal drivers and their containers (NVIDIA, Realtek, DTS, Intel Dynamic Tuning), OEM fan/power control (for example Acer NitroSense: PSSvc, PSAgent, PSAdminAgent, StorPSCTL, on heat-limited laptops), Print Spooler (does not start itself on demand), Windows Search (Win+S), SysMain, Hyper-V networking when Docker/WSL is installed, core svchost services.

## Usually remove or turn off

| Item                                                                                       | Action                                                    |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| Killer suite (Network/Analytics/Wifi Optimization/xTend services, KfeCoSvc filter)          | Disable services, `pnputil /delete-driver` the `killernetworkextension.inf` + `killernetworkcomponent.inf` packages, `/remove-device` the software component. Keep the plain NIC/Wi-Fi driver. |
| Intel Computing Improvement Program (SystemUsageReportSvc, ESRV)                            | Uninstall (MSI)                                           |
| Vendor modem software (Huawei MobileBrServ)                                                 | Uninstall                                                 |
| DiagTrack, dmwappushservice, CEIP/Appraiser/Feedback/Flighting UsageData/Device Information tasks, Office telemetry agent tasks, SQL Server CEIP | Disabled                                                  |
| Unused servers: IIS (W3SVC/WAS/AppHostSvc), FTP, SNMP, WinRM                                | Manual / Disabled — they open ports 80, 21, 161, 5985     |
| Dev databases (SQL Server, Redis)                                                           | Keep automatic, bind to `127.0.0.1`, telemetry off        |
| ContentDeliveryManager (silent app installs, suggestions), advertising ID, tailored experiences, Delivery Optimization peers (`HKU\S-1-5-20\…\DeliveryOptimization\Settings\DownloadMode = 0`), Defender `SubmitSamplesConsent = 2` | Off                                                       |

## Disk space

Leftovers of removed programs, dead pointers and what Windows keeps. Every item is **tested as unlinked**, then **quarantined** (renamed to `<name>.cleanup-quarantine`, instant, undone by one rename) and deleted after a day of normal use. Scripts: `disk-*.ps1`, `disk-review.html` and `disk-review.js`.

| Step | What                                                                                                   | Who            |
| ---- | ------------------------------------------------------------------------------------------------------ | -------------- |
| 1    | Measure: every drive's top-level folders and the known caches with `robocopy <path> NULL /L /S /BYTES` (fast, read-only). Find what is big before hunting trash. | Claude |
| 2    | `disk-scan.ps1 -folder <work>\before -autorunsc <work>\tools\autoruns\autorunsc64.exe`, elevated: inventory, restore points, `drivers-old.txt` (older versions of multi-version `.inf`s), installer cache vs registered packages, dead pointers (`pointers.csv`), registry exports, junctions. | user starts it (UAC) |
| 3    | `disk-linktest.ps1 -before <work>\before -output candidates.csv`: folders in AppData, LocalLow, ProgramData, Program Files whose name no installed program mentions; size, newest file, registry, service, task, autorun, junction, PATH and running-process references. | Claude |
| 4    | `disk-classify.ps1 -candidates candidates.csv -output folders.json`: kinds `leftover`, `cache`, `installed`, `live`, `saves`, `windows`; `pick` = leftover or cache untouched for 3 months. Extend its name lists for the machine; research unknown names. | Claude |
| 5    | Review page: `disk-review.html` + `disk-review.js` + `folders.json` + `review.json` (free space per drive, system items, games with last played, large excluded items). Publish it as a page; the user ticks and pastes the Copy-picks text back. | user picks |
| 6    | `disk-quarantine.ps1 -list <txt> -log quarantine-<time>.csv` for the picked folders, plus VS Code `workspaceStorage` folders whose `workspace.json` points to a missing folder. `-restore <csv>` undoes it. | Claude |
| 7    | Picked games: Steam `steam://uninstall/<appid>`, others their own `unins000.exe`; a game with no uninstaller is link-tested and quarantined. | user runs them |
| 8    | `disk-admin.ps1 -folder <work>`, elevated: restore point (aborts on failure), re-quarantines the "access denied" rows plus `admin-extra.txt`, `pnputil /delete-driver` without `/force`, Disk Cleanup all categories but Downloads (`StateFlags0001` + `cleanmgr /sagerun:1`), DISM `/StartComponentCleanup`. Logs free space after each step. | user starts it (UAC) |
| 9    | After a day of normal use and the user's yes: delete every `Target` of the `quarantine-*.csv` rows with Result `quarantined`. | Claude |

The big space is rarely trash: games, datasets, Docker's vhdx, chat-app caches, a project's `.git`. Show those on the page as user picks.

Disk space gotchas:
- Claude Code's auto-mode safety check refuses `Start-Process -Verb RunAs` on a script that deletes or uninstalls. Don't work around it: give the user the exact `! Start-Process pwsh -Verb RunAs …` line and wait for the log.
- `InstallLocation` is often written with quotes: `Test-Path` on it is false and the entry looks dead (simplewall, VS Installer). Trim `"` before testing.
- Folder names and program names differ by spaces and punctuation (`EpicGamesLauncher` vs "Epic Games Launcher", `UnityHub` vs "Unity Hub"): compare both with only `[a-z0-9]` kept, or an installed program's data is offered for deletion.
- `Get-ChildItem -Recurse -Include *.msi` missed the top-level files of `C:\Windows\Installer`; filter on `Extension` instead.
- A rename in Program Files or ProgramData fails with "access denied" without admin: that is a rights failure, not "in use". Retry those in the admin run. NVIDIA's `DXCache` stays "access denied" even elevated: the driver holds it.
- `LocalLow` folders are mostly Unity game saves and settings, and emulator folders (`GSE Saves`, `Goldberg SteamEmu Saves`) hold saves: never default-tick them.
- Tools in use leave folders with no uninstall entry (Claude, Playwright `ms-playwright`, Antigravity, Docker, Parsec, Logitech, DS4Windows, Wise Uninstaller): the `live` list in `disk-classify.ps1` keeps them; extend it per machine.
- `.git` objects that no commit, reflog or index reaches (`git rev-list --all --reflog --objects`, `git ls-files -s`) can be tens of GB; removing them is `git prune`, a git write: only on the user's explicit ask.
- Deleted files' bytes use no space; wiping free space (`cipher /w`) is privacy only. Registry "cleaning" frees KBs: fix only dead pointers.
- PowerShell `-replace` reads `$_` in the replacement as "the whole input" and corrupts a script edit; use `.Replace()` for literal text.

## Gotchas

- Driver-store services are catalog-signed, so `Get-AuthenticodeSignature` shows "Microsoft Corporation" for Killer, Intel, NVIDIA: filter vendor services by path, not signer.
- `Win32_PerfFormattedData_PerfProc_Process` has `_Total` and `Idle` on id 0: skip id 0.
- Non-paged pool far above 400 MB points at a leaking driver; Killer's KfeCo filter is the classic one.
- `Kernel-PnP/Configuration` event 410 fires only on first install, not on reconnect: there is no built-in "start app when a device connects" trigger.
- System Restore refuses a second point minutes after the first even with `SystemRestorePointCreationFrequency = 0`; accept a cleanup point from the last hour. `Checkpoint-Computer` does not exist in PowerShell 7 — use the `root/default` `SystemRestore` CIM class.
- `$home` is read-only in PowerShell; never use it as a variable.
- Some Adobe uninstallers exit 0 and leave the program in place: check the folder afterwards.
- Never ask the user about removing software before the scan confirms what is installed: a question from a guess can remove the wrong programs. When the scan contradicts an earlier answer, ask again.
- simplewall's built-in updater installs **pre-releases**: it was seen moving 3.8.7 → 3.9.1 within the hour, and 3.9.1 crashed (ntdll access violation). Set `CheckUpdatesPeriod=0` under `[simplewall]` in `simplewall.ini` right after installing. Downgrading: reinstall the stable setup over it, change `<root version="6"` to `"5"` in `profile.xml`.
- Test binaries with random temp paths (Go `go test`) pop up on every run: build them to a fixed path (`go test -c -o bin\real.test.exe ./internal/tests/real`, gitignored) so the user allows that one file once. A new `testhost.exe` pops up too.
- Write simplewall profile paths fully expanded (`C:\Program Files\…`), never with `%ProgramFiles%`: 3.8.7 did not match the variable form and re-added every program as a new, blocked entry. simplewall itself saves the variable form by default, so set `IsSaveAppsWithEnvironment=false` in `simplewall.ini` (on 2026-11-19 a restart re-added 16 duplicates and blocked svchost, Defender core, git-remote-https and winget against the user's allows). A rebuild that dedupes a profile, expands paths, allows by regex list and blocks the rest must never block an `is_undeletable` entry (`svchost.exe`, `lsass.exe`, `SppExtComObj.exe`) — only allow it.
- Never block `msedgewebview2.exe` when the user uses Teams: new Teams (and Google Drive's window) do all their network traffic through WebView2, so Teams opens with 0 connections and chats stop updating. Allow WebView2 and turn off Bing in Windows Search instead (`HKCU\Software\Policies\Microsoft\Windows\Explorer\DisableSearchBoxSuggestions = 1`), since `SearchHost` uses WebView2 too. Re-runs of the rebuild script only add allows; they never re-block what the user allowed by hand.
- Edge in the background: policies `HKLM\SOFTWARE\Policies\Microsoft\Edge` `StartupBoostEnabled = 0`, `BackgroundModeEnabled = 0`. App updaters as scheduled tasks (Edge Update ×2, Office Automatic Updates 2.0, GoogleUpdater) go into the guard's `rejected.json`.
- Intel `gfxdownloadwrapper.exe` (Graphics Control Panel, downloads game-settings profiles): Block.
- SoftLanding tasks of another Windows account return "Access is denied" even elevated; they only run for that account.
- Versioned install folders (Edge WebView2, Defender platform, Google Drive, Discord `app-*`) change on update, so simplewall asks again once per update for those.
- A non-elevated `Get-ScheduledTask` hides tasks owned by SYSTEM or other accounts. Scan tasks elevated, or review the guard's elevated baseline `allowed.json` before trusting it — move unapproved keys into `rejected.json` and the guard task disables them itself, no UAC needed.
- TeamViewer (full install) closes immediately when its service is not running, so its service stays Automatic. Office (`ClickToRunSvc`), WSL and Parsec client start fine with Manual services.
