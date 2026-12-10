---
id: T1-RUNNER-SPLIT-PRE-RUN
title: "The pre-review gate and run move unchanged to `src/loop/card-pre-review.ts`, and `CardRunner.preReview` stays as a delegate"
status: merged
branch: T1-RUNNER-SPLIT-PRE-RUN
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-PRE-RUN
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-pre-review.ts
  - src/loop/card-host.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - .claude/skills/verify-card-run-writes/SKILL.md
  - .claude/skills/verify-card-run-writes/references/shown-failing.md
  - changelog.d/T1-RUNNER-SPLIT-PRE-RUN.md
  - specs/tasks/T1-RUNNER-SPLIT-PRE-RUN.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-pre-review.ts:preReviewGate,preReview --move-top src/loop/card-host.ts:DispatchWriter --changed CardHost,PreReviewDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/base-sync-committed.test.ts tests/surface/templates.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-pre-review.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules F1 to F11 of `specs/card-runner-split.md`.
  - R2. The class `CardRunner` shall declare no method of section Manifest but `preReview`, kept as a delegate of rule F3.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. The host shall gain the 9 entries of section Host in the forms of rule F6, and no other entry.
  - R5. The declaration `DispatchWriter` shall move as section Manifest states.
  - R6. `src/loop/card-pre-review.ts` shall declare `preReviewerNow`, `preReviewAdmission` without `export`.
  - R7. The tests of section Tests shall pass on the candidate with no line of them changed.
  - R8. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-pre-review.ts` holds after this card.
  - R9. Each doc line of section Docs shall name the moved code where it is after this card.
  - R10. The coverage record of the verify skill shall name `preReview` on a line for `src/loop/card-pre-review.ts`, keep `CardRunner.preReview`, and hold no `CardRunner.` name of a method the class no longer declares.
  - R11. `changelog.d/T1-RUNNER-SPLIT-PRE-RUN.md` shall state in one line that the pre-review (R2) gate and run moved unchanged to `src/loop/card-pre-review.ts`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-pre-review.ts` already in `FAMILY`, the functions of section Manifest in `MOVED`, `preReview` in `DELEGATES`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 2 moved methods and the 1 moved declaration, with `preReview` as a delegate. [R3] [R5] [dod arm 2]
  - 3. The 5 test files of section Tests pass, with no line of them changed. [R7] [dod arm 3]
  - 4. `npm run typecheck` passes: `tests/surface/export-importers.test.ts`, in `check:tree`, fails on an exported function that no file imports. [R6] [dod arm 1]
  - 5. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 6. `tests/surface/module-map.test.ts` passes, and the doc text states R8 and R9 (reviewer-verified against the diff). [R8] [R9] [dod arm 1]
  - 7. The coverage-record test and `T0-VERIFY-SYNC-CMD` of `tests/surface/templates.test.ts` pass, and the record states R10 (reviewer-verified against the diff). [R10] [dod arm 3]
  - 8. The changelog fragment states R11 (reviewer-verified against the diff). [R11]
depends_on: [T1-RUNNER-SPLIT-PRE-SELECT]
budget: 690
size_exception: "approved by the owner (asun28) in the session of 2026-12-10: the reply 'approve' to the planning session's report, which asked for the budgets of the ten move cards of plans/card-runner-split.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 327 and deleted 289 lines under src/. The budget 690 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10."
tdd: true
sweep: "Main c05c15a9, `src/loop/card-runner.ts` (4258 lines). The 2 methods of section Manifest hold 263 lines. Methods of the class on this card's candidate that call a moved one: ship. Doc lines that name the moved code: section Docs. `aidlc cards impact T1-RUNNER-SPLIT-PRE-RUN` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts`"
hygiene: "Lessons checked 2026-12-09. Cut and paste each method; do not retype it. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-PRE-RUN`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map and the lines of section Docs); .claude/skills/verify-card-run-writes/SKILL.md (Coverage; the sync commit, at CLOSE)"
---

# T1-RUNNER-SPLIT-PRE-RUN

Plan `plans/card-runner-split.md`, move card 4 of 10 (M4). Spec `specs/card-runner-split.md`, section Rules of a move.

## Deliverable
The pre-review (R2) gate and run move out of the class `CardRunner` into `src/loop/card-pre-review.ts` as functions, with no token changed but the rewrites of rules F1 to F7. In the trial `src/loop/card-runner.ts` falls from 3841 to 3579 lines.

After this card `src/loop/card-pre-review.ts` holds the pre-review (R2) stage of a card run.

