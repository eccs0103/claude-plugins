---
name: showing-examples
description: Use before asking the user anything that needs thought — choosing between options, approving a change, rating, comparing numbers, designs, texts or plans — and before showing examples, proposals, diffs or before/after results, and before writing a table of options or a recommendation in chat, in any task, code or not, plan mode included.
---

# Showing examples

People understand colours, diffs and images many times faster than words. A question that needs thought is shown as a page of numbered cards. Each card makes every win and every cost of every solution visible at a glance, with the fewest words that keep it whole: a card reads alone, without the chat, and the page says which task it belongs to.

## Which form

| The question                                                          | Form                                     |
| --------------------------------------------------------------------- | ---------------------------------------- |
| Nothing to think about: yes/no, or pick one of known things           | One chat line                            |
| An option needs more than its label: a number, code, a picture, a result | One artifact of cards, then one chat line |

Unsure → artifact. A table of options in chat is never a form: options that each need a look are a page. A Stop hook of this plugin sends a reply back when it holds an options table and nothing was published that turn.

## In plan mode

The options go on the page, never into the plan file; the page goes out before the plan is presented, and the plan holds its link and the chosen option. Publish only when the session allows it without a permission prompt; otherwise write the page file and give its path.

## Not reasons

| Excuse                                              | Reality                                                              |
| --------------------------------------------------- | -------------------------------------------------------------------- |
| "The plan file or chat can hold the table"          | Options in text get misread; that is why this skill exists.   |
| "It is a simple yes/no"                             | With code, numbers or a before/after, it is not.                     |
| "A sentence explains it"                            | Show the result, the diff, the number. A sentence is the last resort. |
| "Two or three solutions are enough"                 | Every real solution gets a column; the card scrolls.                 |
| "Many columns look crowded"                         | Columns keep 340px and scroll; never shrink or cut them.             |

## The page

Start from `card-page.html` in this folder: copy it to a temporary folder and replace the cards. The look is fixed; only the content changes. Its six example cards show every row kind: code diff with many columns and failing builds as output (1), numbers with a stale result (2), a rendered screen (3), code given as edits (4), a file tree with Now recommended (5), a flow diagram (6).

**Cards are JSON.** Write them into the `<script type="application/json" id="cards">` block; the page builds the HTML, ids, diffs, marks and deltas from it. There are no hand-written HTML cards: their marks could not follow the base.

| Key              | Holds                                                                                                                                                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `groups`         | `[{ "topic", "cards": [...] }]`; beside it `solved`: `[{ "number", "text" }]`                                                                                        |
| card             | `number`, `problem`, `about`, `solutions`: `{ "now": {...}, "A": {...} }` with `title`, `idea`, `recommended` (the reason), `rows`                                 |
| row              | `kind` (`code`, `output`, `number`, `result`), `label`, one cell per solution key (`now`, `A`…), `rank`, and `say`: `{ "B": "note" }`, a grey note at the bottom of a cell |
| `rank`           | Best to worst, equals together: `[["A"], ["B", "C"], ["now"]]`, every letter once. On `code`, `output` and `result` rows; a `number` row gets it from `better`          |
| `number`         | Cells are numbers; `unit` and `better` (`lower` or `higher`)                                                                                                       |
| `code`, `output` | Drawn as diff panes. A cell is its full text or a list of `{ "old", "new" }` edits applied to Now, like the Edit tool; `language` colours it (plain text without it)  |
| `result`         | A cell is raw HTML (a rendered UI, an SVG diagram)                                                                                                                 |


**Self-check.** After rendering, the page lists every mistake in a red bar at the top: an unknown row kind, a missing cell, a row whose cells are all equal, a `rank` that misses a letter, equal cells ranked differently, a result row that ranks everything equal, a number row without `better`, a card with no `output` or `result` row, a solution that never beats Now, a solution that never loses to the recommended one, not exactly one recommended column, an `old` text not found exactly once, a number used twice, broken JSON. The page still renders unless the JSON is broken. A page goes out only with no red bar.

