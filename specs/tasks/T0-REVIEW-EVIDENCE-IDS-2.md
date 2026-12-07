---
id: T0-REVIEW-EVIDENCE-IDS-2
title: "`src/core/review-policy.ts` builds and reads the R2 reservation id and the R2 evidence id, and a scan of `src/` finds each review id text once"
status: merged
branch: T0-REVIEW-EVIDENCE-IDS-2
worktree: D:\wt\AIDLC\T0-REVIEW-EVIDENCE-IDS-2
allow_paths:
  - src/core/review-policy.ts
  - src/loop/card-runner.ts
  - src/review/stats.ts
  - tests/core/review-policy.test.ts
  - tests/surface/stats.test.ts
  - tests/scenarios/r2-fallback.test.ts
  - tests/surface/review-ids-once.test.ts
  - tests/surface/check-tree.test.ts
  - package.json
  - tests/surface/public-surface.txt
  - changelog.d/T0-REVIEW-EVIDENCE-IDS-2.md
  - specs/tasks/T0-REVIEW-EVIDENCE-IDS-2.md
dod_command: npm run typecheck && node --test tests/core/review-policy.test.ts tests/surface/stats.test.ts tests/scenarios/r2-fallback.test.ts tests/surface/review-ids-once.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/pre-review.test.ts tests/surface/review-exports.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/review-policy.ts` shall export `preReviewReservationId`, which returns `<card>.pre.<cycle>.<round>.<attempt>.<nonce>` from its five arguments.
  - R2. `src/core/review-policy.ts` shall export `preReviewAttempt`, which returns the second-to-last dot-separated part of a reservation id, and `undefined` for an undefined id or an id without a dot.
  - R3. `src/core/review-policy.ts` shall export `preReviewEvidenceId`, which returns `pre-review-<cycle>-<round>-<attempt>` from its three arguments.
  - R4. Each site of section Sites shall build or read the R2 id through the function the table names.
  - R5. A card run shall store each R2 reservation id and each R2 evidence id byte-equal to the base.
  - R6. When the run holds the round's evidence `pre-review-<cycle>-<round>-<attempt>`, `summarizeReviews` shall end the round at the later of that evidence time and the measured end, else at the measured end.
  - R7. Of the `.ts` files under `src/`, only `src/core/review-policy.ts` shall hold each text of section Id texts, once.
  - R8. `tests/surface/public-surface.txt` shall list `preReviewAttempt`, `preReviewEvidenceId` and `preReviewReservationId` in code-unit order.
  - R9. `changelog.d/T0-REVIEW-EVIDENCE-IDS-2.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/r2-fallback.test.ts`, new test `T0-REVIEW-EVIDENCE-IDS-2 acceptance 1`: the primary passes while its `onReview` hook advances the fixture clock 5 s. The reservation id matches `/^T1-GATE\.pre\.0\.1\.1\.[0-9a-f]{8}$/`, the evidence holds `pre-review-0-1-1` once, and `summarizeReviews` gives `wallMs` 5000. Passes on the base. [R5] [R6] [dod arm 2]
  - 2. `tests/surface/stats.test.ts`, new test `T0-REVIEW-EVIDENCE-IDS-2 acceptance 2`, a passed round with `durationMs` 5000. Reservation id `T1-A.pre.0.1.2.abcd1234` and evidence `pre-review-0-1-2` at 65 s give `wallMs` 65000; the same evidence at 1 s gives 5000; evidence `pre-review-0-1-1` only, or reservation id `legacy`, gives 5000. Passes on the base. [R6] [dod arm 2]
  - 3. `tests/core/review-policy.test.ts`, new test `T0-REVIEW-EVIDENCE-IDS-2 acceptance 3`, through the module namespace: the rows of section Function rows. [R1] [R2] [R3] [dod arm 2]
  - 4. `tests/surface/review-ids-once.test.ts`, new file, registered in `check:tree` (`package.json` and `FILES` of `tests/surface/check-tree.test.ts`). For each text of section Id texts, the `[file, count]` list over the `.ts` files under `src/` is `[['src/core/review-policy.ts', 1]]`. [R7] [dod arm 1] [dod arm 2]
  - 5. RED receipt: the complete raw TAP on the base with the candidate's test files. Items 3 and 4 fail; items 1 and 2 pass. [R1] [R2] [R3] [R5] [R6] [R7]
  - 6. Guard sweep in the attempt evidence, each row alone in a scratch copy, the named test file run alone: the rows of section Guard sweep. [R4] [R5] [R6]
  - 7. `npm run typecheck` passes `public-surface.test.ts` and `check-tree.test.ts` through `check:tree`. [R7] [R8] [dod arm 1]
  - 8. The base tests of the DoD files pass with no line changed. [R5] [R6] [dod arm 2]
  - 9. Each changed line under `src/` is a site of section Sites, an import name or a line of R1 to R3 (reviewer-verified against the diff). [R4]
  - 10. The changelog line states R9 (reviewer-verified against the diff), and `changelog-fragments.test.ts` passes. [R9] [dod arm 2]
depends_on: []
budget: 80
tdd: true
sweep: "Main a230896a. Sites found by `git grep -n -E \"pre-review-|\\.pre\\.|split\\('\\.'\\)\" -- src`; other hits stay: the wait token `pre-review-quota`, the stop texts `card-runner.ts:2188`, `:2222`, the comment `stats.ts:345-349`, and `split('.')` of other text. The reservation id is also the round's file stem (`card-runner.ts:3305`, `:3328`, `:3366`, `:2134`), read whole. R3 texts: `review-policy.ts:248`, `:254` only. Pins: `r2-fallback.test.ts:345`; `stats.test.ts:245-260`, `:329`, `:410` use attempt 1, so a reader of the wrong part passes them, and item 2 uses attempt 2. Text readers of card-runner.ts outside `check:tree`: `enum-once`, `base-sync-jsdoc`, `ship-replay-decision`, `effort-ladder-once`, `op-clock`. `public-surface.txt:373` is `preReviewFallbackSettings`; two names go before it, one after. Estimate: review-policy.ts 8, card-runner.ts 6, stats.ts 6, review-policy.test.ts 8, stats.test.ts 10, r2-fallback.test.ts 14, review-ids-once.test.ts 20, check-tree.test.ts 1, package.json 2, public-surface.txt 3, changelog 1; total 79."
forbid: [network, credentials]
non_goals:
  - "the R3 file stem (`card-runner.ts:2679`): issue 565"
  - "a change of a stored id, a `.review/` file name, a journal event or a `roundDecision` fallback"
