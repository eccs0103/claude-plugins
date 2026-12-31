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
| `code`, `output` | Drawn as diff panes. A cell is its full text or a list of `{ "old", "new" }` edits applied to Now, like the Edit tool. `language` is required and is the exact language of the text (`csharp`, `typescript`, `markdown`…); `plaintext` is for text that has none: a console, a file tree |
| `result`         | A cell is raw HTML (a rendered UI, an SVG diagram). When the reader can press it, point at it or type into it, the row takes `"live": true`: the page then writes “Live, try it” under the row title and draws a dashed blue frame around its cells. Without it, buttons and fields in the cell are a picture and do not react |


**Self-check.** After rendering, the page lists every mistake in a red bar at the top: an unknown row kind, a row title that is long or holds code, a card title that is a topic, a column title that is a label, a card or column description that is missing or too short, a missing cell, a cell that reacts in a row without `live`, a row whose cells are all equal, a `code` or `output` row without a `language`, a `code` row whose `language` is not the one of the file in `detail`, a language the page cannot load, a `rank` that misses a letter, equal cells ranked differently, a result row that ranks everything equal, a number row without `better`, a card with no `output` or `result` row, a solution that never beats Now, a solution that never loses to the recommended one, not exactly one recommended column, an `old` text not found exactly once, a number used twice, broken JSON. The page still renders unless the JSON is broken. Fix every mistake before publishing: a hook runs the same check on the page file and refuses the publish. It does not see small edits made to a live page (`edit_version`), so change the file and publish it instead.

