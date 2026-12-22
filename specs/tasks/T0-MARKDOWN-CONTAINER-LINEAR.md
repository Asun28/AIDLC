---
id: T0-MARKDOWN-CONTAINER-LINEAR
title: "`markdownContainers` reads a line that opens or continues k list items in time linear in the line length, not k times it (issue 1437)"
status: todo
branch: T0-MARKDOWN-CONTAINER-LINEAR
worktree: D:\wt\AIDLC\T0-MARKDOWN-CONTAINER-LINEAR
allow_paths:
  - src/artifacts/markdown-containers.ts
  - tests/infra/markdown-containers.test.ts
  - specs/tasks/T0-MARKDOWN-CONTAINER-LINEAR.md
dod_command: npm run typecheck && node --test tests/infra/markdown-containers.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a line opens list items, the reader shall take time linear in the line length, whatever the number of items.
  - R2. WHEN a line continues open list items, blank or not, the reader shall take time linear in the line length plus the number of containers open before it.
  - R3. WHEN the reader that T0-MARKDOWN-CONTAINER-PREFIX merged returns for a line and `literal` value, the reader shall return the same `content` and `continued`.
  - R4. The doc comment of `markdownContainers` shall state (a) that a line takes time linear in its length plus the number of containers open before it; (b) issue 1437.
acceptance:
  - 1. `tests/infra/markdown-containers.test.ts` test `T0-MARKDOWN-CONTAINER-LINEAR acceptance 1` passes. It covers a thematic break after items of another mark; three spaces before a break at the top level, and one after a quote marker; spaces after a break; a line of fewer spaces than the item width; a line that ends in marks after an item; `x` and three million `-`. [R3] [dod arm 2]
  - 2. The same file's test `T0-MARKDOWN-CONTAINER-LINEAR acceptance 2` passes. Three lines open 8,000 `-` items and end in `* * *`, continue them, and continue them blank. Three lines of the same lengths open 8,000 `+` items anew. The least of five alternating rounds of the first set is under six times the least of the second. Both sets give the contents `* * *`, `y` and the empty string. [R1] [R2] [dod arm 2]
  - 3. The tests `T0-MARKDOWN-CONTAINER-PREFIX acceptance 1` to `3` pass unchanged. [R3] [dod arm 2]
  - 4. Attempt evidence: on the RED commit, test 2 fails at its ratio assertion. Test 1 passes there, since it pins the base output. [R1] [R2]
  - 5. Attempt evidence: apply each mutation alone. Test 2 fails when `BREAK` runs on every rest, the blank test rescans with `/^ *$/`, or the run mixes mark kinds. Test 1 fails when the run excludes spaces between marks, requires a mark at the line end, or excludes spaces before its first mark. Test 1 also fails when only an empty rest is blank, every rest within the run is blank, or `BREAK` never runs. Test 1 fails when `/^ *([-*_])(?: *\1)* {0,3}/` on the reversed line gives the run length instead of the backward walk. [R1] [R2] [R3]
  - 6. Attempt evidence: the candidate and base readers give equal results on every tracked `.md` file and on at least 100,000 seeded random documents. Each file is read with no literal line, and again with every third line literal. [R3]
  - 7. Attempt evidence: a table gives base and candidate times of the three `-` lines of test 2 at 2,000, 4,000, 8,000 and 16,000 items. [R1] [R2]
  - 8. Reviewer-verified against the diff. A length test against the trailing spaces of the line replaces `/^ *$/.test(rest)`. `BREAK.test(rest)` stays behind a length test against the last run of spaces and one break mark. One walk back from the line end, with no regular expression, gives both lengths. `QUOTE`, `ITEM`, `BREAK`, the tab expansion and the width rule stay. New comments cite issue 1437 and no card id. The doc comment meets R4. [R1] [R2] [R3] [R4]
  - 9. The typecheck is clean, `check:tree` included. [R3] [dod arm 1]
depends_on: [T0-MARKDOWN-CONTAINER-PREFIX]
budget: 46
tdd: true
forbid: [network]
non_goals:
  - "many blank lines after k open items: each blank line still visits every open list item, so it costs O(k)"
  - "a line of about three million break marks and spaces alone: `BREAK` throws `RangeError` there, as on the base"
  - "a change of `content` or `continued` for any line, or of the limits of T0-MARKDOWN-CONTAINER-PREFIX"
  - "a change to `lineKinds` or another caller of the reader"
  - "a changelog fragment: no output of the reader changes"
  - "the summary of PR 1435: it already states that a line that opens k items is scanned up to k times"
  - "a Markdown parser package or other dependency"
hygiene: "Prototype: 41 changed lines outside the card file. Each loosened guard fails the test it names."
doc_sync: "none: the module map sentence of `docs/ARCHITECTURE.md` names no cost, and no guide names the reader."
---

