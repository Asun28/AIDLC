---
id: T0-ARC-MISSING-DEPENDENCY-WAIT
title: "`aidlc next` waits on a missing card that an open listed card depends on, instead of stopping the goal for `card` (issue 1218)"
status: todo
branch: T0-ARC-MISSING-DEPENDENCY-WAIT
worktree: D:\wt\AIDLC\T0-ARC-MISSING-DEPENDENCY-WAIT
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/t1-arc.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-ARC-MISSING-DEPENDENCY-WAIT.md
  - specs/tasks/T0-ARC-MISSING-DEPENDENCY-WAIT.md
dod_command: npm run typecheck && node --test tests/scenarios/t1-arc.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/registry-per-call.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a goal's arc in RUN or WAIT is `stop` with no dependency cycle, no listed card is stopped, and an open card depends on a missing card, `aidlc next` shall return the `wait` on `registry:<ids>` and keep the goal state.
  - R2. WHEN an R1 card file is restored and no other evidence changed, `aidlc next` shall return the directive it gave before the file went missing.
  - R3. IF a listed card is stopped, the arc finds a dependency cycle, or no open card depends on a missing card, THEN an arc `stop` shall stop the goal as on f5d09452.
  - R4. WHEN the arc is `wait`, `aidlc next` shall return the `wait` on the running cards as on f5d09452, a missing card notwithstanding.
  - R5. The VERIFY_ARC guard of `docs/ARCHITECTURE.md` shall state (a) the R1 condition; (b) the `wait` and the kept goal state; (c) this card.
  - R6. The T0-ARC-MISSING-CARD-WAIT paragraph of `docs/OPERATIONS.md` shall state (a) the R1 condition and wait, with no transition; (b) the R3 stops; (c) this card and issue 1218.
  - R7. `changelog.d/T0-ARC-MISSING-DEPENDENCY-WAIT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/t1-arc.test.ts`, new test `... (issue 1218)`, variant `dependent`: goal T1-A, T1-B; T1-B depends on T1-A. An incomplete T1-A file gives a `wait` on `registry:T1-A` naming both routes. The goal file and journal length stay. RED on f5d09452: a `stop`. [R1] [dod arm 2]
  - 2. Same variant: after the file is restored, `next` deep-equals the earlier `run-card` of T1-A. [R2] [dod arm 2]
  - 3. Same test, T1-A incomplete, three variants that pass on f5d09452. `gap`: T1-B depends on the unlisted open T1-OPEN, merged T1-C on T1-A; stop for `card`. `cycle`: T1-C and T1-D depend on each other; stop for `card`. `stopped`: T1-C in BUILD gives a `wait` on `T1-C:BUILD`; T1-C stopped for `capability` then stops the goal for `capability`. [R3] [R4] [dod arm 2]
  - 4. Every existing test of the DoD files passes with no line changed. [R1] [R3] [dod arm 2]
  - 5. Attempt evidence: each mutant alone fails the new test. Mutants: no stopped check; no dependency check; a closed card counted as a dependent; an open card read from the outcomes, not `waitingOn`; every arc verdict but `dispatch`; a transition saved before the wait. [R1] [R3] [R4]
  - 6. Reviewer-verified against the diff: the docs meet R5 and R6, and the fragment meets R7. [R5] [R6] [R7] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 61
tdd: true
diagnosis:
  root_cause: "`selectArc` puts a card whose `depends_on` id is a missing card in `waitingOn` (src/core/arc.ts:118-120) and, with nothing ready or running, returns `stop` (:179). `nextInRun` checks missing cards only at `done` (src/loop/controller.ts:455-458), so it saves a stop for `card` (:470-477)."
  same_class: "`git grep -n -E \"goal.cards.(map|filter)\" f5d09452 -- src/`: `cardOutcomes` (:411), `unmergedCards` (:1140) and `writeBoard` (:1424) read a missing id; none stops the goal."
sweep: "The issue cites no lines. On the prototype, 283 tests pass in eight files that reach the arc stop or the board: registry-per-call, adopt-merge-stopped-goal, amendment, arc-repair-cards, card-terminal-goal, t0-flow, infra/board, surface/orch-cli."
forbid:
  - network
  - "a new state file, a goal-record field or a repair of stored goals"
  - "a change to `selectArc`, `selectCardState` precedence or the `arc-verified` check"
non_goals:
  - "a goal already in STOP for `card`: it stays stopped until `aidlc goal resume`, as on f5d09452"
  - "a dependency on a listed card that has a `mergeVerified` run in this goal and no registry entry: the goal stops for `card` as on f5d09452"
  - "a missing card named in the `wait` on running work or on the board"
