---
id: T1-RUNNER-SPLIT-PRE-SELECT
title: "The pre-review reviewer selection and admission move unchanged to `src/loop/card-pre-review.ts`"
status: merged
branch: T1-RUNNER-SPLIT-PRE-SELECT
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-PRE-SELECT
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-pre-review.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T1-RUNNER-SPLIT-PRE-SELECT.md
  - specs/tasks/T1-RUNNER-SPLIT-PRE-SELECT.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-pre-review.ts:preReviewerNow,preReviewAdmission --new PreReviewDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/base-sync-committed.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-pre-review.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules F1 to F11 of `specs/card-runner-split.md`.
  - R2. The class `CardRunner` shall declare none of the methods of section Manifest.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. The candidate shall add no entry to the host.
  - R5. The tests of section Tests shall pass on the candidate with no line of them changed.
  - R6. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-pre-review.ts` holds after this card.
  - R7. `changelog.d/T1-RUNNER-SPLIT-PRE-SELECT.md` shall state in one line that the pre-review (R2) reviewer selection and admission moved unchanged to `src/loop/card-pre-review.ts`.
  - R8. The pull request shall state the `startFsCalls` and `modules` counts that `npm run bench -- --json` reports for each journey on the base and on the candidate, after `npm run build`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-pre-review.ts` in `FAMILY`, the functions of section Manifest in `MOVED`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 2 moved methods. [R3] [dod arm 2]
  - 3. The 4 test files of section Tests pass, with no line of them changed. [R5] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 5. `tests/surface/module-map.test.ts` passes, and the doc text states R6 (reviewer-verified against the diff). [R6] [dod arm 1]
  - 6. The changelog fragment states R7 (reviewer-verified against the diff). [R7]
  - 7. `npm run build && npm run bench -- --check` exits 0, and the pull request states the counts of R8. [R8] [dod arm 4]
depends_on: [T1-RUNNER-SPLIT-COMMON-HOST]
budget: 180
size_exception: "approved by the owner (asun28) in the session of 2026-12-10: the reply 'approve' to the planning session's report, which asked for the budgets of the ten move cards of plans/card-runner-split.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 69 and deleted 57 lines under src/. The budget 180 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10."
tdd: true
sweep: "Main c05c15a9, `src/loop/card-runner.ts` (4258 lines). The 2 methods of section Manifest hold 50 lines. Methods of the class on this card's candidate that call a moved one: preReview, preReviewGate. `git grep -n -E \"CardRunner\\.(preReviewerNow|preReviewAdmission)\" -- docs .claude templates README.md CLAUDE.md REVIEW.md` gives no line. `aidlc cards impact T1-RUNNER-SPLIT-PRE-SELECT` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts`"
hygiene: "Lessons checked 2026-12-09. Cut and paste each method; do not retype it. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-PRE-SELECT`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map); .claude/skills/verify-card-run-writes/SKILL.md (the sync commit, at CLOSE)"
---

# T1-RUNNER-SPLIT-PRE-SELECT

Plan `plans/card-runner-split.md`, move card 3 of 10 (M3). Spec `specs/card-runner-split.md`, section Rules of a move.

## Deliverable
The pre-review (R2) reviewer selection and admission move out of the class `CardRunner` into `src/loop/card-pre-review.ts` as functions, with no token changed but the rewrites of rules F1 to F7. In the trial `src/loop/card-runner.ts` falls from 3892 to 3841 lines.

After this card `src/loop/card-pre-review.ts` holds the pre-review (R2) stage of a card run.

## Manifest
Lines of `src/loop/card-runner.ts` at main c05c15a9.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `preReviewerNow` | 3097-3120 | private method | function in `card-pre-review.ts` |
| `preReviewAdmission` | 3132-3157 | private method | function in `card-pre-review.ts` |

## Host
This card adds no host entry: every member its functions read is in the host on the base.

`PreReviewDeps` is new: rule F8 fixes its keys and its intersections, and rule A6 of the family test checks them.

## Aliases
- `inFlight` is imported as `inFlightOf` (rule F5): preReviewAdmission binds a local `inFlight`; the alias is in `card-pre-review.ts`.

## Docs
The Module map sentence only.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/r2-billing-hold.test.ts`, `tests/scenarios/base-sync-committed.test.ts`: the scenario tests that execute the most functions of this card, and one for each function the fault-point test does not reach, the moved top-level functions included. The suite executes every function of this card. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `preReviewerNow` | `tests/scenarios/fault-points.test.ts` |
| `preReviewAdmission` | `tests/scenarios/fault-points.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-pre-review.ts:preReviewerNow,preReviewAdmission --new PreReviewDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/base-sync-committed.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every other test passes on both with no line changed.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/card-runner-family.test.ts` on the base ef1634a3 with the candidate's test file, then on the candidate. | Base: acceptance 1 fails with 1 A1 and 4 A3 problems. Candidate: 190 of 190 pass. |
| 2 | The move check of the `dod_command` against origin/main ef1634a3. | Exit 0. `moved: CardRunner.preReviewAdmission, CardRunner.preReviewerNow`; `changed: -`; `new: PreReviewDeps`; `delegates: -`. |
| 3 | The 4 test files of section Tests, in the `dod_command`. | 52 of 52 pass; no line of them changed. |
| 4 | RED receipt: raw TAP below. | `not ok 1`, exit 1. |
| 5 | `tests/surface/module-map.test.ts` in `npm run check:tree`. | Passes. `docs/ARCHITECTURE.md` line 10 states what `card-pre-review.ts` holds. |
| 6 | `changelog.d/T1-RUNNER-SPLIT-PRE-SELECT.md`. | One line, as R7 states. |
| 7 | `npm run build && npm run bench -- --check`, and `npm run bench -- --json` on the base and the candidate. | Exit 0; 6 journeys within their ceilings. Counts in `## PR summary`. |
| DoD | The whole `dod_command` in the worktree. | Exit 0: typecheck and `check:tree` 459 of 459 pass, move check passed, 52 of 52 tests pass, build, bench within ceilings. |
| Size | `git diff --numstat origin/main`, the card file excluded. | 131 lines (72 added, 59 deleted); budget 180. `src/loop/card-runner.ts`: 3892 to 3841 lines. |
| Guard sweep | `equivalent:` the card adds no guard. It moves code with no token changed but rules F1, F2, F4, F5 and F8. | Not applicable. |
| Verify skill | `verify-card-run-writes`: `node --test tests/scenarios/fault-points.test.ts`, in the `dod_command`. | Passes. No covered function moves, so the coverage record does not change. |

