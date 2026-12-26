---
id: T0-PROD-GATE-LONG-LINE
title: "The default production patterns decide a long line in a time that grows in step with its length"
status: todo
branch: T0-PROD-GATE-LONG-LINE
worktree: D:\wt\AIDLC\T0-PROD-GATE-LONG-LINE
allow_paths:
  - src/config.ts
  - aidlc.config.json
  - templates/aidlc.config.json
  - tests/surface/prod-gate-card-id.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-PROD-GATE-LONG-LINE.md
  - specs/tasks/T0-PROD-GATE-LONG-LINE.md
dod_command: npm run typecheck && node --test tests/surface/prod-gate-card-id.test.ts tests/core/config.test.ts tests/surface/config.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `production-gate` reads the four long lines of acceptance 1 with the default patterns, each as written and as a nested command, it shall decide all eight in less than 30 seconds together.
  - R2. A default pattern shall skip a production word that directly follows a card-id prefix of at most 125 parts. After a longer prefix the word shall count.
  - R3. For each line, a default pattern shall give the same answer, found or not found, as the pattern of 1817ae59, except for R2.
  - R4. `src/config.ts`, `aidlc.config.json` and `templates/aidlc.config.json` shall hold the same two patterns.
  - R5. `docs/OPERATIONS.md`, "Which production words the default patterns skip", shall state the limit of R2.
  - R6. `changelog.d/T0-PROD-GATE-LONG-LINE.md` shall state the deliverable, the limit of R2, and that a configuration that lists the earlier patterns keeps them until its owner copies the new ones.
acceptance:
  - "1. tests/surface/prod-gate-card-id.test.ts :: `T0-PROD-GATE-LONG-LINE acceptance 1`: two lines of long ids, a line that repeats one release word and a line that repeats one production word pass the gate, each as written and inside `echo $(...)`. The test stops the gate after 30 seconds and then fails, also while a search is still running. [R1] [dod arm 2]"
  - "2. Same file :: `T0-PROD-GATE-LONG-LINE acceptance 2`: an id of 125 parts and one of 126, with the release word before and after it, and a production word before an id of 125 parts. [R2] [dod arm 2]"
  - "3. Same file :: `T0-PROD-GATE-LONG-LINE acceptance 3`: each of the five release words with each of the three production words in both orders, a second word of the same kind between the two, `live` between `prod` and the release word, a card id between the two, and a line break between the two. The words at which each search stops are those at which it starts. [R1] [R3] [dod arm 2]"
  - "4. Same file: `T0-PROD-GATE-CARD-ID` acceptance 1 to 3 pass with no line changed. The title of `T0-PROD-GATE-CARD-ID R2` says up to 125 in place of any number, and its rows stay. tests/core/config.test.ts and tests/surface/config.test.ts pass with no line changed. [R3] [R4] [dod arm 2]"
  - "5. Attempt evidence: each mutant alone fails a test of 1 to 4, for each of the two patterns: the pattern of 1817ae59; the limit 124, the limit 126 and no limit; the search reading on past the next word of its first kind; a word of a list left out; a line break accepted; the rule for a card id left out. For the second pattern also: `live` added to its words, `live` added to the words at which its search stops, and the search stopping at a word inside a card id. For both: a word left out of the words at which the search stops. [R1] [R2] [R3]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R5 and R6. [R5] [R6] [dod arm 2]"
depends_on: []
budget: 45
tdd: true
sweep: "`git grep -n -F 'rollout|promote' -- src templates aidlc.config.json` on 1817ae59: the two patterns stand in src/config.ts, aidlc.config.json and templates/aidlc.config.json, and nowhere else in the code. `productionGate` in src/hooks/index.ts reads them through the configuration."
forbid:
  - a change of `src/hooks/`
non_goals:
  - "a pattern that a project writes itself"
  - "a limit on the length of a command"
doc_sync: "docs/OPERATIONS.md, one paragraph (R5)."
---

# T0-PROD-GATE-LONG-LINE

## Deliverable
`production-gate` with its default patterns decides a long line quickly. The answer to each line stays, and a card-id prefix has at most 125 parts.

