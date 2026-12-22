---
id: T0-MARKDOWN-CONTAINER-LINEAR
title: "`markdownContainers` reads a line that opens or continues k list items in time linear in the line length, not k times it (issue 1437)"
status: merged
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