| Part             | Rule                                                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Number           | Problems 1, 2, 3…, integers unique across the page; solutions A, B, C… inside each card; "1A" names one cell; never 1a  |
| Page intro       | No intro on the page. The `<title>` (2–4 words, shown in the viewer's header) names the task and project; the page's description says in one sentence what the user is asked to decide |
| Header           | The number and the **question itself**: one line that asks exactly what the user must decide, naming the file, function or screen (“How should InvoicePdf.Download avoid drawing the same PDF again?”), never a topic (“Copy button”). No question mark needed when it still asks. It sticks to the top of the screen with the About and the column titles while its card is on screen. Already handled: a click closes and opens the card, a closed card shows its pick under the question, and the question stays in its place on the screen in every action |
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
| Switch           | One button per column in the card header, Now included. Already handled: a press shows or hides that column in its own place (Now, A, B, C… always in that order); every letter switches off, and switching off the last one closes the card. A closed card has no lit letter: its arrow brings the last set back, and a letter pressed on it opens just that column. **The leftmost shown column is the base**: the others are diffed and marked against it, so Now off with A and B on shows B against A. One base at a time: B, C, D shows C and D against B, never C against D. The recommended letter is blue; in portrait every shown column stays too: two fit side by side, more scroll sideways beside the pinned base |
| Answer           | Already handled: a blue check in the circle before an answer means “this is the answer”, everywhere on the page; an empty circle means it is open. Clicking a column title (or Enter, Space on it) checks it and closes the card (a setting). The note icon beside the letters shows or hides the note field under the question. **The note has its own circle**: checked, the note is the answer instead of a letter; unchecked, it is only a comment. The bar at the top of the rail (in portrait at the end of the top bar) has one part for each question of the current round, filled when it has an answer or a note. The mark after it says where the answers are: one tick is saved, two ticks is read by you (your read mark). Only when saving does not work do both turn red and a “Copy 3 of 7” button appear, which copies one line for each filled question (`1: A. the note`, `3: Note. the note`, `4: only a comment`) for the chat |
| Grouping         | `groups` split the cards by topic, with no title in the page: the left rail lists each topic, then each question with its circle, number and picked letter, one per line (in portrait all in one bar that stays at the top and scrolls sideways); the card on screen is marked; a click jumps. A round is the largest group: it holds topics, and topics hold questions, in the rail and in the page. The open questions are the current round, first and open; the solved ones stand below it in their own rounds, newest first, with grey text, all closed on every visit. Each round is a switch in the rail (“Round 2”) above its own questions; a closed round takes no space, and the page itself has no round titles. The current round has its switch only when an older one exists; a round is the answers you marked as read together. A solved question can be opened, compared and read, but its answer and note are locked until the reader presses Reopen and confirms it, which moves it to the current round at once. An answered card moves there by itself, whole, once its answer is marked as read (*What the page remembers*): leave it in `groups` with its number and column titles unchanged. `solved` holds only what has no card on this page (older rounds, decisions made elsewhere): the whole question in `problem`, the picked `letter`, and the whole `answer`; the page checks it |

The page's Settings dialog (the gear above the rail, outside it, in three groups: Page with Appearance and Descriptions, Code with Wrap long lines and its Alt+Z, Answers with Open questions (all, one at a time or none are open) and Close answered questions; Descriptions covers every small sentence: `about`, `idea`, the recommended reason, `detail`, `say`; a definition says what the setting changes and names what each value does) is for the reader; the cards never depend on a setting. The page's `Settings` class holds the defaults.

**Settings are shared by every page; the rest belongs to one page.** Each artifact has its own origin and storage, so the settings live in one settings artifact, made once from `settings-page.html` in this folder (declare `db` with `rules: [{ path: "", read: "owner", write: "owner" }]`). Its link goes into `<meta name="settings-artifact" content="…">` of every page. Without a link, or for a reader who cannot open it, settings stay per page.

**What the page remembers.** Picks, notes, shown columns and closed cards are saved in the page's storage, collection `answers`, one document per card (`card-3`: `answer`, `shown`, `folded`, `note`, `noted`, `columns`, `seen`). They come back on the next visit; a card whose column titles changed opens fresh and keeps only a note you have not read. When storage is off, the bar is red and the Copy button is there.

**The read mark.** `seen` is the time you read this answer and this note, in milliseconds, one same number for everything read together: it makes the round. The next time the page opens, a read question with an answer moves after the line, and a read note is cleared when it is not the answer or its card was redrawn. When the user changes the answer or the note, or reopens the question, the page takes the mark away.

- **After every read of `answers`**, set the mark in one `db_write`: a `merge` of `{ "seen": <time> }` into each document with a new answer or note, with its `ifVersion`. A hook of this plugin hands you the exact ops with the result. A refused write means the user changed something meanwhile: read again.
- **An answer given only in chat** ("1B") is saved with its mark in one `db_write` `set` on `answers/card-1`: `{ "answer": "B · <title of B>", "shown": ["now", "B"], "folded": true, "note": "", "noted": false, "columns": ["Now · <title>", "A · <title>", "B · <title>"], "seen": <time> }`. An answer in the user's own words is `"answer": "Note"` with the words in `note`. Keep the note of a document that exists.
- **A question the user did not understand** (a note instead of an answer) is redrawn under the same number, never asked again as a new one.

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

1. Copy `card-page.html` to a temporary folder, replace the text of its `<script type="application/json" id="cards">` block, and put the user's settings artifact link into `<meta name="settings-artifact">`. Write and edit the page through the temporary folder's path exactly as the session gives it.
2. Ask of each letter, Now included: "what does it cost, what does it win?" Each answer is a row or a `say` on the card; each `rank` agrees with it. Do it again after every edit, before every republish.
3. Publish it with the session's artifact or page tool when it has one (a follow-up on the same decision republishes the same file to the same link); otherwise open the local file in the browser. A `language` is a Shiki id (https://shiki.style/languages), and the page loads its colours itself. A language Shiki does not have takes its grammar from the installed VS Code extension, so the page shows what VS Code shows today:
   1. Find the extension whose `package.json` `contributes.grammars[]` has that `language`, among the installs listed in `~/.vscode/extensions/extensions.json` (`relativeLocation`): VS Code's own list of the active versions. Never scan every folder: an updated extension's old folder stays on disk, marked only in `.obsolete`. The grammar entry's `path` is the file.
   2. Copy it next to the page as `<id>.tmLanguage.json` and publish it with the page (as a supporting file), with the publish call's `root` written as the long path: a Windows 8.3 short form (`USER~1`) can be refused there. Only `root` takes the long path; files are still written through the session's own path.
   3. A grammar in the old XML format (`.tmLanguage`, `.plist`) or one that includes other grammars is not loaded: ask the user.
4. On the first publish, declare the page's capabilities (`declare_capabilities`): `db` for the memory, and `ui` with `claims: "all"`, which removes the viewer's Comment and Share buttons. `data-uncommentable` on the template's `<body>` removes the Alt selection. Republishing keeps both.
5. Check it in a browser, at desktop width and at 400px, with no red bar. Clear every pick the check made: they are saved like the user's.
6. Give the link and ask in one chat line, naming the cards and their letters ("1A, 2B?"). The user answers in chat. When the message only says that the page is answered, read the picks with `db_query` on `answers`, then set the read mark.

## Your theme and languages

| Change                                     | How                                                                                                 |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| The VS Code theme changes                  | `workbench.colorTheme` in the VS Code user `settings.json`; find its file in `~/.vscode/extensions/*/themes/` and put its content, as JSON without comments or trailing commas, into the `<script type="application/json" id="theme">` block |
| A new code language                        | Every Shiki id works. Any other `language` is fetched as `<id>.tmLanguage.json` beside the page (step 3); with a missing file the row stays plain and the red bar names it. The extension's semantic colours (functions, variables from its language server) cannot reach the page |
