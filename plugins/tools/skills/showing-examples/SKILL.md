---
name: showing-examples
description: Use before asking the user anything that needs thought — choosing between options, approving a change, rating, comparing numbers, designs, texts or plans — and before showing examples, proposals, diffs or before/after results, in any task, code or not, plan mode included.
---

# Showing examples

People understand colours, diffs and images many times faster than words. A question that needs thought is shown as a page of numbered cards. Each card makes every win and every cost of every solution visible at a glance, with the fewest words that keep it whole: a card reads alone, without the chat, and the page says which task it belongs to.

## Which form

| The question                                                          | Form                                     |
| --------------------------------------------------------------------- | ---------------------------------------- |
| Nothing to think about: yes/no, or pick one of known things           | One chat line                            |
| An option needs more than its label: a number, code, a picture, a result | One artifact of cards, then one chat line |

Unsure → artifact.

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

Start from `card-page.html` in this folder: copy it to a temporary folder and replace the cards and the `<script type="text/plain">` code blocks. The look is fixed; only the content changes. Its six example cards show every row kind once: code diff with many columns (1), numbers and a text row (2), rendered result (3), output (4), file tree with Now recommended (5), flow diagram (6).

| Part             | Rule                                                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Number           | Problems 1, 2, 3…, integers unique across the page; solutions A, B, C… inside each card; "1A" names one cell; never 1a  |
| Page intro       | No intro on the page. The `<title>` (2–4 words, shown in the viewer's header) names the task and project; the page's description says in one sentence what the user is asked to decide |
| Header           | The number and the problem in one line, naming its subject exactly (file, function, screen). It sits in the card's `<header class="head">` with the About and the column titles; the head sticks to the top of the screen while its card is on screen |
| About            | Under the header, one grey sentence: what is wrong now                                                                       |
| Columns          | The solutions: Now, then A, B, C…, each in its own column. The header is the idea: a title saying what it does ("A · update + --background", never "A · option"), then one grey `<div class="idea">` sentence. Column titles go in the head's `.grid`, rows in the body `.grid`; `--count` sits on `<section class="card">` |
| Count            | Every real solution gets a column, however many: never merge, drop or cap them to fit. The page opens each card on Now and the recommended column; the reader adds the others. Shown columns keep 340px and scroll sideways once they no longer fit; the labels and Now stay pinned |
| Recommended      | The recommended column's header gets `data-recommended` and `<mark class="tag">recommended<span class="reason">…</span></mark>` with the one reason inside the tag; Now takes the tag when keeping it is the advice; portrait opens the tagged solution first |
| Rows             | One row per thing the choice changes, shown as *Show, not say* lists. Every row has a cell for every solution. A code row's label names its file (`code · UserService.cs`) |
| Budget           | Prose outside code and results: ~25 words per card, counted before publishing. Done when someone who opens only the link can say what each card asks and what each letter does |
| Cell             | Win over Now = class `w` (light green), cost = class `c` (light red), same = plain; the delta in a `win` or `cost` span (`−4`, `+17%`) |
| Numbers          | Measured first: build the option in a temporary folder, count it, time it, probe it                                              |
| Code row         | `.code` cells. Now's text is the real file; a solution's text is a temporary copy changed with Edit; both are cut to the changed region, never typed by hand. The script marks lines and words against Now and aligns the panes |
| Note on a cell   | One plain grey sentence in `.say` under the code, in normal words                                                             |
| Switch           | One button per solution in the card header. Already handled: a letter adds its column after the last shown one and a second press removes it, down to Now alone; Now's red marks and the fill zones follow the shown letters only; the recommended letter is blue; on a phone the latest pick shows beside Now |
| Answer           | Already handled: clicking a column title (or Enter, Space on it) marks that card's pick, and the always-shown Copy button gives one line per card for the chat (`1: A`, `2: Now`, `3: ` when unpicked), so with no pick it copies the empty template |
| Grouping         | Open cards sit in `<section class="group" aria-label="Speed">` by topic, with no title in the page: the script builds the left rail from it (topic, then each card number with its pick, `2 · A`; the card on screen is marked; a click jumps). Answered or decided cards, what was done and older rounds go last, in one closed `<details class="group" aria-label="Solved">` named `Solved · N`, a topic like the others: the rail lists its line numbers and a click opens the fold at that line. Each line a full sentence: the question, then the answer chosen |

The page's Settings popover (the gear at the top of the rail: description, reason, wrap with Alt+Z) is for the reader; the cards never depend on a setting. Each page has its own origin, so settings live per page; the template's `Settings.#defaults` hold the defaults.

## Show, not say

A sentence is the last resort: a text row only when the difference has no visible form, and then at most 6 words per cell.

| The difference                           | Show it as                                                       |
| ---------------------------------------- | ---------------------------------------------------------------- |
| Code, config, a rule's or a skill's text | `code` row: the real diff                                        |
| Behaviour                                | `output` row: the same input run through each solution           |
| Files and folders                        | `code` row: the file tree as a diff                              |
| Order, flow, architecture                | `result` row: an inline SVG diagram |
| Speed, size, count                       | number row with its delta                                        |
| UI, colour, layout                       | `result` row: the rendered thing, only when the question is UI   |

Two rules that disagree are one card: columns L and R, each showing the code, file tree or command that rule produces.

Real content only: no placeholders, no ASCII drawings.

## Steps

1. Copy `card-page.html` to a temporary folder and fill in the cards.
2. Publish it with the session's artifact or page tool when it has one (a follow-up on the same decision republishes the same file to the same link); otherwise open the local file in the browser. A code language outside `csharp`, `css`, `markdown`, `html` takes its grammar from the installed VS Code extension, so the page shows what VS Code shows today:
   1. Find the extension whose `package.json` `contributes.grammars[]` has that `language`, among the installs listed in `~/.vscode/extensions/extensions.json` (`relativeLocation`): VS Code's own list of the active versions. Never scan every folder: an updated extension's old folder stays on disk, marked only in `.obsolete`. The grammar entry's `path` is the file.
   2. Copy it next to the page as `<id>.tmLanguage.json` and publish it with the page (as a supporting file), with the folder written as its long path: a Windows 8.3 short form (`USER~1`) can be refused.
   3. A grammar in the old XML format (`.tmLanguage`, `.plist`) or one that includes other grammars is not loaded: ask the user.
3. Check it in a browser, at desktop width and at 400px.
4. Give the link and ask in one chat line, naming the cards and their letters ("1A, 2B?"). The user answers in chat.

## Template upkeep

| Change                                     | How                                                                                                 |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| The VS Code theme changes                  | `workbench.colorTheme` in the VS Code user `settings.json`; find its file in `~/.vscode/extensions/*/themes/` and replace the `window.themeVs2019` object |
| A new code language                        | VS Code's own languages: import the grammar from `@shikijs/langs` beside `csharp`, `css`, `markdown` and `html`, and add its id to both lists. Any other `data-language` is fetched as `<id>.tmLanguage.json` beside the page (step 2); a missing file throws, naming it. The extension's semantic colours (functions, variables from its language server) cannot reach the page |
| A new setting                              | One radio group in `<form name="settings">` (default first), its default in `Settings.#defaults`, CSS keyed on `[data-name="value"]` on `<html>` |
| Wrap and alignment                         | Wrapped lines break the line-count alignment, so the `diagonal-fill` zones exist only while wrap is off; every row's `painter` removes and re-adds them on the `wrap` event |
| Monaco CSS                                 | Inlined `min/vs/editor/editor.main.css` with `"vs/css": { disabled: true }`, because CDN stylesheets are blocked |
| Codicon boxes instead of icons             | The font answers 403; the inlined CSS holds it as a `data:font/ttf;base64` URI                      |
| Workers                                    | `MonacoEnvironment.getWorkerUrl` returns a blob that `importScripts` `workerMain.js`                |
| Theme name with spaces                     | Monaco refuses it; the copy is named `vs2019-dark`                                                  |
| Code panes empty in a browser check        | Monaco draws on animation frames; a hidden tab gets them only when the browser driver keeps background tabs drawing (Playwright MCP `--background`), never through `page.bringToFront()` |
| Sticky column titles                       | Sticky fails inside the sideways-scrolling body grid (`overflow-x` makes it the scroll container; measured 2026-12-17: titles ended 140px off-screen), so the titles live in the head's own grid, `overflow-x: hidden`, and follow the body's `scroll` event |
| Shown-only marks                           | `Card.#show` dispatches `pick` on the section; each code row's `painter` re-sets Now's deletions and rebuilds its fill zones from the pressed letters |
| Row-synced sideways scroll                 | `link()` copies `scrollLeft` to every pane of the row, ignoring events from hidden panes (their clamp would reset the row); `scrollBeyondLastColumn` = 4 + widest − own line length in columns, so every pane reaches the same far end. Derived from `getScrollWidth()` it ran away: a hidden pane's width never follows the option (2026-12-17). Every editor has a 1px left border (transparent on Now), or Now is 1px wider and stops 1px later |
| Code height                                | Height follows `getContentHeight()`, which already holds the horizontal scrollbar; measured 2026-12-17: `getScrollHeight() === height` in every state, so panes never scroll vertically |
| Stuck shadows                              | Sideways: Now cells run the Elements `stuck` pattern (`animation-timeline: scroll(nearest inline)`, range 0–16px). Head: `container-type: scroll-state` and `@container scroll-state(stuck: top)` shadow its `.grid`, because the page's scroll says nothing about one card's head |
| Picked column order                        | CSS `order` per cell (row × 100 + position), never moving cells, so Monaco editors and their fill zones survive |
| Topic rail                                 | Chosen 2026-12-17 (1D) because the topic, title, about and column titles pushed the first code line to mid-screen; the rail took it from 229px to 169px. `Rail` reads every group's `aria-label` (Solved included, so it is a topic, never a link that looks like one), gives cards `id="card-N"` and solved lines `id="solved-N"`, re-reads a pick on the card's `answer` event through `Answer.letter`, and marks the first item in the top 40% of the screen. `main` ends with `calc(100vh - 48px)` of space on desktop so the last item can reach the top: without it a jump to Solved left card 2 in the band and marked 2 (2026-12-17). The gear lives in the rail: fixed at the top right it covered the last letter of a head stuck at `top: 0`. A closed `<details>` opens by itself on a fragment link into it (Edge, measured), so solved links need no code. On a phone the rail is a plain row above the cards |
| Folding a group                            | Serves only the Solved group now. On `toggle`, a summary above the screen is scrolled back to the top; without it, closing from the stuck summary left it 706px above (2026-12-17). Measuring the shift and `scrollBy` was tried and missed by 24px once groups got their line |
| Stored settings                            | `Settings.#read` keeps only the keys in `#defaults`, so a page's old stored keys (`layout`, `scrollbar`) never reach the form |
| Settings popover                           | `display` only under `:popover-open`, or it overrides the popover's hidden state; anchored with `left: anchor(left)` under the rail's gear and `max-width: calc(100vw - 32px)`, so it opens to the right and a phone keeps the 16px gutter |
| Three or more panes                        | VS Code's diff compares two, so the template aligns the panes with Monaco's own `diagonal-fill` view zones; it goes away if Monaco gets a multi-pane diff |
| Code panes built twice                     | Each row's Now pane is found by its `data-source` id and its columns by `data-base` across the whole page, so every row needs its own source id, an empty Now included (`empty1`, `empty2`, `(none)` as text). A reused id builds editors twice ("Element already has context attribute") |
