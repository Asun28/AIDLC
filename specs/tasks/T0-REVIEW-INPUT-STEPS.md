---
id: T0-REVIEW-INPUT-STEPS
title: "`DEFAULT_QUOTA_HOLD_MS` of `src/core/types.ts` replaces the four `15 * 60 * 1000` literals of the card runner, and `preReview` and `formalReview` read their shared read-only inputs through three private methods"
status: merged
branch: T0-REVIEW-INPUT-STEPS
worktree: D:\wt\AIDLC\T0-REVIEW-INPUT-STEPS
allow_paths:
  - src/core/types.ts
  - src/loop/card-runner.ts
  - tests/surface/review-allowance-literals.test.ts
  - tests/scenarios/r3-fallback.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-REVIEW-INPUT-STEPS.md
  - specs/tasks/T0-REVIEW-INPUT-STEPS.md
dod_command: npm run typecheck && node --test tests/surface/review-allowance-literals.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/pre-review.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/grace-once.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/types.ts` shall export `DEFAULT_QUOTA_HOLD_MS`, the number 900000, beside the other allowance constants.
  - R2. Each hold site of section Sites shall read `DEFAULT_QUOTA_HOLD_MS` in place of its literal `15 * 60 * 1000`, in the same arithmetic.
  - R3. No `.ts` file under `src/` shall hold the text `15 * 60 * 1000`.
  - R4. For the same state, clock, configuration and reviewer answers, `preReview`, `formalReview` and `applyShipResult` shall write the records, files and journal events, and return the results or refusals, that they give on the base.
  - R5. `CardRunner` shall refuse a stopped run in `formalAdmission`, `formalReview`, `preReviewAdmission` and `preReview` through one private method that throws the base message.
  - R6. `preReview` and `formalReview` shall read, through one private method and in the base order, the stop refusal, the contract gate, the clock, the review checkout, the dirty-candidate refusal, the base and the pinned candidate.
  - R7. `preReview` and `formalReview` shall collect the candidate diff and refuse an empty one through one private method that throws the base message.
  - R8. `tests/surface/public-surface.txt` shall list `DEFAULT_QUOTA_HOLD_MS` in code-unit order.
  - R9. `changelog.d/T0-REVIEW-INPUT-STEPS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/review-allowance-literals.test.ts`, new test `T0-REVIEW-INPUT-STEPS acceptance 1`. The list of `.ts` files under `src/` whose text holds `15 * 60 * 1000` is `[]`. In `src/loop/card-runner.ts` the matched texts of `/\bDEFAULT_QUOTA_HOLD_MS\b/g` are five (the import and four uses), of `/no review may run: \$\{/g` one, of `/no committed candidate diff against/g` one, of `/collectCandidateDiff\(/g` three and of `/this\.refuseDirtyCandidate\(/g` two. Through a namespace import of `src/core/types.ts`, `DEFAULT_QUOTA_HOLD_MS` is 900000. RED on the base. [R1] [R2] [R3] [R5] [R6] [R7] [dod arm 2]
  - 2. `tests/scenarios/r3-fallback.test.ts`, new test `T0-REVIEW-INPUT-STEPS acceptance 2`, no fallback. The primary answers `429 Too Many Requests` on standard error with exit 1 and names no retry time: the decision is a quota hold whose stored `holdUntil` is the fixture time plus 900000 ms. Passes on the base. [R2] [R4] [dod arm 2]
  - 3. Same file, new test `T0-REVIEW-INPUT-STEPS acceptance 3`, on the result the `retainedHigh` fixture retains. Its envelope is rewritten as `outcome` `quota-hold`, `runStatus` `tool_error`, with no `verdict`, `holdUntil` or `retryAfterMs`: the recovered decision's `holdUntil` is the envelope `at` plus 900000 ms. Passes on the base. [R2] [R4] [dod arm 2]
  - 4. Same file, new test `T0-REVIEW-INPUT-STEPS acceptance 4`. With the scripted `git diff` answering an empty text once the directive is reached, `preReview` at a pre-review directive and `formalReview` at a review directive each reject with the whole message `no committed candidate diff against <base> in <checkout>; commit the candidate first`, where `<base>` is the run's recorded base oid, else `main`. The stored run and the journal are unchanged. Passes on the base. [R4] [R7] [dod arm 2]
  - 5. The base tests of the DoD files pass with no line changed, among them the R2 hold of `r2-fallback.test.ts` T0-R2-FALLBACK acceptance 5 (site `:3342`), the ship-path hold of `t0-flow.test.ts` T0-SHIP-QUOTA-WAIT-3 acceptance 1 (site `:3512`), the stop refusals of `card-contract-gate.test.ts` test 6, its contract-gate refusals of test 3, the dirty-candidate refusals of `t0-flow.test.ts`, the second-pass lessons and delta of `second-pass.test.ts`, and `fault-points.test.ts`. [R4] [dod arm 2]
  - 6. RED receipt: the complete raw TAP of items 1 to 4 on the base. Item 1 fails; items 2, 3 and 4 pass. [R1] [R3] [R4]
  - 7. Guard sweep in the attempt evidence: the rows of section Guard sweep, each alone, restored by copy, the named test file run alone, and each named test fails. [R2] [R4] [R5] [R6] [R7]
  - 8. `npm run typecheck` passes `tests/surface/public-surface.test.ts` through `check:tree` with the name listed. [R8] [dod arm 1]
  - 9. Reviewer-verified against the diff. Each changed line under `src/` is a site of section Sites, a line of one of the three methods, an import name or the R1 constant. Each method keeps the base order of its steps, and each site keeps its arithmetic. [R2] [R5] [R6] [R7]
  - 10. The changelog line states R9 (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes. [R9] [dod arm 2]
depends_on: []
budget: 130
tdd: true
sweep: "Main a230896a; issue 562 cites fc3b8684, every site moved. `git grep -n \"15 \\* 60 \\* 1000\" -- src`: only `src/loop/card-runner.ts:2756` (`formalReview`), `:2915` (`retainedFormalResult`), `:3342` (`preReview`), `:3512` (`applyShipResult`). `git grep -n \"no review may run: \\${\"`: the stop refusal at `:2504` (`formalAdmission`), `:2577` (`formalReview`), `:3201` (`preReviewAdmission`), `:3233` (`preReview`), one message; the other `no review may run` refusals (`:2508`, `:2511`, `:3203`) and the stop messages at `:662` and `:1809` differ and stay. Candidate block: `:2580-2587` and `:3236-3243`; diff and empty refusal: `:2603-2604` and `:3253-3254`; `collectCandidateDiff` is also called by `collectDelta` `:587` and `shipChangedLines` `:3416`, which stay. Allowances: `src/core/types.ts:1469-1483`; `tests/surface/public-surface.txt:40-41` hold `DEFAULT_PRODUCTION_PATTERNS` and `DEFAULT_SCAN_SETUP_STEPS`, and the new name goes between them. Pins found: site `:3342` by `r2-fallback.test.ts:339-358`; site `:3512` by `t0-flow.test.ts:3987-3997` (pollSeconds 900); sites `:2756` and `:2915` by none (r3-fallback answers carry a retry time, t0-flow `:2556` checks only a later time), so items 2 and 3 add them; the empty-diff refusal by none, so item 4 adds it; the stop refusal of both stages by `card-contract-gate.test.ts:289-290`; the contract gate of both stages by its test 3; the dirty refusal by `t0-flow.test.ts:1173` and `:1696` (R2) and `:1698` (R3); the diff consumers by `second-pass.test.ts:151-175`. Text readers outside `check:tree`: of card-runner.ts `enum-once.test.ts:78`, `base-sync-jsdoc.test.ts:27`, `ship-replay-decision.test.ts:101`, `effort-ladder-once.test.ts:48-52`, `op-clock.test.ts:194-220`; of types.ts `grace-once.test.ts:17-21`, `base-sync-jsdoc.test.ts:28`. In `check:tree`: `lease-ttl-once`, `path-match-core` (`selectReviewEffortFromDiff` calls), `layers`, `export-importers`, `public-surface`. `tests/surface/pre-review.test.ts:427` drives the scope gate of both stages past the inputs. Estimate (added plus deleted): types.ts 2; card-runner.ts 69 (import 2, four sites 8, stop method 4 and four sites 8, inputs method 12 and two blocks 24, diff method 5 and two sites 6); review-allowance-literals.test.ts 14; r3-fallback.test.ts 36 (10, 12, 14); public-surface.txt 1; changelog 1; total 123."
forbid: [network, credentials]
non_goals:
  - "pool admission, the second pass, the scope gate, the reservation and the failure handling of the two stages: they differ and stay in each method (issue 562)"
  - "the lesson reads and their comments (`card-runner.ts:2596-2600`, `:3249-3251`): the stages read different lessons, since a second pass matches rules to the diff, so each keeps its read and its comment"
  - "the R2 and R3 ids, the R3 result files and the stored WAIT reasons: issues 563, 565 and 566"
  - "a change of a stored `holdUntil`, a message, a journal event, a file under `.review/` or the order of a refusal"
hygiene: "Issue 562, audit index 532; one card. Checked on 2026-12-08 against the newest lessons of docs/LESSONS.md: assert a text-absence on the matched list (T0-TEMP-CHECKOUT-BENCH); read back each regex literal a script writes (T0-REVIEW-EVIDENCE-IDS); aim each guard-sweep mutant at a test whose evidence reaches it (T0-SHIP-CI-WAIT); remove a probe line by edit, not git checkout (T1-DOD-GATE-FIXTURES-SCAFFOLD); TEMP, TMP and saved output in this lane's own scratch directory (T0-BUDGET-COUNT-RULE); wait for the DoD exit, not the first summary (T0-TEMP-CHECKOUT-REPRO); check `loopDod.timedOut` and cite the loop-run DoD duration (T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS). verify-card-run-writes: `CardRunner.preReview`, `formalReview` and `applyShipResult` are in its coverage record, so `fault-points.test.ts` is in the DoD; no write is added, removed or reordered, so the outcome is in sync. Unloaded host, 2026-12-08, each file alone: second-pass 151 s, t0-flow 85 s, review-rule-ship 40 s, fault-points 34 s, r3-fallback 22 s; `node --test` runs the files in parallel. Items 2 to 4 compare with literals, never through `DEFAULT_QUOTA_HOLD_MS`. No dependency: T0-REVIEW-EVIDENCE-IDS-2 changes `:3296` and `:3347`, T0-R3-FILES-NAMES, T0-R3-FILES-PUBLISH and T0-R3-FILES-READ the R3 files, T0-CARD-REASONS-ONCE and T0-WAIT-TOKEN-ONCE the reasons and the WAIT sequences; none changes a line of section Sites."
doc_sync: none
---

# T0-REVIEW-INPUT-STEPS

From issue 562 (audit index 532). One card.

## Deliverable
The default quota hold is one constant of `src/core/types.ts`, and the two review stages read their shared read-only inputs through three private methods, with the same records, messages and order as the base.

## Sites
Line numbers at main a230896a.

| Site | Method | Becomes |
|---|---|---|
| `src/loop/card-runner.ts:2756` | `formalReview`, the hold of a reviewer answer | `addMs(after, panel?.retryAfterMs ?? DEFAULT_QUOTA_HOLD_MS)` |
| `:2915` | `retainedFormalResult`, a recovered hold | `envelope.holdUntil ?? addMs(envelope.at, envelope.retryAfterMs ?? DEFAULT_QUOTA_HOLD_MS)` |
| `:3342` | `preReview`, the hold of a round | `addMs(after, result.retryAfterMs ?? DEFAULT_QUOTA_HOLD_MS)` |
| `:3512` | `applyShipResult`, the ship-path pool hold | `new Date(Date.parse(now) + DEFAULT_QUOTA_HOLD_MS).toISOString()` |
| `:2504`, `:2577`, `:3201`, `:3233` | the stop refusal of `formalAdmission`, `formalReview`, `preReviewAdmission`, `preReview` | a call of the stop method |
| `:2577-2587`, `:3233-3243` | the stop refusal, the contract gate and the candidate block | one call of the inputs method |
| `:2603-2604`, `:3253-3254` | the diff and the empty-diff refusal | one call of the diff method |

## Methods
- The stop method throws `card run is stopped (<reason>); no review may run: <next action>`, as the four base copies do.
- The inputs method takes the card and the run. It calls the stop method, then the contract gate, and reads the clock, the review checkout, the dirty refusal, the base and the pinned candidate, in that order. It returns `now`, `cwd`, `baseRef`, `candidateSha` and `candidateDigest`.
- The inputs method's doc comment states its place: after the recovery of a retained result or an owed event, before a new reservation or pool request. The two contract-gate comments (`:2578-2579`, `:3234-3235`) become one comment there: the gate runs again under the reservation lock.
- The diff method takes the checkout, the base, the candidate, the cap and the cap name. It returns `collectCandidateDiff` of the base call, and throws the base message when the diff is empty.

## Guard sweep
Acceptance 7. Each mutant adds 1 to the default at one site, or removes one step of one method.
- G1. Site `:2756`: item 2 fails.
- G2. Site `:2915`: item 3 fails.
- G3. Site `:3342`: `r2-fallback.test.ts` T0-R2-FALLBACK acceptance 5 fails.
- G4. Site `:3512`: `t0-flow.test.ts` T0-SHIP-QUOTA-WAIT-3 acceptance 1 fails (901 s through `Math.ceil`).
- G5. The stop method throws nothing: `card-contract-gate.test.ts` test 6 fails.
- G6. The inputs method skips the contract gate: `card-contract-gate.test.ts` test 3 fails.
- G7. The inputs method skips the dirty refusal: `t0-flow.test.ts` test T1-REVIEW-FINDINGS fails: `preReviewAdmission` refuses the run at `:1173` before the lock re-check, with a message that does not match `/dirty|uncommitted/i`.
- G8. The diff method skips the empty refusal: item 4 fails.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/review-allowance-literals.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/pre-review.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/grace-once.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; items 2 to 4 and every base test pass on both.

## PR summary

### What
`src/core/types.ts` exports `DEFAULT_QUOTA_HOLD_MS` (900000 ms). The card runner reads it at its four quota-hold sites. `preReview` and `formalReview` read their shared inputs through three private methods. Each record, message and refusal order stays as on the base.

### Why / Intent
Issue 562. The two review stages held the same input steps as two copies, and the default hold was written four times. A change to one copy could miss the other copy with no failing test. The pool admission, the second pass, the scope gate and the reservation differ between the stages, so they stay in each method.

### How / Behaviour
`refuseStopped` throws the stop refusal for both stages and both admissions. `reviewInputs` runs the stop refusal, the contract gate, the clock, the review checkout, the dirty refusal, the base and the pinned candidate, in that order. `candidateDiff` collects the candidate diff under its cap and refuses an empty diff with the base message.

### System impact
CLI/API/state compatibility: the library exports one new name; no command, stored record, journal event or `.review/` file changes.
Performance and resource lifetime: Not applicable: the same reads run in the same order; no new process or file under `src/`.
Concurrency and locking: Not applicable: no lock or write order changes; the contract gate still runs again under the reservation lock.

### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
Acceptance 1 scans `src/` for the literal and counts each input step once in `card-runner.ts`. Acceptance 2 and 3 pin the default hold of a reviewer answer and of a recovered envelope. Acceptance 4 pins the empty-diff refusal of both stages and checks that nothing is written.
Failure cases: the guard sweep moved each hold by 1 ms and removed each step of each method; a test failed each time.
Evidence and verification limits: the DoD passed on Windows; CI runs the full suite and the build.

### Risk
Low: each site keeps its arithmetic and each method keeps the base order of its steps.
Failure and detection: a changed hold fails acceptance 2 or 3, T0-R2-FALLBACK acceptance 5 or T0-SHIP-QUOTA-WAIT-3 acceptance 1; a lost step fails a base test of `card-contract-gate.test.ts` or `t0-flow.test.ts`, or acceptance 4.
Rollback and state recovery: revert the commit; no state is written differently.

### Ownership
Card T0-REVIEW-INPUT-STEPS, issue 562.

### Docs
`changelog.d/T0-REVIEW-INPUT-STEPS.md`. Not applicable for `docs/`: the loop behaviour does not change.

## Attempt evidence
Build attempt 1, base `103e626a`. RED commits `5ad1d798` and `feda2083`, tests only; `feda2083` cuts the tests to the budget. Raw TAP of items 1 to 4 on `feda2083`, with `src/` at the base: 4 tests, 3 pass, 1 fail. Item 1 failed with `src/loop/card-runner.ts` in the list of files that hold `15 * 60 * 1000`. Items 2, 3 and 4 passed. The site lines moved since the card was written (`:2756` is now `:2745`, `:2915` is `:2904`, `:3342` is `:3331`, `:3512` is `:3501`); each site is the same expression. Diff outside the card file: 129 lines (types.ts 2, card-runner.ts 70, r3-fallback.test.ts 47, review-allowance-literals.test.ts 8, public-surface.txt 1, changelog 1). DoD on the candidate by hand: exit 0; `check:tree` 257 of 257 pass; the DoD test files 382 of 382 pass; 95 s wall on Windows.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-REVIEW-INPUT-STEPS acceptance 1` in `tests/surface/review-allowance-literals.test.ts` | pass (failed at RED) |
| 2 | `T0-REVIEW-INPUT-STEPS acceptance 2` in `tests/scenarios/r3-fallback.test.ts` | pass (passed at RED too) |
| 3 | `T0-REVIEW-INPUT-STEPS acceptance 3` in `tests/scenarios/r3-fallback.test.ts` | pass (passed at RED too) |
| 4 | `T0-REVIEW-INPUT-STEPS acceptance 4` in `tests/scenarios/r3-fallback.test.ts` | pass (passed at RED too) |
| 5 | every base test of the DoD files, no line changed | pass, DoD exit 0 |
| 6 | raw TAP of items 1 to 4 on the base | item 1 not ok, items 2 to 4 ok |
| 7 | guard sweep below | each row failed the named test |
| 8 | `npm run typecheck`, with `public-surface.test.ts` in `check:tree` | exit 0 |
| 9 | `git diff origin/main -- src` | reviewer-verified |
| 10 | `changelog-fragments.test.ts` | pass; line reviewer-verified |

Guard sweep, one mutant at a time in the worktree, the named test file run alone, `card-runner.ts` restored by copy after each run:

| Row | Mutant | Tests that failed |
|---|---|---|
| G1 | `formalReview` hold default plus 1 | item 2 |
| G2 | `retainedFormalResult` hold default plus 1 | item 3 |
| G3 | `preReview` hold default plus 1 | T0-R2-FALLBACK acceptance 5 |
| G4 | `applyShipResult` hold default plus 1 | T0-SHIP-QUOTA-WAIT-3 acceptance 1 |
| G5 | `refuseStopped` throws nothing | `card-contract-gate.test.ts` test 6 |
| G6 | `reviewInputs` skips the contract gate | `card-contract-gate.test.ts` tests 3, 4 and 6 |
| G7 | `reviewInputs` skips the dirty refusal | `t0-flow.test.ts` T1-REVIEW-FINDINGS, T1-REVIEW-FINDINGS-2 R3 decision 1, T1-REVIEW-FINDINGS-3 acceptance 12 |
| G8 | `candidateDiff` skips the empty refusal | item 4 |