| Part             | Rule                                                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Number           | Problems 1, 2, 3…, integers unique across the page; solutions A, B, C… inside each card; "1A" names one cell; never 1a  |
| Page intro       | No intro on the page. The `<title>` (2–4 words, shown in the viewer's header) names the task and project; the page's description says in one sentence what the user is asked to decide |
| Header           | The number and the problem in one line, naming its subject exactly (file, function, screen). It sticks to the top of the screen with the About and the column titles while its card is on screen |
| About            | Under the header, one grey sentence: what is wrong now                                                                       |
| Columns          | The solutions: Now, then A, B, C…, each in its own column. `title` says what it does ("update + --background", never "option"; the page puts the letter before it), `idea` is one grey sentence under it |
| Count            | Every real solution gets a column, however many: never merge or cap them to fit. One that beats Now in nothing is not a real solution: drop it. The page opens each card on Now and the recommended column; the reader adds the others. Shown columns keep 340px and scroll sideways once they no longer fit; the labels and the base stay pinned |
| Recommended      | `recommended` holds the one reason, shown inside the column's tag; Now takes it when keeping it is the advice |
| Rows             | One row per thing the choice changes, and **every row is a diff of one exact thing**: the cell holds the thing itself, never a sentence about it. A code row's label names its file (`code · UserService.cs`) |
| Result           | Every card has an `output` or `result` row: the same input run through every solution, so the reader sees what the code diff gives. It is really run; one that cannot be run says "expected, not run" in its `say`. When the solutions give the same output on normal input, show the input where they differ (another type, an older compiler, a crash, a restart) |
| Budget           | Prose outside code and results: ~25 words per card, counted before publishing. Done when someone who opens only the link can say what each card asks and what each letter does |
| Marks            | The page colours each shown cell against the base: win green, cost red, equal plain, numbers with their delta (`−4`, `+3`). They come from `rank`, never from colours typed by hand. When a row's cells change, its `rank` is checked again in the same edit |
| Wins and costs   | Every win and every cost you know is on the card: as a row, or as a `say` note on a ranked row. Every solution beats Now somewhere; every solution that is not recommended loses to the recommended one somewhere. Never invent a win to keep a solution |
| Numbers          | Measured first: build the option in a temporary folder, count it, time it, probe it                                              |
| Code row         | Now's text is the real file, cut to the changed region; a solution is Now plus edits, so its diff is the exact before/after, never a region cut or retyped differently |
| Note on a cell   | `say`: one plain sentence in normal words, under the cell's content, never instead of it. A ranked row whose diff does not show why it wins or loses gets one |
| Switch           | One button per column in the card header, Now included. Already handled: a press shows or hides that column in its own place (Now, A, B, C… always in that order); with none shown the card folds to its number, problem, about line and buttons, and keeps its pick. **The leftmost shown column is the base**: the others are diffed and marked against it, so Now off with A and B on shows B against A. One base at a time: B, C, D shows C and D against B, never C against D. The recommended letter is blue; a phone shows the base and the latest pick |
| Answer           | Already handled: clicking a column title (or Enter, Space on it) marks that card's pick, and the always-shown Copy button gives one line per card for the chat (`1: A. `, `2: Now. `, `3: ` when unpicked; the user writes a note after the dot), so with no pick it copies the empty template |
| Grouping         | `groups` split the open cards by topic, with no title in the page: the left rail lists each topic, then each card number with its pick (`2 · A`); the card on screen is marked; a click jumps. Answered or decided cards, what was done and older rounds go into `solved`, one closed fold named `Solved · N` at the end. Each line a full sentence: the question, then the answer chosen |

The page's Settings popover (the gear at the top of the rail: description, reason, wrap with Alt+Z) is for the reader; the cards never depend on a setting. Each page has its own origin, so settings live per page; the template's `Settings.#defaults` hold the defaults.

## Show, not say

A sentence is never a cell. Take the form from this table; words go only in `say`.

| The difference                           | Show it as                                                       |
| ---------------------------------------- | ---------------------------------------------------------------- |
| Code, config, a rule's or a skill's text | `code` row: the real diff                                        |
| Behaviour                                | `output` row: the same input run through each solution           |
| Files and folders                        | `code` row: the file tree as a diff                              |
| Order, flow, architecture                | `result` row: an inline SVG diagram |
| Speed, size, count                       | number row with its delta                                        |
| UI, colour, layout                       | `result` row: the rendered thing, only when the question is UI   |

Two rules that disagree are one card: Now is the rule in force today, A the other one, each showing the code, file tree or command that rule produces.

Real content only: no placeholders, no ASCII drawings.

## Steps

1. Copy `card-page.html` to a temporary folder and fill in the cards. Write and edit the page through the temporary folder's path exactly as the session gives it.
2. Ask of each letter, Now included: "what does it cost, what does it win?" Each answer is a row or a `say` on the card; each `rank` agrees with it. Do it again after every edit, before every republish.
3. Publish it with the session's artifact or page tool when it has one (a follow-up on the same decision republishes the same file to the same link); otherwise open the local file in the browser. A code language outside `csharp`, `css`, `markdown`, `html` takes its grammar from the installed VS Code extension, so the page shows what VS Code shows today:
   1. Find the extension whose `package.json` `contributes.grammars[]` has that `language`, among the installs listed in `~/.vscode/extensions/extensions.json` (`relativeLocation`): VS Code's own list of the active versions. Never scan every folder: an updated extension's old folder stays on disk, marked only in `.obsolete`. The grammar entry's `path` is the file.
   2. Copy it next to the page as `<id>.tmLanguage.json` and publish it with the page (as a supporting file), with the publish call's `root` written as the long path: a Windows 8.3 short form (`USER~1`) can be refused there. Only `root` takes the long path; files are still written through the session's own path.
   3. A grammar in the old XML format (`.tmLanguage`, `.plist`) or one that includes other grammars is not loaded: ask the user.
4. Check it in a browser, at desktop width and at 400px. The red self-check bar must be absent.
5. Give the link and ask in one chat line, naming the cards and their letters ("1A, 2B?"). The user answers in chat.

## Template upkeep

| Change                                     | How                                                                                                 |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| The VS Code theme changes                  | `workbench.colorTheme` in the VS Code user `settings.json`; find its file in `~/.vscode/extensions/*/themes/` and replace the `window.themeVs2019` object |
| A new code language                        | VS Code's own languages: import the grammar from `@shikijs/langs` beside `csharp`, `css`, `markdown` and `html`, and add its id to both lists. Any other `language` is fetched as `<id>.tmLanguage.json` beside the page (step 3); a missing file throws, naming it. The extension's semantic colours (functions, variables from its language server) cannot reach the page |
| A new setting                              | One radio group in `<form name="settings">` (default first), its default in `Settings.#defaults`, CSS keyed on `[data-name="value"]` on `<html>` |
| Wrap and alignment                         | Wrapped lines break the line-count alignment, so the `diagonal-fill` zones exist only while wrap is off; every row's `painter` removes and re-adds them on the `wrap` event |
| Monaco CSS                                 | Inlined `min/vs/editor/editor.main.css` with `"vs/css": { disabled: true }`, because CDN stylesheets are blocked |
| Codicon boxes instead of icons             | The font answers 403; the inlined CSS holds it as a `data:font/ttf;base64` URI                      |
| Workers                                    | `MonacoEnvironment.getWorkerUrl` returns a blob that `importScripts` `workerMain.js`                |
| Theme name with spaces                     | Monaco refuses it; the copy is named `vs2019-dark`                                                  |
| Code panes empty in a browser check        | Monaco draws on animation frames; a hidden tab gets them only when the browser driver keeps background tabs drawing (Playwright MCP `--background`), never through `page.bringToFront()` |
| Sticky column titles                       | Sticky fails inside the sideways-scrolling body grid (`overflow-x` makes it the scroll container; measured 2026-12-17: titles ended 140px off-screen), so the titles live in the head's own grid, `overflow-x: hidden`, and follow the body's `scroll` event |
| Marks and base                             | `Card.#show` finds the base (the first pressed letter), sets `w` and `c` from each cell's `data-level` against it, and dispatches `pick` on the section; each code or output row's `painter` then diffs the shown panes against the base (cached per pair) and rebuilds the fill zones. A newer press cancels an older one still waiting for its diff |
| Row-synced sideways scroll                 | `link()` copies `scrollLeft` to every pane of the row, ignoring events from hidden panes (their clamp would reset the row); `scrollBeyondLastColumn` = 4 + widest − own line length in columns, so every pane reaches the same far end. Derived from `getScrollWidth()` it ran away: a hidden pane's width never follows the option (2026-12-17). Every editor has a 1px left border (transparent on the base), or the base is 1px wider and stops 1px later |
| Code height                                | Height follows `getContentHeight()`, which already holds the horizontal scrollbar; measured 2026-12-17: `getScrollHeight() === height` in every state, so panes never scroll vertically |
| Stuck shadows                              | Sideways: base cells run the Elements `stuck` pattern (`animation-timeline: scroll(nearest inline)`, range 0–16px). Head: `container-type: scroll-state` and `@container scroll-state(stuck: top)` shadow its `.grid`, because the page's scroll says nothing about one card's head |
| Column order                               | Cells stay in DOM order (Now, A, B…); a pick only toggles `off`. Ordering by pick (CSS `order`) was dropped 2026-12-20: the owner wants A before B always |
| JSON cards                                 | `Row` owns a row's text, rank and mistakes; `Check` judges a card from its rows; `Renderer` builds the DOM, with each code or output text in a `<script type="text/plain">` with id `card<N>-<row>-<letter>`. It runs before `Settings`, whose hover tooltips read the cards |
| Topic rail                                 | Chosen 2026-12-17 (1D) because the topic, title, about and column titles pushed the first code line to mid-screen; the rail took it from 229px to 169px. `Rail` reads every group's `aria-label` (Solved included, so it is a topic, never a link that looks like one), gives cards `id="card-N"` and solved lines `id="solved-N"`, re-reads a pick on the card's `answer` event through `Answer.letter`, and marks the first item in the top 40% of the screen. `main` ends with `calc(100vh - 48px)` of space on desktop so the last item can reach the top: without it a jump to Solved left card 2 in the band and marked 2 (2026-12-17). The gear lives in the rail: fixed at the top right it covered the last letter of a head stuck at `top: 0`. A closed `<details>` opens by itself on a fragment link into it (Edge, measured), so solved links need no code. On a phone the rail is a plain row above the cards |
| Folding a group                            | Serves only the Solved group now. On `toggle`, a summary above the screen is scrolled back to the top; without it, closing from the stuck summary left it 706px above (2026-12-17). Measuring the shift and `scrollBy` was tried and missed by 24px once groups got their line |
| Stored settings                            | `Settings.#read` keeps only the keys in `#defaults`, so a page's old stored keys (`layout`, `scrollbar`) never reach the form |
| Settings popover                           | `display` only under `:popover-open`, or it overrides the popover's hidden state; anchored with `left: anchor(left)` under the rail's gear and `max-width: calc(100vw - 32px)`, so it opens to the right and a phone keeps the 16px gutter |
| Three or more panes                        | VS Code's diff compares two, so the template aligns the panes with Monaco's own `diagonal-fill` view zones; it goes away if Monaco gets a multi-pane diff |
| Hidden diffs                               | Monaco's diff editor computes each pair in its own `.diff` element: two at once in one element throw "Element already has context attribute" (2026-12-22) |
