---
id: T1-RUNNER-SPLIT-ASSESS
title: "The assessment of a card run, the answer to a dispatch under another session's lease and the lease takeover move unchanged to `src/loop/card-assess.ts`, and `CardRunner.takeover` stays as a delegate"
status: merged
branch: T1-RUNNER-SPLIT-ASSESS
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-ASSESS
plan_ref: plans/card-runner-split-2.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-assess.ts
  - src/loop/card-host.ts
  - tests/surface/card-runner-family.test.ts
  - tests/surface/lease-ttl-once.test.ts
  - docs/ARCHITECTURE.md
  - docs/REQUIREMENTS-TRACEABILITY.md
  - changelog.d/T1-RUNNER-SPLIT-ASSESS.md
  - specs/tasks/T1-RUNNER-SPLIT-ASSESS.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-assess.ts:reusableReceipt,selectionFacts,assess,ciWaitStop,takeover,foreignDispatch --move-top src/loop/card-assess.ts:ForeignLeaseError,pathKind,SelectionFacts --new AssessDeps --changed CardHost && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/foreign-dispatch.test.ts tests/scenarios/takeover-foreign-line.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/ci-wait-resume.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-assess.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules of a move of `specs/card-runner-split-2.md`.
  - R2. The class `CardRunner` shall declare no method of section Manifest but `takeover`, kept as a delegate of rule F3.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. The host shall gain the 2 entries of section Host in the form of rule F6, and no other entry.
  - R5. The declarations `ForeignLeaseError`, `pathKind`, `SelectionFacts` shall move as section Manifest states.
  - R6. The tests of section Tests shall pass on the candidate with no line of them changed.
  - R7. `tests/surface/lease-ttl-once.test.ts` shall count the two comparisons of a lease owner with the current session under `src/loop/card-assess.ts`, with every other count unchanged.
  - R8. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-assess.ts` holds after this card.
  - R9. Each row of section Docs shall name the moved code where it is after this card.
  - R10. `changelog.d/T1-RUNNER-SPLIT-ASSESS.md` shall state in one line that the six functions of the assessment of a card run, of the answer to a dispatch under another session's lease and of the lease takeover moved unchanged to `src/loop/card-assess.ts`.
  - R11. The pull request shall state the `startFsCalls` and `modules` counts that `npm run bench -- --json` reports for each journey on the base and on the candidate, after `npm run build`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-assess.ts` in `FAMILY`, the functions of section Manifest in `MOVED`, `takeover` in `DELEGATES`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 6 moved methods and the 3 moved declarations, with `takeover` as a delegate. [R3] [R5] [dod arm 2]
  - 3. The 7 test files of section Tests pass, with no line of them changed. [R6] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 5. `tests/surface/lease-ttl-once.test.ts` passes in `npm run typecheck` with the count of R7, and no other line of the test changes (reviewer-verified against the diff). [R7] [dod arm 1]
  - 6. `tests/surface/module-map.test.ts` passes, and the doc text states R8 and R9 (reviewer-verified against the diff). [R8] [R9] [dod arm 1]
  - 7. `tests/surface/changelog-fragments.test.ts` passes, and the changelog fragment states R10 (reviewer-verified against the diff). [R10] [dod arm 3]
  - 8. `npm run build && npm run bench -- --check` exits 0, and the pull request states the counts of R11. [R11] [dod arm 4]
depends_on: [T1-RUNNER-SPLIT-FINDINGS]
budget: 850
size_exception: "approved by the owner (asun28) in the session of 2026-12-11: the answer 'Approve all four' to the question on the budgets of the four move cards of plans/card-runner-split-2.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 400 and deleted 367 lines under src/. The budget 850 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10. A split of this card would put a public method and its private helpers in two cards, with a half-moved group on main between them."
tdd: true
sweep: "Main cb84c5e4, `src/loop/card-runner.ts` (1480 lines). The 6 methods of section Manifest hold 310 lines, and the 3 declarations 37. Methods of the class on this card's candidate that call a moved one: dispatch, next, prepare. Doc lines that name the moved code: section Docs. `aidlc cards impact T1-RUNNER-SPLIT-ASSESS` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts` and the one key of `tests/surface/lease-ttl-once.test.ts`"
hygiene: "Lessons checked 2026-12-11; the lessons of 2026-12-10 on move cards apply. Cut each method by script from its JSDoc to its closing brace; do not retype it. Compare the new file with the planner's trial file. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Write the PR summary before the first R3. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-ASSESS`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map); docs/REQUIREMENTS-TRACEABILITY.md (section Docs); .claude/skills/verify-card-run-writes/SKILL.md (the sync commit, at CLOSE)"
---

