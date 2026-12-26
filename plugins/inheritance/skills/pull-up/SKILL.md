---
name: pull-up
description: Use when the user asks to export, move or publish parts of their own skills into plugins they maintain, asks which own skills or lines belong in a plugin or repeat it, wants own skills compared with their plugin parents after an update, or asks whether a public plugin holds anything private. Cleaning ~/.claude with the plugins left as they are is tools:dotclaude-refactor.
---

# Pull up

*Pull Up Method*, for skills: what every user needs moves from the subclass (the user's own skill with an `> **Extends:**` line) to the base class (the plugin skill). At the end the plugin holds the general idea, and the own skill only what differs for this user.

It needs a plugin repository the user can edit. Without one, only the verdicts that leave the plugin alone apply.

## Sort every line

Ask two questions of each line, in the own skill and in the plugin: would a **stranger** understand it, and would a stranger **want** it?

| The line                                                       | Verdict                                                                                     |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| General, clear and wanted                                      | Plugin                                                                                      |
| General, but its example comes from the user's project         | Plugin with an everyday example (orders, prices, a recipe); the original stays in the own skill |
| Corrects the parent ("not as the parent says")                 | Fix the plugin: it is wrong for everyone. Then delete the line                              |
| The user's taste, even when worded as a rule                   | Own skill. Test: the language's own formatter or template does not ask for it                |
| Names, paths, machines, the user's quotes                      | Own skill                                                                                   |
| History: what was tried, rejected, approved                    | The user's memory, with its date and reason                                                 |
| Says what the parent says                                      | Delete                                                                                      |
| The same rule in several own skills                            | One own skill that extends their common parent                                              |
| Private text that is already in the plugin                     | Everyday example or removal there; the original goes to the own skill                       |

An own skill left with only a line or two is dropped, and its leftovers go to memory.

## Steps

1. **Read each pair**, parent and child side by side, as files in the plugin's repository and the user's skills folder. The installed plugin can be older. **Done when** every line of both has a verdict.
2. **Try it on a copy** in a temporary folder, one group of edits per decision.
3. **Ask before the first real edit.** One card per decision with the exact diff of every touched file (`tools:showing-examples`). **Done when** every card is answered.
4. **Apply all picks together to a fresh copy.** Edits that work alone can collide. **Done when** every edit landed exactly once and the checks below pass.
5. **Change the plugin.** Compare the real files with the copy's originals first: the user may have edited them. Release, commit and push each wait for the user's ask.
6. **Trim the own skills last**, once the installed plugin equals the repository. Trimmed earlier, the moved rules load nowhere.

## Checks

| Check          | How                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Private words  | Search the plugin's added lines for the user's project names, people, paths and quotes                                     |
| Nothing lost   | Every removed line is in its new home, or was a repeat                                                                    |
| Pointers       | Every skill and section that a text names exists                                                                          |
| Fixed lists    | An agent's `skills:` field and path rules bypass inheritance: add new skills there, remove dropped ones                    |
| Examples       | Rewritten code was compiled or run                                                                                        |
| Manifests      | `claude plugin validate` passes for the marketplace and each plugin                                                        |
| Behaviour      | A changed instruction gives the same or a better result than the old text on the same task in fresh sessions                |

**Renaming a plugin** breaks its installed name: add `renames` to `marketplace.json`, and tell users to run `claude plugin install <new name>` once.
