## 5.0.0 (01.01.2027)
- **product** `vision`: a decision is now a sentence in the rule of its topic, not a file of its own. What is already said is not written again, and a sentence that a new decision contradicts is shown to you before anything changes.
- **product** `vision`: each rule says what it gives, how it works and which rules stand next to it. `ROADMAP.md` holds only ideas nobody decided yet; what is decided but not built starts with `Later:` in its rule.
- **product**: every session and subagent gets the whole text of the rules, not only their titles, and gets it again after a compaction. What does not fit is loaded as one sentence for each rule.
- **product** `vision`: the folder check also finds a fact that stands in two rules, a rule without its three parts and files that have no place in the folder.
- **Breaking:** **product** `vision`: `docs/product/` has a new format, `rules/` instead of numbered records in `decisions/`. An old folder keeps working. The next time you use the skill there, it turns the records into rules, and deletes them only after your yes. Commit the folder first: git keeps the old text.

## 4.6.0 (31.12.2026)
- **tools** `showing-examples`: the example page stays fast at any size. Code is built only near the screen, like in VS Code, and goes back to plain text when you scroll away: 100 questions with 5 code rows each block the page for under 2 seconds instead of 87, and 5000 lines cost as much as 50.
- **tools** `showing-examples`: a round is a switch in the list. A closed round takes no space, finished rounds have grey text, and the page itself has no round titles.
- **tools** `showing-examples`: finished rounds stay closed, also when every question is answered.
- **tools** `showing-examples`: added a bar with one part for each open question. One tick after it means your answers are saved, two ticks mean Claude has read them.
- **tools** `showing-examples`: added the setting Open questions: all, one at a time or none are open when the page opens.
- **tools** `showing-examples`: the Copy button shows only when saving does not work, in red.
- **tools** `showing-examples`: a read note is cleared when its question was redrawn.
- **tools** `showing-examples`: a column is never narrower than 50 letters. With four columns the page scrolls sideways instead of squeezing the code.
- **tools** `showing-examples`: scrollbars, the Settings and Reopen windows, the open and close arrow and the code font now come from the shared page styles.
- **tools** `showing-examples`: update your settings artifact with the new [settings-page.html](./plugins/tools/skills/showing-examples/settings-page.html): the old one drops the setting Open questions.

## 4.5.0 (30.12.2026)
- **policy** `safe-agent`: added *You are not alone on this PC*. Other agents, long jobs and the user work at the same time: an agent stops, deletes, reverts or commits only its own things, keeps changes it did not make, and repeats a strange result before calling it a bug.
- **tools** `showing-examples`: a round is now the largest group on the example page: a large title that holds topics, which hold questions, in the page and in the list. Before, it was a line of small grey text, and the list showed no topics inside it.
- **tools** `showing-examples`: the open questions are a round too, first and open. Its title shows only when an older round exists.

