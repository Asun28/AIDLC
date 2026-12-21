---
id: T0-CARD-UNIQUE-ACCEPTANCE-IDS
title: "`aidlc cards validate` reports each acceptance item number that two or more items of one card share: a block on an active card, a warning on a merged or superseded one (issue 1381)"
status: todo
branch: T0-CARD-UNIQUE-ACCEPTANCE-IDS
worktree: D:\wt\AIDLC\T0-CARD-UNIQUE-ACCEPTANCE-IDS
allow_paths:
  - src/artifacts/card.ts
  - tests/surface/card.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CARD-UNIQUE-ACCEPTANCE-IDS.md
  - specs/tasks/T0-CARD-UNIQUE-ACCEPTANCE-IDS.md
dod_command: npm run typecheck && node --test tests/surface/card.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN two or more `acceptance` items of a card have one item number, `parseCardText` shall report one `[CARD-ACC-DUPLICATE]` finding for that number, with the message `acceptance number <n> is given to more than one item; give each acceptance item its own number`.
  - R2. `parseCardText` shall read the item number of an `acceptance` item as the goal's `cards-projected` step reads it: the digits that `/^(\d+)\./` captures, converted with `Number`; an item that does not match has no number.
  - R3. `parseCardText` shall give each `[CARD-ACC-DUPLICATE]` finding the severity `block` on a card that is neither `merged` nor superseded, and `warn` otherwise, whatever the `strict` option.
  - R4. WHEN a card repeats more than one item number, `parseCardText` shall report those numbers in the order of their first repeat.
  - R5. WHEN no item number of a card repeats, `parseCardText` shall report no `[CARD-ACC-DUPLICATE]` finding.
  - R6. `docs/OPERATIONS.md` shall state (a) that `aidlc cards validate` and the `project-cards` step report `[CARD-ACC-DUPLICATE]` once for each repeated item number; (b) that the number is read as the projection reads it, so `01.` repeats `1.`; (c) the block and warning severities.
  - R7. `changelog.d/T0-CARD-UNIQUE-ACCEPTANCE-IDS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/card.test.ts` test `T0-CARD-UNIQUE-ACCEPTANCE-IDS acceptance 1` passes. Rows `issue` to `advisory contract` of Test cases give exactly their findings. RED on the base at its deep-equal, row `issue`. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Same file, test `T0-CARD-UNIQUE-ACCEPTANCE-IDS acceptance 2` passes. Rows `distinct`, `gapped` and `unnumbered` give no `[CARD-ACC-DUPLICATE]` and no blocking finding. It passes on the base too. [R2] [R5] [dod arm 2]
  - 3. Every other test of `tests/surface/card.test.ts` passes with no line changed. [R5] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone to `src/artifacts/card.ts`, fails the test its row names. [R1] [R2] [R3] [R4] [R5]
  - 5. Attempt evidence: `node bin/aidlc.js cards validate --worktree` on the candidate reports no `[CARD-ACC-DUPLICATE]` finding and an empty `blocking` list. [R3] [R5]
  - 6. Reviewer-verified against the diff: `docs/OPERATIONS.md` gains one line, in the Ambition assessment section, after the line that defines the item number of an `acceptance` entry. The line meets R6. No other line of the file changes. [R6]
  - 7. Reviewer-verified against the diff: the fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 8. Reviewer-verified against the diff: no code is replaced. The projection in `src/loop/controller.ts`, the requirement-id checks and every other finding of `parseCardText` are unchanged. [R2] [R5]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CONTEXT-LOCKED-REMEDY]
budget: 44
tdd: true
diagnosis:
  root_cause: "`parseCardText` checks requirement ids and their citations (`src/artifacts/card.ts:174-189` on 24373f91) but reads no acceptance item number. The `cards-projected` step (`src/loop/controller.ts:790`) reads each number with `Number`, so `1.` twice, or `1.` and `01.`, give two items one number."
  same_class: "`src/loop/controller.ts:790` is the only reader of acceptance item numbers under `src/`. `[CARD-ACC-VERB]` (card.ts:188) matches a number but reads no identity. `parseSpec` numbers spec acceptance items by position (`src/artifacts/spec.ts:91`)."
