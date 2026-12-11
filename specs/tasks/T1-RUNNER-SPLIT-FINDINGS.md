---
id: T1-RUNNER-SPLIT-FINDINGS
title: "The dispute, ruling, continuation and amendment commands of `CardRunner` move unchanged to `src/loop/card-findings.ts`, and six public methods stay as delegates"
status: todo
branch: T1-RUNNER-SPLIT-FINDINGS
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-FINDINGS
plan_ref: plans/card-runner-split-2.md#order-of-work
allow_paths:
  - src/loop/card-runner.ts
  - src/loop/card-findings.ts
  - tests/surface/card-runner-family.test.ts
  - docs/ARCHITECTURE.md
  - .claude/skills/verify-card-run-writes/SKILL.md
  - changelog.d/T1-RUNNER-SPLIT-FINDINGS.md
  - specs/tasks/T1-RUNNER-SPLIT-FINDINGS.md
dod_command: npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-findings.ts:guardFindingsMutation,disputeFinding,acceptFinding,ruleFinding,continueStop,amendCard,amendmentRefusal,changeFinding,findRun --new FindingsDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/dispute-kind.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/review-rule.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/card-amend.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/loop/card-findings.ts` shall declare each function of section Manifest, formed from the base method of its name by the rules of a move of `specs/card-runner-split-2.md`.
  - R2. The class `CardRunner` shall declare no method of section Manifest but `disputeFinding`, `acceptFinding`, `ruleFinding`, `continueStop`, `amendCard`, `findRun`, kept as delegates of rule F3.
  - R3. The move check shall exit 0 on the candidate against its base with the manifest of this card's `dod_command`.
  - R4. The candidate shall add no entry to the host.
  - R5. The tests of section Tests shall pass on the candidate with no line of them changed.
  - R6. `docs/ARCHITECTURE.md`, Module map, shall state what `src/loop/card-findings.ts` holds after this card.
  - R7. `changelog.d/T1-RUNNER-SPLIT-FINDINGS.md` shall state in one line that the nine functions of the dispute, ruling, continuation and amendment commands moved unchanged to `src/loop/card-findings.ts`.
  - R8. The pull request shall state the `startFsCalls` and `modules` counts that `npm run bench -- --json` reports for each journey on the base and on the candidate, after `npm run build`.
  - R9. The coverage record of the verify skill shall name `disputeFinding`, `acceptFinding` on a line for `src/loop/card-findings.ts` and keep `CardRunner.disputeFinding`, `CardRunner.acceptFinding`.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, acceptance 1, with `src/loop/card-findings.ts` in `FAMILY`, the functions of section Manifest in `MOVED`, `disputeFinding`, `acceptFinding`, `ruleFinding`, `continueStop`, `amendCard`, `findRun` in `DELEGATES`: fails on the base and passes on the candidate. RED on the base. [R1] [R2] [R4] [dod arm 1]
  - 2. The move check of the `dod_command` exits 0 and prints the 9 moved methods, with `disputeFinding`, `acceptFinding`, `ruleFinding`, `continueStop`, `amendCard`, `findRun` as delegates. [R3] [dod arm 2]
  - 3. The 9 test files of section Tests pass, with no line of them changed. [R5] [dod arm 3]
  - 4. RED receipt: the complete raw TAP of item 1 on the base with the candidate's `tests/surface/card-runner-family.test.ts`. [R1]
  - 5. `tests/surface/module-map.test.ts` passes, and the doc text states R6 (reviewer-verified against the diff). [R6] [dod arm 1]
  - 6. `tests/surface/changelog-fragments.test.ts` passes, and the changelog fragment states R7 (reviewer-verified against the diff). [R7] [dod arm 3]
  - 7. `npm run build && npm run bench -- --check` exits 0, and the pull request states the counts of R8. [R8] [dod arm 4]
  - 8. The coverage-record test and `T0-VERIFY-SYNC-CMD` of `tests/surface/templates.test.ts` pass, and the record states R9 (reviewer-verified against the diff). [R9] [dod arm 3]
depends_on: [T0-FINDING-EVENTS-OWED]
budget: 420
size_exception: "approved by the owner (asun28) in the session of 2026-12-11: the answer 'Approve all four' to the question on the budgets of the four move cards of plans/card-runner-split-2.md, section 7 (decision D1 of intent/card-runner-split.md). A moved line counts twice: the card deletes it from src/loop/card-runner.ts and adds it to another file. The planner's trial of this move added 202 and deleted 152 lines under src/. The budget 420 is that count plus 5 percent, plus 40 lines for the test lists, the docs and the changelog fragment, rounded up to 10. A split of this card would put a public method and its private helpers in two cards, with a half-moved group on main between them."
tdd: true
sweep: "Main cb84c5e4, `src/loop/card-runner.ts` (1480 lines). The 9 methods of section Manifest hold 158 lines. Methods of the class on this card's candidate that call a moved one: none. No line of `docs/`, `.claude/`, `templates/`, `README.md`, `CLAUDE.md` or `REVIEW.md` names a private method of section Manifest. Card T0-FINDING-EVENTS-OWED (issue 1040) merges before this card, by the owner's ruling of 2026-12-11. In `src/loop/card-runner.ts` it changes only the bodies and comments of `disputeFinding`, `acceptFinding` and `changeFinding` (its R7). It adds `CardRunner.disputeFinding` and `CardRunner.acceptFinding` to the coverage record of the verify skill (its R8). `aidlc cards impact T1-RUNNER-SPLIT-FINDINGS` is rerun before dispatch."
forbid: [network, credentials]
non_goals:
  - "a fix, a rename or a simplification of a moved line: the move check fails on it, and a defect found in moved code becomes its own card"
  - "a move of a unit that section Manifest does not name"
  - "an edit of a test but the lists of `tests/surface/card-runner-family.test.ts`"
hygiene: "Lessons checked 2026-12-11; the lessons of 2026-12-10 on move cards apply. Cut each method by script from its JSDoc to its closing brace; do not retype it. Compare the new file with the planner's trial file of rehearsal R5. That file holds the prototype bodies of card T0-FINDING-EVENTS-OWED; where the merged bodies differ, the move check decides. `git diff --color-moved=zebra --color-moved-ws=allow-indentation-change` shows a moved block. Write the PR summary before the first R3. Before dispatch rerun `aidlc cards impact T1-RUNNER-SPLIT-FINDINGS`: no other card that lists `src/loop/card-runner.ts` may be in a run. The verify skill `verify-card-run-writes` applies: this card changes a file of its coverage record. At CLOSE a session confirms the fault-point check on the merge commit; the closure commit on main then moves the skill's sync commit to it (skill section Keeping in sync)."
doc_sync: "docs/ARCHITECTURE.md (Module map); .claude/skills/verify-card-run-writes/SKILL.md (Coverage; the sync commit, at CLOSE)"
---

# T1-RUNNER-SPLIT-FINDINGS

Plan `plans/card-runner-split-2.md`, move card 1 of 4 (N1). Spec `specs/card-runner-split-2.md`, section Rules of a move.

## Deliverable
The nine functions of the dispute, ruling, continuation and amendment commands move out of the class `CardRunner` into `src/loop/card-findings.ts` as functions, with no token changed but the rewrites of rules F1 to F7, F5a and F12. In the trial on main cb84c5e4 `src/loop/card-runner.ts` falls from 1480 to 1344 lines.

After this card `src/loop/card-findings.ts` holds the commands on the findings and the contract of a started card run: the author's dispute of a finding and its withdrawal, the owner's ruling on a finding, the owner's continuation of a stopped run and amendment of the card, and the read of a card's run.

## Manifest
Lines of `src/loop/card-runner.ts` at main cb84c5e4. Card T0-FINDING-EVENTS-OWED then changes the bodies and comments of `disputeFinding`, `acceptFinding` and `changeFinding`, so the lines of this card's base differ. The move check finds each unit by its name.

| Unit | Base lines | Kind | After |
|---|---|---|---|
| `guardFindingsMutation` | 284-286 | private method | function in `card-findings.ts` |
| `disputeFinding` | 288-294 | public method | function in `card-findings.ts`; delegate in the class |
| `acceptFinding` | 296-301 | public method | function in `card-findings.ts`; delegate in the class |
| `ruleFinding` | 303-329 | public method | function in `card-findings.ts`; delegate in the class |
| `continueStop` | 331-375 | public method | function in `card-findings.ts`; delegate in the class |
| `amendCard` | 377-403 | public method | function in `card-findings.ts`; delegate in the class |
| `amendmentRefusal` | 405-419 | private method | function in `card-findings.ts` |
| `changeFinding` | 435-449 | private method | function in `card-findings.ts` |
| `findRun` | 451-463 | public method | function in `card-findings.ts`; delegate in the class |

## Host
This card adds no host entry: every member its functions read is in the host on the base.

`FindingsDeps` is new: rule F8 fixes its keys and its intersections, and rule A6 of the family test checks them.

Delegates: `disputeFinding`, `acceptFinding`, `ruleFinding`, `continueStop`, `amendCard`, `findRun`. Each holds the one statement `return <name>(this.host, <parameter names>);` and is not `async`.

`card-findings.ts` exports `disputeFinding`, `acceptFinding`, `ruleFinding`, `continueStop`, `amendCard` and `findRun`, which another file of the family calls after this card, and no other function of section Manifest (rule F1).

## Aliases
`card-findings.ts` imports `disputeFinding`, `acceptFinding` and `ruleFinding` of `src/core/review-policy.ts` as `disputeFindingOf`, `acceptFindingOf` and `ruleFindingOf` (rule F12): each of the three moved methods has the name of the function it calls. On the base `card-runner.ts` imports the three under their plain names; after this card it imports none of them from that module.

`card-findings.ts` imports `inFlight` under its plain name: no declaration below its top level binds that name (rule F5a). `card-runner.ts` keeps its alias `inFlightOf` while `withdrawalRefusal` is in the class.

The move check reads each pair of spellings as one call.

## Docs
The Module map sentence, and the line of the coverage record that R9 names.

## Tests
`tests/scenarios/fault-points.test.ts` and `tests/scenarios/card-runner-host.test.ts` run on every move card. The DoD also runs `tests/scenarios/dispute-kind.test.ts`, `tests/scenarios/card-goal.test.ts`, `tests/scenarios/review-rule.test.ts`, `tests/scenarios/card-continue.test.ts`, `tests/scenarios/card-amend.test.ts`: the scenario tests that execute the functions of this card that the fault-point test does not reach, and those of the commands this card moves. `tests/surface/changelog-fragments.test.ts` checks the changelog fragment. `tests/surface/templates.test.ts` checks the coverage record of the verify skill. Fresh V8 coverage on main cb84c5e4 shows the test of each row. CI runs the full suite on the candidate.

| Function | A DoD test that executes it |
|---|---|
| `guardFindingsMutation` | `tests/scenarios/dispute-kind.test.ts` |
| `disputeFinding` | `tests/scenarios/dispute-kind.test.ts` |
| `acceptFinding` | `tests/scenarios/card-goal.test.ts` |
| `ruleFinding` | `tests/scenarios/review-rule.test.ts` |
| `continueStop` | `tests/scenarios/card-continue.test.ts` |
| `amendCard` | `tests/scenarios/card-amend.test.ts` |
| `amendmentRefusal` | `tests/scenarios/card-amend.test.ts` |
| `changeFinding` | `tests/scenarios/dispute-kind.test.ts` |
| `findRun` | `tests/scenarios/dispute-kind.test.ts` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner --host host --call-alias callRunner=runner,callAsyncRunner=asyncRunner --move src/loop/card-findings.ts:guardFindingsMutation,disputeFinding,acceptFinding,ruleFinding,continueStop,amendCard,amendmentRefusal,changeFinding,findRun --new FindingsDeps && node --test tests/scenarios/fault-points.test.ts tests/scenarios/card-runner-host.test.ts tests/scenarios/dispute-kind.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/review-rule.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/card-amend.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every other test passes on both with no line changed.