# T0-MARKDOWN-CONTAINER-LINEAR

Issue: 1437, a review follow-up of T0-MARKDOWN-CONTAINER-PREFIX (PR 1435).

## Deliverable
`markdownContainers` reads each line in time linear in its length plus the containers open before it. Today a line that opens or continues k items rescans the rest of the line once per item. The issue measured 763 ms for 8,000 items and 2,956 ms for 16,000.

## Decision
Codex ruled that the fix gets its own card (`_local/orch-2026-12-19/answer-decide-fences-fold.txt`). Each rest ends its line, so one walk back from the line end bounds both rescans. A regular expression with a repeated group overflows on `x` and three million `-`.

Test 2 compares inputs of equal length in one process, so machine speed and load cancel.

Order: either side of T0-MARKDOWN-CONTAINER-FENCES. Its candidate changes neither file of this card. It makes `lineKinds` read cards and pull request text through the reader, so this card bounds that cost.

## Size
IF the card PR, run records included, exceeds 99 changed lines by `git diff --numstat` THEN the lane stops before ship and reports.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1, 2, 3 | DoD: `node --test tests/infra/markdown-containers.test.ts`, tests 1 to 5 | pass |
| 4 | RED 1bb3ea59, `red.log`: ``not ok 5 - T0-MARKDOWN-CONTAINER-LINEAR acceptance 2: lines that open and continue 8,000 items take under six times as long as lines of the same length that open them anew [R1] [R2]``, first error line `error: '641.7728 ms against 5.647899999999936 ms'`. Acceptance 1 and PREFIX 1 to 3 passed. | pass |
| 5 | `mutants.txt`, each alone: L1 `BREAK` on every rest, L2 `/^ *$/`, L5 mixed marks fail 2; L3 and L7 fail PREFIX 1, 1 and 2; L4, L6, L8, L9, L10 (round 1 regular expressions) and L11 (run length from the reversed-line expression) fail 1 | 11 of 11 killed |
| 6 | `differential.txt` on 9fe1fd28, after PR 1442: 1827 tracked `.md` files (3654 documents), 200,000 seeded documents, 923,996 lines, 0 mismatches | pass |
| 7 | `table.txt`, least of 3 rounds, ms for open, continue, continue blank: base 31.4, 4.7, 2.9 (2,000); 158.4, 24.9, 12.3 (4,000); 597.0, 65.5, 32.6 (8,000); 2244.8, 292.2, 132.3 (16,000). Candidate 1.0, 0.4, 0.3; 0.7, 0.2, 0.2; 1.4, 0.5, 0.4; 2.8, 1.0, 0.9 | pass |
| 8 | diff of `markdown-containers.ts` | for R3 |
| 9 | `npm run typecheck` in the DoD | pass |

Guard sweep: `rest.length <= spaces` (L2, L6, L9), `rest.length <= tail` before `BREAK` (L1, L7), and the walk back (L3, L4, L5, L8) each fail a test when loosened.

## PR summary
### What
`markdownContainers` reads a line that opens or continues k list items in time linear in the line length. Output is unchanged.
### Why / Intent
Issue 1437: each open or new item rescanned the rest of the line, so 16,000 items took about 2.2 s for one line. A regular expression on the reversed line was not taken: it overflows the stack on `x` and three million `-`.
### How / Behaviour
Each rest is an end of the line. One walk back from the line end finds the trailing spaces and the last run of one break mark and spaces. A rest no longer than the trailing spaces is blank; `BREAK` runs only on a rest no longer than the run.
### System impact
CLI/API/state compatibility: Not applicable: no output, command or record changes.
Performance and resource lifetime: a line costs time linear in its length plus the containers open before it; 16,000 items take about 3 ms.
Concurrency and locking: Not applicable: a pure function with no shared state.
### Security
Permissions and trust boundaries: Not applicable: no file, process or network access is added.
Untrusted input: card and Markdown text; the new walk uses no regular expression.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none added.
### Tests and review
Acceptance 1 pins the base output at the edges of both bounds. Acceptance 2 compares two line sets of equal length in one process, so machine speed cancels.
Failure cases: breaks after other marks, short blank lines, lines that end in marks, and three million marks after text.
Evidence and verification limits: the DoD passed on Windows; 11 mutants fail; a base and candidate sweep found 0 mismatches. CI runs the full suite.
### Risk
Low: a sweep of every tracked Markdown file and 200,000 seeded documents shows equal output.
Failure and detection: a wrong bound shows as a changed `content`, and acceptance 1 and the PREFIX tests catch the known forms.
Rollback and state recovery: revert the commit; no state is written.
### Ownership
Card T0-MARKDOWN-CONTAINER-LINEAR, goal g-20261222021608-5abc8c, issue 1437.
### Docs
Not applicable: no guide names the reader's cost, and no output changes, so no changelog fragment.
