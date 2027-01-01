# Migrations

The folder's format: `format: 3` at the top of `README.md` is format 3; `format: 2` at the top of `decisions/README.md` is format 2; anything else is format 1. Every older format goes straight to format 3, then the request goes on.

**Before it:** `git status --short -- docs/product` is empty and `git log -1 --format=%h -- docs/product` prints a commit. If not, or the folder is not in git, stop and ask the user to commit first: git becomes the only home of the old text. `git stash list` entries that touch the folder (`git stash show --include-untracked --name-only <entry>`) will not apply afterwards: ask the user to apply and commit them first.

## 1 or 2 → 3

Formats 1 and 2 hold one record per decision, so one topic is spread over many records and repeated in two lists.

1. **List the facts.** Read every record in force (`accepted`) and every `rejected` one, the README and the roadmap. Write each separate fact as one row in a working file outside the repository: its number (`0014.1`, `0014.2`…), its words, its reason if the record gives one. Ended records (`superseded`, `deprecated`) give only what still matters: a reason that explains a rule in force.

   Format 1 also holds sentences an agent made up. A reason, comparison or benefit that no project source says is listed for the user and not carried over; a rule or behaviour with no source is carried over and listed.
   **Done when** every sentence under *Decision* of every record in force has its row.

2. **Find the topics.** Ask of each fact: what would a user look up to find it? Facts that answer the same question are one topic. Start from the fewest topics, and split one only when its *Gives* cannot be said in one sentence.
   **Done when** every fact has exactly one topic, and no two topics could both take a fact.

3. **Find the clashes.** Inside each topic and between neighbours: two facts that answer one question differently, and a fact the product does not do today when you can run or read it. Show the user each clash with both sentences, and the list of topics. Wait for the answer.

4. **Write the rules** in the shapes of formats.md. Facts that say the same become one sentence; examples stay. A fact that is decided and not built starts with `Later:`. A `rejected` record becomes what holds instead, with its reason. A `proposed` record goes to the roadmap. The README loses *Rules in force*, *Non-goals*, *Product* and *Business goals*: each of their facts is in a rule.

5. **Prove nothing was lost.** Add to every row of the working file the rule and the sentence that carries it now. An empty cell is a lost fact: place it, or put it on the user's list.
   **Done when** no cell is empty.

6. **Delete** `decisions/` and a `CHANGELOG.md` in the folder, after the user's yes to the deletion. Links from the rest of the repository to a record go to the rule that took its facts.

7. **Report in this order:** questions, facts left out and why, the table of records and the rules that took them.