sweep: "On 24373f91 with the three prototypes and this change, `cards validate --worktree` reads the 1046 registered cards and this card: 0 parse errors, 0 blocking, 0 `[CARD-ACC-DUPLICATE]` (scan.txt). Two scans of tests/, src/, bench/ and scripts/ find no existing card fixture that repeats an item number. Their other hits are this card's new rows and five lines that build no acceptance list (fixture-scan.txt). 41 test files that read card.ts or the Ambition section: 989 pass, 12 skipped, 0 fail (sweep-run.txt)."
forbid: [network]
non_goals:
  - "the projection: `src/loop/controller.ts` reads item numbers as before"
  - "unnumbered items, numbering gaps, item order and a first number other than 1: no finding, as before"
  - "the requirement-id rules `[CARD-REQ-DUPLICATE]` and `[CARD-REQ-DANGLING]`: unchanged"
  - "a rewrite of a registered card: none repeats an item number; the held issue 1342 archive cards keep their text"
  - "a finding on an archived card: the registry drops archived findings, as before"
hygiene: "Prototype on 24373f91 plus the T0-CARD-SINGLE-DOD, T0-PROJECT-TASK-ANCHOR and T0-CONTEXT-LOCKED-REMEDY prototypes: 37 changed lines outside the card file by `git diff --numstat` (card.ts 7, card.test.ts 28, OPERATIONS.md 1, fragment 1). Budget 44 is 119% of 37."
doc_sync: "docs/OPERATIONS.md, as acceptance 6 states: one new line after line 427 on 24373f91 (line 429 after T0-PROJECT-TASK-ANCHOR), in the Ambition assessment section, which the issue 1342 inventory keeps. README.md, docs/ARCHITECTURE.md, the card templates and the skill files name no card finding sentinel."
---

# T0-CARD-UNIQUE-ACCEPTANCE-IDS

Issue: 1381

## Deliverable
`aidlc cards validate` reports one `[CARD-ACC-DUPLICATE]` finding for each acceptance item number that two or more items of one card share. The finding blocks an active card and warns on a merged or superseded one.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A18.txt`, section `#1381`, READY, order 6. T0-CARD-SINGLE-DOD, T0-PROJECT-TASK-ANCHOR and T0-CONTEXT-LOCKED-REMEDY change files of this card and run first; the last is the dependency. Other cards change `docs/OPERATIONS.md`, so the lane syncs the base before it ships. Codex prefers this card to merge before the issue 1377 card.

## Design
The acceptance loop of `parseCardText` reads each item number with the projection's expression and `Number`. A number seen before goes into a second set. After the loop, each number of that set gives one finding. The severity uses `active`, the predicate of `[CARD-FM-COMMENT-CUT]`.

## Test cases
Each row runs `parseCardText` on `templateCard` with requirements R1 and R2 declared. `ISSUE` is the acceptance list `1. Returns an id. [R1]`, `1. Logs the outcome. [R2]`. "Finding n" is the `[CARD-ACC-DUPLICATE]` finding of number n.

| Row | Acceptance numbers | Card | Result |
|---|---|---|---|
| `issue` | `ISSUE` | todo | finding 1, block |
| `zero-padded` | `1.`, `01.` | todo | finding 1, block |
| `threefold` | `2.`, `1.`, `02.`, `1.`, `002.` | todo | finding 2, then finding 1, block |
| `merged` | `ISSUE` | `status: merged` | finding 1, warn |
| `superseded` | `ISSUE` | `superseded_by: T1-BAR` | finding 1, warn |
| `advisory contract` | `ISSUE` | `{ strict: false }` | finding 1, block |
| `distinct` | `1.`, `2.` | todo | none |
| `gapped` | `1.`, `10.` | todo | none |
| `unnumbered` | `a.` twice, `1)` twice, `1 d.`, `1.` | todo | none |

## RED
The tests call only `parseCardText` and helpers of the file. They import no new export and cannot fail at load. On the base acceptance 1 fails at its deep-equal (red.txt). The verbatim `not ok` line and first error line:

```
not ok 12 - T0-CARD-UNIQUE-ACCEPTANCE-IDS acceptance 1: each acceptance number given to more than one item, read as the projection reads it, gives one finding, blocking on an active card and a warning on a merged or superseded one
    issue
```

## Mutants
Each fails the test named, at the row named (mutants.txt). "Acc 1" and "acc 2" are this card's tests.