hygiene: "Issue 563, card 2 of 2 after T0-REVIEW-EVIDENCE-IDS. Lessons checked 2026-12-08: expected ids as literals (T0-REVIEW-R3-AREAS); read back regex literals (T0-REVIEW-EVIDENCE-IDS); assert on matched lists (T0-TEMP-CHECKOUT-BENCH); no git checkout of a probe (T1-DOD-GATE-FIXTURES-SCAFFOLD); own TEMP and TMP (T0-BUDGET-COUNT-RULE); check `loopDod.timedOut` (T0-JOURNAL-PAYLOAD-GOAL). verify-card-run-writes covers `CardRunner.preReview`: no write changes, in sync. Unloaded, each file alone: t0-flow 85 s, fault-points 34 s. No dependency on T0-REVIEW-INPUT-STEPS (other lines of `preReview`). T0-R3-FILES-NAMES, T0-R3-FILES-PUBLISH and T0-R3-FILES-READ depend on this card: they add their rows to `review-ids-once.test.ts`."
doc_sync: none
---

# T0-REVIEW-EVIDENCE-IDS-2

From issue 563 (audit index 532), card 2 of 2.

## Deliverable
Three functions of `src/core/review-policy.ts` build and read the R2 ids, the card runner and `summarizeReviews` call them, and a scan of `src/` finds each review id text once.

## Sites
Line numbers at main a230896a.

| Site | Becomes |
|---|---|
| `src/loop/card-runner.ts:3296` (`preReview`) | `preReviewReservationId(card.id, numbering.cycle, numbering.round, numbering.attemptNo, randomUUID().slice(0, 8))` |
| `src/loop/card-runner.ts:3347` (`preReview`) | `preReviewEvidenceId(cycle, round, attemptNo)` |
| `src/review/stats.ts:353` (`roundDecision`) | `preReviewAttempt(round.reservationId)` |
| `src/review/stats.ts:354` (`roundDecision`) | `preReviewEvidenceId(round.cycle, round.round, attempt)` |

