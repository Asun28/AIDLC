---
id: T0-RED-RECEIPT-NONBLANK
title: "A successful attempt on a tdd card is refused when the RED receipt it would record is missing or blank (issue 1189)"
status: todo
branch: T0-RED-RECEIPT-NONBLANK
worktree: D:\wt\AIDLC\T0-RED-RECEIPT-NONBLANK
allow_paths:
  - src/loop/card-attempt.ts
  - tests/scenarios/dod-receipt-required.test.ts
  - tests/surface/pre-review.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-RED-RECEIPT-NONBLANK.md
  - specs/tasks/T0-RED-RECEIPT-NONBLANK.md
dod_command: npm run typecheck && node --test tests/scenarios/dod-receipt-required.test.ts tests/scenarios/t0-flow.test.ts tests/surface/pre-review.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a success attempt on a `tdd: true` card would record a RED receipt, `input.redReceipt ?? run.redReceipt`, that is missing or empty under `String.prototype.trim`, `recordAttempt` shall refuse it with a message naming `--red-receipt`.
  - R2. The refusal of R1 shall come where the existing RED refusal is: after the owed-event delivery, before any card-run write or attempt event.
  - R3. `recordAttempt` shall store the RED receipt R1 checked, a non-blank one as given, and record non-tdd, failed and not-counted attempts as before.
  - R4. `docs/OPERATIONS.md` shall state (a) the refusal of a missing, empty or white-space RED receipt; (b) the receipt checked: the attempt's `--red-receipt`, else the stored one; (c) a non-blank one stored as given; (d) this card, issue 1189.
  - R5. `changelog.d/T0-RED-RECEIPT-NONBLANK.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/dod-receipt-required.test.ts`, describe T0-RED-RECEIPT-NONBLANK, three rows: none stored, two spaces given; `red:1` stored, `''` given; space and U+00A0 stored, none given. Each is refused with the exact message, run bytes and journal unchanged (`refused`). RED on main eb96133a. [R1] [R2] [dod arm 2]
  - 2. Same rows: the corrected retry stores ` red:2 ` as given, reuses `red:1`, stores `red:2`; then `card next` gives `close`. [R3] [dod arm 2]
  - 3. Same describe: with an `ATTEMPT_FINISHED` owed, a blank-receipt refusal journals it once and writes nothing to the run. RED on main. [R2] [dod arm 2]
  - 4. Same describe: a non-tdd success, a failed and a not-counted attempt store a blank RED receipt as before. [R3] [dod arm 2]
  - 5. Changed expectation: the RED sentence pins of T0-DOD-RECEIPT-REQUIRED acceptance 9 and T1-REVIEW-LOOP-GUARDS acceptance 3 take the R4 text; no other assertion changes. [R4] [dod arm 2]
  - 6. `verify-card-run-writes`: `tests/scenarios/fault-points.test.ts` passes, and its sync check gives `in sync` (one save, no added write or journal append). [R2] [dod arm 2]
  - 7. Each mutant of `hygiene`, applied alone, fails a named test of items 1 to 4 (attempt evidence). [R1] [R2] [R3]
  - 8. Reviewer-verified against the diff: the docs meet R4 and the fragment meets R5. [R4] [R5] [dod arm 2]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 75
tdd: true
diagnosis:
  root_cause: "The guard (`src/loop/card-attempt.ts:59`) tests the run's and the attempt's receipt apart, by truthiness; the save (`:141`) records `input.redReceipt ?? run.redReceipt`. A blank given receipt passes on a stored one and replaces it; white space passes alone."
  same_class: "The scaffold fill `<sha>:<dodExit>` is never blank (`src/loop/card-act.ts:277`). The DoD receipt has a trim check (`card-attempt.ts:121`). Readiness reads stay (`card-assess.ts:233-234`, `card-ship.ts:276`, `card-review-common.ts:325`)."
sweep: "`git grep -n redReceipt -- src/loop/` on eb96133a: only the guard and the save change; `card-attempt.ts:28` and `card-ship-result.ts:463` do not."
forbid:
  - network
  - credentials
  - "a new receipt format, or a migration of stored runs"
  - "a change to `selectCardState` precedence or to the readiness reads"