## Manifest
Lines of `src/loop/card-runner.ts` at main c05c15a9.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `preReviewGate` | 2144-2251 | private method | function in `card-pre-review.ts` |
| `preReview` | 3159-3313 | public async method | function in `card-pre-review.ts`; delegate in the class |
| `DispatchWriter` | 227-235 | interface | `card-host.ts` |

## Host
Entries this card adds to the host literal and to `CardHost`, in this order after the base entries: `store: this.store`; `asyncRunner: this.asyncRunner`; `worktreePath` as an arrow that passes its parameters to `this.worktreePath`; `lessonsFile` as an arrow that passes its parameters to `this.lessonsFile`; `buildSkills` as an arrow that passes its parameters to `this.buildSkills`; `save` as an arrow that passes its parameters to `this.save`; `storedReason` as an arrow that passes its parameters to `this.storedReason`; `waitOn` as an arrow that passes its parameters to `this.waitOn`; `deliverOwed` as an arrow that passes its parameters to `this.deliverOwed`.

`PreReviewDeps` grows: rule F8 fixes its keys and its intersections, and rule A6 of the family test checks them.

Delegate: `preReview`. It holds the one statement `return preReview(this.host, <parameter names>);` and is not `async`.

`preReview` passes `deps.asyncRunner` on at base `:3247` (rule F7). `DispatchWriter` moves to `card-host.ts` because the type of `deliverOwed` in `CardHost` names it.

## Aliases
- `reviewPolicy` is imported as `reviewPolicyOf` (rule F5): preReview binds a local `reviewPolicy`; the alias is in `card-pre-review.ts`.

## Exports
`preReviewerNow`, `preReviewAdmission` lose `export`: after this card only functions of `card-pre-review.ts` call them (rule F1). The move check accepts it (check C8), and the export-importers test requires it.

