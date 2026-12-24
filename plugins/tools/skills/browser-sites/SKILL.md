---
name: browser-sites
description: Use when a browser task works inside a specific website with its own traps — Gmail drafts, attachments and compose; GitHub pull requests, checks and merges; Trello card moves, comments and mentions — or when a browser script waits for something, through the Playwright MCP.
---

# Browser sites

> **Extends:** `tools:browser-check`. That skill holds what every browser action needs; this one holds what only one site needs, one section per site.

## Waiting in a script (every site)

1. One `browser_run_code_unsafe` call ends within 90 s. At 120 s the MCP moves it to the background, where it keeps running unseen. A longer wait is several calls.
2. Wait on a state the site shows in a fixed place (a status list, an API field). Never match a sentence recalled from memory: read the page once, then match only text seen in that read.
3. A wait loop that gives up returns what it last saw, never a bare "timeout".

## GitHub

| Step                      | How                                                                                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open a pull request       | Navigate to `/<owner>/<repository>/compare/<base>...<branch>?quick_pull=1`; title is the input `pull_request[title]`, body `#pull_request_body`; click "Create pull request"; `page.waitForURL(/\/pull\/\d+/)` |
| Wait for checks           | `/<owner>/<repository>/actions?query=branch:<branch>`: each run says "completed successfully" or failed. The new pull request page never says "All checks have passed". Public repository: `fetch` `api.github.com/repos/<owner>/<repository>/commits/<sha>/check-runs` (`status`, `conclusion`) from a github.com page; a private one answers 404 there |
| Merge                     | `/pull/<n>?panel=mergeStatus`, the last "Merge pull request" button, then "Confirm merge" if shown; done when the page says "Pull request successfully merged and closed" |
| Branch rules              | Public repository: `api.github.com/repos/<owner>/<repository>/rules/branches/<branch>`                                                                                    |
| Web editor commit         | It can replace the typed commit message with its own: read the commit message afterwards                                                                                   |
| "Confirm access"          | The sudo prompt is a human gate (`tools:browser-check` → *Login, 2FA and other human gates*)                                                                                     |
| `fetch` from another site | Trello's page blocks `fetch` to `api.github.com` ("Failed to fetch"): navigate to github.com first                                                                         |

## Trello

| Step                 | How                                                                                                                                                         |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open a card          | Navigate to `https://trello.com/c/<shortLink>`                                                                                                              |
| Move a card          | The button named "Change list for this card…", then `#move-card-list-select`, the `option` with the exact list name, then `move-card-popover-move-button` |
| Tick and complete    | `[role="dialog"] [data-testid="clickable-checkbox"]`; `card-done-state-completion-button` while its `aria-label` says "Mark this card complete"              |
| Comment              | Click `card-back-new-comment-input-skeleton`, `pressSequentially` into `[role="dialog"] [contenteditable="true"]`, click `card-back-comment-save-button`. Never `page.keyboard.type` before the editor has focus: letters are card shortcuts |
| Mention              | Type `@<username>`, wait 1.5 s, click the `option` that contains `@<username>`. Enter takes the first suggestion, which can be yourself. Before saving, check `[data-mention-id="<member id>"]` |
| Command in a comment | The editor turns straight quotes into curly ones and drops backticks: write commands with no quotes                                                        |
| Delete own comment   | In the `card-back-action-container` with its text: "Delete", then "Delete comment"                                                                           |
| Check                | Trello MCP reads: `list_activity`, `list_comments`                                                                                                          |

## Gmail

| Step                     | How                                                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Open a new draft         | Navigate to `https://mail.google.com/mail/?view=cm&fs=1&tf=1&to=<to>&su=<subject>`                                                               |
| Write the body           | `page.getByRole("textbox", { name: "Message Body" }).fill(text)`                                                                                 |
| Attach local files       | One `browser_run_code_unsafe` with `filename: .playwright-mcp/draft.js`: a `DataTransfer` of `File` objects set on the last `input[type=file][name=Filedata]`, then a `change` event (`tools:browser-check` → *Tool facts*) |
| Attach an earlier mail's files | Fetch them in-page from `view=att&attid=0.<n>` with `credentials: "include"`, turn each into a `File`, add it to the same `DataTransfer`        |
| Remove an attachment     | Hover the chip `[aria-label^="Attachment: <name>"]`, then `page.mouse.click` on the matching `[aria-label="Remove attachment"]`; one removal per run |
| Check                    | The chips `[aria-label^="Attachment: "]`, then the Drafts list                                                                                   |
| Clean up                 | Delete `.playwright-mcp/`                                                                                                                        |
