# Folder formats

```
docs/product/
  README.md              vision and the rules in force
  decisions/
    README.md            index of every record
    0001-<slug>.md       one record per decision
  ROADMAP.md             only with content
  GLOSSARY.md            only with content
```

Dates are `YYYY-MM-DD`. Links are relative. Text is in the language of the project's README. A section with nothing true to say is left out.

## README.md

```markdown
# Product vision

> For <target users> who <need>, <product> is a <category> that <key benefit>. Unlike <alternative>, it <differentiator>.

Updated YYYY-MM-DD · [Decisions](decisions/README.md)

## Target users

- <group>: <what they come for>

## Needs

- <problem the product solves>

## Product

- <what the product gives them>

## Business goals

- <goal, constraint or budget>

## Non-goals

- <what the product refuses to be> ([NNNN](decisions/NNNN-slug.md))

## Rules in force

1. <the rule, enough to follow it without opening the record> ([NNNN](decisions/NNNN-slug.md))
```

- Drop any clause of the opening statement that no source supports.
- *Rules in force* has one line for every `accepted` record.
- This file plus one line per rejected or proposed record stays under 9,000 characters: that is what agents load.

## decisions/README.md

```markdown
---
format: 2
---

# Decisions

One record per product decision, numbered in the order they were made. A record is never deleted: when a decision changes, a new record supersedes it.

| Number               | Date       | Decision | Status                             |
| -------------------- | ---------- | -------- | ---------------------------------- |
| [0001](0001-slug.md) | YYYY-MM-DD | <title>  | accepted                           |
| [0002](0002-slug.md) | YYYY-MM-DD | <title>  | superseded by [0005](0005-slug.md) |
```

- Titles, dates and statuses equal the records'. A `|` inside a title is written `\|`.
- A project with its own decision log (ADR and the like) gets one line above the table, `Earlier decisions: [<name>](<path>)`, and none of its records are copied.

## decisions/NNNN-slug.md

The sections follow Michael Nygard's ADR; the slug is the title in kebab-case.

```markdown
---
status: accepted
date: YYYY-MM-DD
supersedes: [NNNN]
related: [NNNN, NNNN]
---

# <The decision as one short sentence>

## Context

<Why, and the alternative refused with its reason.>

## Decision

- <rule, with an example where words alone are not exact>
```

- `supersedes`, `related` and *Context* appear only when they have content. *Decision* is always there.
- `related` holds the live records this one needs to be understood, on both sides. A record named in the text is always in it.
- `date` is the day of the decision, or of its earliest evidence, or `unknown`.

| `status`             | Meaning                                                      |
| -------------------- | ------------------------------------------------------------ |
| `proposed`           | Open question.                                               |
| `accepted`           | In force.                                                    |
| `rejected`           | Declined; *Decision* says what holds instead.                |
| `deprecated`         | Was in force and ended, with no successor.                   |
| `superseded by NNNN` | Replaced by that record.                                     |

## ROADMAP.md

Direction that a source names, under `## Now`, `## Next` and `## Later`, one product item per line. A project with a root `ROADMAP.md` links it from the README instead.

## GLOSSARY.md

Terms that users see, as a table: `Term`, `Meaning, in user words`.

## AGENTS.md section

```markdown
## Product decisions

Read `docs/product/README.md` before planning or changing anything. Its accepted decisions are binding: when a task conflicts with one, stop and ask the user.
```
