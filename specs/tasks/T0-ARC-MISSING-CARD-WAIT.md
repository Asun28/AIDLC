---
id: T0-ARC-MISSING-CARD-WAIT
title: "`aidlc next` waits on a listed card missing from the card registry instead of moving the goal to VERIFY_ARC (issue 1201)"
status: todo
branch: T0-ARC-MISSING-CARD-WAIT
worktree: D:\wt\AIDLC\T0-ARC-MISSING-CARD-WAIT
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/t1-arc.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-ARC-MISSING-CARD-WAIT.md
  - specs/tasks/T0-ARC-MISSING-CARD-WAIT.md
dod_command: npm run typecheck && node --test tests/scenarios/t1-arc.test.ts tests/scenarios/arc-reentry.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the arc of a goal in RUN or WAIT is `done` and a listed card has no registry entry and no `mergeVerified` run in this goal, `aidlc next` shall return a `wait` on `registry:<ids>` and keep the goal state.
  - R2. The R1 narration shall name each such card, say to restore each card file in the cards directory, and name `aidlc goal amend` to remove a card.
  - R3. WHEN an R1 card file is restored and no other evidence changed, `aidlc next` shall return the directive it gave before the file went missing.
  - R4. The R1 ids shall leave out a card the goal does not list and a card with a `mergeVerified` run in this goal.
  - R5. WHILE a listed card is missing, `aidlc next` shall dispatch another ready card as on afabe663.
  - R6. The VERIFY_ARC guard of `docs/ARCHITECTURE.md` shall state that a listed card missing from the registry is closed only by a merge-verified run of this goal, and name this card.
  - R7. A `docs/OPERATIONS.md` paragraph shall state (a) the R1 condition and wait; (b) the kept goal state; (c) the restore and `aidlc goal amend` routes; (d) a restored file, with no other evidence changed, returns the earlier directive; (e) this card.
  - R8. `changelog.d/T0-ARC-MISSING-CARD-WAIT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/t1-arc.test.ts`, new test `... (issue 1201)`: goal T1-A, T1-B, T1-M; rows T1-A with no run (`run-card`) and T1-A in BUILD (`wait` on `T1-A:BUILD`). An incomplete T1-A file gives a `wait` on `registry:T1-A` naming both routes. The goal file and journal length stay. RED on afabe663: `verify-arc`. [R1] [R2] [dod arm 2]
  - 2. Same test: after the file is restored, `next` deep-equals the row's earlier directive. [R3] [dod arm 2]
  - 3. Same test: the first `next` with T1-A incomplete dispatches T1-B. Not named: T1-B, merged in this goal and then deleted; T1-M, set `merged` after projection. [R4] [R5] [dod arm 2]
  - 4. Same test: T1-A incomplete and the goal record saved without T1-A give `verify-arc`. [R4] [dod arm 2]
  - 5. Every existing test of the DoD files passes with no line changed, the merge predicate cases of `arc-reentry.test.ts` among them. [R4] [dod arm 2]
  - 6. Attempt evidence: each mutant alone fails the new test. Mutants: no registry check; no `mergeVerified` check; the check at every arc verdict; the transition saved before the wait; every run read instead of `goal.cards`; no restore route. [R1] [R2] [R4] [R5]
  - 7. Reviewer-verified against the diff: the docs meet R6 and R7, and the fragment meets R8. [R6] [R7] [R8] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 60
tdd: true
diagnosis:
  root_cause: "`cardOutcomes` drops a listed id the registry does not hold (src/loop/controller.ts:411 on afabe663). `selectArc` finds the shorter list closed (src/core/arc.ts:126-127), and `nextInRun` saves VERIFY_ARC (controller.ts:455-462)."
  same_class: "`git grep -n -E \"goal.cards.(map|filter)\" afabe663 -- src/`: `nextInCards` (:390) and `unmergedCards` (:1136) treat a missing id as open; `writeBoard` (:1420) leaves it off the view."
sweep: "The issue's cited lines are unchanged from eb96133a to afabe663. A row probe reproduced its table. The 26 tests that `aidlc cards impact --worktree` lists for controller.ts pass."
forbid:
  - network
  - "a new state file, a goal-record field or a repair of stored goals"
  - "a change to `selectArc`, `selectCardState` precedence or the `arc-verified` check"
