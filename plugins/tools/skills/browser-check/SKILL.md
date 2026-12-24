---
name: browser-check
description: Use before every browser action through the Playwright MCP — opening a page, clicking, typing, scrolling, measuring, screenshots, checking a UI change, A/B comparing two builds — and whenever an artifact is published or republished with the Artifact tool, before its link is shown.
---

# Browser check

How to act in the user's own browser through the Playwright MCP (extension mode, connected to the user's browser) and leave everything as it was.

- **Channel:** every browser action (opening pages, clicking, typing, scrolling, measuring, screenshots) goes through the connected Playwright MCP, against its configured server and port. Never a Playwright library script, never a headless or separate browser instance, never a browser binary downloaded for it, never a port of your own choosing.
- **Footprint:** everything ends in exactly the state it started in: servers, tabs and files you started or opened are stopped, closed and deleted; what was already there stays.


## Steps

1. **Find the port** every time, never hardcode it: the workspace's launch configurations (`.code-workspace` `launch` block or `.vscode/launch.json`), then the project's Vite config, then Vite's defaults.
2. **Pick the server by what the check is for.**
   - **Development check** (a change being built): the development server (`npm run dev`), on a scratch origin (step 5) so it never touches the user's own data (localStorage, IndexedDB, cookies). When a scratch origin is not possible, ask whether to use the production server instead.
   - **Production-like check** (Cloudflare routing, headers, the built bundle, "the real result"): the production server (`npm run preview`). It builds first, so starting it tests the working tree.
3. **Server already running:** use it as it is. A production server serves the build it started with: a check of newer changes needs a restart, and stopping a server you did not start needs the user's yes. **Not running:** start it with the configured command.
4. **Load its URL in the tab the extension is connected to.** Extension mode drives only that tab.
5. **Work on a scratch origin** when the check writes storage (below).
6. **Clean up:** stop exactly the process tree you started, close every tab you opened with `browser_tabs` `close`, then `browser_close`, then delete `.playwright-mcp/` in the working folder. `browser_close` alone only disconnects: the tab stays open in a grey “Playwright” group. What was there before stays.

Ask before installing anything into a project.

## Login, 2FA and other human gates

A login, 2FA, consent or CAPTCHA page is a pause, not a stop. The user is at the screen and will either pass it or reject it. Interrupting the user is the last resort. Stay in the same turn:

1. **Recognize it.** Every time a page is not the expected one, read what it is. If it is a human gate, say one line ("Waiting for your GitHub 2FA") and go on to step 2 without ending the turn or asking a question.
2. **Wait a minute.** Run this in `browser_run_code_unsafe`. It looks every 5 seconds and returns at the first change:

   ```js
   async (page) => {
   	const context = page.context();
   	const look = async tab => {
   		const place = tab.url().split(/[?#]/)[0];
   		try {
   			const view = await tab.evaluate(() => ({ title: document.title, texts: [...document.querySelectorAll("h1, h2, [role=alert], [role=heading]")].filter(element => element.checkVisibility()).map(element => element.textContent.trim().slice(0, 120)), fields: document.querySelectorAll("input[type=password], input[autocomplete=one-time-code]").length }));
   			return { place, ...view };
   		} catch { return { place, loading: true }; }
   	};
   	const survey = async () => JSON.stringify(await Promise.all(context.pages().map(look)));
   	const before = await survey();
   	for (let round = 1; round <= 12; round++) {
   		await new Promise(resolve => setTimeout(resolve, 5000));
   		const now = await survey();
   		if (now !== before) return { changed: true, round, before, now };
   	}
   	return { changed: false, before };
   }
   ```

3. **Read the change:**

   | Seen | Meaning | Do |
   | ---- | ------- | -- |
   | The expected page, or the gate is gone | Passed | Continue the task at once |
   | Another gate (password → 2FA), or an error such as a wrong code | Still in progress | A new minute: step 2 again |
   | Cancelled, denied, the tab closed, or navigated away from the gate to elsewhere | Rejected | Do not reopen the gate. Continue with everything that does not need this login |
   | The same gate, still loading or with only a countdown or cosmetic text changed | Not yet | Step 2 again for what is left of the minute (lower the 12) |

4. **After a full minute with no progress:** do everything else that does not need the login, then look once more. Only when nothing else is left, end the turn and name the page that waits. A rejected or unpassed gate is reported as a check that was not done.

The gate belongs to the user: never type, submit, click or resend on it, and never read a field's value. While it is open, no `browser_snapshot`, no screenshot and no `browser_wait_for`: its result saves a snapshot too, with typed passwords and codes in plain text (tested 2026-11-30). A snapshot file that a navigation or click saved on arrival at the gate is left unread.

## Cheapest check first

A default, not a ban: take any screenshot that helps.

1. One `browser_run_code_unsafe` script that does all the steps and returns only the answer: texts, counts, sizes, colours, errors, overflow, overlaps, in both themes (`page.emulateMedia({ colorScheme: "light" })`, then back to `null`) and at phone width (`page.setViewportSize`, then restore it).
2. `browser_find` for one element, instead of reading a whole snapshot.
3. A screenshot when the look matters or the script leaves doubt: first of the changed element (`target`), then of the window. A new or redesigned page gets at least one.

