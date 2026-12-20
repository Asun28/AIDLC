---
id: T0-ARC-MISSING-ACTIVE-CARD
title: "`aidlc next` waits on `registry:<ids>` instead of dispatching a card while a projected card missing from the registry has a started run that is neither merge-verified nor stopped (issue 1296)"
status: todo
branch: T0-ARC-MISSING-ACTIVE-CARD
worktree: D:\wt\AIDLC\T0-ARC-MISSING-ACTIVE-CARD
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/t1-arc.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-ARC-MISSING-ACTIVE-CARD.md
  - specs/tasks/T0-ARC-MISSING-ACTIVE-CARD.md
dod_command: npm run typecheck && node --test tests/scenarios/t1-arc.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/registry-per-call.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/infra/board.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the arc of `aidlc next` would dispatch while a projected card missing from the registry has a run not merge-verified, not in STOP and not PREPARE without a worktree, `aidlc next` shall return the `wait` on `registry:<ids>`.
  - R2. WHEN R1 holds, `aidlc next` shall leave the goal record and the journal unchanged.
  - R3. WHEN that card's file is restored and no other evidence changed, `aidlc next` shall return the directive it gave before the file went missing.
  - R4. WHEN that card's file is restored, `aidlc next` shall count the card's run against `maxWorkers` until the run closes.
  - R5. IF the missing card has no run, a PREPARE run without a worktree or a run in STOP, or the arc returns a `wait`, THEN `aidlc next` shall give the directive of c5a2d262.
  - R6. The VERIFY_ARC guard of `docs/ARCHITECTURE.md` shall state (a) a dispatch while a missing card has a started run, neither merge-verified nor stopped, gives the same `registry:<ids>` wait; (b) this card.
  - R7. The T0-ARC-MISSING-CARD-WAIT paragraph of `docs/OPERATIONS.md` shall state (a) that wait, with no transition, replaces such a dispatch; (b) the run is not merge-verified, not in STOP, and not PREPARE without a worktree; (c) the registry cannot show the card's resources; (d) the restored card holds its worker slot until it closes; (e) an unstarted or stopped run frees the slot; (f) an arc that already waits keeps its wait; (g) this card.
  - R8. `changelog.d/T0-ARC-MISSING-ACTIVE-CARD.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/t1-arc.test.ts`, new test `T0-ARC-MISSING-ACTIVE-CARD acceptance 1`, rows `build` and `worktree`: a `wait` on `registry:T1-A`; row `build` leaves the goal file and the journal event count unchanged. RED on c5a2d262 and on the T0-GOAL-LIMIT-PRECEDENCE prototype: row `build` gets `run-card` T1-B with `workers` 1. [R1] [R2] [dod arm 2]
  - 2. Same test, row `build`: with the file restored, `next` deep-equals its wait on `T1-A:BUILD` from before; once T1-A closes, `next` returns `run-card` T1-B. [R3] [R4] [dod arm 2]
  - 3. Same test, rows `unstarted`, `stopped`, `other` and `busy`: each gets its directive of the Test cases table, which c5a2d262 also gives. [R5] [dod arm 2]
  - 4. Every existing test of the DoD files passes with no line changed, the tests of issues 1201, 1218 and 1260 included. [R1] [R5] [dod arm 2]
  - 5. Attempt evidence: each mutant of the Mutants table, applied alone, fails the new test at its row. [R1] [R5]
  - 6. Reviewer-verified against the diff: the docs meet R6 and R7, and the fragment meets R8. [R6] [R7] [R8] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-GOAL-LIMIT-PRECEDENCE]
budget: 62
tdd: true
diagnosis:
  root_cause: "`cardOutcomes` gives an outcome only to a card the registry holds (src/loop/controller.ts:411 on c5a2d262). `selectArc` counts occupied slots among those cards only (src/core/arc.ts:125, :139). The registry wait (controller.ts:462) covers `done` and `blockedByAbsent` only, so a ready card takes the slot of the missing card's active run."
  same_class: "`git grep -n 'selectArc(' c5a2d262 -- src`: controller.ts:456 and the board's arc (src/state/board.ts:53), a non-goal. `absent` (controller.ts:459) leaves out a merge-verified run, and every DONE or CLOSE run is merge-verified (src/core/card-machine.ts:99, :105)."
