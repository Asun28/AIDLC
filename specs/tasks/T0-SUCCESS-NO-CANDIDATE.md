---
id: T0-SUCCESS-NO-CANDIDATE
title: "With a review gate configured, a success attempt that binds no candidate is refused and records no attempt (issue 968)"
status: merged
branch: T0-SUCCESS-NO-CANDIDATE
worktree: D:\wt\AIDLC\T0-SUCCESS-NO-CANDIDATE
allow_paths:
  - src/loop/card-runner.ts
  - tests/scenarios/success-candidate.test.ts
  - tests/scenarios/dirty-success.test.ts
  - tests/scenarios/dod-receipt-required.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SUCCESS-NO-CANDIDATE.md
  - specs/tasks/T0-SUCCESS-NO-CANDIDATE.md
dod_command: npm run typecheck && node --test tests/scenarios/success-candidate.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/scenarios/dod-record.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `CardRunner.recordAttempt` records a success while `preReview.command` or `formalReview.command` is set and no candidate results from the probe, `--candidate-sha` or the stored run, it shall refuse the attempt and record no attempt or attempt evidence.
  - R2. The refusal of R1 shall throw `a successful attempt on card <id> binds no candidate: ...`, which names the run's worktree, says that no attempt was recorded, and names `--candidate-sha`.
  - R3. When neither `preReview.command` nor `formalReview.command` is set, `recordAttempt` shall record a success that binds no candidate as on main.
  - R4. The refusal of R1 shall come after the withdrawn-candidate refusal and before both the missing DoD receipt refusal and the loop DoD run.
  - R5. `docs/OPERATIONS.md`, in the paragraph on `aidlc card attempt` that states the dirty-worktree refusal, shall state: (a) with `preReview.command` or `formalReview.command` set, a success is refused when the probe gave no candidate, the attempt carries no `--candidate-sha` that binds, and the run holds none; (b) the refusal records no attempt or attempt evidence, while an event an earlier command owes is still delivered first and a missing run is still created first; (c) each review gate finds its decisions by the candidate digest, so such a run could never ship; (d) the message names the worktree and `--candidate-sha`; (e) the check comes after the withdrawn-candidate refusal and before the missing DoD receipt; (f) this card and issue 968.
  - R6. `docs/ARCHITECTURE.md`, at item 10 of the card state precedence, shall state: (a) while `preReview.command` or `formalReview.command` is set, `card attempt` refuses a success that binds no candidate; (b) so no success recorded under a review gate leaves the run without a candidate; (c) this card and issue 968.
  - R7. `changelog.d/T0-SUCCESS-NO-CANDIDATE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New test file `tests/scenarios/success-candidate.test.ts`, acceptance 1. For R3 alone, R2 alone and both, a dry-run card at BUILD records a success with no `--candidate-sha`. The test asserts the refusal of R2, an unchanged stored run and journal, and the same refusal for a success with no DoD receipt. The fixture holds no owed event, so `deliverOwed` writes nothing before the refusal. It then records the same success with `--candidate-sha`. RED on main fb7e3336: `Missing expected exception: R3`. [R1] [R2] [R4] [dod arm 2]
  - 2. Same file, acceptance 2: with no review gate, the success with no candidate is recorded with its DoD receipt. [R3] [dod arm 2]
  - 3. Changed expectations of two closed cards, each now asserting the refusal through the file's `refused` helper (byte-identical card-run file, same journal). In `tests/scenarios/dirty-success.test.ts`, acceptance 4: "a worktree path that is a file" and "a probe whose git status exits 128" with prior `absent` now expect the refusal; the `clean` and `dirty` priors still record the success. T0-DIRTY-SUCCESS R4 kept the prior candidate after a failed probe; it still does, and only an absent one is refused. RED on main: both rows fail with `Missing expected exception.` [R1] [dod arm 2]
  - 4. `tests/scenarios/dod-receipt-required.test.ts`, acceptance 5 ("a probe that fails keeps the prior candidate and the DoD refusal still comes after it"), gains one line that stores a prior candidate, so the DoD receipt refusal stays the one under test. The order is now: the candidate refusal, then the DoD receipt guard, then `loopDod` (`src/loop/card-runner.ts:1347`). The DoD receipt guard is no longer directly after the base-sync line, where T0-DOD-RECEIPT-REQUIRED R2 placed it; it is still the last refusal. [R4] [dod arm 2]
  - 5. Every other test of the DoD files passes with no line changed, among them the withdrawn-candidate, stale-candidate and DoD-record tests and the fault-point check of `verify-card-run-writes`, which covers `CardRunner.recordAttempt`: the refusal adds no write. [R3] [R4] [dod arm 2]
  - 6. Reviewer-verified against the diff. The check is one statement in `recordAttempt`, between the base-sync line and the DoD receipt guard. The two docs sentences make the statements of R5 and R6, and the pinned sentence of T0-DOD-RECEIPT-REQUIRED stays. The fragment is one line, and `tests/surface/changelog-fragments.test.ts` passes. [R4] [R5] [R6] [R7]
  - 7. The typecheck and `npm run check:tree` pass; `check:tree` runs `tests/surface/card-runner-family.test.ts`. [dod arm 1]
depends_on: [T0-PRE-REVIEW-OWED]
budget: 92
tdd: true
diagnosis:
  root_cause: "`recordAttempt` (`src/loop/card-runner.ts:1310-1341`) takes the candidate from the probe of an existing worktree, else from `--candidate-sha`, else keeps the stored one, which may be none. A success then ends the episode with no candidate. Each review gate finds its decisions by `run.candidate?.digest` (`src/loop/card-formal-gate.ts:43`, `src/loop/card-pre-review.ts:87`, `src/loop/card-review-common.ts:551`), so no pass is ever found. The gate directs R3 again, and `card attempt` and `card withdraw` both refuse, since the episode succeeded and no candidate is bound."
  same_class: "`git grep -n \"run.candidate?.digest\" -- src/loop` finds the gate reads above and the receipt check (`src/loop/card-review-common.ts:68`); each reads the candidate the success bound. The check at the one place a success is recorded covers them all. A run stored before this card with a candidate-less success is not repaired (non-goal)."