## ⛔ Every artifact is checked in the browser before it is shown

Every page published with an artifact or page tool, first publish and every republish, is opened and inspected in the browser before the link goes to the user. The tool's own preview does not replace this.

1. Publish privately. The browser MCP may refuse `file://` ("Navigating to local URL is not allowed"), so check the live page.
2. Open the artifact URL in the connected tab. The page runs in a frame on `*.claudeusercontent.com`: `page.frames().find(frame => frame.url().includes("claudeusercontent"))`, and inspect inside it.
3. Check inside the frame:
   - every section and item is present (count them against the source);
   - every icon and image has a non-zero size;
   - no horizontal overflow (`scrollWidth > innerWidth`);
   - nothing clipped or overlapping.
4. Look at it, cheapest check first (above), in every part of the page: scroll the frame with `element.scrollIntoView()`, not only the first screen.
5. Console: the viewer's own errors are not the page's: the sandbox `_warmup` "Blocked script execution" and "Unrecognized Content-Security-Policy directive 'webrtc'". Any other error, or one from the page's `/_f/` URL, is a defect.
6. If anything is wrong: fix it, republish to the same file path, and check again. Hand over the link only after a clean pass, and say in one line what was checked.
7. Clean up as for any check (Steps, 6): the artifact's tab is closed too; the user opens the link in their own tab.

## The user's data

The user's browser holds the user's real data. Checks there are read-only: never save, add, clear, seed or delete it.

- A page can delete data on load (an app that prunes every stored row missing from its current state). So "snapshot, clear, restore" is **not** read-only. Before any storage experiment, grep the page's startup path for deletes (`delete(`, `orphans`, `clear`).
- Storage tests run on a separate origin with its own storage: `http://[::1]:<port>` (Vite binds `::1`; `127.0.0.1` is refused). Seed files in-page with `DataTransfer` on the file input and an `input` event (not `change`), or through `page.route`. Wipe that origin's localStorage and databases afterwards.

## Test like a human

