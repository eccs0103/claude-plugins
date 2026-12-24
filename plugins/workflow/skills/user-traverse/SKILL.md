---
name: user-traverse
description: Use when the user asks to traverse, walk through or check a whole UI as a user would — "user-traverse", "check UI/UX from beginning to end", "all possible and rare cases", "every bad experience is a failed task" — in any app: web, desktop, mobile, terminal.
---

# User traverse

Walk the whole interface the way real people meet it, from the first launch to the last screen, rare cases included. Fix every bug and bad experience found. After a traverse, any UI/UX defect still in the product counts as a missed traverse, so the bar is **relentless**: every screen, every state, every gesture.

The driver depends on the interface: a browser through `tools:browser-check`, VS Code through `tools:vscode-check` (without them, the session's official browser MCP and the editor's own command line), a desktop or phone app through whatever driver the session has (computer use, an emulator), a terminal app through running it with real input. The steps are the same for all of them.

## Steps

1. **Map the surface.** Read the code, not memory, and list:
   - every entry point (pages, screens, windows, commands, deep links, the root address, an unknown address);
   - every state each screen can show (empty, loading, ready, busy, error, offline, refused, finished, first run, returning user) — grep the code for state names, notices, error messages and conditional rendering;
   - every input (tap, click, drag, hold, keyboard, scroll, typing, back, rotation, resize);
   - every rule the UI teaches or relies on (a win condition, a limit, where an action is allowed). Drive flows from those rules, as a user who read the screen would;
   - every row of the project's **known findings** (a list in project memory, when it keeps one): each row is a test, checked at its exact moment and setting.

   Done when the list is a table of screen × state with no blank row, and every known finding is in it.
2. **Prepare a scratch world.** Never act on the user's real data. A browser uses a separate origin with its own storage. An app uses a fresh profile, a test account or a copy. Write down what existed before (storage keys, window or viewport size, running servers), so cleanup can restore it exactly. Build the current code, because a running server or installed app may hold an old build.
3. **Traverse as a newcomer first.** Start from a clean first launch and follow only what the screen says, literally. When a text says "do X", do exactly X where a newcomer would, such as the obvious spot, not the clever one. This is where silent refusals and lying instructions show up.
4. **Traverse every row of the map**, then the rare cases (reference below). At each stop, look through every lens (reference below). Each stop gets a screenshot you actually look at and a read of the console or log, filtered to the app's own errors.
5. **Sort each finding:**

   | Finding                                                        | Action                                                                     |
   | -------------------------------------------------------------- | -------------------------------------------------------------------------- |
   | Bug: wrong, broken, stuck, hidden, overlapping, unreadable     | Reproduce, find the root cause, fix with the smallest diff                 |
   | Bad experience with one clear fix                              | Fix it the way the product already does things (its classes, tokens, patterns) |
   | Needs a product or design ruling, or touches shared code other projects copy | Change nothing; bring it to the user with the wins and costs of each option |

6. **Verify each fix on a fresh build** in the same state that showed it. A fix is done when the state that failed now passes.
7. **Run the project's full success check:** build, every test, and the type check if the build script skips it (read the scripts; `build` is often only a bundle).
8. **Clean up to the recorded start:** stop what you started, wipe the scratch data, restore the window or viewport size, delete tool output folders.
9. **Report** one table: finding, cause, fix, how it was verified. Then what was not covered and why, then the open rulings with both sides.
10. **Update the known findings:** every new finding becomes a row, and every row checked or fixed gets its status, date and version. Rows are never deleted; a row that no longer applies is marked as history. Done when the list holds every finding of this traverse.

## Lenses — look through each at every stop

| Lens            | What to look for                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------- |
| Layering        | Panels that overlap without depth (shadow, scrim, border); a floating label or dragged item behind another panel; a panel covering the spot the user must act on right now |
| Feedback        | An action that does nothing and says nothing (a refused drop, a disabled path, a failed save); a wait with no progress; a result with no "what next" |
| Truth           | Instructions that are not literally achievable; units that disagree between two places; raw codes or internal words shown to the user |
| Interruption    | A gesture cut short (lost pointer capture, cancel, app switch, rotation, a dialog opening): the UI must end clean, never stuck mid-gesture |
| Fit             | Overflow, sideways scroll, clipped or truncated text, tiny targets at phone width; both orientations; desktop width |
| Themes          | Light and dark (and any other theme): contrast, shadows that vanish, colours hard-coded for one theme |
| Keyboard        | Every control reachable by Tab, in a sensible order, with a visible focus ring; Escape closes what it should |
| Motion          | Reduced motion respected; nothing that only works because an animation finished |
| States          | Empty, loading, error, offline, first run, returning user, maximum and zero values, the very long name |

## Rare cases — run every one that applies

- The first launch with no data, and the return after one finished flow.
- An unknown address or route; the back button in the middle of a flow; a reload in the middle of a flow.
- An action before the app is ready (still loading, not charged, no connection).
- A drop or click outside the allowed area, off the window, or on its very edge.
- Holding still versus moving at once on anything that supports both hold and drag; a small wobble during a hold.
- A gesture interrupted: rotate or resize mid-drag, Escape mid-drag, a second finger, a dialog opening.
- Every dialog closed every way: each button, Escape, the backdrop.
- Every limit hit: full, empty, zero left, timer at zero, a tie.
- A narrow phone (320 wide), a common phone, landscape phone, desktop.
- Light and dark theme; reduced motion; keyboard only.

## Tool artifacts versus real defects

A probe can cause what it observes. Name the cause before fixing:

- A screenshot taken in the middle of a gesture can break pointer capture in Chromium. Read gesture state through the page (classes, computed styles, positions) instead of screenshotting mid-gesture. An artifact that exposes a real gap (the UI stays stuck when capture is lost) is still a real defect.
- Synthetic touch events carry no active pointer, so pointer capture throws. When the touch path is the same code as the mouse path, say so; a real device stays the user's check.
- `elementFromPoint` skips elements with `pointer-events: none`; compare stacking order with computed `z-index` and rectangles instead.
- A viewport set by the tool cannot always be put back to "no fixed viewport": record the inner size first and restore that.
