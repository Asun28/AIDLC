---
id: T0-ARC-MISSING-MERGED-DEPENDENCY
title: "A listed card missing from the card registry no longer blocks its dependents once its run in this goal is merge-verified and not stopped (issue 1260)"
status: todo
branch: T0-ARC-MISSING-MERGED-DEPENDENCY
worktree: D:\wt\AIDLC\T0-ARC-MISSING-MERGED-DEPENDENCY
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/t1-arc.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-ARC-MISSING-MERGED-DEPENDENCY.md
  - specs/tasks/T0-ARC-MISSING-MERGED-DEPENDENCY.md
dod_command: npm run typecheck && node --test tests/scenarios/t1-arc.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/registry-per-call.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/infra/board.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a listed card is missing from the card registry and its run in this goal is merge-verified and not in STOP, the arc of `aidlc next` and of `aidlc board` shall count that card closed.
  - R2. IF a card's run in this goal is in STOP or not merge-verified, the goal does not list the card, or the registry holds the card, THEN `aidlc next` shall give its dependents the directive of 33ce896d.
  - R3. WHEN R1 holds, `aidlc cards validate` shall still report each dependent's `depends_on` of the missing card as `[CARD-REF-DANGLING]`.
  - R4. The VERIFY_ARC guard of `docs/ARCHITECTURE.md` shall state (a) a missing listed card's merge-verified run of this goal, not in STOP, closes it for its dependents; (b) this card.
  - R5. The T0-ARC-MISSING-CARD-WAIT paragraph of `docs/OPERATIONS.md` shall state (a) a missing card's merge-verified run, not in STOP, closes it for dependents; (b) a stopped run or an unlisted card leaves them open; (c) `aidlc cards validate` reports the dangling `depends_on`; (d) this card.
  - R6. `changelog.d/T0-ARC-MISSING-MERGED-DEPENDENCY.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/t1-arc.test.ts`, new test `... (issue 1260)`: goal T1-A, T1-B; T1-B depends on T1-A; each variant first asserts the state and `mergeVerified` of T1-A's run. Variant `merged`: T1-A DONE, file removed; `next` deep-equals the `run-card` of T1-B given with the file present. Variant `merged-close`: T1-A in CLOSE, file removed; `run-card` of T1-B. In both, `writeBoard` shows `verdict=dispatch` with wave T1-B. RED on 33ce896d: a stop for `card`. [R1] [dod arm 2]
  - 2. Same test, variants that pass on 33ce896d. `stopped`: T1-A DONE, file removed, then stopped for `capability`; stop for `capability`. `unlisted`: the goal record saved without T1-A; stop for `card`. `unmerged`: T1-A in BUILD; `wait` on `registry:T1-A`. `close`: T1-A in CLOSE, file present; `wait` on `T1-A:CLOSE`. [R2] [dod arm 2]
  - 3. Same test, both `merged` variants: `validateRegistry` gives T1-B the finding `depends_on T1-A does not resolve`. [R3] [dod arm 2]
  - 4. Every existing test of the DoD files passes with no line changed. [R1] [R2] [dod arm 2]
  - 5. Attempt evidence: each mutant alone fails the new test. Mutants: no `mergeVerified` check; no STOP check; credit for a DONE run only; every run of the goal read, not `goal.cards`; the credit written over the outcome of a card the registry holds; the board fallback without the credit; no credit. [R1] [R2]
  - 6. Reviewer-verified against the diff: the docs meet R4 and R5, and the fragment meets R6. [R4] [R5] [R6] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 49
tdd: true
diagnosis:
  root_cause: "`cardOutcomes` gives an outcome only to a card the registry holds (src/loop/controller.ts:416 on 33ce896d). `selectArc` reads any other id as `todo` (src/core/arc.ts:101), so the arc is `stop` (:179). `absent` leaves out a merge-verified card (controller.ts:456), so the goal stops for `card` (:472)."
  same_class: "`git grep -n mergeVerified 33ce896d -- src/loop/controller.ts`: `absent` (:456) and `unmergedCards` (:1142) already credit the run. The `writeBoard` fallback (:1428) builds its own outcomes; it reads `cardOutcomes` after this card."