RED receipt, the raw TAP of acceptance item 1 on the base ef1634a3 with the candidate's `tests/surface/card-runner-family.test.ts`
(`node --test --test-reporter=tap --test-name-pattern "^acceptance 1:" tests/surface/card-runner-family.test.ts`):

```text
TAP version 13
# Subtest: acceptance 1: the card runner family holds its rules [R1] [R2]
not ok 1 - acceptance 1: the card runner family holds its rules [R1] [R2]
  ---
  duration_ms: 320.8953
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-PRE-SELECT\\tests\\surface\\card-runner-family.test.ts:24:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   'A1 src/loop/card-pre-review.ts: named by FAMILY, but no such file',
    +   'A3 src/loop/card-pre-review.ts: preReviewerNow is not a top-level function of the file',
    +   'A3 src/loop/card-runner.ts: the class still declares preReviewerNow, which DELEGATES does not name',
    +   'A3 src/loop/card-pre-review.ts: preReviewAdmission is not a top-level function of the file',
    +   'A3 src/loop/card-runner.ts: the class still declares preReviewAdmission, which DELEGATES does not name'
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'A1 src/loop/card-pre-review.ts: named by FAMILY, but no such file'
    1: 'A3 src/loop/card-pre-review.ts: preReviewerNow is not a top-level function of the file'
    2: 'A3 src/loop/card-runner.ts: the class still declares preReviewerNow, which DELEGATES does not name'
    3: 'A3 src/loop/card-pre-review.ts: preReviewAdmission is not a top-level function of the file'
    4: 'A3 src/loop/card-runner.ts: the class still declares preReviewAdmission, which DELEGATES does not name'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-PRE-SELECT/tests/surface/card-runner-family.test.ts:31:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..1
# tests 1
# suites 0
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 877.9128
```

## PR summary

### What
This change moves 2 private methods of `CardRunner` from `src/loop/card-runner.ts` to the new file `src/loop/card-pre-review.ts`. They are `preReviewerNow` and `preReviewAdmission`. Each becomes a top-level function with the same name, body and comment, and takes `deps: PreReviewDeps` first. `src/loop/card-runner.ts` falls from 3892 to 3841 lines.

### Why / Intent
This is move card M3 of 10 in `plans/card-runner-split.md`. The split brings `src/loop/card-runner.ts` to 2000 lines or fewer. M3 starts the pre-review (R2) file; M4 moves the gate and the run to it.

### How / Behaviour
Read `src/loop/card-pre-review.ts`, then the 4 call sites in `CardRunner`. The only token changes are those of rules F1, F2, F4, F5 and F8 of `specs/card-runner-split.md`: `this.config` becomes `deps.config`, and `this.m(` becomes `m(deps, ` or `m(this.host, `. `inFlight` is imported as `inFlightOf`, since `preReviewAdmission` binds a local `inFlight`. `PreReviewDeps` is `Pick<CardHost, 'config'>`. No behaviour changes.

### System impact
CLI/API/state compatibility: Not applicable: `src/loop/card-runner.ts` exports the same names. No command, record or configuration key changes.
Performance and resource lifetime: the CLI loads one more module at start. Bench counts after `npm run build`, from `npm run bench -- --json`, base ef1634a3 and candidate:

| Journey | startFsCalls base | startFsCalls candidate | modules base | modules candidate |
|---|---|---|---|---|
| hook.pre-bash | 146 | 147 | 114 | 114 |
| hook.pre-edit | 146 | 147 | 114 | 114 |
| hook.prompt | 146 | 147 | 115 | 115 |
| hook.stop | 146 | 147 | 118 | 118 |
| hook.stop.200-goals | 146 | 147 | 118 | 118 |
| cli.start | 146 | 147 | 266 | 267 |

Concurrency and locking: Not applicable: the functions read the same configuration, so no write, lock or order changes.

### Security
Permissions and trust boundaries: Not applicable: no code path changes.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none added.
Dependency changes: Not applicable: none.

### Tests and review
The test change is the `FAMILY` and `MOVED` lists of `tests/surface/card-runner-family.test.ts`. Acceptance 1 of that test fails on the base and passes on the candidate. `scripts/move-check.ts` exits 0 and lists the 2 moved methods.
Failure cases: Not applicable: no new code path. The 4 test files of the card pass with no line changed, `tests/scenarios/fault-points.test.ts` included.
Evidence and verification limits: the `dod_command` exits 0 in the worktree. The full suite runs in CI.

### Risk
Low: a relocation that the move check compares token by token with the base.
Failure and detection: a changed token fails the move check; a lost call or a wrong import fails the typecheck.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T1-RUNNER-SPLIT-PRE-SELECT, goal g-20261210102721-62fc4a, plan `plans/card-runner-split.md`.

### Docs
`docs/ARCHITECTURE.md`, Module map, states what `src/loop/card-pre-review.ts` holds. `changelog.d/T1-RUNNER-SPLIT-PRE-SELECT.md` records the move.