sweep: "The issue's lines (controller.ts:410-420, :458-462; arc.ts:125-142) hold on c5a2d262. `aidlc cards impact --worktree` lists only T0-GOAL-LIMIT-PRECEDENCE for controller.ts and no card for t1-arc.test.ts. On the combined prototype, 208 tests pass in the 15 files that reference controller.ts and goal-card-count.test.ts. The Coverage of `.claude/skills/verify-card-run-writes/SKILL.md` names no controller.ts function."
forbid:
  - network
  - "a new state file, a goal-record field or a repair of stored goals"
  - "a change to `selectArc`, `selectCardState` precedence or the `arc-verified` check"
non_goals:
  - "an arc `stop` for another stopped card while a missing card's run is active: the stop of c5a2d262 stays"
  - "the board's Arc line: it shows the arc of the cards the registry holds, as for the waits of issues 1201 and 1218"
  - "a missing card's run stopped for `ownership` under a live lease: it is a STOP run, so it frees the slot as on c5a2d262"
hygiene: "Prototype on the T0-GOAL-LIMIT-PRECEDENCE prototype over c5a2d262: 51 lines (controller.ts 4, t1-arc.test.ts 42, ARCHITECTURE.md 2, OPERATIONS.md 2, fragment 1). Budget 62 is about 120% of 51."
doc_sync: "Lines on 9bd6e8b4. docs/ARCHITECTURE.md line 112, the VERIFY_ARC clause: one clause after T0-ARC-MISSING-DEPENDENCY-WAIT. docs/OPERATIONS.md line 247: five sentences at the end of the T0-ARC-MISSING-CARD-WAIT paragraph."
---

# T0-ARC-MISSING-ACTIVE-CARD

Issue: 1296

## Deliverable
`aidlc next` dispatches no card while a projected card missing from the registry has a started run that is neither merge-verified nor stopped. It returns the `wait` on `registry:<ids>` instead.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z. Issue 1296 was filed at 09:24Z under the owner's account, so it falls under that delegation. Codex's solution is the decision: READY, this card, dispatch 4, after issue 1295. Before a new wave, it returns the named registry wait, because the missing card's resource and freeze declarations are unknown. It counts BUILD, SHIP, REVIEW_FIX, WAIT, CLOSE and PREPARE with a worktree, never an unstarted PREPARE. Codex found no owner question.

## Design
`nextInRun` sets `activeAbsent` when a run of an `absent` card is not in STOP and is not PREPARE without a worktree. `absent` already leaves out every merge-verified run, DONE and CLOSE included, so the set is Codex's. The registry wait condition gains `arc.verdict === 'dispatch' && activeAbsent`.

## Test cases
Each row uses a fresh fixture with independent cards T1-A, T1-B and T1-C on a T1 goal. The test writes `---\nid: T1-A\n---\n` to the T1-A file, which does not parse, and calls `aidlc next`. Row `worktree` saves a PREPARE run with a worktree path through `fx.store.saveCardRun`, since the runner moves a prepared run to BUILD at once.

| Row | `maxWorkers` | T1-A run | T1-C run | Directive with T1-A missing |
|---|---|---|---|---|
| `build` | 1 | BUILD | none | `wait` on `registry:T1-A` |
| `worktree` | 1 | PREPARE with a worktree | none | `wait` on `registry:T1-A` |
| `unstarted` | 1 | PREPARE, no worktree | none | `run-card` T1-B, `workers` 1 |
| `stopped` | 1 | STOP (`capability`) | none | `run-card` T1-B, `workers` 1 |
| `other` | 2 | none | BUILD | `run-card` T1-B, `workers` 2 |
| `busy` | 1 | BUILD | BUILD | `wait` on `T1-A:BUILD,T1-C:BUILD` |