## Id texts
`` `pre-review-${ ``, `.pre.${`, `` `r3-${ ``, `'r3:'`.

## Function rows
- `preReviewReservationId('T1-X', 0, 1, 2, 'abcd1234')` is `'T1-X.pre.0.1.2.abcd1234'`.
- `preReviewAttempt` maps `'T1-X.pre.0.1.2.abcd1234'`, `'a.b'`, `'legacy'`, `''`, `undefined` to `'2'`, `'a'`, `undefined`, `undefined`, `undefined`.
- `preReviewEvidenceId(0, 1, 2)` and `preReviewEvidenceId(0, 1, '2')` are `'pre-review-0-1-2'`.

## Guard sweep
- G1. `preReviewEvidenceId` returns `pre-review_<...>`: items 1 and 3 fail.
- G2. `roundDecision` passes the whole reservation id as the attempt: items 1 and 2 fail.
- G3. `preReviewAttempt` returns the last part: items 1, 2 and 3 fail.
- G4. `preReviewReservationId` drops the attempt: items 1 and 3 and T0-R2-FALLBACK acceptance 5 fail.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/review-policy.test.ts tests/surface/stats.test.ts tests/scenarios/r2-fallback.test.ts tests/surface/review-ids-once.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/pre-review.test.ts tests/surface/review-exports.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 3 and 4 fail on the base and pass after; items 1 and 2 and every base test pass on both.

## PR summary

### What
`src/core/review-policy.ts` exports `preReviewReservationId`, `preReviewAttempt` and `preReviewEvidenceId`, which build and read the R2 ids. The card runner and `summarizeReviews` call them. Each stored id stays byte-equal to the base.

### Why / Intent
Issue 563, card 2 of 2. The card runner built the R2 reservation id and the R2 evidence id inline, and `summarizeReviews` read them with its own copy of the rule. A change on one side could break the other side with no failing test.

### How / Behaviour
`preReviewReservationId` returns `<card>.pre.<cycle>.<round>.<attempt>.<nonce>`. `preReviewAttempt` returns the second-to-last dot-separated part of a reservation id, else `undefined`. `preReviewEvidenceId` returns `pre-review-<cycle>-<round>-<attempt>`. The new test `review-ids-once.test.ts` finds each review id text once under `src/`, in `src/core/review-policy.ts`.

### System impact
CLI/API/state compatibility: the library exports three new names; no command, stored id, `.review/` file name or journal event changes.
Performance and resource lifetime: Not applicable: no new module, process or file read under `src/`.
Concurrency and locking: Not applicable: no lock or write order changes.

### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: the functions read ids that the run record already holds.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
Acceptance 1 and 2 pin the stored ids and the R2 wall time, and passed on the base. Acceptance 3 checks each function row. Acceptance 4 runs in `check:tree`.
Failure cases: the guard sweep broke each function and the stats call; a test failed each time.
Evidence and verification limits: the DoD passed on Windows; CI runs the full suite and the build.

### Risk
Low: each site keeps the same text through one function.
Failure and detection: a wrong id fails acceptance 1, 2 or 3, or T0-R2-FALLBACK acceptance 5.
Rollback and state recovery: revert the commit; no state is written differently.

### Ownership
Card T0-REVIEW-EVIDENCE-IDS-2, issue 563.

### Docs
`changelog.d/T0-REVIEW-EVIDENCE-IDS-2.md`. Not applicable for `docs/`: the loop behaviour does not change.

## Attempt evidence
Build attempt 1. RED commit `2d5ba0f9`, tests only, on base `81719dd3`. Raw TAP of the four candidate test files on the base: 134 tests, 131 pass, 3 fail. Item 3 failed with `policy.preReviewReservationId is not a function`. Item 4 failed for `` `pre-review-${ `` and `.pre.${`, each found in `src/loop/card-runner.ts` and `src/review/stats.ts`. Items 1 and 2 and item 4 for `` `r3-${ `` and `'r3:'` passed. GREEN commit `f33641ce`; diff 72 lines outside the card file. DoD on the candidate: exit 0; `check:tree` 256 of 256 pass; the DoD test files 408 of 408 pass; 72 s wall on Windows.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-REVIEW-EVIDENCE-IDS-2 acceptance 1` in `tests/scenarios/r2-fallback.test.ts` | pass (passed at RED too) |
| 2 | `T0-REVIEW-EVIDENCE-IDS-2 acceptance 2` in `tests/surface/stats.test.ts` | pass (passed at RED too) |
| 3 | `T0-REVIEW-EVIDENCE-IDS-2 acceptance 3` in `tests/core/review-policy.test.ts` | pass (failed at RED) |
| 4 | `tests/surface/review-ids-once.test.ts`, four rows, in `check:tree` | pass (two rows failed at RED) |
| 5 | raw TAP of items 1 to 4 on the base | items 3 and 4 not ok, items 1 and 2 ok |
| 6 | guard sweep below | each row failed the named items |
| 7 | `npm run typecheck`, with `public-surface.test.ts` and `check-tree.test.ts` in `check:tree` | exit 0 |
| 8 | every base test of the DoD files, no line changed | pass, DoD exit 0 |
| 9 | `git diff origin/main -- src` | reviewer-verified |
| 10 | `changelog-fragments.test.ts` | pass; line reviewer-verified |

Guard sweep, one mutant at a time in a scratch copy of the GREEN commit, each test file run alone, the file restored after each run:

| Row | Mutant | Tests that failed |
|---|---|---|
| G1 | `preReviewEvidenceId` returns `pre-review_<...>` | items 1, 2 and 3; three base tests of `stats.test.ts` |
| G2 | `roundDecision` passes the whole reservation id as the attempt | items 1 and 2; three base tests of `stats.test.ts` |
| G3 | `preReviewAttempt` returns the last part | items 1, 2 and 3; three base tests of `stats.test.ts` |
| G4 | `preReviewReservationId` drops the attempt | items 1 and 3; T0-R2-FALLBACK acceptance 5 |
