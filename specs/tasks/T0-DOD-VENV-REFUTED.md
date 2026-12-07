---
id: T0-DOD-VENV-REFUTED
title: "The no-virtualenv test of dod-virtualenv.test.ts asserts that its success is stored as a failed attempt (issue 868)"
status: merged
branch: T0-DOD-VENV-REFUTED
worktree: D:\wt\AIDLC\T0-DOD-VENV-REFUTED
allow_paths:
  - tests/scenarios/dod-virtualenv.test.ts
  - specs/tasks/T0-DOD-VENV-REFUTED.md
dod_command: npm run typecheck && node --test tests/scenarios/dod-virtualenv.test.ts tests/surface/bench.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The test `no virtualenv in either root: no env on the call and no virtualenv on the record [R3] [R4]` shall assert that its recorded success is stored as a failed attempt with cause `loop DoD exit <the record's exitCode>, expected 0` and no `dodReceipt`.
  - R2. No assertion that stands in tests/scenarios/dod-virtualenv.test.ts at a230896a shall be changed or removed.
acceptance:
  - 1. In that test (:94-106), the run that `c.succeed()` returns gives three assertions after the record assertions: the last attempt has `outcome` `fail`; its `cause` is `loop DoD exit ${rec.exitCode}, expected 0`; the run has no `dodReceipt`. The file passes on main, where T1-DOD-GATE (PR 867) already refutes this success. [R1] [dod arm 2]
  - 2. The Attempt evidence records the guard run: with the refutation at `src/loop/card-runner.ts:1760` set to `undefined` as an uncommitted edit, the no-virtualenv test fails at the `outcome` assertion and the other two tests pass; the edit is then removed by edit and `git status` shows no diff for that file. [R1]
  - 3. Every assertion of the file at a230896a stands unchanged and passes (reviewer-verified against the diff). [R2] [dod arm 2]
depends_on: []
budget: 15
tdd: false
sweep: "Main a230896a. `atBuild` (:33-57) scripts git only and runs the DoD through the real `runSync` (:51); `succeed` (:55) returns the run. The test at :94-106 has no virtualenv, so `aidlc-venv-probe-450` is on no PATH and exits other than 0 (1 on Windows, issue 868); it asserts that (:99) and reads only `loopDod`. The other two tests exit 0 (:68, :85). Refutation: card-runner.ts:1757-1766, cause :1760. No test reads this file by name; whole-tree readers: the check:tree tests that `npm run typecheck` runs, and bench.test.ts, in the DoD. Estimate: 3 assertions and the call at :97 split to keep the run; 5 added, 1 deleted; 6."
non_goals:
  - "an exit-0 answer for the DoD, the other fix issue 868 names: the test asserts that no PATH holds the probe (:99), and an exit 0 would remove that evidence"
  - "a changelog fragment: no behaviour of aidlc changes"
  - "other test files: after T1-DOD-GATE-FIXTURES and T1-DOD-GATE-FIXTURES-SCAFFOLD repaired their fixtures and T1-DOD-GATE changed dod-record.test.ts, the probe of issue 868 left only this success"
hygiene: "tdd false: the assertions pin behaviour main has since PR 867, so no RED exists; item 2 shows they fail without the gate. Lessons (twenty newest, 2026-12-08): remove the probe edit in src by edit, not `git checkout --` (T1-DOD-GATE-FIXTURES-SCAFFOLD); one assertion per clause (T1-SHIP-SCAN). DoD tests on main, without typecheck: 2 s for this file, 48 s for bench.test.ts."
---

# T0-DOD-VENV-REFUTED

From issue 868.

## Deliverable
The no-virtualenv test asserts that its success, whose DoD fails on purpose, is a counted failed attempt.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/dod-virtualenv.test.ts tests/surface/bench.test.ts
```
- Expected exit code: 0
- Assertion: every test passes, with the three new assertions.

## Attempt evidence
| Item | Evidence |
|---|---|
| tdd | `tdd: false`: no RED; main refutes this success since PR 867. |
| Guard run (acceptance 2) | `src/loop/card-runner.ts:1760` set to `const refuted = undefined` uncommitted: no-virtualenv test failed at the `outcome` assertion (expected 'fail', actual 'success'); pass 2, fail 1. Edit removed by edit; `git status` shows no diff for the file. |
| Guards added | 3 assertions (outcome, cause, no `dodReceipt`); loosened form = no refutation, caught by the `outcome` assertion above. |