sweep: "Main fb7e3336. Issue 968 cites `secondPassDue` and `formalReviewGate` in `card-runner.ts` at their pre-split lines; the split cards moved them to `src/loop/card-review-common.ts:547` and `src/loop/card-formal-gate.ts:39`. The issue lists three accepted outcomes; this card takes the first, a refusal, because it records no attempt and needs no new repair path. Observed state: card T0-BENCH-START-CEILING had the loop DoD reason `no-worktree`, with ship path `github` and no `--candidate-sha`."
forbid: [network, credentials]
non_goals:
  - "binding the worktree HEAD in place of a refusal, a SHIP state that directs an attempt, or a `card withdraw` of a candidate-less success: the other two outcomes issue 968 names"
  - "a repair of a run stored before this card with a candidate-less success: the owner's `goal cancel` stays its recovery"
  - "a change to the probe of T0-DIRTY-SUCCESS or to its refusal"
  - "a test that an owed event is delivered, or a run created, before the refusal: both run before `recordAttempt` reaches the success block, as for the other success refusals"
hygiene: "Issue 968. Prototype on a scratch worktree detached at fb7e3336, `git diff --numstat` with `git add -N`: card-runner.ts 3 added, success-candidate.test.ts 56, dirty-success.test.ts 4 and 5, dod-receipt-required.test.ts 1, OPERATIONS.md 1 and 1, ARCHITECTURE.md 1 and 1, fragment 1: 74 lines; budget 92 adds 24%. depends_on T0-PRE-REVIEW-OWED because both cards edit docs/OPERATIONS.md."
---

# T0-SUCCESS-NO-CANDIDATE

Issue: 968

## Deliverable
With a pre-review or formal review command configured, a success attempt that binds no candidate is refused, and no attempt is recorded.

## Context
A success on a run whose worktree is missing, with no `--candidate-sha`, ended the episode with no candidate. Each review gate finds its decisions by the candidate digest, so the card stayed in SHIP: every R3 pass was ignored, and `card attempt` and `card withdraw` both refused. The owner had to cancel the goal. Issue 968 names three outcomes that resolve it; this card takes the refusal.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/success-candidate.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/scenarios/dod-record.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype tests at fb7e3336 (success-candidate, dirty-success, dod-receipt-required), main source | exit 1; tests 64, pass 60, fail 3: acceptance 1 `Missing expected exception: R3`, the two dirty-success rows `Missing expected exception.` (`red-968.txt`) |
| Same, with the prototype change | exit 0; tests 64, pass 63, 1 skipped |
| Prototype, 14 files that record successes (adopt-merge, audit, build-red-narration, candidate-withdraw, card-close-cleanup, dispute-running-attempt, dod-record, lesson-dup, retain-stale-candidate, journal-owed, dod-shell, dod-virtualenv, review-rule-ship, review-block) | exit 0; tests 248, pass 246, 2 skipped |
| Prototype, `npm run typecheck` and the full suite (`node --test "tests/**/*.test.ts"`), run while other DoD runs loaded the machine | typecheck exit 0. Suite: tests 8418, pass 8367, fail 5, skipped 46 (`suite-968b.txt`). The 5: the changelog fragment test (card not yet registered) and 4 rows of `tests/surface/evals-exit.test.ts` with 60 s child timers; rerun alone with the card registered, both files pass: tests 14, pass 14 (`rerun-968.txt`) |
| The card's dod_command on the prototype, with this card and the two cards before it in the scratch worktree's specs/tasks | exit 0; typecheck 460 pass; tests 162, pass 161, 1 skipped, fault-points included (`dod-968.txt`). `aidlc cards validate --worktree --card T0-SUCCESS-NO-CANDIDATE`: ok, one [CARD-TIER] warn |
| Mutants, each with `success-candidate.test.ts` | M1 no R2 arm: `Missing expected exception: R2`. M2 no R3 arm: `Missing expected exception: R3`. M3 no gate condition: acceptance 2 fails. M4 check after the DoD receipt guard: `the check comes before the missing DoD receipt` fails (`mutants-968.txt`) |
| Files | `_local/issue-cards-2026-12-11e/proto-968.diff` |