- Scroll by real wheel steps (`page.mouse.wheel` inside `browser_run_code_unsafe`), a drag of the scrollbar thumb (`browser_drag`), or a per-frame `requestAnimationFrame` loop moving `scrollTop` with `behavior: "instant"`. Never `scrollTo` jumps: a drag passes every block in between, a jump skips them. Report long tasks and frame gaps during the drag and what is on screen after it.
- **A UI change is never worse than before.** Screenshot the old UI (old site, or the old commit's CSS via `git show`) and the new one at the same viewport, and list the differences in a table. Differences caused by the framework itself are named, not hidden.

## A/B two builds

1. The old build: `git archive <commit>` into a temporary folder, with a `node_modules` junction to the real one.
2. Same scratch origin, same seeded input, rounds interleaved (new → old → new → old → new, server swapped each time), back to back in one session.
3. Remove the junction as a link before deleting the copy, and check the real `node_modules` is intact afterwards.

## Tool facts (Playwright MCP and browser behaviour)

| Fact | What to do |
| ---- | ---------- |
| `browser_resize` resizes the user's real, maximized window | Never call it. Use `page.setViewportSize({ width, height })` inside `browser_run_code_unsafe`, then restore the original inner size. `newCDPSession` is refused. |
| `browser_take_screenshot` with a relative `filename` writes into the project root | Always pass `.playwright-mcp/<name>.png` |
| `browser_run_code_unsafe` with `filename` loads only files under the working folder | Put such scripts in `.playwright-mcp/` |
| Navigating the connected tab to an `edge://` page drops the connection | Never do it |
| After Edge is killed, the MCP keeps a dead page | `browser_close`, then `browser_navigate` |
| After heavy GPU or encoder probes every call times out ("Timeout 30000ms exceeded") | Wait, then `browser_tabs`; or `browser_close` + `browser_navigate` |
| A `beforeunload` prompt aborts a run (the MCP takes it before `page.on("dialog")`) | Pause media and let debounced saves finish before leaving; accept with `browser_handle_dialog` |
| `<audio autoplay>` pages play by themselves; a short seeded track ends mid-probe | Seed tracks of 60 s or more; check `media.paused` before trusting a "playing" number |
| `page.evaluate` runs on the page's busy main thread | Time worker-side work inside a module worker made from a Blob that imports the server's modules by absolute URL |
| A blocked analytics request logs only "net::ERR_BLOCKED_BY_CLIENT" | Filter console messages by `message.location().url`, not by text |
| In-page tests share the GPU process with the running app | Compare A/B in one session, back to back |
| Edge pauses a covered window (timers, `requestAnimationFrame`, every MCP call hangs) unless the policy `WindowOcclusionEnabled = 0` is set | Never ask the user to keep the browser in front. On a hang, check the policy value; if it is missing, offer to set it |
| A hidden tab or a tab behind another tab gets no animation frames and clicks wait for "stable" forever | Run the MCP with `--background`: tabs stay inactive, the window unfocused, and focus emulation keeps the page drawing. Never `page.bringToFront()`, never `browser_tabs` select to make a page draw. Measured on Edge 159 (2026-12-14), the tab never in front: background tab, window covered, window on another monitor or another Windows virtual desktop, window minimised all give `visible`, focused, 137–145 frames/s and working real clicks; screenshots work except while minimised (they time out: ask only then to un-minimise). Right after a navigation a heavy page (Monaco) shows only 1–2 frames/s while it loads: measure after it settles. Edge 156 failed screenshots. `newCDPSession` is refused. On a hang, check `--background` and `WindowOcclusionEnabled`; offer the missing one |
| A page the MCP opens lands on the Windows virtual desktop the user is viewing, not the agent's (the MCP starts `msedge.exe … connect.html`; Chromium picks a window on the viewed desktop by design) | Leave it: with `--background` the page works on any desktop |
| Vite reloads the page on any edit to a module the page loaded, and on the first use of a new dependency | Rerun a probe that was in flight |
| Stopping a background `npm run preview` or `npm run dev` task leaves the Vite child alive on its port, serving the old build | `netstat -ano \| grep LISTENING \| grep :<port>`, then `taskkill //PID <pid> //T //F`, only for a server you started |
| A never-stopping `requestAnimationFrame` loop in old code leaks per instance in an A/B harness, until Edge reloads the tab | Wrap `requestAnimationFrame` in the harness and drop retired loops |
| A download never fires the `download` event in extension mode; Edge saves it to `Downloads` | Read the file's text in-page with `fetch`; a real download is moved out of `Downloads` afterwards |
| `browser_file_upload` and `setInputFiles` are refused ("DOM.setFileInputFiles: Not allowed"); a synthetic `drop` does nothing | In `page.evaluate`, build a `DataTransfer` of `File` objects, set the file input's `.files`, dispatch `change`. File text reaches the page as JSON inside a `.playwright-mcp/` script run with `filename` |
| `locator.click()` times out ("element is not stable") on busy pages | `element.evaluate(node => node.click())`, or focus plus the keyboard |
| A tab opened with `browser_tabs` `new` passes no mouse input into a claude.ai artifact's frame: clicks "succeed", no `pointerdown` arrives (2026-12-17) | `browser_close`, then `browser_navigate`; check one `pointerdown` reaches the frame before trusting clicks |
| `page.setViewportSize` at a page zoom other than 100% leaves the artifact frame rendering wider than its box (1736 px inside 1389): screenshots crop the right side and clicks land outside, even after the size is restored (2026-12-17) | Measure layout inside the frame; for clicks and screenshots after a resize, `browser_close`, then `browser_navigate` |

## WebGPU in Edge

- Chromium on Windows ignores `requestAdapter({ powerPreference })` (crbug 369219127). The adapter is the GPU Windows assigns `msedge.exe` (Settings → System → Display → Graphics; registry `HKCU\Software\Microsoft\DirectX\UserGpuPreferences`, `GpuPreference=2` = high performance). It applies only after every Edge process exits.
- Check `adapter.info.vendor` before trusting any WebGPU timing.

## Setup (once per PC)

Extension mode drives the user's real browser, not a blank instance, and spawns no browser of its own.

1. `npm install -g @playwright/mcp` (0.0.87 or later: `--background` and its focus emulation).
2. In the browser: allow extensions from other stores, then install the Microsoft "Playwright Extension" (`https://chromewebstore.google.com/detail/playwright-extension/mmlmfjhmonkocbjadbfplnigmagldckm`). Not "Playwright CRX" by ruifigueira: it is incompatible.
3. `~/.claude.json` → `mcpServers.playwright`: `{ "type": "stdio", "command": "node", "args": ["<path to>\@playwright\mcp\cli.js", "--extension", "--background", "--close-tabs-on-disconnect", "--browser", "msedge", "--profile-dir-name", "<profile>"], "env": {} }`, no `--executable-path`. `--browser msedge` (or `chrome`) is required even in extension mode: the channel otherwise defaults to `"chrome"`, which fails without Chrome and scans the wrong profile. `<profile>` is the browser profile folder that holds the extension (`User Data\<profile>\Extensions\mmlmfjhmonkocbjadbfplnigmagldckm`); since 0.0.87 the MCP looks only in `Default` without it ("Playwright Extension not found").
4. Optional: `PLAYWRIGHT_MCP_EXTENSION_TOKEN` (a User environment variable, its own per machine) skips the one-time approval click. Restart Claude Code after setting it.
5. Edge: turn off window occlusion, so a covered window keeps running checks (without it a covered tab freezes and every MCP call hangs): `New-ItemProperty -Path 'HKCU:\Software\Policies\Microsoft\Edge' -Name WindowOcclusionEnabled -PropertyType DWord -Value 0`, then restart Edge. Look at the key first: it can hold the user's other policies. Undo: `Remove-ItemProperty -Path 'HKCU:\Software\Policies\Microsoft\Edge' -Name WindowOcclusionEnabled`. Microsoft policy `WindowOcclusionEnabled`, Edge 89+.