# T1-RUNNER-SPLIT-ASSESS

Plan `plans/card-runner-split-2.md`, move card 2 of 4 (N2). Spec `specs/card-runner-split-2.md`, section Rules of a move.

## Deliverable
The six functions of the assessment of a card run, of the answer to a dispatch under another session's lease and of the lease takeover move out of the class `CardRunner` into `src/loop/card-assess.ts` as functions, with no token changed but the rewrites of rules F1 to F7, F5a and F12. In the trial `src/loop/card-runner.ts` falls from 1344 to 995 lines.

After this card `src/loop/card-assess.ts` holds the assessment of a card run: the evidence from the persisted facts, the renewal of the owner's lease and the selection of the state, the stop of a CI wait, the answer to a dispatch under another session's live lease and the takeover of an expired lease.

## Manifest
Lines of `src/loop/card-runner.ts` at main cb84c5e4.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `reusableReceipt` | 265-282 | private method | function in `card-assess.ts` |
| `selectionFacts` | 421-433 | private method | function in `card-assess.ts` |
| `assess` | 654-814 | private method | function in `card-assess.ts` |
| `ciWaitStop` | 905-916 | private method | function in `card-assess.ts` |
| `takeover` | 998-1093 | public method | function in `card-assess.ts`; delegate in the class |
| `foreignDispatch` | 1095-1104 | private method | function in `card-assess.ts` |
| `ForeignLeaseError` | 103-118 | class | `card-assess.ts` |
| `pathKind` | 130-141 | function | `card-assess.ts` |
| `SelectionFacts` | 143-151 | interface | `card-assess.ts` |

## Host
Entries this card adds to the host literal and to `CardHost`, after the base entries and in this order: `saveRun` as an arrow that passes its parameters to `this.saveRun`; `deliverState` as an arrow that passes its parameters to `this.deliverState`.

`AssessDeps` is new: rule F8 fixes its keys and its intersections, and rule A6 of the family test checks them.

Delegate: `takeover`. It holds the one statement `return takeover(this.host, <parameter names>);` and is not `async`.

`card-assess.ts` exports `assess`, `takeover` and `foreignDispatch`, which another file of the family calls after this card, and no other function of section Manifest (rule F1).

`assess` keeps its parameter default, which reads `deps.save` in place of `this.save` (rule F2).

`ForeignLeaseError` and `pathKind` gain `export`: `card-runner.ts` uses both after this card (`dispatchWriter`, `next`, `deliverStored`, `loopDod`, `staleRegistration`). `SelectionFacts` stays without `export`.

`foreignDispatch` reads no member of the class, so it takes no `deps` (rule F1). The class calls it from `next` and from `prepare`.

## Aliases
This card adds no alias. `card-assess.ts` keeps the import `reviewExhausted as reviewExhaustedOf` of the base: `assess` binds a local `reviewExhausted`.

## Docs
- The rows MS2 and Q23 of `docs/REQUIREMENTS-TRACEABILITY.md` name `src/loop/card-runner.ts` (`takeover`): each names `src/loop/card-assess.ts` (`takeover`).
- The row R20-R21 of `docs/REQUIREMENTS-TRACEABILITY.md` names `src/loop/card-runner.ts` (`capabilityBlocker`): it names `src/loop/card-assess.ts` (`capabilityBlocker`).
- The row R17-R19 names `src/loop/card-runner.ts` (RED receipt, `tdd` flag): it names `src/loop/card-runner.ts`, `src/loop/card-assess.ts` (RED receipt, `tdd` flag), since `assess` reads the RED receipt and the `tdd` flag for the evidence.