## Attempt evidence
Attempt 1, base d1b5b8d9. Acceptance 1 is three tests, one for each gate configuration, so each shows its own RED (lesson of T0-HOOK-STDIN-EOF).

| Item | Proof | Result |
|---|---|---|
| RED | RED commit 6a227377, the three changed test files on main source | exit 1; tests 66, pass 60, fail 5, 1 skipped: acceptance 1 (R3), (R2), (R2 and R3) `Missing expected exception: <name>`; the two dirty-success rows `Missing expected exception.` |
| 1 | `tests/scenarios/success-candidate.test.ts`, acceptance 1 (R3), (R2), (R2 and R3) | pass |
| 2 | same file, acceptance 2 | pass |
| 3 | `tests/scenarios/dirty-success.test.ts`, acceptance 4 rows "a worktree path that is a file" and prior `absent` | pass; `clean` and `dirty` rows unchanged and pass |
| 4 | `tests/scenarios/dod-receipt-required.test.ts`, acceptance 5 | pass |
| 5 | dod_command: candidate-withdraw, retain-stale-candidate, dod-record, fault-points, changelog-fragments, no line changed | dod_command exit 0: typecheck and check:tree tests 466, pass 466; DoD tests 166, pass 165, fail 0, 1 skipped (fault-points included), 205 s |
| 6 | Diff: one statement in `recordAttempt` between the base-sync line and the DoD receipt guard; R5 and R6 sentences; one-line fragment | reviewer-verified |
| 7 | `npm run typecheck` (in dod_command) and `npm run check:tree` | pass: `npm run typecheck` runs `check:tree`, tests 466, pass 466 |

Guard sweep of the added guard `!candidate && (preReview.command.length > 0 \|\| formalReview.command.length > 0)`, each mutant run with the three changed test files, then restored:

| Mutant | Failing test |
|---|---|
| M1 no `formalReview` arm | acceptance 1 (R3): `Missing expected exception: R3` |
| M2 no `preReview` arm | acceptance 1 (R2): `Missing expected exception: R2` |
| M3 no gate condition | acceptance 2: refused with `binds no candidate` |
| M4 `> 0` to `>= 0` on both arms | acceptance 2: refused with `binds no candidate` |
| M5 no `!candidate` | 36 tests fail, among them every acceptance 1 test on the bound success and the dirty-success rows |
| M6 the check after the DoD receipt guard | the three acceptance 1 tests: `the check comes before the missing DoD receipt` |

## PR summary

### What
With a review gate configured, `card attempt --outcome success` is refused when it binds no candidate.

### Why / Intent
Such a success left the card in SHIP with every R3 pass ignored and no command to repair it. Closes #968.

### How / Behaviour
One check in `recordAttempt`, after the candidate is resolved and before the DoD receipt guard, throws when no candidate results and a gate is set. It records no attempt.

### System impact
A session must commit the candidate in an existing worktree, or pass `--candidate-sha`, before it records a success.
CLI/API/state compatibility: a new refusal with exit 1 on `card attempt`; stored records are read as before.
Performance and resource lifetime: Not applicable: one condition.
Concurrency and locking: Not applicable: the check runs before any write.

### Security
The change adds no new path or input.
Permissions and trust boundaries: Not applicable: no new authority.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no data reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
A new test file covers each gate and no gate. Two rows of T0-DIRTY-SUCCESS and one of T0-DOD-RECEIPT-REQUIRED change as acceptance 3 and 4 state.
Failure cases: R3 only, R2 only, both, a failed probe with no prior candidate.
Evidence and verification limits: the card DoD passed locally on Windows; CI runs the full suite and the build.

### Risk
Medium: a session that relied on recording a success with no candidate now gets a refusal.
Failure and detection: the message names `--candidate-sha`; a wrong refusal shows in the DoD tests.
Rollback and state recovery: revert the commit; no state remains.

### Ownership
Card T0-SUCCESS-NO-CANDIDATE, issue 968.

### Docs
`docs/OPERATIONS.md`, the `card attempt` paragraph, and `docs/ARCHITECTURE.md`, item 10 of the card state precedence, gain the refusal. The changelog fragment records the change.
