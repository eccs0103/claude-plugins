---
name: ordering
description: Use when deciding the order of things made of other things — rules in a grammar, methods or types in a file, sections of a document, steps, slides, parts of an image or a list of anything — when two files must list the same items in the same order, or when the user says "ordering", "ascending" or "descending".
---

# Ordering

One rule orders anything that is made of parts: code, a grammar, a document, an image, a recipe, fruits in a basket. The only parameter is the **direction**.

## The rule

An item **uses** another when it contains it, names it or is built from it.

| Direction      | Every item stands …                      | Reads like                                | Known as                           |
| -------------- | ---------------------------------------- | ----------------------------------------- | ---------------------------------- |
| **Ascending**  | after every item it uses                  | bricks, then walls, then the house         | topological order, bottom-up       |
| **Descending** | before every item it uses                 | the house, then walls, then bricks         | Clean Code's stepdown rule, top-down |

Descending is ascending read backwards. Both are one list, so compute one and reverse it for the other.

Example, ascending: Z uses X and Y, and Y uses X. Then X stands before Y, and both before Z: `X, Y, Z`. Descending: `Z, Y, X`.

## The three cases the rule alone does not settle

1. **A shared part** (used by several items). Descending: it stands after the **last** item that uses it. Ascending: before the **first**.
2. **A tie** (several items are free to stand next). Stay in the current branch, depth first: take the item that the most recently placed item uses, in the order that item names its parts. A tree's branch then stays together instead of being spread over the list.
3. **Recursion** (a part uses an item above it, such as a grammar's `Atomic` → `"(", Expression, ")"`). A use that points back up the current path does not count for ordering. The loop is entered from its member reached first from the top, and its members stay next to each other.

## Procedure

1. List every item and, for each, the items it uses, in the order it names them.
2. Find the back uses (case 3) once: walk depth first from the top item, following uses in naming order; a use that reaches an item still on the walked path is a back use. Ignore back uses from here on.
3. Start from the top item (the one nothing uses: a grammar's start rule, a file's entry point, a document's title) and place items by the rule and cases 1–2. Several top items: in the order they already stand; the next top item is placed when nothing else is free.
4. Reverse the list for ascending.
5. Check: for every pair, the rule holds except for back uses.

## Choosing the direction

Ask what the reader needs first.

| The reader                                          | Direction  | Examples                                                             |
| --------------------------------------------------- | ---------- | -------------------------------------------------------------------- |
| wants the whole first, then its details              | descending | an article, a menu, a class read from its public methods, a grammar   |
| can use a thing only after the things it is made of  | ascending  | a recipe, setup steps, a lesson, a script that runs from top to bottom |

When both fit, ask what breaks. If a thing fails when its parts are not there yet, ascending; if nothing fails, descending.

## Where the direction is fixed

| Thing                          | Direction  | Source                       |
| ------------------------------ | ---------- | ---------------------------- |
| A file that mirrors another    | the source's | the source stays, the mirror follows |

**The mirror follows the source.** When two files list the same items (a grammar and its parser), order the source with this skill and move the mirror to match. Never reorder the source to match the mirror.

## Common mistakes

| Mistake                                                    | Fix                                                        |
| ---------------------------------------------------------- | ---------------------------------------------------------- |
| Reordering the source to fit the copy                       | The source is ordered by this rule; the copy follows       |
| Placing a shared part right under its first user (descending) | It waits for its last user                                 |
| Breadth first: all children, then all grandchildren        | Depth first: finish a branch before the next               |
| Stopping at a recursive loop, or putting it last           | Ignore the back use; keep the loop's members together      |
| Reordering the alternatives inside one item                 | The rule orders items, not the words inside one item       |
