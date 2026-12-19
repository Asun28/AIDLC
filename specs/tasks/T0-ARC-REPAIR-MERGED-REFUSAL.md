---
id: T0-ARC-REPAIR-MERGED-REFUSAL
title: "`arc-failed` refuses a merged repair card and keeps the one integration repair cycle (issue 1202)"
status: todo
branch: T0-ARC-REPAIR-MERGED-REFUSAL
worktree: D:\wt\AIDLC\T0-ARC-REPAIR-MERGED-REFUSAL
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/arc-repair-cards.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-ARC-REPAIR-MERGED-REFUSAL.md
  - specs/tasks/T0-ARC-REPAIR-MERGED-REFUSAL.md
dod_command: npm run typecheck && node --test tests/scenarios/arc-repair-cards.test.ts tests/scenarios/t1-arc.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF an `arc-failed` report in VERIFY_ARC with a repair cycle left names a card whose registry entry has status `merged`, THEN the goal controller shall refuse the report and write no goal record and no journal event.
  - R2. The R1 refusal shall name each merged entry that passes the earlier checks, as JSON, with the reason `already merged`, after the existing prefix `arc-failed is refused, no repair cycle is spent: `.
  - R3. WHEN a report after an R1 refusal names only new, registered cards that are not merged, the goal controller shall append them and spend exactly one repair cycle.
  - R4. WHEN no repair cycle is left, the goal controller shall stop the goal for `arc-verify` before it reads `data.repairCards`, a merged entry included.
  - R5. The `arc-failed` paragraph of `docs/OPERATIONS.md` shall state (a) a repair card's registry status must not be `merged`; (b) a merged card never runs; (c) this card.
  - R6. The `arc-failed` row of the report table in `docs/ARCHITECTURE.md` shall add the not-`merged` condition.
  - R7. `changelog.d/T0-ARC-REPAIR-MERGED-REFUSAL.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/arc-repair-cards.test.ts`, test `T0-ARC-REPAIR-CARDS acceptance 1 and 2`. The fixture adds T1-M, registered outside the projection with status `merged`. Rows `["T1-M"]` and `["T1-M","T1-B"]` are refused, each naming only `"T1-M": already merged`. Goal record bytes and journal length stay unchanged. RED on a386dee3: `Missing expected exception: a merged card: names each problem, and only those`. [R1] [R2] [dod arm 2]
  - 2. Same test, existing lines: right after those rows, `["T1-B"]` gives `run-card` T1-B, cards T1-A and T1-B, and one cycle used. [R3] [dod arm 2]
  - 3. Same test: the second failure lists `["T1-NO","T1-NO","T1-M"]` and stops the goal for `arc-verify`, with cards and cycle unchanged. [R4] [dod arm 2]
  - 4. Every other test of the DoD files passes unchanged, t1-arc Q10 included. [R4] [dod arm 2]
  - 5. Attempt evidence: each mutant alone fails item 1 or item 3. M1 no merged check. M2 the check only for a one-card list. M3 merged entries dropped, not refused. M4 the check before the exhausted-cycle stop. [R1] [R2] [R4]
  - 6. Reviewer-verified against the diff: the docs meet R5 and R6, and the fragment meets R7. [R5] [R6] [R7] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-ARC-MISSING-CARD-WAIT]
budget: 23
tdd: true
diagnosis:
  root_cause: "On a386dee3 the `arc-failed` checks (src/loop/controller.ts:855-858) never read the registry status. A merged entry is appended and the cycle is spent (:860). `selectArc` counts it closed (src/core/arc.ts:102), so `next` returns `verify-arc` with no cycle left."
  same_class: "`aidlc goal new` already refuses an explicit merged card (controller.ts:199-200). A revision accepts a merged prerequisite by design (:1154). Only `arc-failed` spends `integrationRepairCycles`."
sweep: "The cited lines are unchanged from eb96133a to a386dee3. With the prototype, the 198 tests of the 15 files that `aidlc cards impact --worktree` lists for controller.ts pass."
forbid:
  - network
  - "a change to `selectArc`, `selectCardState` precedence, prerequisite checks or `cards-projected`"