non_goals:
  - "proof that a test ran: any non-blank string is accepted"
  - "a run that already stores a blank RED receipt: readiness reads it as before"
  - "a non-string receipt, which the type and the CLI never give: `null` reads as none given; on a tdd success another value throws a TypeError after the owed delivery and before the attempt is written"
hygiene: "Prototype at eb96133a: 47 lines (src 8, tests 36, docs 2, fragment 1). Mutants: M1 no trim; M2 `||` for `??`; M3 the inputs checked apart; M4 the guard before `deliverOwed`; M5 no `card.tdd`; M6 no `success` test."
doc_sync: "docs/OPERATIONS.md (RED receipt sentence). At CLOSE, move the Sync commit of `.claude/skills/verify-card-run-writes/SKILL.md` to the merge commit: in sync."
---

# T0-RED-RECEIPT-NONBLANK

Issue: 1189

## Deliverable
A successful attempt on a `tdd: true` card is refused, and records nothing, when the RED receipt it would record is missing, empty or only white space.

## Size estimate
The card is registered on main before the lane starts, so the card PR changes this file only by its run records, about 15 lines. With the 47 prototype lines, the card PR stays within the issue's cap of under 100 changed lines. `budget: 75` counts the lines outside the card file. IF the card PR reaches 100 changed lines, every file included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
- Command: the `dod_command`, run from the card worktree root.
- Expected exit code: 0
- Assertion: the typecheck is clean and the six test files pass.

## Draft evidence
In `_local/orch-2026-12-19/issue-1189/`: RED, 4 of 31 fail (`red.txt`). M1 to M6 each fail a test (`mutants.txt`). DoD exit 0, 309 tests (`dod.txt`); sync check in sync (`sync.txt`).

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1, 3 | RED at 21db242a: the four new tests of describe T0-RED-RECEIPT-NONBLANK on main's code | 4 fail with `Missing expected exception`; acceptance 4 passes, as before |
| 1 to 4 | the same tests after the fix, in the DoD | pass |
| 5 | the two RED sentence pins, DoD | fail on main, pass with the R4 text |
| 6 | `fault-points.test.ts` in the DoD; sync check | stage A passes; in sync: one save, its value changes only |
| 7 | each mutant M1 to M6 applied alone, then restored | each fails a named test of items 1 to 4 |
| 8 | the diff of `docs/OPERATIONS.md` and the fragment | for R3 |
| 9 | the DoD | exit 0; 309 tests, 308 pass, 0 fail, 1 skipped (as on main) |

Guard sweep: M1 no trim fails items 1 and 3. M2 `||` fails items 1 and 4. M3 inputs apart fails item 1. M4 guard before `deliverOwed` fails item 3. M5 no `card.tdd` and M6 no `success` fail item 4.

## PR summary
### What
A successful attempt on a `tdd: true` card is refused, and records nothing, when its RED receipt is missing, empty or only white space.
### Why / Intent
Issue 1189. The guard tested each receipt alone by truthiness, so a blank given receipt passed on a stored one and replaced it.
### How / Behaviour
`recordAttempt` in `src/loop/card-attempt.ts` checks `input.redReceipt ?? run.redReceipt` under `trim`, and the save stores that value.
CLI/API/state compatibility: the refusal message changes. Stored runs are read as before.
Performance and resource lifetime: Not applicable: one string check.
Concurrency and locking: Not applicable: the check comes before the one write, as before.
### System impact
A session must give a non-blank `--red-receipt` on a tdd success. Other attempts do not change.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: the receipt text is checked for non-blank content only.
Secrets and personal data: Not applicable: none.
Dependency changes: Not applicable: none.
### Tests and review
Five new tests in `dod-receipt-required.test.ts` cover the three blank cases, the retry, an owed event and the unchanged attempts.
Failure cases: two spaces given, an empty string given over `red:1`, and a space with U+00A0 stored.
Evidence and verification limits: the DoD exited 0 on Windows 11 at the candidate. CI runs the full suite and the build.
### Risk
Low: one guard condition and one stored value change.
Failure and detection: `aidlc card attempt` prints the refusal naming `--red-receipt`.
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-RED-RECEIPT-NONBLANK, goal g-20261219074028-20a42e, issue 1189.
### Docs
`docs/OPERATIONS.md` (RED receipt sentence) and `changelog.d/T0-RED-RECEIPT-NONBLANK.md`.
