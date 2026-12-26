---
name: memory
description: Use when the user says "remember", "save to memory" or "record this", and before you save, move, shorten or delete any memory on your own.
---

# Memory

**A fact is saved where it will be read.** A project's memory is read only by sessions started in that project's folder, so a fact that others need is lost there.

## Where

Ask who will need the fact, and take the first row that fits:

| Who needs it | Home | What you write |
| ------------ | ---- | -------------- |
| One project, also when it is not the current one | That project's own memory folder | One file and its line in `MEMORY.md` |
| Every project of one group: a company, a client, a family of sites | The user's own skill for that group | One file in the skill's `notes/` and one row in its *Notes* table |
| Any project, for one topic: a tool, a device, this PC, a kind of task, a hobby | The user's own skill for that topic | The same |
| Every task there is: how to talk, ask, propose | `~/.claude/rules/always.md` | One row |
| No project, one affair that ends: a letter, a purchase, a support case | The memory folder of the home folder | One file and its line in `MEMORY.md` |

- **Split** a fact with two parts, and save each part in its own home.
- **Look first.** When a file about it exists, update that file.
- **No skill fits:** make a small own skill in `~/.claude/skills/`, named after the whole topic, never after one case: `games`, not one game; `printers`, not one model.
- **Never** in `CLAUDE.md`: it is the entry point and changes only when the user names it. Never in a plugin: other people read those.
- **Say where** you saved it, in one line.

The *Notes* table stands at the end of a skill's `SKILL.md`:

```markdown
## Notes

Read the file when its row fits the task.

| When                              | File                      |
| --------------------------------- | ------------------------- |
| Before printing on thick paper    | `notes/thick-paper.md`    |
```

## Shape

- **One fact per file.** Organize with the index (grouping, ordering, clear hooks), never by merging unrelated facts into one file.
- **Compact without loss.** Dedupe and simplify freely, but never remove a fact: keep each fact's full statement in its best home and link to it from elsewhere; rewrite for density, but every decision, number, quote, reason and gotcha must survive. Before shortening or deleting, check that each distinct statement still exists somewhere (diff if needed). History that no longer applies stays, marked as history, unless it is an exact duplicate.