non_goals:
  - "a missing card with a listed dependent: the arc verdict is `stop`, and the goal stops for `card` as on afabe663"
  - "the board view of a missing card"
hygiene: "Prototype at afabe663: 48 lines (controller.ts 3, t1-arc.test.ts 40, ARCHITECTURE.md 2, OPERATIONS.md 2, fragment 1). Budget 60 is 125% of 48. Lesson T0-CARD-SIZE-PATHS checked."
doc_sync: "docs/ARCHITECTURE.md line 108, VERIFY_ARC clause. docs/OPERATIONS.md: a new paragraph before line 233."
---

# T0-ARC-MISSING-CARD-WAIT

Issue: 1201

## Deliverable
A listed card missing from the card registry no longer moves its goal to VERIFY_ARC. `aidlc next` waits on it by name, and a restored file resumes its step.

## Shared hunks
The card of issue 1202 runs after this one. This card changes only these hunks:
- src/loop/controller.ts: three lines after `if (arc.verdict === 'done') {` in `nextInRun` (line 455).
- tests/scenarios/t1-arc.test.ts: `writeFileSync` in the `node:fs` import (line 4), and one test at the end.
- docs/OPERATIONS.md: a new paragraph before line 233. Line 231, the `arc-failed` paragraph, stays.
- docs/ARCHITECTURE.md: the VERIFY_ARC clause of line 108. Line 200, the `arc-failed` row, stays.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`; this card counts its whole PR. The card PR, run records included, stays at most 99 changed lines. The prototype has 48 lines outside the card file. The card is registered on main first, so the PR changes this file by run records only. That leaves 51 lines for run records and any R3 repair, or 39 at the budget of 60. Recent card PRs wrote up to 73 lines of run records, which do not fit: the lane keeps its run records short. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/t1-arc.test.ts tests/scenarios/arc-reentry.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 pass; on afabe663 the new test fails at item 1.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | RED at 8c071b85 (base c5608e6d): the new test | the goal record changed: it moved to VERIFY_ARC |
| 1 to 5, 8 | the DoD after the fix | exit 0; 18 tests, 18 pass |
| 6 | M1 to M6, each applied alone to `controller.ts`, then restored | each fails the new test |
| 7 | the diff of both docs and the fragment | for R3 |

Guard sweep: the registry check (M1), the `mergeVerified` check (M2), the `done` scope (M3) and the `goal.cards` source (M5) each fail the new test when loosened.

## PR summary
### What
`aidlc next` returns a `wait` on `registry:<ids>` when a listed card is missing from the card registry. Before, the goal moved to VERIFY_ARC.
### Why / Intent
Issue 1201. A card file that failed to parse closed the arc by its absence. A missing card with a listed dependent is issue 1218.
### How / Behaviour
`nextInRun` checks the listed ids when the arc verdict is `done`. An id with no registry entry and no `mergeVerified` run of this goal is named in the wait.
### System impact
CLI/API/state compatibility: only the `done` arc with a missing card changes; the wait writes no goal record and no journal event.
Performance and resource lifetime: Not applicable: one filter over the listed ids.
Concurrency and locking: Not applicable: no new lock or write.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: the ids come from the goal record.
Secrets and personal data: Not applicable: the narration names card ids only.
Dependency changes: Not applicable: none.
### Tests and review
One new test in `t1-arc.test.ts` covers the run-card and BUILD rows, the restore and a removed card.
Failure cases: a card merged in this goal, a card merged elsewhere and other ready work; six mutants each fail the test.
Evidence and verification limits: the DoD passed on Windows. CI runs the full suite.
### Risk
Low: one early return before the VERIFY_ARC transition.
Failure and detection: a wrong id list shows in the wait narration and in `aidlc next`.
Rollback and state recovery: revert the commit; no state is stored.
### Ownership
Card T0-ARC-MISSING-CARD-WAIT, issue 1201.
### Docs
`docs/ARCHITECTURE.md` (VERIFY_ARC guard), `docs/OPERATIONS.md` (before the T0-CARDS-PROJECTED-REENTRY paragraph) and the changelog fragment.