## Docs
- `.claude/skills/verify-card-run-writes/references/shown-failing.md` records a scratch break of `CardRunner.preReview` in `src/loop/card-runner.ts`: it gains one clause that the body of that method is `preReview` in `src/loop/card-pre-review.ts` since this card; the recorded result does not change.
- Coverage record: `preReview` on a line for `src/loop/card-pre-review.ts`, with `CardRunner.preReview` kept on the line of `src/loop/card-runner.ts`.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/r2-billing-hold.test.ts`, `tests/scenarios/base-sync-committed.test.ts`: the scenario tests that execute the most functions of this card, and one for each function the fault-point test does not reach, the moved top-level functions included. The suite executes every function of this card. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `preReviewGate` | `tests/scenarios/fault-points.test.ts` |
| `preReview` | `tests/scenarios/fault-points.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-pre-review.ts:preReviewGate,preReview --move-top src/loop/card-host.ts:DispatchWriter --changed CardHost,PreReviewDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/base-sync-committed.test.ts tests/surface/templates.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every other test passes on both with no line changed.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/card-runner-family.test.ts` on the base 3b8f2956 with the candidate's test file, then on the candidate. | Base: acceptance 1 fails with 3 A3 problems. Candidate: 190 of 190 pass. |
| 2 | The move check of the `dod_command` against origin/main 3b8f2956. | Exit 0. `moved: CardRunner.preReview, CardRunner.preReviewGate, DispatchWriter`; `changed: CardHost, PreReviewDeps`; `new: -`; `delegates: CardRunner.preReview`. |
| 3 | The 5 test files of section Tests, in the `dod_command`. | 151 of 151 pass; no line of them changed. |
| 4 | `npm run typecheck`, which runs `check:tree` with `tests/surface/export-importers.test.ts`. | Passes, 459 of 459. `preReviewerNow` and `preReviewAdmission` have no `export`. |
| 5 | RED receipt: raw TAP below. | `not ok 1`, exit 1. |
| 6 | `tests/surface/module-map.test.ts` in `check:tree`. | Passes. `docs/ARCHITECTURE.md` line 10 states what `card-pre-review.ts` holds and names `DispatchWriter` in `card-host.ts`. |
| 7 | The coverage-record test and `T0-VERIFY-SYNC-CMD` of `tests/surface/templates.test.ts`, in the `dod_command`. | Pass. The record names `preReview` on a line for `src/loop/card-pre-review.ts` and keeps `CardRunner.preReview`. |
| 8 | `changelog.d/T1-RUNNER-SPLIT-PRE-RUN.md`. | One line, as R11 states. |
| DoD | The whole `dod_command` in the worktree. | Exit 0: typecheck and `check:tree` 459 of 459 pass, move check passed, 151 of 151 tests pass. |
| Build and bench | `npm run build && npm run bench -- --check`. | Exit 0; 6 journeys within their ceilings. No file is added, so the counts equal the base: `cli.start` 267 modules, 147 start fs calls. |
| Size | `git diff --numstat origin/main`, the card file excluded. | 626 lines (333 added, 293 deleted); budget 690. `src/loop/card-runner.ts`: 3841 to 3579 lines. |
| Guard sweep | `equivalent:` the card adds no guard. It moves code with no token changed but rules F1 to F8. | Not applicable. |
| Verify skill | `verify-card-run-writes`: `node --test tests/scenarios/fault-points.test.ts`, in the `dod_command`. | Passes. `preReview` moves, so the coverage record gains the line for `src/loop/card-pre-review.ts`. |

RED receipt, the raw TAP of acceptance item 1 on the base 3b8f2956 with the candidate's `tests/surface/card-runner-family.test.ts`
(`node --test --test-reporter=tap --test-name-pattern "^acceptance 1:" tests/surface/card-runner-family.test.ts`):

```text
TAP version 13
# Subtest: acceptance 1: the card runner family holds its rules [R1] [R2]
not ok 1 - acceptance 1: the card runner family holds its rules [R1] [R2]
  ---
  duration_ms: 281.1815
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-PRE-RUN\\tests\\surface\\card-runner-family.test.ts:24:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   'A3 src/loop/card-pre-review.ts: preReviewGate is not a top-level function of the file',
    +   'A3 src/loop/card-runner.ts: the class still declares preReviewGate, which DELEGATES does not name',
    +   'A3 src/loop/card-pre-review.ts: preReview is not a top-level function of the file'
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'A3 src/loop/card-pre-review.ts: preReviewGate is not a top-level function of the file'
    1: 'A3 src/loop/card-runner.ts: the class still declares preReviewGate, which DELEGATES does not name'
    2: 'A3 src/loop/card-pre-review.ts: preReview is not a top-level function of the file'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-PRE-RUN/tests/surface/card-runner-family.test.ts:31:10)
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
# duration_ms 759.0611
```

## PR summary

### What
This change moves 2 methods of `CardRunner` from `src/loop/card-runner.ts` to `src/loop/card-pre-review.ts`. They are `preReviewGate` and `preReview`. The interface `DispatchWriter` moves to `src/loop/card-host.ts`. `src/loop/card-runner.ts` falls from 3841 to 3579 lines.

### Why / Intent
This is move card M4 of 10 in `plans/card-runner-split.md`. The split brings `src/loop/card-runner.ts` to 2000 lines or fewer. M4 completes the pre-review (R2) file that M3 started.

### How / Behaviour
Read `src/loop/card-pre-review.ts`, then `CardHost` and the host literal in the constructor. Each method becomes a top-level function with the same body and comment, and takes `deps: PreReviewDeps` first. The class keeps `preReview` as a delegate, and `ship` calls `preReviewGate(this.host, ...)`.
The host gains 9 entries: `store`, `asyncRunner` and 7 methods as forwarding arrows. `preReviewerNow` and `preReviewAdmission` lose `export`, since only their own file calls them now.

### System impact
CLI/API/state compatibility: Not applicable: `src/loop/card-runner.ts` exports the same names, and `CardRunner.preReview` keeps its signature. No command, record or configuration key changes.
Performance and resource lifetime: Not applicable: no module is added. The bench counts after `npm run build` equal the base, for example `cli.start` 267 modules.
Concurrency and locking: Not applicable: the moved code takes the same locks in the same order through the host.

### Security
Permissions and trust boundaries: Not applicable: no code path changes.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none added.
Dependency changes: Not applicable: none.

### Tests and review
The test change is the `MOVED` and `DELEGATES` lists of `tests/surface/card-runner-family.test.ts`. Acceptance 1 of that test fails on the base and passes on the candidate. `scripts/move-check.ts` exits 0 and lists the 2 moved methods, the moved interface and the delegate.
Failure cases: Not applicable: no new code path. The 5 test files of the card pass with no line changed, `tests/scenarios/fault-points.test.ts` included.
Evidence and verification limits: the `dod_command` exits 0 in the worktree. The full suite runs in CI.

### Risk
Low: a relocation that the move check compares token by token with the base.
Failure and detection: a changed token fails the move check; a lost call or a wrong import fails the typecheck.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T1-RUNNER-SPLIT-PRE-RUN, goal g-20261210180159-f9000a, plan `plans/card-runner-split.md`.

### Docs
`docs/ARCHITECTURE.md`, Module map, states what `src/loop/card-pre-review.ts` and `src/loop/card-host.ts` hold. The verify skill `verify-card-run-writes` names `preReview` in its coverage record, and its shown-failing record says where the body of `CardRunner.preReview` is. `changelog.d/T1-RUNNER-SPLIT-PRE-RUN.md` records the move.
