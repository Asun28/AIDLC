---
id: T0-SHIP-CI-WAIT-EXTEND
title: "T0-SHIP-CI-WAIT-EXTEND: the deadline stop of a ship CI WAIT names `aidlc goal extend` and the PR it resumes, and a test pins that recovery"
status: merged
branch: T0-SHIP-CI-WAIT-EXTEND
allow_paths:
  - src/core/card-machine.ts
  - tests/core/card-machine.test.ts
  - tests/scenarios/ci-wait-extend.test.ts
  - changelog.d/T0-SHIP-CI-WAIT-EXTEND.md
  - specs/tasks/T0-SHIP-CI-WAIT-EXTEND.md
dod_command: npm run typecheck && node --test tests/scenarios/ci-wait-extend.test.ts tests/core/card-machine.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/deadline.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `card next` runs on a run with a CI WAIT bound to its candidate after the card deadline, the run shall end in STOP with reason `time`, keep `ciWait`, and make no `ship` or `resumeCi` call.
  - R2. After `aidlc goal extend` on that run, the run shall be in BUILD with no stop, the new deadline and the same `ciWait`.
  - R3. The next `card next` shall make exactly one `resumeCi` call on the PR of `ciWait` with `mergeBy` equal to the new deadline, no `ship` call, and reach CLOSE with no `ciWait` when the resume merges.
  - R4. When `selectCardState` selects the deadline stop and the evidence holds `ciWait` PR `<n>`, the stop's next action shall name PR `<n>`, `aidlc goal extend` and `aidlc card next`, and keep the words `an extension must be explicit and recorded`.
  - R5. When the evidence holds no `ciWait`, the next action of the deadline stop shall stay `hand off with the existing branch/PR and evidence; an extension must be explicit and recorded`.
  - R6. When the evidence without `ciWait` selects the deadline stop, `selectCardState` with `ciWait` shall return the same decision except the stop's next action; this narrows R3 of T0-SHIP-CI-WAIT for that row only.
  - R7. `changelog.d/T0-SHIP-CI-WAIT-EXTEND.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/ci-wait-extend.test.ts`, unit row. `selectCardState` past the deadline with `candidateReady` and `ciWait: 42` returns the R4 text for PR 42. Without `ciWait` it returns the R5 text. On main the first value is the R5 text. [R4] [R5] [dod arm 2]
  - 2. `tests/scenarios/ci-wait-extend.test.ts`, scenario. A run with a CI WAIT on PR 42 passes its card deadline. `card next` returns `stop`, and the stored stop is `time` with the R4 text, `ciWait` kept and no ship-path call. `goal extend` then gives BUILD, no stop, the new deadline and the same `ciWait`. The next `card next`, with the resume scripted `merged`, returns `close` after one `resumeCi` call on PR 42 bounded by the new deadline, and `ciWait` is gone. On main only the R4 text differs. [R1] [R2] [R3] [R4] [dod arm 2]
  - 3. `tests/core/card-machine.test.ts`. The `deadline reached` row leaves the loop at :128-134 for its own test. It asserts the state `STOP` and deep-equals the decision with `ciWait: 42` to the one without, after both stops' `nextAction` are removed, and asserts the two next actions differ. No other row of that loop changes. [R6] [dod arm 2]
  - 4. Every other test of the DoD files passes with no line changed; `tests/core/card-machine.test.ts:87` still matches `extension must be explicit`. [R5] [dod arm 2]
  - 5. Reviewer-verified against the diff: the fragment states the deliverable in one line. [R7]
