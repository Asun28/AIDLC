---
id: T0-MUTANT-EVIDENCE-IDENTITY
title: "The R3 prompt shows a mutant report of the candidate under review as unusable when it names another card or another DoD command (issue 1193)"
status: todo
branch: T0-MUTANT-EVIDENCE-IDENTITY
worktree: D:\wt\AIDLC\T0-MUTANT-EVIDENCE-IDENTITY
allow_paths:
  - src/loop/card-review-common.ts
  - src/loop/card-formal-review.ts
  - tests/scenarios/mutants-review.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-MUTANT-EVIDENCE-IDENTITY.md
  - specs/tasks/T0-MUTANT-EVIDENCE-IDENTITY.md
dod_command: npm run typecheck && node --test tests/scenarios/mutants-review.test.ts tests/surface/pre-review.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a mutant report passes the existing checks and names the candidate under review, `mutantEvidence` shall return `unusable` if its `cardId` is not the reviewed card's `id` or its `dodCommand` is not the card's exact `dod_command`.
  - R2. WHEN a mutant report passes the existing checks and names another candidate, `mutantEvidence` shall return `other-candidate`, whatever its `cardId` and `dodCommand`.
  - R3. WHEN a mutant report passes the existing checks and names the candidate under review, the card's `id` and its exact `dod_command`, `mutantEvidence` shall return `current` with its `generated` and its mutants, as before.
  - R4. The change shall leave every card-run write and goal journal append of `formalReview` as it is, in number and order.
  - R5. `docs/OPERATIONS.md` shall state (a) R1's `unusable` state, for a report of the candidate under review only; (b) another candidate stays `other-candidate`; (c) the environment, base and expected exit code stay unchecked; (d) this card, issue 1193.
  - R6. `changelog.d/T0-MUTANT-EVIDENCE-IDENTITY.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/mutants-review.test.ts`, test `T0-MUTANT-EVIDENCE-IDENTITY acceptance 1`, four rows on the aligned fixture. Rows 1 to 3 vary one field at the pinned SHA. Row 1: `cardId` `T1-OTHER`. Row 2: `dodCommand` `node obsolete-check.mjs`. Row 3: the card's `dod_command` with a trailing space. Each gives only the unusable entry. Row 4: `sha-other` with `cardId` `T1-OTHER` gives only the other-candidate entry. Each row records its R3 decision. RED on 934907fb: row 1 gives the sweep and both survivors. [R1] [R2] [dod arm 2]
  - 2. Changed fixture: `reportText` names the card's `dod_command`, not `node --test`. With it, every existing test of the file passes with no other line changed, among them acceptance 3 (the sweep and both survivors) and acceptance 4 (a card with survivors ships). [R3] [dod arm 2]
  - 3. `verify-card-run-writes`: `tests/scenarios/fault-points.test.ts` passes, and its sync check gives `in sync` (a read changes; no card-run write or journal append is added, removed or moved). [R4] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence: each mutant of `hygiene`, applied alone, fails a named row of item 1. [R1] [R2]
  - 5. Reviewer-verified against the diff: the docs meet R5 and the fragment meets R6. [R5] [R6] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included, with the `Card` parameter at the one caller. [R1] [dod arm 1] `tests/surface/pre-review.test.ts` passes unchanged, so the prompt renders each state as before. [R1] [R2] [R3] [dod arm 2]
depends_on: []
budget: 40
tdd: true
diagnosis:
  root_cause: "`mutantEvidence` (src/loop/card-review-common.ts:446-462 on 934907fb) finds the report by the card's file name and compares only `candidateSha` (:457). It never reads the report's `cardId` or `dodCommand` (src/core/types.ts:478, :481)."
  same_class: "`git grep -n MutantReport -- src/` on 934907fb: `runMutants` writes the report with `card.id` and `card.dod_command` (src/review/mutants.ts:255-260). `mutantEvidence` is its only reader; `mutantSummaryText` (:304) prints a report the sweep just wrote."
sweep: "`git grep -n mutantEvidence -- src/ tests/` on 934907fb: one caller (card-formal-review.ts:195). tests/surface/card-runner-family.test.ts:13 lists the name only. pre-review.test.ts builds `MutantEvidence` values directly. Open cards T1-R3-PANEL and T1-R3-PANEL-FOLD change both src files; see Shared hunks."
forbid:
  - network
  - credentials
  - "a new evidence state, a report field, a schema change or a change to the size limits"
  - "a gate on the mutant report, or a change to the R3 gate policy or allowances"
non_goals:
  - "proof of the sweep's environment, base, operators or expected exit code: a report with the right card id and command reads `current` wherever it ran"
  - "a normalised command comparison: a `dodCommand` that differs from `dod_command` only in white space reads `unusable`"
  - "a report written before an `aidlc card amend` of `dod_command`: it reads `unusable` until the sweep runs again"
  - "the sweep's writing of the report (issues 1192 and 1194, src/review/mutants.ts)"