## Decisions
- The first pattern stops its search at the next release word: from there a new search finds the same production word. The second pattern does the same at the next production word.
- The word list is tested before the card-id prefix is read backward. So the prefix is read only where a production word stands.
- The prefix has at most 125 parts. A card id is also the name of a file and a branch, and a file name has at most 255 characters. The shortest prefix with 126 parts, with its word, is longer than that.
- 30 seconds is a generous limit for a loaded runner. On the development machine the eight lines take about 0.2 seconds together.
- The test calls the gate inside `node:vm` with a `timeout`. A limit that the test reads only after the gate has answered does not bound the test.
- Since T0-HOOK-NESTED-COMMANDS the gate tests a nested command in two forms. Both use the same patterns, so `src/hooks/` stays as it is.

## Contract change
A card-id prefix has at most 125 parts. A production word after a longer one counts, and the gate asks for a recorded approval.

## RED
On the base, these assertions fail: acceptance 1, which its limit stops after 30 seconds, the id with 126 parts in acceptance 2, and the word lists in acceptance 3. The other assertions of acceptance 3 pass, because they hold what stays.

## Order
This card shares `aidlc.config.json`, `src/config.ts` and `docs/OPERATIONS.md` with T0-SHIP-GITLEAKS. Run the two one after the other. It shares only `docs/OPERATIONS.md`, in other paragraphs, with T0-AUDIT-LOST-RECORDS, T0-WEB-LISTED-RELEASES and T0-SHIP-VERDICT-SHA.

## Attempt evidence
RED commit 3d3fc734 (tests alone): 4 of 7 tests pass. Acceptance 1 is stopped after 30 seconds, acceptance 2 fails on the ids with 126 parts, acceptance 3 on the words at which a search stops.

| Item | Proof | Result |
|---|---|---|
| 1 | tests/surface/prod-gate-card-id.test.ts, `T0-PROD-GATE-LONG-LINE acceptance 1` | fails at RED, passes now; the whole file takes 0.4 seconds |
| 2 | same file, `T0-PROD-GATE-LONG-LINE acceptance 2` | fails at RED, passes now |
| 3 | same file, `T0-PROD-GATE-LONG-LINE acceptance 3` | fails at RED, passes now |
| 4 | the DoD: the earlier tests of the same file, tests/core/config.test.ts, tests/surface/config.test.ts | pass; one title changed, no row and no expectation of an earlier test |
| 5 | the 35 mutants of the item, each alone on a copy outside the worktree, with the test file of items 1 to 4 | control: 7 pass; 35 of 35 fail a test (table below) |
| 6 | tests/surface/changelog-fragments.test.ts; the texts of R5 and R6 in the diff | pass; for the reviewer to read |

| Mutant, for each of the two patterns where it applies | Fails at least |
|---|---|
| the pattern of 1817ae59 | acceptance 1, 2 and 3 |
| the limit 124, the limit 126, no limit; the limit 124 at the second place of pattern 2 | acceptance 2 |
| the search reads on past the next word of its first kind | acceptance 1 and 3 |
| one word of a list left out, 5 release words in each pattern, 3 and 2 production words | acceptance 3 |
| a line break accepted | acceptance 3 |
| the rule for a card id left out | acceptance 1 and 2, and two earlier tests |
| pattern 2: `live` added to its words, or to the words at which its search stops | acceptance 3 |
| pattern 2: the search stops at a word inside a card id | acceptance 2 and 3 |
| a word left out of the words at which the search stops | acceptance 3 |

Guard sweep beyond item 5: each of the 12 word boundaries left out, and the limit 126 and no limit at the second place of pattern 2. 14 of 14 fail acceptance 3. `equivalent:` a greedy search in place of `*?` gives the same answer, because the gate asks only whether a match exists, and both forms try the same ends.

R3, compared with the patterns of 1817ae59, each pattern alone and with the flags `i` and `ims` of the gate:

| Lines | Count | Answers that differ |
|---|---|---|
| generated from release words, production words, card ids, separators and line breaks | 3000000 | 0 |
| generated with card-id prefixes of 1 to 200 parts | 40000 | 24140, each found only now, on a line with a production word after more than 125 parts |
| recorded shell commands of the development machine, whole | 84678 | 0 |
| the distinct lines of these commands | 248723 | 0 |

On all of these lines the new patterns also equal the old ones with only the limit of R2 added.

R1, growth: 12 kinds of line, each with 4 beginnings, at 100000, 200000 and 400000 characters. A line of twice the length takes about twice the time. The slowest takes 0.9 seconds at 400000 characters, for both patterns with both flag sets.