depends_on: []
budget: 70
tdd: true
diagnosis:
  root_cause: "Issue 934 reads OPERATIONS.md:872 (`no command recovers a stopped CI WAIT yet`) as covering the deadline stop. That sentence lists only the `ci` and `capability` stops. The deadline stop already has a recovery: `goal extend` re-admits a run stopped for time after the deadline too (src/loop/controller.ts:1169-1199, src/core/deadlines.ts:74 only refuses an earlier deadline). The run keeps `ciWait` and `candidate`, so the next `card next` selects the CI WAIT again (src/core/card-machine.ts:135) and resumes through `resumeCi`. No test pins that path, and the stop text (card-machine.ts:112) names neither `goal extend` nor the PR."
  same_class: "The `ci` stops of a CI WAIT (card-runner.ts:1354 `ciWaitStop`) are lifted by `card continue`, and the `capability` stop by configuration; both are out of scope. The goal-level time stop (controller.ts:311) already names `aidlc goal extend`."
sweep: "Reviewed at main ff4bb70f. Tests that read the deadline stop text: tests/core/card-machine.test.ts:123 with :128-134 (deep-equal of the whole decision with and without `ciWait`, card T0-SHIP-CI-WAIT R3; R6 narrows it for the deadline row, found by Codex round 1), tests/core/card-machine.test.ts:87 (regex `extension must be explicit`, kept by R4 and R5) and tests/scenarios/directive-base.test.ts:51 (the goal-level stop of controller.ts:311, unchanged). The card-machine.test.ts:141 row `STOP (deadline)` with `ciWait: 42` asserts the state and no `ciWait` on the decision only. No fault-point stage seeds a CI WAIT past the deadline. Probe on main (scratch, not committed): STOP/time with `ciWait` kept, `goal extend` gave BUILD with the new deadline, the next `card next` made one `resumeCi` on PR 42 with `mergeBy` the new deadline and returned `close`."
non_goals:
  - "a new recovery command or a `card continue` path for a time stop: `goal extend` is the recorded authority a time stop asks for, and it already resumes the CI WAIT"
  - "recovery of a CI WAIT stopped for `ci` or `capability`: OPERATIONS.md:872 keeps its sentence for those stops"
  - "docs/OPERATIONS.md and docs/ARCHITECTURE.md: OPERATIONS.md:395 already states that `goal extend` re-admits every card stopped for time, and the stop text now names the path at the point of use"
  - "the goal-level time stop text (controller.ts:311): it already names `aidlc goal extend`"
hygiene: "From issue 934. Estimate (added plus deleted), counted on the draft test in _local/T0-SHIP-CI-WAIT-EXTEND-consensus: card-machine.ts 4 (one makeStop argument becomes a conditional), card-machine.test.ts 8 (one row moved to its own test), the new test 51, changelog 1, margin 6; total 70. The guard is `ev.ciWait !== undefined`, as at card-machine.ts:135; a PR number is at least 1, so no falsy row is needed. card-machine.ts is not in the verify-card-run-writes record, and the change adds no write. Lessons checked (docs/LESSONS.md, ten newest on 2026-12-09): T0-FOLLOWUP-SECRET-CHECK, every added and deleted line counts; T0-BIND-VERDICT-SHA-OPTIONAL, considered for the guard above."
---

# T0-SHIP-CI-WAIT-EXTEND

## Deliverable
A ship CI WAIT stopped by the card deadline tells the owner that `aidlc goal extend` re-admits it and that `aidlc card next` then resumes the checks of its PR; a test pins that recovery.

From issue 934.

## Context
Issue 934 asks whether a CI WAIT stopped by the merge deadline needs its own recovery command. It does not. The merge bound of a resume is the card deadline. `goal extend` re-admits a run stopped for time, also after the deadline. The run keeps its CI wait, and the next `card next` resumes on the same PR with no push. The gap is that no test pins this path and the stop text does not name it.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ci-wait-extend.test.ts tests/core/card-machine.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/deadline.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass. On ff4bb70f with the draft test added and production code unchanged, both tests fail on the next action only, exit 1 (_local/T0-SHIP-CI-WAIT-EXTEND-consensus/red-main.txt). BUILD still records its own RED receipt.

