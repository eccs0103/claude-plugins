---
name: showing-examples
description: Use before asking the user anything that needs thought — choosing between options, approving a change, rating, comparing numbers, designs, texts or plans — and before showing examples, proposals, diffs or before/after results, and before writing a table of options or a recommendation in chat, in any task, code or not, plan mode included.
---

# Showing examples

People understand colours, diffs and images many times faster than words. A question that needs thought is shown as a page of numbered cards. Each card makes every win and every cost of every solution visible at a glance, in plain words: the title asks, every column answers, and a card reads alone, without the chat, and the page says which task it belongs to.

## Which form

| The question                                                          | Form                                     |
| --------------------------------------------------------------------- | ---------------------------------------- |
| Nothing to think about: yes/no, or pick one of known things           | One chat line                            |
| An option needs more than its label: a number, code, a picture, a result | One artifact of cards, then one chat line |

Unsure → artifact. A table of options in chat is never a form: options that each need a look are a page. Examples and plans follow `policy:working-agreement` → *Show, don't tell*. A hook of this plugin sends a reply back when it holds an options table or a code block over 3 lines and nothing was published that turn, and a plan file back when it is over 12 lines, holds code or a table, or has no link to a page.

## Not reasons

| Excuse                                              | Reality                                                              |
| --------------------------------------------------- | -------------------------------------------------------------------- |
| "The plan file or chat can hold the table"          | Options in text get misread; that is why this skill exists.   |
| "It is a simple yes/no"                             | With code, numbers or a before/after, it is not.                     |
| "A sentence explains it"                            | Show the result, the diff, the number. A sentence is the last resort. |
| "Two or three solutions are enough"                 | Every real solution gets a column; the card scrolls.                 |
| "Many columns look crowded"                         | Columns keep their width and scroll; never shrink or cut them.             |

## The page

Start from `card-page.html` in this folder: copy it to a temporary folder and replace the cards. The look is fixed; only the content changes. Its six example cards show every row kind: code diff with many columns and failing builds as output (1), numbers with a stale result (2), a rendered screen (3), code given as edits (4), a file tree with Now recommended (5), a flow diagram (6).

**Cards are JSON.** Write them into the `<script type="application/json" id="cards">` block; the page builds the HTML, ids, diffs, marks and deltas from it. There are no hand-written HTML cards: their marks could not follow the base.

| Key              | Holds                                                                                                                                                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `groups`         | `[{ "topic", "cards": [...] }]`; beside it `solved`: `[{ "number", "problem", "letter", "answer" }]`                                                                                        |
| card             | `number`, `problem`, `about`, `solutions`: `{ "now": {...}, "A": {...} }` with `title`, `idea`, `recommended` (the reason), `rows`                                 |
| row              | `kind` (`code`, `output`, `number`, `result`), `label`, optional `detail`, one cell per solution key (`now`, `A`…), `rank`, and `say`: `{ "B": "note" }`, a grey note at the bottom of a cell |
| `rank`           | Best to worst, equals together: `[["A"], ["B", "C"], ["now"]]`, every letter once. On `code`, `output` and `result` rows; a `number` row gets it from `better`          |
| `number`         | Cells are numbers; `unit` and `better` (`lower` or `higher`)                                                                                                       |
| `code`, `output` | Drawn as diff panes. A cell is its full text or a list of `{ "old", "new" }` edits applied to Now, like the Edit tool; `language` colours it (plain text without it)  |
| `result`         | A cell is raw HTML (a rendered UI, an SVG diagram)                                                                                                                 |


**Self-check.** After rendering, the page lists every mistake in a red bar at the top: an unknown row kind, a row title that is long or holds code, a card title that is a topic, a column title that is a label, a card or column description that is missing or too short, a missing cell, a row whose cells are all equal, a `rank` that misses a letter, equal cells ranked differently, a result row that ranks everything equal, a number row without `better`, a card with no `output` or `result` row, a solution that never beats Now, a solution that never loses to the recommended one, not exactly one recommended column, an `old` text not found exactly once, a number used twice, broken JSON. The page still renders unless the JSON is broken. Fix every mistake before publishing: a hook runs the same check on the page file and refuses the publish. It does not see small edits made to a live page (`edit_version`), so change the file and publish it instead.

