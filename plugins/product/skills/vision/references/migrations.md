# Migrations

`decisions/README.md` names the folder's format; no `format` line means format 1. Run each section from the folder's format up to the newest, then go on with the request.

**Before any of them:** `git status --short -- docs/product` is empty. If it is not, or the folder is not in git, stop and ask the user to commit first: git keeps the old text. `git stash list` entries that touch the folder (`git stash show --include-untracked --name-only <entry>`) hold records in the old format and will not apply after a remaster: ask the user to apply and commit them first.

## 1 → 2

Format 1 filled fixed MADR sections, so its records mix decisions with sentences an agent made up, and point at chats and memory others cannot open.

1. **Gather what was really said.** The project's docs, changelog and git; and, when this PC has them, agent memory and the user's own messages in `~/.claude/projects/<slug>/*.jsonl` (the slug: sources.md). They are for checking the text and filling real gaps; nothing in the folder points at them.

2. **Rewrite every record**, ended ones included, into the shape of formats.md. File name, number, title, status and date stay.

   | Format 1                               | Format 2                                                                                                      |
   | -------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
   | `decision-makers`, `Confidence`        | dropped                                                                                                       |
   | `superseded by NNNN` in the old record | also `supersedes` in the new one                                                                              |
   | Context and Problem Statement          | *Context*                                                                                                     |
   | Considered Options                     | *Context*, only an alternative refused with its reason, or one the user named                                 |
   | Decision Outcome                       | the reason into *Context*, the rules into *Decision*                                                          |
   | Consequences, Confirmation             | only behaviour a user meets, as a rule or an example in *Decision*                                            |
   | More Information                       | open questions into the roadmap, accepted compromises into *Context*, evidence dropped                        |
   | A link to another record               | `related` on both sides. A link to an ended record moves to its successor, once the rule still agrees with it |

3. **Sort every sentence.**
   - A source says it → keep its meaning.
   - A **rule** or behaviour with no source → keep it in force and list it for the user.
   - A **reason, comparison, benefit or cost** with no source → remove it and list it.
   - A rule in force that uses a name or spelling a later record changed → correct the wording and list it.
   - A rule that a later record contradicts → list it as a conflict and ask; keep the text until the answer.

4. **Fold `CHANGELOG.md`.** A fact found only there (why or when something ended or changed) moves into its record; then delete the file and its link in the README.

5. **Index, README, roadmap, glossary.** Add `format: 2` to the index and drop its *Decided by* column and the MADR sentence. Remove pointers to chats and memory. Links lead to live records, and these pages get the sorting of step 3 too.

6. **Prove nothing was lost.** Read `git diff -- docs/product` file by file: every removed sentence is reworded in its record, repeated elsewhere in the folder, or on the user's list. Then run the check of step 5 in the skill.

7. **Report in this order:** questions (conflicts, gaps), rules with no source, removed sentences by record. The user strikes or restores by number.
