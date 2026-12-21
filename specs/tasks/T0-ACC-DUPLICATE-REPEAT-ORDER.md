---
id: T0-ACC-DUPLICATE-REPEAT-ORDER
title: "The `[CARD-ACC-DUPLICATE]` test pins that findings come in the order of the first repeat, not the first occurrence (issue 1413)"
status: todo
branch: T0-ACC-DUPLICATE-REPEAT-ORDER
worktree: D:\wt\AIDLC\T0-ACC-DUPLICATE-REPEAT-ORDER
allow_paths:
  - tests/surface/card.test.ts
  - specs/tasks/T0-ACC-DUPLICATE-REPEAT-ORDER.md
dod_command: npm run typecheck && node --test tests/surface/card.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. After row `threefold`, the test `T0-CARD-UNIQUE-ACCEPTANCE-IDS acceptance 1` shall hold a row `repeat order` that expects items `2.`, `1.`, `1.`, `2.` of an active card to give the blocking `[CARD-ACC-DUPLICATE]` findings of 1, then 2.
  - R2. The card shall only add lines: every existing line of `tests/surface/card.test.ts`, each row and assertion included, stays, and no file under `src/` changes.
  - R3. The card PR, run records included, shall change at most 99 lines by `git diff --numstat`.
acceptance:
  - 1. The DoD exits 0: the typecheck, `check:tree` included, is clean, and every test of `tests/surface/card.test.ts` passes on unchanged `src/`, the row `repeat order` included. [R1] [dod arm 1] [dod arm 2]
  - 2. Mutant sweep, in the attempt evidence. Mutant M1 makes `for (const n of repeatedNumbers) findings.push(` of `src/artifacts/card.ts` read `for (const n of itemNumbers) if (repeatedNumbers.has(n)) findings.push(`. Applied alone in a disposable checkout, M1 passes the base's copy of the test file and fails the candidate's at row `repeat order`. [R1]
  - 3. Reviewer-verified against the diff: R2 and R3. [R2] [R3]
depends_on: []
budget: 10
tdd: false
sweep: "Main 294af65a. The `threefold` row is tests/surface/card.test.ts:175. The loop that orders the findings is src/artifacts/card.ts:200. R4 of T0-CARD-UNIQUE-ACCEPTANCE-IDS is its card file :20."
forbid:
  - network
  - credentials
non_goals:
  - "a change to `parseCardText`: `src/artifacts/card.ts` already reports the numbers in the order of their first repeat"
  - "an edit of the `threefold` row or of the merged card T0-CARD-UNIQUE-ACCEPTANCE-IDS"
hygiene: "Issue 1413, an R3 follow-up of PR 1412. No behaviour changes: no changelog fragment, no document change."
doc_sync: none
---

# T0-ACC-DUPLICATE-REPEAT-ORDER

Issue: 1413

## Deliverable
`tests/surface/card.test.ts` fails on an implementation that reports `[CARD-ACC-DUPLICATE]` findings in the order of first occurrence.

## Gap
R4 of T0-CARD-UNIQUE-ACCEPTANCE-IDS asks for the order of the first repeat. The `threefold` row (`2.`, `1.`, `02.`, `1.`, `002.`) gives 2, then 1 in both orders. The `repeat order` row gives 1, then 2 by first repeat and 2, then 1 by first occurrence.

## Mutation evidence replacing RED
The row passes on main's `src/`, so `aidlc card attempt` takes `--dod-receipt` alone. Run M1 in a detached worktree of the candidate, never in the card worktree. Refuse M1 unless its anchor occurs exactly once.

## Size
The prototype adds 1 line. IF the card PR exceeds the limit of R3 THEN the lane stops before ship and reports.

## Shared hunks
T0-CARD-ITEM-SENTENCE-REPORT, T0-CARD-TEST-PROOF-FORM and T0-OPS-ARCHIVE-SETUP also list `tests/surface/card.test.ts`. None changes these rows.

## Draft evidence
`_local/orch-2026-12-19/issue-1413/` on 294af65a: DoD exit 0 (`dod.txt`). M1 typechecks, passes main's copy and fails only row `repeat order` (`mutants.txt`).

## PR summary
### What
`tests/surface/card.test.ts` gains the row `repeat order`. It expects `[CARD-ACC-DUPLICATE]` findings in the order of the first repeat: 1, then 2.
### Why / Intent
Issue 1413: no row told the first-repeat order from the first-occurrence order. A source change was not taken: `src/artifacts/card.ts` already orders by first repeat.
### How / Behaviour
Items `2.`, `1.`, `1.`, `2.` repeat 1 first and 2 second. An implementation that orders by first occurrence gives 2, then 1, and fails the row.
### System impact
CLI/API/state compatibility: Not applicable: only a test row changes.
Performance and resource lifetime: Not applicable: one more table row in an existing test.
Concurrency and locking: Not applicable: the test reads in-memory text only.
### Security
Permissions and trust boundaries: Not applicable: no runtime path changes.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: the row holds fixed text.
Dependency changes: Not applicable: no package change.
### Tests and review
The row `repeat order` proves the order of the first repeat. Mutant M1 orders by first occurrence; it passes the old test file and fails the new row.
Failure cases: M1, applied in a detached worktree, fails only the row `repeat order`.
Evidence and verification limits: The DoD passed on Windows with Node 22. The full suite and build run in CI.
### Risk
Low: one added test row; no source change.
Failure and detection: A wrong row shows as a failed assertion in `tests/surface/card.test.ts`.
Rollback and state recovery: Revert the commit; the change leaves no state.
### Ownership
Card T0-ACC-DUPLICATE-REPEAT-ORDER, goal g-20261221205451-07a567, issue 1413.
### Docs
Not applicable: no behaviour change, so no changelog fragment and no document change.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `npm run typecheck && node --test tests/surface/card.test.ts` | exit 0 |
| 2 | M1 in a detached worktree of the candidate | old test file passes; new file fails at row `repeat order` |
| 3 | `git diff --numstat origin/main`: only added lines, no `src/` file | reviewer check |