sweep: "The issue cites no lines. The Coverage of `.claude/skills/verify-card-run-writes/SKILL.md` names no controller.ts function. On the prototype, 358 tests pass in 17 more files: the other controller.ts references `aidlc cards impact --worktree` lists, board-superseded, t0-flow, card-terminal-goal, amendment, surface/orch-cli."
forbid:
  - network
  - "a new state file, a goal-record field or a repair of stored goals"
  - "a change to `selectArc`, `selectCardState` precedence or the `arc-verified` check"
non_goals:
  - "a goal already in STOP for `card`: it stays stopped until `aidlc goal resume`, as on 33ce896d"
  - "the missing card's id in a `next` directive or a board row: `aidlc cards validate` names it, and `aidlc doctor` counts the finding"
hygiene: "Prototype at 33ce896d: 41 lines (controller.ts 5, t1-arc.test.ts 31, ARCHITECTURE.md 2, OPERATIONS.md 2, fragment 1). Budget 49 is 120% of 41."
doc_sync: "docs/ARCHITECTURE.md line 110, the VERIFY_ARC clause. docs/OPERATIONS.md line 239: four sentences at the end of the T0-ARC-MISSING-CARD-WAIT paragraph."
---

# T0-ARC-MISSING-MERGED-DEPENDENCY

Issue: 1260

## Deliverable
A listed card whose file is missing no longer blocks its dependents once its run in this goal is merge-verified and not in STOP. `GoalController.cardOutcomes` records that card `closed`. A card the registry holds keeps its own run outcome. The `writeBoard` fallback reads the same outcomes.

## Shared hunks
- `aidlc cards impact --worktree` lists no open card for controller.ts or t1-arc.test.ts. On the docs it lists T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON, which change the R3 review sections.
- src/loop/controller.ts: `cardOutcomes` (lines 413-417) and the `os` line of `writeBoard` (1428) only. The card of issue 1209, if approved, changes the DELIVER credit of this file.
- docs: ARCHITECTURE.md line 110 and OPERATIONS.md line 239 only. The card of issue 1257 documents check runs elsewhere.

## Size estimate
The issue names no cap, so the card PR, run records included, stays at most 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 41 lines. That leaves 58 lines for run records and any R3 repair, or 50 at the budget of 49. Recent card PRs wrote 30 to 51. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/t1-arc.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/registry-per-call.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/infra/board.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; on 33ce896d the new test fails at item 1.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | RED at d6fdde05 (base fc975abd): the new test | `merged` gave a stop for `card`, not `run-card` T1-B |
| 1 to 4, 7 | the DoD after the fix | exit 0; 87 tests, 87 pass |
| 5 | the seven mutants, each applied alone to `controller.ts`, then restored | each fails the new test |
| 6 | the diff of both docs and the fragment | for R3 |

Guard sweep: the `mergeVerified` check (M1), the STOP check (M2, M7), the `goal.cards` filter (M3), the write order (M4) and the board fallback (M5) each fail the new test when loosened.

## PR summary
### What
A listed card missing from the card registry no longer blocks its dependents once its run in this goal is merge-verified and not in STOP.
### Why / Intent
Issue 1260. A merged card whose file was removed stopped the goal for `card`, though its work was merged.
### How / Behaviour
`cardOutcomes` marks such a card `closed` before the registry cards are written. A card the registry holds keeps its own run outcome. The `writeBoard` fallback reads the same outcomes.
### System impact
CLI/API/state compatibility: only the arc of a goal with a missing merged card changes; no state is added.
Performance and resource lifetime: Not applicable: one scan of the goal's runs.
Concurrency and locking: Not applicable: no new lock or write.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: the ids come from the goal record and the run records.
Secrets and personal data: Not applicable: none.
Dependency changes: Not applicable: none.
### Tests and review
One new test in `t1-arc.test.ts` covers six variants: merged, merged in CLOSE, stopped, unlisted, unmerged and a present card in CLOSE.
Failure cases: seven mutants each fail the test.
Evidence and verification limits: the DoD passed on Windows. CI runs the full suite.
### Risk
Low: one added credit line and one changed fallback line.
Failure and detection: a wrong credit shows in the `aidlc next` directive and the board arc.
Rollback and state recovery: revert the commit; no state is stored.
### Ownership
Card T0-ARC-MISSING-MERGED-DEPENDENCY, issue 1260.
### Docs
`docs/ARCHITECTURE.md` (VERIFY_ARC guard), `docs/OPERATIONS.md` (T0-ARC-MISSING-CARD-WAIT paragraph) and the changelog fragment.