| Part             | Rule                                                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Number           | Problems 1, 2, 3…, integers unique across the page; solutions A, B, C… inside each card; "1A" names one cell; never 1a  |
| Page intro       | No intro on the page. The `<title>` (2–4 words, shown in the viewer's header) names the task and project; the page's description says in one sentence what the user is asked to decide |
| Header           | The number and the **question itself**: one line that asks exactly what the user must decide, naming the file, function or screen (“How should InvoicePdf.Download avoid drawing the same PDF again?”), never a topic (“Copy button”). No question mark needed when it still asks. It sticks to the top of the screen with the About and the column titles while its card is on screen. Already handled: a click closes and opens the card, and a closed card shows its pick under the question |
| About            | Under the question, one grey sentence of 6–16 words: what is wrong now, with its number. Never what the question already says |
| Columns          | The solutions: Now, then A, B, C…, each in its own column. `title` **answers the question** in 2–8 words (“Keep finished PDFs in memory”, never “memory cache” or “option”; the page puts the letter before it). `idea`, one grey sentence of 6–16 words, adds only what the title does not say: what it gives, then “but” and what it costs. **Each column stands alone**: with only the question and that column, the reader can accept or reject it. So no “A plus…”, “same as B”, “done”, and Now gets a title and an `idea` like the others |
| Count            | Every real solution gets a column, however many: never merge or cap them to fit. One that beats Now in nothing is not a real solution: drop it. The page opens each card on Now and the recommended column; the reader adds the others. Shown columns keep `--size-column` and scroll sideways once they no longer fit; the labels and the base stay pinned |
| Recommended      | `recommended` holds the one reason, shown after “Recommended” under the column's description, in the highlight text colour like the recommended letter; Now takes it when keeping it is the advice |
| Rows             | One row per thing the choice changes, and **every row is a diff of one exact thing**: the cell holds the thing itself, never a sentence about it. `label` says in at most 4 plain words what the row compares, as the reader would ask it (`After a restart`, `Memory used`), never the row's kind and never code. The file, input or condition goes into `detail`, the small line under it (`UserService.cs`, `1000 users`) |
| Result           | Every card has an `output` or `result` row: the same input run through every solution, so the reader sees what the code diff gives. It is really run; one that cannot be run says "expected, not run" in its `say`. When the solutions give the same output on normal input, show the input where they differ (another type, an older compiler, a crash, a restart) |
| Budget           | Each fact stands on the card once: in the title, or in the description, or in a row. Cut a repeated fact and filler, never a win or a cost. The page refuses a text outside its word limits. Read test before publishing: cover the rest of the card and read the question with one column; done when each pair makes sense |
| Marks            | The page colours each shown cell against the base: win green, cost red, equal plain, numbers with their delta (`−4`, `+3`). They come from `rank`, never from colours typed by hand. When a row's cells change, its `rank` is checked again in the same edit |
| Wins and costs   | Every win and every cost you know is on the card: as a row, or as a `say` note on a ranked row. Every solution beats Now somewhere; every solution that is not recommended loses to the recommended one somewhere. Never invent a win to keep a solution |
| Numbers          | Measured first: build the option in a temporary folder, count it, time it, probe it                                              |
| Code row         | Now's text is the real file, cut to the changed region; a solution is Now plus edits, so its diff is the exact before/after, never a region cut or retyped differently |
| Note on a cell   | `say`: one plain sentence in normal words, under the cell's content, never instead of it. A ranked row whose diff does not show why it wins or loses gets one |
| Switch           | One button per column in the card header, Now included. Already handled: a press shows or hides that column in its own place (Now, A, B, C… always in that order); switching off the last one closes the card, whose letters stay marked and come back when it opens. **The leftmost shown column is the base**: the others are diffed and marked against it, so Now off with A and B on shows B against A. One base at a time: B, C, D shows C and D against B, never C against D. The recommended letter is blue; in portrait every shown column stays too: two fit side by side, more scroll sideways beside the pinned base |
| Answer           | Already handled: clicking a column title (or Enter, Space on it) gives that answer's letter a highlight background (the answer itself stays plain text; a whole coloured line was rejected 2026-12-24), and closes the card (a setting). The Copy button at the top of the rail (on a phone fixed at the bottom right) gives one line per card for the chat (`1: A. the note`, `2: Now. `, `3: ` when unpicked), so with no pick it copies the empty template. Every card ends with an “Add a note” field that saves itself; a closed card shows it under its answer, and hides it only when it has neither an answer nor a note |
| Grouping         | `groups` split the open cards by topic, with no title in the page: the left rail lists each topic, then each card number with its picked letter, one per line (on a phone side by side); the card on screen is marked; a click jumps. Answered or decided cards, what was done and older rounds go into `solved`, one closed panel “Solved questions” at the end that folds like a card. Each line has the whole question in `problem`, the picked `letter`, and the whole `answer`; the page checks it |

The page's Settings dialog (the gear above the rail, outside it: look, description, reason, close answered cards, wrap with Alt+Z) is for the reader; the cards never depend on a setting. `Settings.#defaults` hold the defaults.

**Settings are shared by every page; the rest belongs to one page.** Each artifact has its own origin and storage, so the settings live in one settings artifact, made once from `settings-page.html` in this folder (declare `db` with `rules: [{ path: "", read: "owner", write: "owner" }]`). Its link goes into `<meta name="settings-artifact" content="…">` of every page. Without a link, or for a reader who cannot open it, settings stay per page.

**What the page remembers.** Picks, notes, shown columns and closed cards are saved in the page's storage, collection `answers`, one document per card (`card-3`: `answer`, `shown`, `folded`, `note`, `columns`). They come back on the next visit; a card whose column titles changed opens fresh and keeps only its note. When storage is off, the rail says "Answers are not saved".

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

1. Copy `card-page.html` to a temporary folder, fill in the cards, and put the user's settings artifact link into `<meta name="settings-artifact">`. Write and edit the page through the temporary folder's path exactly as the session gives it.
2. Ask of each letter, Now included: "what does it cost, what does it win?" Each answer is a row or a `say` on the card; each `rank` agrees with it. Do it again after every edit, before every republish.
3. Publish it with the session's artifact or page tool when it has one (a follow-up on the same decision republishes the same file to the same link); otherwise open the local file in the browser. A code language outside `csharp`, `css`, `markdown`, `html` takes its grammar from the installed VS Code extension, so the page shows what VS Code shows today:
   1. Find the extension whose `package.json` `contributes.grammars[]` has that `language`, among the installs listed in `~/.vscode/extensions/extensions.json` (`relativeLocation`): VS Code's own list of the active versions. Never scan every folder: an updated extension's old folder stays on disk, marked only in `.obsolete`. The grammar entry's `path` is the file.
   2. Copy it next to the page as `<id>.tmLanguage.json` and publish it with the page (as a supporting file), with the publish call's `root` written as the long path: a Windows 8.3 short form (`USER~1`) can be refused there. Only `root` takes the long path; files are still written through the session's own path.
   3. A grammar in the old XML format (`.tmLanguage`, `.plist`) or one that includes other grammars is not loaded: ask the user.
4. On the first publish, declare the page's capabilities (`declare_capabilities`): `db` for the memory, and `ui` with `claims: "all"`, which removes the viewer's Comment and Share buttons. `data-uncommentable` on the template's `<body>` removes the Alt selection. Republishing keeps both.
5. Check it in a browser, at desktop width and at 400px, with no red bar. Clear every pick the check made: they are saved like the user's.
6. Give the link and ask in one chat line, naming the cards and their letters ("1A, 2B?"). The user answers in chat. When the message only says that the page is answered, read the picks with `db_query` on `answers`.

## Template upkeep

| Change                                     | How                                                                                                 |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| The page's look                            | Only the tokens and classes of the owner's web framework (`global.css`, `material.css`): `--size-*`, `--color-*`, `description`, `highlight`, `rounded`, `font-smaller-2`. The setting Look holds two looks, each only a set of tokens on `:root`. Lines, the default: one flat surface, the only lines stand between questions, rows are split by a gap. Panels, the look before it: the rail, every card and the solved list are `layer rounded` panels, thin lines between rows. A new look is a new token set, never new rules. The settings dialog is a `layer` in both; settings are `section.option` rows with a `select` or a `toggle`; two text sizes. A new part copies a part the framework's sites already have, because this page may join the framework. Every try with own shades, coloured headers, bigger titles or texts joined on one line was rejected (2026-12-24): a change takes a framework value, never a new one. What the framework does not have yet stands in its own block, “New for the framework”: `--color-success`, `--color-highlight-negative`, `--size-column`; keyboard focus shows nothing, like the framework (an outline, then dimming, were rejected 2026-12-24); the light theme's grey, blue and red are darker than the framework's, so text reaches 4.5:1 there (2026-12-24). Sizes are tokens and the phone layout is `orientation: portrait`, as on the framework's sites; pixels remain only in the code strip |
| The VS Code theme changes                  | `workbench.colorTheme` in the VS Code user `settings.json`; find its file in `~/.vscode/extensions/*/themes/` and replace the `window.themeVs2019` object |
| A new code language                        | VS Code's own languages: import the grammar from `@shikijs/langs` beside `csharp`, `css`, `markdown` and `html`, and add its id to both lists. Any other `language` is fetched as `<id>.tmLanguage.json` beside the page (step 3); a missing file throws, naming it. The extension's semantic colours (functions, variables from its language server) cannot reach the page |
| A new setting                              | One `section.option` in `<form name="settings">` (a `toggle` for on/off, a `select` for more values), its default in `Settings.#defaults`, CSS keyed on `[data-name="value"]` on `<html>` |
| Wrap and alignment                         | Wrapped lines break the line-count alignment, so the `diagonal-fill` zones exist only while wrap is off; every row's `painter` removes and re-adds them on the `wrap` event |
| Monaco CSS                                 | Inlined `min/vs/editor/editor.main.css` with `"vs/css": { disabled: true }`, because CDN stylesheets are blocked |
| Codicon boxes instead of icons             | The font answers 403; the inlined CSS holds it as a `data:font/ttf;base64` URI                      |
| Workers                                    | `MonacoEnvironment.getWorkerUrl` returns a blob that `importScripts` `workerMain.js`                |
| Theme name with spaces                     | Monaco refuses it; the copy is named `vs2019-dark`                                                  |
| Code panes plain in a browser check        | A pane holds its plain text until Monaco replaces it, and keeps it when Monaco cannot load. Monaco draws on animation frames; a hidden tab gets them only when the browser driver keeps background tabs drawing (Playwright MCP `--background`), never through `page.bringToFront()` |
| Sticky column titles                       | Sticky fails inside the sideways-scrolling body grid (`overflow-x` makes it the scroll container; measured 2026-12-17: titles ended 140px off-screen), so the titles live in the head's own grid, `overflow-x: hidden`, and follow the body's `scroll` event |
| Marks and base                             | `Card.#show` finds the base (the first pressed letter), sets `w` and `c` from each cell's `data-level` against it, and dispatches `pick` on the section; each code or output row's `painter` then diffs the shown panes against the base (cached per pair) and rebuilds the fill zones. A newer press cancels an older one still waiting for its diff |
| Row-synced sideways scroll                 | `link()` copies `scrollLeft` to every pane of the row, ignoring events from hidden panes (their clamp would reset the row); `scrollBeyondLastColumn` = 4 + widest − own line length in columns, so every pane reaches the same far end. Derived from `getScrollWidth()` it ran away: a hidden pane's width never follows the option (2026-12-17). Every editor has a 1px left border (transparent on the base), or the base is 1px wider and stops 1px later |
| Code height                                | Height follows `getContentHeight()`, which already holds the horizontal scrollbar; measured 2026-12-17: `getScrollHeight() === height` in every state, so panes never scroll vertically |
| Stuck shadows                              | Sideways: base cells run the Elements `stuck` pattern (`animation-timeline: scroll(nearest inline)`, range 0 to `--size-large-gap`). Head: `container-type: scroll-state` and `@container scroll-state(stuck: top)` shadow its `.grid`, because the page's scroll says nothing about one card's head |
| Column order                               | Cells stay in DOM order (Now, A, B…); a pick only toggles `off`. Ordering by pick (CSS `order`) was dropped 2026-12-20: the owner wants A before B always |
| Saved state                                | `Memory` writes on a card's `pick`, `answer` and `input` events, one write at a time, and restores through the card's `restore` event, so a restored pick never closes a card. Clicks made before the storage answers win over the stored state |
| Page check hook                            | `hooks/page-check.mjs` cuts the text from `class Row {` to `class Renderer {` out of this template and runs `Check.deck` in Node: keep the two classes together and free of the DOM |
| JSON cards                                 | `Row` owns a row's text, rank and mistakes; `Check` judges a card from its rows; `Renderer` builds the DOM, with each code or output text in a `<script type="text/plain">` with id `card<N>-<row>-<letter>`. It runs before `Settings`, whose hover tooltips read the cards |
| Topic rail                                 | Chosen 2026-12-17 (1D) because the topic, title, about and column titles pushed the first code line to mid-screen; the rail took it from 229px to 169px. `Rail` reads every group's `aria-label` (Solved included, so it is a topic, never a link that looks like one), gives cards `id="card-N"` and solved lines `id="solved-N"`, re-reads a pick on the card's `answer` event through `Answer.letter`, and marks the first item in the top 40% of the screen, with `root: document`: without it a cross-origin frame ignores `rootMargin` and the item before the target was marked (2026-12-24). `main` ends with almost a screen of space in landscape so the last item can reach the top: without it a jump to Solved left card 2 in the band and marked 2 (2026-12-17). The gear stands above the rail, in the same sticky column (`.side`), outside the `nav` because it is not navigation: fixed at the top right it covered the last letter of a head stuck at `top: 0`. A closed `<details>` opens by itself on a fragment link into it (Edge, measured), so solved links need no code. On a phone the rail is a plain row above the cards |
| Folding a group                            | Serves only the Solved group now. On `toggle`, a summary above the screen is scrolled back to the top; without it, closing from the stuck summary left it 706px above (2026-12-17). Measuring the shift and `scrollBy` was tried and missed by 24px once groups got their line |
| Stored settings                            | `Settings.#read` keeps only the keys in `#defaults`, so a page's old stored keys (`layout`, `scrollbar`) never reach the form |
| Shared settings                            | `Shared` embeds the settings artifact in `#shared` with `claude.use("embed")`: it hears the stored settings through `onMessage` and sends a change through `update`; the settings page checks what it receives, saves it in its own `db` and emits it back. A `display: none` host never loads, a 1px `visibility: hidden` one does (2026-12-24). It answers about 2 seconds after load; `localStorage` gives the first paint |
| Settings dialog                            | The framework's `dialog` with `section.option` rows, opened by the gear with `command="show-modal"` and closed with `closedby="any"` or Escape |
| Three or more panes                        | VS Code's diff compares two, so the template aligns the panes with Monaco's own `diagonal-fill` view zones; it goes away if Monaco gets a multi-pane diff |
| Hidden diffs                               | Monaco's diff editor computes each pair in its own `.diff` element: two at once in one element throw "Element already has context attribute" (2026-12-22) |
