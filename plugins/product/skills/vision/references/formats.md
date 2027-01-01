# Folder formats

```
docs/product/
  README.md              who the product is for and why it exists
  rules/<topic>.md       one file per rule
  ROADMAP.md             only with content
  GLOSSARY.md            only with content
```

Links are relative. Text is in the language of the project's README. A section with nothing true to say is left out, except the three of a rule.

## README.md

```markdown
---
format: 3
---

# Product vision

> For <target users> who <need>, <product> is a <category> that <key benefit>. Unlike <alternative>, it <differentiator>.

## Target users

- <group>: <what they come for>

## Needs

- <problem the product solves>
```

- Drop any clause of the opening statement that no source supports.
- What the product does, refuses or costs is a rule, so it is not here.

## rules/<topic>.md

The topic is one plain word, two at most: what a user would look up. The file name is the topic in kebab-case.

```markdown
# <Topic>

## Gives

<One sentence: what the facts below are good for, in the user's life.>

## Works

- <one fact, with an example where words alone are not exact>
- <a declined idea, as what holds instead, and its reason>
- Later: <decided, not built yet>

## Neighbours

- <a question close to this one that another rule answers>: [<Topic>](<topic>.md).
```

- *Works* holds every fact, and a fact stands in one rule only; another rule that needs it links there. *Gives* is their effect: facts "costs nothing" and "shows no ads" give "Nobody is kept out by money or sold to advertisers."
- A reason the user gave stands in the sentence it explains.
- A list that may grow carries no count: "the commands are", never "there are three commands", so one more is an addition and not a contradiction.
- *Neighbours* lists only rules a reader could take for this one.
- The whole folder without the roadmap and the glossary stays under 9,000 characters where it can: that is what agents load whole. Above it they load each rule's *Gives* and open the file.

## ROADMAP.md

Ideas nobody decided yet, one per line, under `# Roadmap`.

## GLOSSARY.md

Terms that users see, as a table: `Term`, `Meaning, in user words`.

## AGENTS.md section

```markdown
## Product rules

Read `docs/product/README.md` and every file in `docs/product/rules/` before planning or changing anything. They are binding: when a task conflicts with one, stop and ask the user.
```