hygiene: "Prototype at f5d09452: 51 lines (controller.ts 8, t1-arc.test.ts 38, ARCHITECTURE.md 2, OPERATIONS.md 2, fragment 1). Budget 61 is 120% of 51. Lesson T0-CARD-SIZE-PATHS: lines read with git grep -n on f5d09452."
doc_sync: "docs/ARCHITECTURE.md line 108, the VERIFY_ARC clause. docs/OPERATIONS.md line 237: two sentences at the end of the T0-ARC-MISSING-CARD-WAIT paragraph."
---

# T0-ARC-MISSING-DEPENDENCY-WAIT

Issue: 1218

## Deliverable
A listed card missing from the card registry no longer stops its goal for `card` when an open card depends on it. `aidlc next` waits on it by name, as at `done`, and a restored file resumes the goal. A missing card is a listed card with no registry entry and no `mergeVerified` run in this goal; it has no arc outcome. An open card has an arc outcome other than `closed`. A stopped card has the arc outcome `stopped`.

## Shared hunks
- `aidlc cards impact --worktree` lists no open card for `src/loop/controller.ts` or `tests/scenarios/t1-arc.test.ts`. The `todo` cards that list them all carry `superseded_by`.
- src/loop/controller.ts: lines 454-458 of `nextInRun` only. The card of issue 1209, if the owner approves it, changes the DELIVER credit of the same file.
- Open cards on the two docs name other paragraphs: ARCHITECTURE.md lines 16-28 and 248; OPERATIONS.md lines 19, 79, 302, 313, 811, 867, 925, 927, 947 and the R3 review sections. T1-R3-PANEL names no ARCHITECTURE.md location; its subject is the R3 review panel.

## Size estimate
The issue names no cap, so the card PR, run records included, stays at most 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The 51 prototype lines leave 48 for run records and any R3 repair, or 38 at the budget of 61; recent card PRs wrote 30 to 46. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/t1-arc.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/registry-per-call.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; on f5d09452 the new test fails at item 1.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | RED at 1376acef (base 04baae12): the new test | `dependent` gave a `stop`, not `registry:T1-A` |
| 3 | RED at 717ae027 (R3 decision 2): variant `missing-stopped`, a missing T1-A with a STOP run | a `wait`, not the stop for `capability` |
| 1 to 4, 7 | the DoD after the fix | exit 0; 72 tests, 72 pass |
| 5 | the six mutants and M7 to M9 (the missing-card STOP check), each applied alone to `controller.ts`, then restored | each fails the new test |
| 6 | the diff of both docs and the fragment | for R3 |

Guard sweep: the `stop` verdict (M4), the stopped check (M1), the dependency check (M2) the `waitingOn` source (M3, M6), and the STOP run of a missing card (M7 to M9) each fail the new test when loosened.

## PR summary
### What
`aidlc next` waits on `registry:<ids>` when an open listed card depends on a card missing from the card registry. Before, the goal stopped for `card`.
### Why / Intent
Issue 1218. A card file that failed to parse stopped every goal whose open card depended on it. The wait of T0-ARC-MISSING-CARD-WAIT is reused.
### How / Behaviour
`nextInRun` returns the same wait for an arc `stop` with no stopped listed card, when a card in the arc's `waitingOn` depends on a missing card. A STOP run of a missing card also stops. A cycle gives an empty `waitingOn`, so it still stops.
### System impact
CLI/API/state compatibility: only this arc `stop` changes; the wait writes no goal record and no journal event.
Performance and resource lifetime: Not applicable: one scan of the listed cards.
Concurrency and locking: Not applicable: no new lock or write.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: the ids come from the goal record and the registry.
Secrets and personal data: Not applicable: the narration names card ids only.
Dependency changes: Not applicable: none.
### Tests and review
One new test in `t1-arc.test.ts` covers the wait, the restore, a gap, a cycle and a stopped card.
Failure cases: nine mutants each fail the test.
Evidence and verification limits: the DoD passed on Windows. CI runs the full suite.
### Risk
Low: one extra condition on an existing early return.
Failure and detection: a wrong wait shows in the `aidlc next` narration.
Rollback and state recovery: revert the commit; no state is stored.
### Ownership
Card T0-ARC-MISSING-DEPENDENCY-WAIT, issue 1218.
### Docs
`docs/ARCHITECTURE.md` (VERIFY_ARC guard), `docs/OPERATIONS.md` (T0-ARC-MISSING-CARD-WAIT paragraph) and the changelog fragment.