| Id | Change | Fails |
|---|---|---|
| M1, M13 | no finding; the message without the number | acc 1, `issue` |
| M2, M3 | always `block`; the `advisory` severity | acc 1, `merged` |
| M4 | `active ? advisory : 'warn'` | acc 1, `advisory contract` |
| M5 | `superseded_by` ignored | acc 1, `superseded` |
| M6, M11 | numbers compared as text; the first digit only | acc 1, `zero-padded` |
| M7, M8 | one finding per repeated item; sorted order | acc 1, `threefold` |
| M9, M10 | a number ends at `.` or `)`; no `.` needed | acc 2, `unnumbered` |
| M12 | a finding for each numbered item | `scaffold-style card with comment lines parses without blocking findings` |

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 37 lines outside this file. A18 forecasts 63 to 84 lines for the whole PR. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Draft evidence
`_local/orch-2026-12-19/issue-1381/`, on 24373f91 plus the T0-CARD-SINGLE-DOD, T0-PROJECT-TASK-ANCHOR and T0-CONTEXT-LOCKED-REMEDY prototypes.

## Attempt evidence
RED: commit b293f06b, `node --test tests/surface/card.test.ts`, exit 1 at the deep-equal, row `issue`; verbatim `not ok` line and first error line:

```
not ok 12 - T0-CARD-UNIQUE-ACCEPTANCE-IDS acceptance 1: each acceptance number given to more than one item, read as the projection reads it, gives one finding, blocking on an active card and a warning on a merged or superseded one
    issue
```

| Item | Proof | Result |
|---|---|---|
| 1 | card.test.ts, `T0-CARD-UNIQUE-ACCEPTANCE-IDS acceptance 1` | pass |
| 2 | card.test.ts, `T0-CARD-UNIQUE-ACCEPTANCE-IDS acceptance 2` | pass |
| 3 | Every other test of card.test.ts, unchanged | pass |
| 4 | Mutants M1 to M13, each applied alone, fail the test and row their row names | 13 killed |
| 5 | `node bin/aidlc.js cards validate --worktree`: 1067 cards | 0 `[CARD-ACC-DUPLICATE]`, `blocking` empty |
| 6, 7, 8 | Reviewer check against the diff; changelog-fragments.test.ts | pass; for R3 |
| 9 | dod_command: typecheck with `check:tree`, then the DoD tests | pass |

Guard sweep: the regex `^(\d+)\.` and the repeat set. M6 to M12 loosen them; a dropped `^`, `\d*` for `\d+` and `.` for `\.` each fail acceptance 2, row `unnumbered`, which holds `a. 1.` twice and two items that start with `.`.

## PR summary
### What
`aidlc cards validate` reports `[CARD-ACC-DUPLICATE]` once for each acceptance item number that two or more items of a card share. Before, `1.` twice gave no finding.
### Why / Intent
Issue 1381: the goal's projection reads item numbers with `Number`, so `1.` twice, or `1.` and `01.`, give two items one number. Renumbering cards was not taken; no registered card repeats a number.
### How / Behaviour
How it works: the acceptance loop of `parseCardText` reads each number with `/^(\d+)\./` and `Number`, as the projection does. A number seen before gives one finding after the loop, in the order of first repeat.
### System impact
A card with a repeated item number now fails `cards validate` while it is active.
CLI/API/state compatibility: one new finding sentinel; merged and superseded cards get a warning only, so old cards stay valid.
Performance and resource lifetime: two sets per card parse; no file or process.
Concurrency and locking: Not applicable: no lock or shared state changes.
### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: card text is read by the existing parser; the new regex is anchored and linear.
Secrets and personal data: Not applicable: the message names only the number.
Dependency changes: Not applicable: no package changes.
### Tests and review
`card.test.ts` gains acceptance 1 (six rows of exact findings) and acceptance 2 (three rows with no finding).
Failure cases: mutants M1 to M13 each fail the row the card names.
Evidence and verification limits: the DoD ran on Windows; CI runs the full suite and the build.
### Risk
Low: one new finding in the card reader.
Failure and detection: a wrong block shows as `[CARD-ACC-DUPLICATE]` in `cards validate` output.
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-CARD-UNIQUE-ACCEPTANCE-IDS, goal g-20261221114633-b752bf, issue 1381.
### Docs
`docs/OPERATIONS.md`, Ambition assessment, gains one line; `changelog.d/T0-CARD-UNIQUE-ACCEPTANCE-IDS.md` added.
