---
id: T1-DOD-GATE-FIXTURES-SCAFFOLD
title: The scaffold fixture of tests/scenarios/dirty-success.test.ts answers the scaffold DoD call with exit 0, so its successes carry a loop-run DoD that met dod_exit before T1-DOD-GATE reads it
status: merged
branch: T1-DOD-GATE-FIXTURES-SCAFFOLD
worktree: D:\wt\AIDLC\T1-DOD-GATE-FIXTURES-SCAFFOLD
plan_ref: plans/execution-gate.md#7-task-split-dependencies-and-parallel-windows
allow_paths:
  - tests/scenarios/dirty-success.test.ts
  - specs/tasks/T1-DOD-GATE-FIXTURES-SCAFFOLD.md
dod_command: npm run typecheck && node --test tests/scenarios/dirty-success.test.ts
dod_exit: 0
requirements:
  - R1. The scripted runner of `atBuild` in tests/scenarios/dirty-success.test.ts (:75-84) shall answer the scaffold DoD call of the fixture card, `pwsh -NoProfile -Command $ErrorActionPreference='Stop'; $PSNativeCommandUseErrorActionPreference=$true; node --test tests/t0-ds.test.ts`, with exit code 0 and empty output.
  - R2. No assertion that stands in the file at c3cbbb93 shall be changed or removed.
acceptance:
  - 1. tests/scenarios/dirty-success.test.ts, new test "T1-DOD-GATE-FIXTURES-SCAFFOLD acceptance 1 - a clean success of the scaffold fixture carries a loop-run DoD that ran and exited 0". `atBuild('scaffold')`, `attempt(c, SUCCESS)`; the last attempt's `loopDod` has `ran` true, `exitCode` 0, `expectedExit` 0 and `timedOut` false, asserted as in "T1-DOD-GATE-FIXTURES acceptance 1" (:424-431). Fails on main by assertion (exitCode 127). [R1] [dod arm 2]
  - 2. Every other test of the file passes, and `git diff --numstat` against the base shows only added lines in the file (reviewer-verified against the diff). Passes on main and with this card. [R2] [dod arm 2]
  - 3. The Attempt evidence section of this card file records the probe of the hygiene for this file: the count of successes whose `loopDod` ran and did not meet `dod_exit`, before the entry (8 on c3cbbb93, all `scaffold:` variants, exit 127) and after it (0) (reviewer-verified against the diff). [R1]
depends_on: [T1-DOD-GATE-FIXTURES]
budget: 30
tdd: true
sweep: "Main at c3cbbb93. Measured by the T1-DOD-GATE lane on 2026-12-07: with an uncommitted log line after the `loopDod` call (card-runner.ts:1755) and all 93 files of `git grep -l -e 'recordAttempt(' -e \"'attempt'\" -- tests` run one at a time, tests/scenarios/dirty-success.test.ts logged 8 successes whose loop-run DoD exited 127. All 8 are the `scaffold:` variants of the T0-DIRTY-SUCCESS loop (:172). On the scaffold ship path `dodCall` (src/review/mutants.ts:178-183) runs `pwsh` with `-NoProfile`, `-Command` and `SCAFFOLD_DOD_PREFIX` (:169) before the `dod_command`. T1-DOD-GATE-FIXTURES added only the github key `node --test tests/t0-ds.test.ts` (:83), and `scriptedRunner` (src/probes/exec.ts:402-415) matches a key as a prefix of the whole call, so the pwsh call gets exit 127. With the gate of T1-DOD-GATE those 8 successes become failures and the tests fail at :183. The other hits of that probe (tests/scenarios/dod-record.test.ts, 2, which T1-DOD-GATE changes; tests/scenarios/dod-virtualenv.test.ts, 1, which reads only the `loopDod` record) are outside this card."
forbid:
  - a change to src, to docs or to any test file other than tests/scenarios/dirty-success.test.ts
  - changing, weakening, skipping or deleting an assertion that stands in the file; the card adds one scripted entry and the test of acceptance 1
  - a scripted answer for the DoD other than exit code 0 with empty output, or an entry keyed by a shorter prefix than the whole scaffold DoD call of R1
  - a change to the R3 policy, REVIEW.md, the review allowances or the card state precedence in src/core/card-machine.ts
non_goals:
  - the gate itself (T1-DOD-GATE), whose run g-20261207074818-316cae waits for this card
  - tests/scenarios/dod-virtualenv.test.ts, whose one logged success does not fail under the gate
  - a default DoD answer in `scriptedRunner` or in tests/scenarios/_harness.ts; a command with no entry keeps exit 127
hygiene: "Line numbers are from main at c3cbbb93; read them again at PREPARE. Tests first: the first commit adds the test of acceptance 1 and records it failing (exitCode 127); the second adds the entry. Repeat the probe for this file before the first edit and after the entry, as an uncommitted line after the `loopDod` call in src/loop/card-runner.ts restored afterwards, and record both counts. Revert table before the first review: the entry removed (acceptance 1 red); the entry keyed by `pwsh -NoProfile -Command` alone is forbidden, so no row for it."
---

# T1-DOD-GATE-FIXTURES-SCAFFOLD

## Deliverable
One scripted runner entry in the `atBuild` fixture of tests/scenarios/dirty-success.test.ts that answers the scaffold DoD call with exit 0, and one test that a clean scaffold success carries a loop-run DoD that met `dod_exit`.

## Why
T1-DOD-GATE turns a success whose loop-run DoD did not meet `dod_exit` into a failed attempt. T1-DOD-GATE-FIXTURES gave the fixture an entry for the github DoD call only. On the scaffold ship path the loop runs the DoD through `pwsh`, which the fixture answers with exit 127, so the 8 `scaffold:` variants of the T0-DIRTY-SUCCESS loop fail under the gate. The T1-DOD-GATE lane measured this at PREPARE on 2026-12-07 and stopped before RED, since the file is outside its `allow_paths`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/dirty-success.test.ts
```
- Expected exit code: 0
- Assertion: dod arm 1 is `npm run typecheck`, dod arm 2 is the `node --test` command; every test of the file passes, the new test included.

## Attempt evidence
| Check | Result |
|---|---|
| Probe before the entry (base 8ffc137c, same file content as c3cbbb93) | An uncommitted line after the `loopDod` call in src/loop/card-runner.ts logged each success whose loop-run DoD ran and did not meet `dod_exit`. `node --test tests/scenarios/dirty-success.test.ts`: 8 successes, all `shell=pwsh exit=127`, the 8 `scaffold:` variants. |
| RED (f0d2a5d0) | Acceptance 1 fails by assertion: `loopDod` is `[true, 127, 0, false]`, expected `[true, 0, 0, false]`. |
| Probe after the entry | Same probe line, same file: 0 successes miss `dod_exit`. 36 tests, 35 pass, 0 fail, 1 skipped (acceptance 9 of T0-DIRTY-SUCCESS, which skips on Windows before and after). The probe line was removed; src/loop/card-runner.ts has no diff. |
| Revert: entry removed | Acceptance 1 fails with exitCode 127 (the RED run at f0d2a5d0). |
| Guard sweep | The change adds no guard: one scripted entry keyed by the whole scaffold DoD call of R1, and one assertion. |
| Diff | `git diff --numstat` against the base: 12 added, 0 deleted in tests/scenarios/dirty-success.test.ts. |
