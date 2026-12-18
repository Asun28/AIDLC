---
id: T0-EVAL-SUITE-QUOTA
title: "The eval suite stops at the first quota hold, makes no further provider call, and fails its gate with the held case, the retry time and the cases not run (issue 1121)"
status: todo
branch: T0-EVAL-SUITE-QUOTA
worktree: D:\wt\AIDLC\T0-EVAL-SUITE-QUOTA
allow_paths:
  - src/evals/runner.ts
  - tests/surface/evals.test.ts
  - changelog.d/T0-EVAL-SUITE-QUOTA.md
  - specs/tasks/T0-EVAL-SUITE-QUOTA.md
dod_command: npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the provider returns a result with the outcome `quota` for a case, `runSuite` shall run no later case and make no further provider call.
  - R2. WHEN `runSuite` stops at a quota hold, it shall return the gate `fail` and a `quotaHold` field with the id of the held case, the `retryAfterMs` of the result when it has one, and the ids of the cases not run, in order.
  - R3. `total`, `passed` and `passRate` of a `runSuite` result shall count the cases that ran.
  - R4. A failed check, a provider outcome other than `quota`, and a run under `skipModel` shall not stop `runSuite`; that result shall have no `quotaHold` field, and its gate shall compare the pass rate with the threshold as before.
  - R5. `changelog.d/T0-EVAL-SUITE-QUOTA.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/evals.test.ts`, new, T0-EVAL-SUITE-QUOTA acceptance 1. Ten cases e0 to e9 each pass on the answer `ok`. A MockProvider answers `ok`, except case k, which gets the outcome `quota` with `retryAfterMs` 60000. For k = 0, 4 and 9 at threshold 0.9, the provider gets k + 1 calls. The result has `total` k + 1, `passed` k and the gate `fail`. Its `quotaHold` is `{ id: 'e<k>', retryAfterMs: 60000, notRun: [e<k+1> .. e9] }`. RED on 05bcaac9: row k = 0 gets 10 provider calls, expected 1. Row k = 9 gets the gate `pass` at 9 of 10 on the base. [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, new, T0-EVAL-SUITE-QUOTA acceptance 2. The same ten cases run twice at threshold 0.9. Case e4 gets the answer `no` (a failed check) in the first run and the outcome `error` in the second. Each run makes 10 provider calls and gives `total` 10, `passed` 9, `passRate` 0.9, the gate `pass` and no `quotaHold` key. It passes on the base and guards R4. [R4] [dod arm 2]
  - 3. Existing tests. `skipModel runs checks without calling the provider; model failures fail the eval` keeps a quota-scripted provider at 0 calls under `skipModel`. T1-EVAL-VARIANT acceptance 4 keeps the exact `--skip-model` result object and exit code. T1-EVAL-VARIANT acceptance 2 keeps the `runTrials` quota stop. No existing line of a test file changes. Every existing test of the DoD files passes. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R1] [R4] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant runs alone in a copy, and its named tests fail. M1 the loop goes on after the hold: item 1. M2 the gate ignores the hold: item 1 (row k = 9). M3 any outcome other than `ok` stops the suite: item 2. M4 `notRun` starts at the held case: item 1. M5 no `retryAfterMs` in `quotaHold`: item 1. [R1] [R2] [R4]
  - 5. The changelog fragment meets R5, and `tests/surface/changelog-fragments.test.ts` passes. [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 90
tdd: true
diagnosis:
  root_cause: "`runEval` turns a provider result whose outcome is not `ok` into one failed `model` check (src/evals/runner.ts:165) and drops the outcome and `retryAfterMs`. `runSuite` (:391) runs every case (:393) and gates on the pass rate alone (:398). After a hold it makes one more provider call per remaining case. Nine passes and a held last case reach 0.9 and pass."
  same_class: "Every loop that calls a provider once per case. `runTrials` wraps the provider to read each outcome (src/evals/runner.ts:497-506) and stops at `quota` (:523); the fix reuses that wrapper. The reviewer bench stops at a quota hold (src/review/bench.ts:200, :249, :437). `run-driver.ts` makes one call per directive (src/loop/run-driver.ts:91), not a loop over cases. The CLI exits 1 when the gate fails (src/cli/main.ts:1839), so a hold gives exit 1 with no CLI change."
sweep: "Base: main 828b45cf. The prototype ran on 05bcaac9; src/evals/runner.ts, src/cli/main.ts and tests/surface/evals.test.ts are the same on both. Lines read with `grep -n` on the base. The DoD passed in the prototype, exit 0. `aidlc cards impact` lists only T0-EVAL-DUPLICATE-ID (issue 1126) and T0-EVAL-PARTIAL-TRIAL (issue 1122), drafted with this card, on these paths: both also change src/evals/runner.ts and tests/surface/evals.test.ts, so `aidlc orch` runs the three one after another. Each was prototyped alone on 05bcaac9; the first to merge moves the line numbers the others cite. The prototype also ran the tests `cards impact` lists for the two files: tests/infra/exec-sync-tree, tests/surface/enum-once, templates, eval-test-temp and evals-exit, 144 pass, and tests/surface/review-bench, 41 pass; layers, test-git-helper and test-temp pass in `check:tree`. The running lanes T1-TEXT-PILOT-HARNESS, T0-ARC-VERIFIED-EVIDENCE and T0-ASYNC-DEPLOY-NO-ID and the registered T0-ARC-REPAIR-CARDS, T0-HEALTH-SAMPLE-WINDOW and T0-RELEASE-TERMINAL-REPLAY share no path with this card. The doc_sync files stay out of allow_paths; docs/OPERATIONS.md is in the allow_paths of T0-ARC-VERIFIED-EVIDENCE and T0-ARC-REPAIR-CARDS."
forbid:
  - network
  - "a change to an existing line of a test file"
  - "a new file under src/"
  - "a paid model call: every test uses MockProvider"
non_goals:
  - "option B of the issue: no resume of the cases not run after the hold"
  - "a wait for the retry time or a retry: the result names the retry time, and the caller decides"
  - "a new printed line for the hold: the case line of the held case already shows `model: quota: <error>`, and `--json` carries `quotaHold`"
  - "`runTrials`, which already stops at a hold, and a hold under `skipModel`, which calls no provider"
hygiene: "Issue 1121, option A. Prototype on 05bcaac9: 72 changed lines outside the card file (src/evals/runner.ts 40, tests/surface/evals.test.ts 31, the fragment 1). Budget 90 is 125% of 72, rounded up. The `runTrials` provider wrapper moves into one helper that both runners use. RED, Windows, Node 22.23.1: `node --test --test-name-pattern T0-EVAL-SUITE-QUOTA tests/surface/evals.test.ts` exits 1. Item 1 fails `expected: 1, actual: 10` for k = 0. Item 2 passes. The issue reproduction gives `runSuite 10 pass 0.9` on the base. Each mutant of item 4 failed its named tests in the prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run every test `cards impact` lists for src/evals/runner.ts before R3); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base); T0-BASE-SYNC-CLEAN-MERGE (the tests commit through `setup()`, whose git helper passes user.name and user.email)."
doc_sync: "At CLOSE on main. docs/OPERATIONS.md, Evals, after `The gate fails (exit 1) below the threshold`: a quota hold stops the suite, the gate fails, and the JSON result names the held case, the retry time and the cases not run. evals/README.md and templates/evals/README.md (kept identical), the CI bullet: the same rule. docs/ARCHITECTURE.md, the `src/evals/runner.ts` line: `gates on a pass rate` gains `and stops at a quota hold`. changelog.d/T0-EVAL-SUITE-QUOTA.md."
---

# T0-EVAL-SUITE-QUOTA

Issue: 1121

## Deliverable
`aidlc evals run` without `--trials` or `--variant` stops at the first quota hold. It makes no further provider call and fails the gate. The JSON result names the held case, the retry time and the cases not run.

## Context
The suite runner reads only a failed `model` check from a held case and goes on with the next case. After a 60-second hold it makes nine more calls. Nine passes and a held last case still reach the 0.9 threshold and pass. The trials runner already stops at the first hold. This card takes option A of the issue: the suite stops, reports the hold and cannot pass. A failed check and a model error stay ordinary failed cases.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 passes; on main 05bcaac9 it fails as it states. Item 2 passes. Item 3 holds every existing test of the DoD files.

## PR summary

### What
`aidlc evals run` without `--trials` or `--variant` now stops at the first quota hold and fails the gate. Before: nine passes and a held last case gave `gate: pass` at 0.9. After: the same run gives `gate: fail` and `quotaHold: {"id":"e9","retryAfterMs":60000,"notRun":[]}`.

### Why / Intent
After a quota hold the suite went on and made one more provider call for each remaining case (issue 1121). A held case counted only as a failed check, so the gate could still pass. Option B of the issue, a resume of the cases not run, was not taken; the caller decides when to run again.

### How / Behaviour
`runSuite` wraps the provider to read the outcome of each case. At the outcome `quota` it stops, records the held case, its `retryAfterMs` and the ids of the cases not run, and fails the gate. `runTrials` uses the same wrapper in place of its own copy.
Read in this order: `src/evals/runner.ts`, `tests/surface/evals.test.ts`.

### System impact
The result of `runSuite` gets the optional field `quotaHold`; `total`, `passed` and `passRate` count the cases that ran.
CLI/API/state compatibility: a held suite now exits 1 through the existing gate check. A run with no hold, and a run under `--skip-model`, give the same result object as before.
Performance and resource lifetime: a held suite makes fewer provider calls and creates fewer temporary checkouts.
Concurrency and locking: Not applicable: no lock or shared record changes.

### Security
The change reads one more field of the provider result.
Permissions and trust boundaries: Not applicable: no new reader, writer or process.
Untrusted input: `retryAfterMs` is copied from the provider result as it is; nothing acts on it.
Secrets and personal data: Not applicable: the new field holds case ids and a number.
Dependency changes: Not applicable: no package changes.

### Tests and review
Two new tests in `tests/surface/evals.test.ts`. The first holds case 0, 4 or 9 of ten and checks the call count, the counts, the gate and `quotaHold`. The second checks that a failed check and a model error do not stop the suite.
Failure cases: a hold on the first, a middle and the last case; a failed check; a model error.
Evidence and verification limits: the DoD passed on Windows with Node 22. CI runs the full suite and the build.

### Risk
Low: one loop in the eval runner, and one shared wrapper.
Failure and detection: a wrong stop shows as a failed gate and exit 1 from `aidlc evals run`, with `quotaHold` in the `--json` result.
Rollback and state recovery: revert the commit; the change leaves no state.

### Ownership
Card T0-EVAL-SUITE-QUOTA, goal g-20261218080425-7ab306, issue 1121.

### Docs
`changelog.d/T0-EVAL-SUITE-QUOTA.md` in this pull request. The doc_sync step updates `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md` and both evals READMEs after merge.

## Attempt evidence

Base: main 834d400f (the card's base 828b45cf plus PRs 1151 and 1155 of the same group). The premises held: `runSuite` ran every case and gated on the pass rate alone; `runTrials` held its own provider wrapper.
RED on 8f71baa1 (tests only): `node --test --test-name-pattern T0-EVAL-SUITE-QUOTA tests/surface/evals.test.ts` exits 1, tests 5, pass 1, fail 4. Row e0 fails `expected: 1, actual: 10`; row e9 fails on the gate `pass`. Item 2 passes.
Changed lines outside the card file: 73 of budget 90 (src/evals/runner.ts 41, tests/surface/evals.test.ts 31, the fragment 1).

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-EVAL-SUITE-QUOTA acceptance 1`, rows e0, e4, e9 | pass |
| 2 | `T0-EVAL-SUITE-QUOTA acceptance 2` | pass |
| 3 | every existing test of the DoD files; `git diff 834d400f -U0 -- tests/` adds lines only | pass |
| 4 | mutant sweep below, each in a `git archive` copy | each failed its named tests |
| 5 | `tests/surface/changelog-fragments.test.ts` | pass |
| 6 | `npm run typecheck` (tsc and `check:tree`) | pass |

Guard sweep (each loosened form run alone, with `--test-name-pattern T0-EVAL-SUITE-QUOTA`):

| Guard | Loosened form | Failed test |
|---|---|---|
| M1 `break` after the hold | loop goes on | acceptance 1, rows e0 and e4 |
| M2 `!quotaHold &&` in the gate | gate ignores the hold | acceptance 1, row e9 |
| M3 `outcome !== 'quota'` | any outcome other than `ok` stops | acceptance 2 |
| M4 `slice(i + 1)` | `notRun` starts at the held case | acceptance 1, rows e0, e4, e9 |
| M5 `retryAfterMs` in `quotaHold` | field left out | acceptance 1, rows e0, e4, e9 |
| M6 `quotaHold` key only on a hold | key always present | acceptance 2 |

equivalent: `take()` clears the last result. Each `runEval` with a model makes exactly one call or stops the loop at a checkout error, and under `skipModel` no call is made, so a stale result is never read.

DoD on the candidate, Windows, Node 22: exit 0; typecheck 470 pass, evals and changelog-fragments 51 pass, 0 fail.
The tests `cards impact` lists for the two files, with `tests/surface/evals-exit.test.ts`: 202 pass, 0 fail.