## Test edit
`tests/surface/lease-ttl-once.test.ts` counts the comparisons of a lease owner with the current session in each file. Its two in `src/loop/card-runner.ts` are in `assess` and `takeover`, so the key of that count becomes `src/loop/card-assess.ts` and the count stays 2. The test runs in `npm run typecheck`.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/foreign-dispatch.test.ts`, `tests/scenarios/takeover-foreign-line.test.ts`, `tests/scenarios/two-windows.test.ts`, `tests/scenarios/ci-wait-resume.test.ts`: the scenario tests that execute the functions of this card that the fault-point test does not reach, and those of the commands this card moves. `tests/surface/changelog-fragments.test.ts` checks the changelog fragment. Fresh V8 coverage on main cb84c5e4 shows the test of each row. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `reusableReceipt` | `tests/scenarios/fault-points.test.ts` |
| `selectionFacts` | `tests/scenarios/fault-points.test.ts` |
| `assess` | `tests/scenarios/fault-points.test.ts` |
| `ciWaitStop` | `tests/scenarios/fault-points.test.ts` |
| `takeover` | `tests/scenarios/takeover-foreign-line.test.ts` |
| `foreignDispatch` | `tests/scenarios/foreign-dispatch.test.ts` |
| `ForeignLeaseError` | `tests/scenarios/fault-points.test.ts` |
| `pathKind` | `tests/scenarios/fault-points.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-assess.ts:reusableReceipt,selectionFacts,assess,ciWaitStop,takeover,foreignDispatch --move-top src/loop/card-assess.ts:ForeignLeaseError,pathKind,SelectionFacts --new AssessDeps --changed CardHost && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/foreign-dispatch.test.ts tests/scenarios/takeover-foreign-line.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/ci-wait-resume.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every other test passes on both with no line changed, and `tests/surface/lease-ttl-once.test.ts` passes on each side with the key of that side.

## PR summary

### What
This change moves 6 methods of `CardRunner` from `src/loop/card-runner.ts` to the new file `src/loop/card-assess.ts`. It also moves the class `ForeignLeaseError`, the function `pathKind` and the interface `SelectionFacts`. `src/loop/card-runner.ts` falls from 1344 to 995 lines.

### Why / Intent
This is move card N2, the second of 4 in `plans/card-runner-split-2.md`. The owner approved its budget of 850 lines on 2026-12-11. The class file is too large for one read; this move puts the assessment of a card run in its own file.

### How / Behaviour
Read `src/loop/card-assess.ts`, then the `takeover` delegate and the host entries in `src/loop/card-runner.ts`. Each method becomes a top-level function with the same body and comment. Each function that reads a class member takes `deps: AssessDeps` first.
The host gains `saveRun` and `deliverState`, and `CardHost` declares both. `foreignDispatch` reads no class member, so it takes no `deps`.
`ForeignLeaseError` and `pathKind` gain `export`, since the class still uses both. `card-assess.ts` keeps the import alias `reviewExhaustedOf`.

### System impact
CLI/API/state compatibility: Not applicable: `src/loop/card-runner.ts` exports the same names. No command, record or configuration key changes.
Performance and resource lifetime: the new file adds 1 module at start. After `npm run build`, `npm run bench -- --json` reports these counts for each journey, base f9c06f22 then candidate.
- `hook.pre-bash`: startFsCalls 154 to 155, modules 114 to 114.
- `hook.pre-edit`: startFsCalls 154 to 155, modules 114 to 114.
- `hook.prompt`: startFsCalls 154 to 155, modules 115 to 115.
- `hook.stop`: startFsCalls 154 to 155, modules 118 to 118.
- `hook.stop.200-goals`: startFsCalls 154 to 155, modules 118 to 118.
- `cli.start`: startFsCalls 154 to 155, modules 273 to 274.
Each count is within its ceiling plus slack; `npm run bench -- --check` exits 0.
Concurrency and locking: Not applicable: the moved code takes the same card-run lock and lease fence through the host.