Row `build` also asserts the wait on `T1-A:BUILD` before the file goes missing. Item 2 closes T1-A through the dry-run ship.

## RED
The test calls only `makeFixture`, the card runner, the store and `GoalController.next`, which exist on c5a2d262. Its new import is the type `CardRun`, which type stripping removes. So it needs no stand-in: RED fails at row `build`'s assertion, not at module load.

## Mutants

| Id | Change | Fails at row |
|---|---|---|
| M1 | no `activeAbsent` term (c5a2d262) | `build` |
| M2 | no PREPARE term: an unstarted run counts | `unstarted` |
| M3 | a STOP run counts | `stopped` |
| M4 | any run counts, not only a missing card's | `other` |
| M5 | the wait for any verdict, not only `dispatch` | `busy` |
| M6 | `r.state !== 'PREPARE'`: a PREPARE run with a worktree does not count | `worktree` |

## Order with other cards
This card depends on T0-GOAL-LIMIT-PRECEDENCE (issue 1295). Both change `src/loop/controller.ts`, `docs/ARCHITECTURE.md` and `docs/OPERATIONS.md`, in different hunks. T0-CHECKPOINT-RESUME-GUIDANCE (issue 1297) changes controller.ts after this card. The tests of issues 1201, 1218 and 1260 stay unchanged. The issue 1116 cards share only the two docs, in other sections.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 51 lines, which leaves 48 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/t1-arc.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/registry-per-call.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/infra/board.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; on c5a2d262 the new test fails at row `build`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1296/`, on the T0-GOAL-LIMIT-PRECEDENCE prototype over c5a2d262: `red.txt`, `red-c5a2d262.txt`, `green.txt`, `dod.txt`, `rows.txt` (every row on c5a2d262, on that prototype and on this one), `mutants.txt` (M1 to M6, run by `mutants.sh`) and `proto.diff`.

## PR summary
### What
`aidlc next` returns the `wait` on `registry:<ids>` instead of a dispatch while a projected card missing from the registry has a started run that is neither merge-verified nor stopped.
### Why / Intent
Issue 1296: a ready card took the worker slot of the missing card's active run, whose resources the registry cannot show.
### How / Behaviour
`nextInRun` sets `activeAbsent` for a run of an `absent` card that is not in STOP and is not PREPARE without a worktree. The registry wait also covers a `dispatch` verdict with `activeAbsent`.
### System impact
Only `aidlc next` of a goal with a missing card changes. The wait writes no goal record and no journal event.
### Security
Not applicable: no new input, permission or secret.
### Tests and review
`tests/scenarios/t1-arc.test.ts` adds acceptance 1 with one subtest per row of the Test cases table. Mutants M1-M6 each fail their row.
### Risk
Low: a goal waits where it dispatched before, only while a card file is missing. Rollback is a revert.
### Ownership
Card T0-ARC-MISSING-ACTIVE-CARD, goal g-20261220195807-625bad, issue 1296.
### Docs
docs/ARCHITECTURE.md, the VERIFY_ARC guard; docs/OPERATIONS.md, the T0-ARC-MISSING-CARD-WAIT paragraph; `changelog.d/T0-ARC-MISSING-ACTIVE-CARD.md`.

## Attempt evidence
RED on a9d83e8f (test only, base bf2f0d49): rows `build` and `worktree` get `T1-B workers=1`, not `registry:T1-A`, at the directive assertion. The other four rows pass. Not at load.

| Item | Proof | Result |
|---|---|---|
| 1-4, 7 | the DoD | pass |
| 5 | M1-M6 of the Mutants table, each alone: M1 fails `build` and `worktree`, M2-M6 the row named | pass |

Guard sweep: `absent.includes` (M4), `!== 'STOP'` (M3), the PREPARE term (M2, M6), `verdict === 'dispatch'` (M5), the `activeAbsent` term (M1).