hygiene: "Prototype at 934907fb: 27 lines (card-review-common.ts 8, card-formal-review.ts 2, mutants-review.test.ts 14, OPERATIONS.md 2, fragment 1). Mutants: M1 no `cardId` test (row 1); M2 no `dodCommand` test (row 2); M3 both commands trimmed (row 3); M4 the identity check before the SHA check (row 4); M5 `&&` for `||` (row 1); M6 `other-candidate` for `unusable` (row 1)."
doc_sync: "docs/OPERATIONS.md, Mutant sweep: the four-states paragraph at line 811, after the `current` clause. At CLOSE, move the Sync commit of `.claude/skills/verify-card-run-writes/SKILL.md` to the merge commit: in sync. The mutant sentence of docs/ARCHITECTURE.md stays true."
---

# T0-MUTANT-EVIDENCE-IDENTITY

Issue: 1193

## Deliverable
The R3 prompt shows a mutant report of the candidate under review as unusable when the report names another card or another DoD command.

## Design
`mutantEvidence` takes the `Card` in place of its id. The card runner family rule S8 (`tests/surface/card-runner-family.test.ts`) allows `Pick` only in Deps types. One guard follows the SHA check and returns `unusable` on either mismatch. The caller passes the `card` that the formal prompt renders.

## Shared hunks
- card-review-common.ts: the doc comment, the signature, the report path line and one guard of `mutantEvidence` (`:439-462`).
- card-formal-review.ts: the call at `:195` only.
- T1-R3-PANEL and T1-R3-PANEL-FOLD (todo) change both files. A lane that runs after either resolves these hunks in its base sync.
- OPERATIONS.md: line 811 only. T0-MUTANT-NULL-EXIT changes line 807, and the card of issue 1194 changes line 809.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. This card counts its whole PR. The prototype has 27 lines outside the card file. The card is registered on main before the lane starts, so the PR changes this file by its run records only. The run records and any R3 repair share the other 72 lines. Recent card PRs wrote 38 to 73 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/mutants-review.test.ts tests/surface/pre-review.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the typecheck is clean and the four test files pass.

## Draft evidence
In `_local/orch-2026-12-19/issue-1193/`: RED, row 1 gives the sweep and both survivors (`red.txt`). M1 to M6 each fail the row `hygiene` names (`mutants.txt`). DoD exit 0 (`dod.txt`); sync check in sync (`sync.txt`). The doc-pin tests that `cards impact` lists for the Mutant sweep section pass (`impact-tests.txt`).

## PR summary
### What
The R3 prompt shows a mutant report of the candidate under review as unusable when it names another card or DoD command.
### Why / Intent
Issue 1193: `mutantEvidence` compared only the candidate SHA. A report for another card or command read as `current`.
### How / Behaviour
`mutantEvidence` takes the `Card`. One guard after the SHA check returns `unusable` on a `cardId` or exact `dodCommand` mismatch.
### System impact
Only the `## Surviving mutants` entry of the R3 prompt changes. No state, schema or write changes.
### Security
Not applicable: no input, secret or permission changes.
### Tests and review
`tests/scenarios/mutants-review.test.ts` adds four rows. Six mutants of the guard each fail a row. R3 reviews the candidate.
### Risk
Low. The evidence stays advisory and never gates a review or a ship.
### Ownership
The card review code in `src/loop/card-review-common.ts`.
### Docs
`docs/OPERATIONS.md`, Mutant sweep, states the identity check. A changelog fragment states the change.

## Attempt evidence
RED on 2c2ad12d: row 1 (`cardId` `T1-OTHER`) gives the sweep and both survivors, not the unusable entry.

| Item | Proof | Result |
|---|---|---|
| 1 | mutants-review.test.ts, `T0-MUTANT-EVIDENCE-IDENTITY acceptance 1`, four rows | pass |
| 2 | mutants-review.test.ts, all 23 tests with the changed fixture | pass |
| 3 | fault-points.test.ts in the DoD; sync check: only the two read hunks changed, in sync | pass |
| 4 | M1-M6 each fail the row `hygiene` names (M4 on row 4, M3 on row 3) | pass |
| 5 | OPERATIONS.md Mutant sweep paragraph, changelog fragment | for R3 |
| 6 | `npm run typecheck` exit 0; pre-review.test.ts unchanged, pass | pass |

Guard sweep: the added guard is M1 (no `cardId` test), M2 (no `dodCommand` test), M3 (trimmed), M4 (before the SHA check), M5 (`&&`), M6 (`other-candidate`); each fails a row of item 1.