### Security
Permissions and trust boundaries: Not applicable: no code path changes.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none added.
Dependency changes: Not applicable: none.

### Tests and review
The test changes are the `FAMILY`, `MOVED` and `DELEGATES` lists of `tests/surface/card-runner-family.test.ts`, and one key of `tests/surface/lease-ttl-once.test.ts`. Acceptance 1 of the family test fails on the base and passes on the candidate. `scripts/move-check.ts` exits 0 and lists the 6 moved methods, the 3 moved declarations and the `takeover` delegate.
Failure cases: Not applicable: no new code path. The 7 test files of the card pass, `tests/scenarios/fault-points.test.ts` included.
Evidence and verification limits: the `dod_command` exits 0 in the worktree on Windows. The full suite runs in CI.

### Risk
Low: a relocation that the move check compares token by token with the base.
Failure and detection: a changed token fails the move check; a lost call or a wrong import fails the typecheck.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T1-RUNNER-SPLIT-ASSESS, goal g-20261213025004-9f4ba4, plan `plans/card-runner-split-2.md`.

### Docs
`docs/ARCHITECTURE.md`, Module map, states what `src/loop/card-assess.ts` holds. The rows MS2, Q23, R17-R19 and R20-R21 of `docs/REQUIREMENTS-TRACEABILITY.md` name `src/loop/card-assess.ts`. `changelog.d/T1-RUNNER-SPLIT-ASSESS.md` records the move.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/card-runner-family.test.ts` on the base f9c06f22 with the candidate's test file (commit c87bcff8), then on the candidate in `npm run typecheck`. | Base: acceptance 1 fails with 1 A1 and 12 A3 problems. Candidate: passes. |
| 2 | The move check of the `dod_command` against origin/main f9c06f22. | Exit 0. `moved:` `CardRunner.assess`, `CardRunner.ciWaitStop`, `CardRunner.foreignDispatch`, `CardRunner.reusableReceipt`, `CardRunner.selectionFacts`, `CardRunner.takeover`, `ForeignLeaseError`, `SelectionFacts`, `pathKind`; `changed: CardHost`; `new: AssessDeps`; `delegates: CardRunner.takeover`. |
| 3 | The 7 test files of section Tests, in the `dod_command`. | All pass; no line of them changed. |
| 4 | RED receipt: raw TAP in `.review/red-T1-RUNNER-SPLIT-ASSESS.tap` of the worktree. | `not ok 1`, exit 1, 196 tests, 195 pass, 1 fail, 13 problems. |
| 5 | `tests/surface/lease-ttl-once.test.ts`, in `npm run typecheck`. | Passes with the key `src/loop/card-assess.ts` and the count 2; no other line changed. |
| 6 | `tests/surface/module-map.test.ts`, in `npm run typecheck`. | Passes. The Module map states what `card-assess.ts` holds; the four rows of section Docs name it. |
| 7 | `tests/surface/changelog-fragments.test.ts`, in the `dod_command`. | Passes. `changelog.d/T1-RUNNER-SPLIT-ASSESS.md` is one line, as R10 states. |
| 8 | `npm run build && npm run bench -- --check`, in the `dod_command`; `npm run bench -- --json` on the base and the candidate. | Exit 0; 6 journeys within their ceilings plus slack. Section PR summary states every count. |
| DoD | The whole `dod_command` in the worktree. | See the loop-run receipt in the attempt record. |
| Size | `git diff --numstat origin/main`, the card file excluded. | 785 lines (410 added, 375 deleted); budget 850. `src/loop/card-runner.ts`: 1344 to 995 lines. |
| Byte check | `git apply` of the planner's trial patch of step N2 (`step-N2.patch`, rehearsal R5); the family test part in the RED commit, the rest after. | Applied with no conflict; the candidate files equal the trial files. The move check reports no changed moved unit against main. |
| Guard sweep | `equivalent:` the card adds no guard. It moves code with no token changed but rules F1 to F7, F5a and F12. | Not applicable. |
| Verify skill | `verify-card-run-writes`: `node --test tests/scenarios/fault-points.test.ts`, in the `dod_command`. | Passes. |
