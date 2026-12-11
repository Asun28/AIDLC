---
id: T1-RUNNER-SPLIT-ASSESS
title: "The assessment of a card run, the answer to a dispatch under another session's lease and the lease takeover move unchanged to `src/loop/card-assess.ts`, and `CardRunner.takeover` stays as a delegate"
status: todo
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