## Budget
| Part | Lines |
|---|---|
| `src/core/card-machine.ts` | 4 |
| `tests/core/card-machine.test.ts` | 8 |
| `tests/scenarios/ci-wait-extend.test.ts` | 51 |
| Changelog fragment | 1 |
| Margin | 6 |

## PR summary

### What
The deadline stop of a ship CI WAIT now names its PR, `aidlc goal extend` and `aidlc card next`. A scenario test pins the recovery from that stop to CLOSE.

### Why / Intent
Issue 934 asked for a recovery command for a CI WAIT stopped by the card deadline. `goal extend` already re-admits that run, and the next `card next` resumes the checks. No new command was added; the stop text now names the existing path.

### How / Behaviour
`selectCardState` builds the next action of the deadline stop from `ev.ciWait` when the evidence holds one. Every other deadline stop keeps its text. The CI wait changes no other field of the decision.
Read `src/core/card-machine.ts`, then `tests/scenarios/ci-wait-extend.test.ts`.

### System impact
Only the `nextAction` text of one stop changes, and only when a CI wait is recorded.
CLI/API/state compatibility: No command, option, exit code or schema changes. A stored stop keeps its old text until the run stops again.
Performance and resource lifetime: Not applicable: the change builds one string and starts no process.
Concurrency and locking: Not applicable: the selector is a pure function and takes no lock.

### Security
Permissions and trust boundaries: Not applicable: no new path, permission or command.
Untrusted input: The PR number comes from the stored run, which zod parses as a positive integer.
Secrets and personal data: Not applicable: the text holds only a PR number.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/ci-wait-extend.test.ts` checks both stop texts and drives STOP/time, `goal extend` and the resumed merge to CLOSE. `tests/core/card-machine.test.ts` moves the deadline row out of the shared loop and compares every field except the next action.
Failure cases: The tests cover a deadline stop with and without a CI wait, and a resume after the extension.
Evidence and verification limits: The DoD exits 0 on Windows 11, Node 22. CI runs the full suite and the build.

### Risk
Low: one conditional string in a stop message.
Failure and detection: A wrong text shows in the stop of `aidlc card next`; the card tests compare it whole.
Rollback and state recovery: Revert the commit. Stored stops need no repair.

### Ownership
Card T0-SHIP-CI-WAIT-EXTEND, goal g-20261208215129-6da116, issue 934.

### Docs
Not applicable: OPERATIONS.md already states that `goal extend` re-admits every card stopped for time.

## Attempt evidence

Attempt 1, 2026-12-08 UTC, Windows 11, Node 22, base origin/main 4b6fba82. Effort: medium. RED commit 79c9cc3c: 3 tests fail on the next action only, 32 pass, exit 1.

| Item | Proof | Result |
|---|---|---|
| 1 | `ci-wait-extend.test.ts`, first test; RED on the base | pass |
| 2 | `ci-wait-extend.test.ts`, scenario test; RED on the base on the R4 text only | pass |
| 3 | `card-machine.test.ts`, `acceptance 3: the deadline reached decision ... (T0-SHIP-CI-WAIT-EXTEND R6)`; RED on the base on `notEqual` | pass |
| 4 | DoD run: 87 tests pass; no other test line changed; `card-machine.test.ts` Q8 still matches `extension must be explicit` | pass |
| 5 | `changelog.d/T0-SHIP-CI-WAIT-EXTEND.md`, one line; `changelog-fragments.test.ts` passes | reviewer |

Guard sweep, guard `ev.ciWait !== undefined` in the deadline stop:
- loosened to `true`: the first test of `ci-wait-extend.test.ts` fails (R5 text).
- tightened to `false`: both `ci-wait-extend.test.ts` tests and the R6 row fail.
- `equivalent:` truthiness `ev.ciWait`: the run schema holds `ciWait.pr` as a positive integer, so no input is 0.

Budget (added plus deleted outside the card file, `git diff --numstat origin/main`): card-machine.ts 4, card-machine.test.ts 9, ci-wait-extend.test.ts 51, changelog 1: 65 of 70.