non_goals:
  - "a missing card with dependents (issue 1218)"
  - "a merge-verified run of this goal: the registry status alone decides, as the issue asks"
hygiene: "Prototype on a386dee3: 18 changed lines outside the card file (controller.ts 5, test 8, docs 4, fragment 1). Budget 23 is 125% of 18, rounded up. Lesson T0-CARD-SIZE-PATHS checked: line numbers from `git grep -n` on a386dee3."
doc_sync: "docs/OPERATIONS.md line 231. docs/ARCHITECTURE.md line 200."
---

# T0-ARC-REPAIR-MERGED-REFUSAL

Issue: 1202

## Deliverable
An operator who names a merged card as a repair keeps the one repair cycle. `arc-failed` refuses the list and names each merged id.

The issue's T1-B (merged) and T1-C (ready) are the fixture's T1-M and T1-B.

## Shared hunks
T0-ARC-MISSING-CARD-WAIT runs first. This card changes only these hunks:
- src/loop/controller.ts: the `arc-failed` comment and `problems` check, lines 853-856 on a386dee3.
- tests/scenarios/arc-repair-cards.test.ts, which that card does not change.
- docs/OPERATIONS.md line 231 and docs/ARCHITECTURE.md line 200. That card inserts after OPERATIONS.md line 232 and changes ARCHITECTURE.md line 108.

`git merge-file` with that card's prototype exits 0 for each shared file. On the merged tree, the typecheck and the DoD tests of both cards pass.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. The card PR, run records included, stays at most 99 changed lines. The card is registered on main first, so the PR changes this file by run records only. The prototype has 18 lines outside the card file. That leaves 81 lines for run records and R3 repairs, or 76 at the budget of 23. The longest recent run records, 73 lines, fit. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/arc-repair-cards.test.ts tests/scenarios/t1-arc.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; on a386dee3 the test fails at item 1.

## PR summary
### What
`arc-failed` refuses a repair card whose registry status is `merged`. The refusal names each merged id as `already merged`.
### Why / Intent
Issue 1202: a merged repair card spent the one integration repair cycle, but it never runs.
### How / Behaviour
The existing `problems` check of `arc-failed` adds one reason after the registry check. A refusal writes nothing. The exhausted-cycle stop still comes first.
### System impact
Only the `arc-failed` report in VERIFY_ARC changes. No state form changes.
### Security
Not applicable: no input, secret or permission changes.
### Tests and review
`tests/scenarios/arc-repair-cards.test.ts` adds a merged fixture card and three list rows. Four mutants each fail the test. R3 reviews the candidate.
### Risk
Low. An operator who lists a merged card now gets a refusal and keeps the cycle.
### Ownership
The goal controller in `src/loop/controller.ts`.
### Docs
`docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` state the not-`merged` condition. A changelog fragment states the change.

## Attempt evidence
RED on 663ebe5e: `Missing expected exception: a merged card: names each problem, and only those`.

| Item | Proof | Result |
|---|---|---|
| 1 | arc-repair-cards.test.ts, rows `["T1-M"]` and `["T1-M","T1-B"]` | pass |
| 2 | same test, `["T1-B"]` gives run-card, one cycle | pass |
| 3 | same test, `["T1-NO","T1-NO","T1-M"]` stops for arc-verify | pass |
| 4 | DoD files, 15 tests | pass |
| 5 | Mutants M1-M4 each fail acceptance 1 and 2 (M2 on the mixed row, M4 on the second failure) | pass |
| 6 | docs line 231 and 200, changelog fragment | for R3 |
| 7 | `npm run typecheck` exit 0 | pass |

Guard sweep: the added guard `entry.card.status === 'merged'` is M1 (removed), M2 (one-card lists only), M3 (dropped, not refused), M4 (moved before the stop). Not swept: its place after the earlier checks (R2) only changes the reason text of an id that fails two checks; no row tests that.