## 4.4.0 (30.12.2026)
- **tools** `showing-examples`: the example page colours code in every language [Shiki](https://shiki.style/languages) knows. Before, only five were built in.
- **tools** `showing-examples`: `language` is required on every `code` and `output` row, and must be the language of the file in `detail`. The page check refuses a row without it; text with no language, such as a console or a file tree, takes `plaintext`.
- **tools** `showing-examples`: a page opens faster. Code is built only when its question is first opened: a page with 48 solved questions builds 6 code panes instead of 85.
- **tools** `showing-examples`: code no longer looks like a place to type: no caret, no Tab stop, no search box. It can still be selected and copied.
- **tools** `showing-examples`: only code and the note field can be selected, not titles and descriptions.
- **tools** `showing-examples`: a link inside code opens. Before, its tab showed "claude.ai is blocked".
- **tools** `showing-examples`: code is no longer struck through where the editor took a name for outdated, and a damaged grammar file costs only its own row.
- **tools** `windows-cleanup`: the review page is now two files: publish [disk-review.js](./plugins/tools/skills/windows-cleanup/disk-review.js) beside `disk-review.html`.

## 4.3.1 (28.12.2026)
- **tools** `showing-examples`: the example page no longer has a class without a style, which the VS Code extension HTML CSS Support reported as a warning.

## 4.3.0 (28.12.2026)
- **tools** `showing-examples`: added rounds. Once Claude has read your answers, those questions move under one folding line, "Round 1", "Round 2", newest first, in the page and in the list. A [hook](./plugins/tools/hooks/read-mark.mjs) reminds Claude to mark them as read.
- **tools** `showing-examples`: a solved question can be opened and compared, but not changed by accident. Its Reopen button asks first, then moves the question back to its topic.
- **tools** `showing-examples`: a note has its own circle. Checked, the note is your answer; unchecked, it is only a comment, and it is cleared once Claude has read it.
- **tools** `showing-examples`: added `"live": true` for a `result` row you can press, point at or type into. The page marks it with "Live, try it" and a dashed blue frame, buttons and fields in other rows do not react, and the page check refuses a cell with a handler that is not marked.
- **tools** `showing-examples`: one setting, Descriptions, shows, hides or shows on hover every small sentence. On hover uses the browser's own bubble, opened by mouse, long press or Tab. Browsers without it (Firefox, Safari) do not offer it and show the sentences.
- **tools** `showing-examples`: every column letter switches off, and switching off the last one closes the question.
- **tools** `showing-examples`: Copy says how many questions are answered ("Copy 3 of 7") and skips the untouched ones.
- **tools** `showing-examples`: settings stand in three groups, Page, Code and Answers. Space around code is gone: the gap is always inside the dark block.
- **tools** `showing-examples`: the same circle marks an answered question in the list, in a closed question and beside its answer.

## 4.2.0 (28.12.2026)
- **code** `core`: added *A found bug gets a test*: in a project that has tests, every bug found there gets a test that fails without the fix and passes with it.
- **tools** `showing-examples`: a page follows the Windows theme when the viewer gives no theme or an unknown one. It used to open light on a dark PC when it was published with the Artifact tool.
- **tools** `showing-examples`: folding a card no longer leaves a strip of its old code under the header.
- **tools** `showing-examples`: the focus outline is gone from the example page and the settings page.

## 4.1.0 (27.12.2026)
- **workflow** `entire-refactor`: large changes come first. A run maps every class and file, asks you about each split, merge or move on its own card, then goes golden split, approach, your house library, and last speed, bugs and style. It used to start with style.
- **workflow** `entire-refactor`: a pass starts at most four agents, and a step rests once it finds one fifth or less of what its first pass found. It used to run until a whole pass found nothing.
- **workflow** `entire-refactor`: the checks run after every batch, and a batch that breaks one is undone. A bug is reproduced first, and its fix is asked with the output before and after.
- **workflow** `entire-refactor`: added a `library` step. It runs only when you have your own agent for your project's house library.
- **workflow** `golden-split`: a split must end with fewer lines than before. One that ends longer is undone and asked on its own card.

## 4.0.0 (27.12.2026)
- **tools** `memory`: added a [skill](./plugins/tools/skills/memory/SKILL.md) that saves each fact where it will be read: in the project it is about, in your own skill for its topic, or in `~/.claude/rules/always.md`.
- **Breaking:** **policy** `working-agreement` no longer holds the memory rules, and "save in memory" no longer means the current project's memory. The rules are in `tools:memory`: install **tools** beside **policy** to keep them.

## 3.1.0 (26.12.2026)
- **inheritance** `pull-up`: added a [skill](./plugins/inheritance/skills/pull-up/SKILL.md) that moves what everyone needs from your own skills into plugins you maintain, and leaves only your own part behind.
- **policy** `working-agreement`: added *Chat is skimmed*: the result comes first, the question last, and a failure or a skipped step stands in the first lines of the reply.
- **tools** `dotclaude-sync`: added where to look when Claude Code behaves differently under two accounts on one PC: Anthropic's feature switches are set per account.
- **tools** `dotclaude-refactor`: its description points to `inheritance:pull-up` for moving text into plugins.
- The README installs `product` by its new name.

## 3.0.0 (24.12.2026)
- **tools** `desktop-check`: added a [skill](./plugins/tools/skills/desktop-check/SKILL.md) and a [window script](./plugins/tools/skills/desktop-check/scripts/window.ps1) for Windows desktop programs: Claude looks at the window itself (picture, texts, buttons) and reads the logs, instead of asking you for screenshots.
- **workflow** `ordering`: added *Choosing the direction*: one question, what the reader needs first, picks ascending or descending for anything.
- **code** `cs`: a primary constructor comes first in every class, struct and record, not only for injected dependencies.
- **code** `cs`: added the declaration-shaped class (a route table, a DI registration, a mapper profile): each body is written out where it is declared and calls its owners.
- **code** `web`: added a trap: a production build can delete a `forEach` that changes a `#private` field. Write a `for` loop.
- **adaptive-extender** `rules`: added how to run a Node script that imports models: bundle it with Vite.
- **tools** `browser-check`: a check starts with one script; a screenshot comes when the look matters or doubt is left.
- **tools** `windows-cleanup`: AutostartGuard installs into `C:\Program Files\AutostartGuard\`. In `%LOCALAPPDATA%` any program could change its script, which runs as administrator. If you installed it before, move it and point its task at the new folder.
- **tools** `showing-examples`: the notes about building the page template left the skill, so it loads a third less text.
- **code** and **workflow**: examples use everyday names (orders, prices, customers).
- **workflow** `user-traverse`: names the skills that drive the browser and VS Code.
- **Breaking:** the **product-vision** plugin is now **product**, and its skill is `product:vision` instead of `product-vision:product-vision`. After the update, run `claude plugin install product@eccs0103` once on every PC; until then product decisions are not loaded. Your `docs/product/` folders stay as they are.

## 2.3.0 (24.12.2026)
- **tools** `showing-examples`: the Copy button has an icon.
- **tools** `showing-examples`: added a note switch beside the column letters. It is bright while the note field is shown and dim while it is hidden, so an empty field no longer stands under every card. A closed card shows a written note only, and the switch is remembered.
- **tools** `showing-examples`: the letters have no grey boxes. A circle before each answer turns into a blue check when you pick it.
- **tools** `showing-examples`: the flat appearance uses the foreground colour for the whole page, instead of one grey.
- **tools** `showing-examples`: blue, red and grey are the same in the light and the dark theme. Text in these colours is paler on white than in 2.2.0.
- **tools** `showing-examples`: a question's title keeps its padding while it sticks to the top, and its shadow runs along the whole edge. The shadow of the pinned column does the same.
- **tools** `showing-examples`: in portrait the gear, the question numbers and Copy are one bar that stays at the top. The list no longer fills a third of the screen, and Copy no longer covers text.
- **tools** `showing-examples`: the list marks the right question after you change the appearance or turn the screen.
- **tools** `showing-examples`: clearer settings. Look is now Appearance, with Flat (was Lines) and Cards (was Panels); the others are Answer descriptions, Recommendation reasons, Close answered questions and Wrap long lines. Saved settings keep working.

## 2.2.0 (24.12.2026)
- **tools** `showing-examples`: added a [settings page](./plugins/tools/skills/showing-examples/settings-page.html): one artifact of yours holds the settings of all your example pages. Put its link into `<meta name="settings-artifact">`; answers and notes still belong to each page.
- **tools** `showing-examples`: the settings gear stands above the list of cards, Copy is at the top of the list, and every number has its own line.
- **tools** `showing-examples`: the light theme is darker where text was hard to read, and column letters show their title as a tooltip.
- **tools** `showing-examples`: in portrait all shown columns stay on the page and scroll sideways; Copy no longer covers the last question, long titles are not squeezed, and touch targets are larger.
- **tools** `showing-examples`: a click in the list marks the right card. Before, it could mark the one above it.
- **tools** `showing-examples`: code shows as plain text until the editor loads, and stays readable when it cannot load.
- **tools** `showing-examples`: a note comes back even when its card's columns changed, and Shift+Enter in a note adds a line.
- **tools** `showing-examples`: a line removed by several columns keeps one shade of red.

## 2.1.0 (24.12.2026)
- **policy** `working-agreement`: added *Show, don't tell*: anything a little difficult goes on a page with the real diff or output, and a plan is at most 12 short lines with the page's link.
- **tools** `showing-examples`: the page remembers picks, notes, shown columns and closed cards, and brings them back on the next visit.
- **tools** `showing-examples`: added a note line to every question; Copy puts it after the pick (`10: A. the note`).
- **tools** `showing-examples`: added the setting Look: Lines (one flat page, a line between questions) or Panels (a panel for each question).
- **tools** `showing-examples`: a click on a question closes or opens its card, an answered card closes by itself (a setting), and a closed card shows its answer and note.
- **tools** `showing-examples`: added a [page check](./plugins/tools/hooks/page-check.mjs) hook that refuses a page with mistakes before it goes out.
- **tools** `showing-examples`: the page has a new look: two text sizes, a highlight background only on the picked letter, the recommendation as highlight text, settings in a dialog, Copy under the list of cards.
- **tools** `showing-examples`: the page checks its texts: a whole question of 5–12 words, its description 6–16, a column title 2–8, a column description 6–16, a row title of at most 4 words. Longer facts go into a row's `detail` or `say`.
- **tools** `showing-examples`: a `solved` line is now `{ "number", "problem", "letter", "answer" }` instead of `{ "number", "text" }`. Pages already published keep working.
- **tools** `showing-examples`: the Stop hook is replaced by [shown-example](./plugins/tools/hooks/shown-example.mjs), which also sends back a code example in chat and a plan that is long, holds code or has no link to a page.
- **tools** `browser-check`: every tab opened for a check is closed afterwards, with its tab group. The setup now has `--close-tabs-on-disconnect`; add it to your Playwright MCP arguments.
- **tools** `browser-check`: pages are checked in the browser in plan mode too.

## 2.0.0 (22.12.2026)
- **product-vision**: a new or changed decision is compared with every rule in force. Claude shows the ones it contradicts or whose wording it makes outdated, and waits for your yes before writing.
- **product-vision**: added a [check script](./plugins/product/skills/vision/scripts/check.mjs) that the skill runs after every write: dead links, rules in force that lean on ended ones, one-way relations, an index or README that differs from the records, pointers outside the repository.
- **product-vision**: every sentence must come from you or a project source, and the folder never points at a chat, agent memory or a local note, so it reads the same on any PC.
- **product-vision**: a session that opens a project with a folder in the older format says so once; the folder still binds.
- **Breaking:** **product-vision** records hold only `Context` and `Decision`, linked by `supersedes` and `related`. Considered options, consequences, confirmation, evidence, confidence and the folder's `CHANGELOG.md` are gone. Commit `docs/product/`, then use the skill in that project: it remasters the folder first ([migrations](./plugins/product/skills/vision/references/migrations.md)) and lists every sentence it removed.

## 1.5.0 (22.12.2026)
- **tools** `showing-examples`: any columns of a card can be compared, not only against Now. `Now` is a button like the letters; the leftmost shown column is the base, and the diffs, marks and deltas of the others follow it (A and B on, Now off: B against A).
- **tools** `showing-examples`: every column can be turned off; the card then folds to its number, problem, about line and buttons, and keeps its pick.
- **tools** `showing-examples`: added `rank` to code, output and result rows, the solutions from best to worst. The page derives the win and cost marks from it, so they are right for any base.
- **tools** `showing-examples`: added `say` notes at the bottom of any cell.
- **tools** `showing-examples`: `output` rows are shown as red and green diffs, like code.
- **tools** `showing-examples`: the red bar now also lists a card with no output or result row, a row with no difference, a missing or contradictory `rank`, a number row without `better`, a solution that never beats Now, and one that never loses to the recommended solution.
- **tools** `showing-examples`: Copy ends each pick with a dot (`1: B. `), ready for a note.
- **tools** `showing-examples`: `text` rows are no longer accepted. Put the thing itself in a `code`, `output`, `number` or `result` row, and words in `say`.
- **tools** `showing-examples`: cards are written only as JSON in the [card page](./plugins/tools/skills/showing-examples/card-page.html), no longer as HTML; a `result` cell still takes any HTML. Pages already published keep working.

## 1.4.0 (20.12.2026)
- **tools** `showing-examples`: cards can be written as JSON in the [card page](./plugins/tools/skills/showing-examples/card-page.html)'s `<script type="application/json" id="cards">` block; the page builds the grid, ids, column counts, win and cost colours and number deltas from it. HTML cards still work beside JSON ones.
- **tools** `showing-examples`: a code row's solution can be a list of `{ "old", "new" }` edits applied to Now, so every diff is the exact before/after.
- **tools** `showing-examples`: the page checks itself and lists every mistake in a red bar at the top: missing cells, wrong letters or `--count`, no single recommended column, a losing solution with no cost, a card of text rows only, reused code ids, edits that do not match, numbers used twice, broken JSON.
- **tools** `showing-examples`: added a Stop hook that sends a reply back when it holds a table of options and nothing was published that turn.
- **tools** `showing-examples`: columns keep their order (Now, A, B, C…) whatever order the letters are pressed in.
- **tools** `showing-examples`: every losing solution must show its cost, and text rows come only after diff, output, number, diagram and render were tried.

## 1.3.0 (20.12.2026)
- Added `uniform-basis` to [policy](./plugins/policy/skills/uniform-basis/SKILL.md), loaded first into every session and subagent: similar things share one shape, every solution is the fewest independent primitives that cover every case, and every design answer carries its proof (coverage and independence tables).
- **workflow** `refactor`: the *Uniform surface* guardrail now points to `policy:uniform-basis` and keeps only its refactor-specific part.

## 1.2.0 (20.12.2026)
- Added [policy](./plugins/policy/): `safe-agent`, `standard-first` and `working-agreement`, each loaded into every session and subagent by its own hook.
- Added [inheritance](./plugins/inheritance/): your own skill extends a plugin skill with `> **Extends:** <plugin>:<skill>`; every session learns which of your skills to load with each parent, and the child wins where they differ.
- Added [workflow](./plugins/workflow/): `refactor`, `entire-refactor` (with the `refactor-step` agent), `deep-simplification`, `golden-split`, `optimize`, `ordering`, `user-traverse`, `version-release`, `lf-convert`, `layered-stash`, `atomic-commits`, `long-job-watch`.
- Added [code](./plugins/code/): `core`, `ts`, `cs`, `go`, `aspnet`, `web`, `bruno`; each language skill extends `code:core`.
- Added [tools](./plugins/tools/): `browser-check`, `browser-sites`, `vscode-check`, `portable-tooling`, `windows-cleanup`, `cloudflare-live`, `cloudflare-waf-blocklist`, `dotclaude-sync`, `dotclaude-refactor`, `showing-examples`.
- Added [adaptive-extender](./plugins/adaptive-extender/): `rules` for projects built on the adaptive-extender library.

## 1.1.0 (05.12.2026)
- **product-vision** loads only the decisions that bind: the vision, the rules in force, and the declined and open ideas. Superseded and deprecated records stay on disk but are no longer loaded, and record links shrink to their number. A 32-decision project now loads 4,221 characters instead of 11,005.
- **product-vision** stays within Claude Code's 10,000-character hook limit at any size: a large project falls back to the rules in force, then to one line per accepted record, so no rule is ever cut. Before, a project over the limit reached agents as a 2,000-character preview.
- Existing `docs/product/` folders work as they are; nothing to migrate.
- Added update steps: `/plugin marketplace update eccs0103`, or turn on auto-update for the marketplace.

## 1.0.1 (22.11.2026)
- **product-vision** now shows "Loading product decisions..." while its hooks run.
- Added install steps for new users: what to install first, the one-step install command, where to type it in Claude Desktop, and what to do on the first run.

## 1.0.0 (21.11.2026)
- Added the **product-vision** plugin: a skill that collects a project's product decisions into `docs/product/`, and hooks that inject them into every session and subagent.
