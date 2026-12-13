---
id: T0-REVIEW-RULE-RERAISE
title: "`aidlc review rule` given the recorded ruling again lifts a stop whose merge-blocking findings all hold rulings (issue 906)"
status: todo
branch: T0-REVIEW-RULE-RERAISE
worktree: D:\wt\AIDLC\T0-REVIEW-RULE-RERAISE
allow_paths:
  - src/core/review-policy.ts
  - src/loop/card-findings.ts
  - src/loop/controller.ts
  - tests/scenarios/review-rule-ship.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-REVIEW-RULE-RERAISE.md
  - specs/tasks/T0-REVIEW-RULE-RERAISE.md
dod_command: npm run typecheck && node --test tests/scenarios/review-rule-ship.test.ts tests/scenarios/review-rule.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/advisory-withdraw.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `aidlc review rule` gives a ruled finding of the stopping decision its recorded decision and issue, and no merge-blocking finding of that decision is unruled, the card runner shall lift the stop as a lifting ruling does.
  - R2. While it lifts a stop by R1, the card runner shall change no finding and owe only the `REVIEW_DECIDED` of the lift, whose `by` is the given `--by`.
  - R3. If the card run is stopped for review and `aidlc review rule` gives a ruled finding another decision or issue, then the command shall exit 1, name the recorded decision and issue, and write nothing.
  - R4. If the card run is stopped for review and another merge-blocking finding of the stopping decision is unruled, then `aidlc review rule` on a ruled finding shall exit 1 and write nothing.
  - R5. When the command lifts a stop by R1, `GoalController.ruleFinding` shall return `ruled: false`, and `readmitted: true` only for a goal stopped for review, which it re-admits as a lifting ruling does.
  - R6. The Rulings section of `docs/OPERATIONS.md` shall state: (a) a new ruling only for an unruled finding; (b) a later decision can stop the card on a ruled finding; (c) the recorded ruling again lifts that stop, all merge-blocking findings ruled.
  - R7. That section shall state of the lift by the recorded ruling: (a) `stopLifted`, a ruled pass, `SHIP`; (b) no finding change, ruling or `FINDING_RULED`; (c) one `REVIEW_DECIDED` by `--by`; (d) `--reason` not recorded; (e) `ruled: false`.
  - R8. That section shall state, for a card run stopped for review: (a) refusal of another decision or issue, the message naming the recorded ones; (b) refusal while another merge-blocking finding is unruled; (c) this card and issue 906.
  - R9. The lift item of `docs/ARCHITECTURE.md` shall state: (a) a later decision with all merge-blocking findings ruled; (b) the recorded ruling again lifts that stop: `stopLifted`, a ruled pass, `SHIP`, one `REVIEW_DECIDED`; (c) no ruling or `FINDING_RULED`; (d) this card.
  - R10. `changelog.d/T0-REVIEW-RULE-RERAISE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New tests `issue 906: the recorded ruling (<ruling>) given again ...` in `tests/scenarios/review-rule-ship.test.ts`, one per row: deferred 880 on a goal `aidlc next` stopped; deferred; rejected. Fixture `reraisedAfterRuling`: the first ruling lifts a stop, the ship conflicts on the base sync, and the base-sync decision on sha-3 re-raises F1 and stops the card. The CLI command with the recorded flags and a new `--by` and `--reason` exits 0: `ruled` false, `lifted` true, `readmitted` true only on the stopped goal. The run is in SHIP with the findings array unchanged. The lift, the ruled pass and the new `REVIEW_DECIDED` carry the new `by`; no `FINDING_RULED` is added; `card next` ships sha-3. RED on main 9f663fc3: `aidlc: F1 is already ruled (deferred); a ruling is not withdrawn or changed`. [R1] [R2] [R5] [dod arm 2]
  - 2. New test `issue 906: on that stop the CLI refuses ...`, same fixture. Recorded deferred 880: given rejected, deferred, and deferred 881. Recorded rejected: given deferred, so only the decision differs. Then the recorded deferred 880 once a seeded unruled F2 of sha-3 exists. Each CLI call exits 1, its stderr names the recorded ruling, and the card-run file and the journal stay byte-identical. RED on main: the message lacks `, issue 880`. [R3] [R4] [dod arm 2]
  - 3. New test `issue 906, fault rows: ...`, same fixture. A failed card-run write at the lift changes no byte. A failed `REVIEW_DECIDED` append keeps the lift and the owed event; two `card next` calls append it once, `completed: true`. RED on main: `already ruled` in place of the injected fault. [R2] [dod arm 2]
  - 4. Existing tests of the DoD files pass with no existing line changed; the helper `stopped` gains only the `fake-bs` script entry. These include the `already ruled` refusals of `review-rule.test.ts`, acceptance 10 of `review-rule-goal.test.ts` (the re-admission after a lift, with another decision) and the controller rulings of `goal-update.test.ts` and `goal-owed.test.ts`. [R3] [R4] [R5] [dod arm 2]
  - 5. Fault-point check (skill `verify-card-run-writes`): `tests/scenarios/fault-points.test.ts` passes with no line changed. Its Keeping in sync outcome is `in sync`: `card-findings.ts` changes only `ruleFinding`, which the check does not drive, and `references/not-covered.md` names `review-rule*.test.ts` for its fault rows, where item 3 adds them. [dod arm 2]
  - 6. Mutant sweep in the attempt evidence, each mutant alone with items 1 to 4: M1 no decision or issue match; M2 no unruled-finding check; M3 the issue left out of the match; M4 the decision left out of the match; M5 `FINDING_RULED` owed on the lift; M6 the ruling recorded again; M7 `ruled` from `rerun` only. Each fails a named test. [R1] [R2] [R3] [R4] [R5]
  - 7. Reviewer-verified against the diff: the doc and fragment texts make the statements of R6 to R10; `tests/surface/changelog-fragments.test.ts` passes. [R6] [R7] [R8] [R9] [R10] [dod arm 2]
  - 8. The typecheck and `npm run check:tree` pass. [dod arm 1]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "A re-raise keeps a finding's ruling (`recordFindings`, `src/core/review-policy.ts:587-599`), so a later decision whose only merge-blocking findings hold rulings stops the card with nothing left to rule. `liftRuledStop` (`:803`) would lift it, but runs only after `ruleFinding` (`src/loop/card-findings.ts:52`), whose core check refuses any ruled finding (`review-policy.ts:784`). The base-sync decision passes no `repeated`, so a block re-raising F1 stops as `second substantive block` (`:251`, `card-formal-review.ts:503`)."
  same_class: "Any later stopping decision whose blocking findings were all ruled before it: a base-sync decision, a ship-path block (`card-ship-result.ts:345`), and a decision a continuation admits. The change in the ruling path covers all three. `liftRuledStop` and the ship of a ruled pass stay as they are."
sweep: "Main 9f663fc3. The issue cites `review-policy.ts:770` and `:789` at an older main; they are now `:784` (refusal) and `:803` (`liftRuledStop`). The ruling moved from `card-runner.ts` to `src/loop/card-findings.ts:47-62` (card T1-RUNNER-SPLIT-FINDINGS, PR 1061). `GoalController.ruleFinding` is `src/loop/controller.ts:1271-1283` and hard-codes `ruled: true` (`:1279`). The CLI line already prints `was already ruled` for `ruled: false` (`src/cli/main.ts:1438`). Docs: `docs/OPERATIONS.md:629` (Conditions) and `:633` (the lift); `docs/ARCHITECTURE.md:251`. Callers of `ruleFinding` in tests: the DoD files. The rerun of `review-rule-goal.test.ts` acceptance 10 follows the lift: `actAndReadmit` gets the lifted run and calls no runner, so the new check never sees it. `aidlc cards impact --worktree`: open cards T1-R3-PANEL-FOLD (`review-policy.ts`) and T0-LESSON-DEFAULT-NONE (`controller.ts`) change other functions, and the doc cards other paragraphs, so no `depends_on`."
forbid: [network, credentials]
non_goals:
  - "option 2 of the issue: an R3 re-raise of a ruled finding that does not block; the recommended option keeps every R3 block a block"
  - "issue 979, a merge of main after an R3 pass: no change to the decision allowance or to the base-sync decision"
  - "a record of the given `--reason`, a change to a recorded ruling, or a lift with no command of the owner"
  - "a fault-point stage in `COVERED` for `review rule`, a change to the verify skill, or a move of its `Sync commit:` line"
doc_sync: docs/OPERATIONS.md (Rulings), docs/ARCHITECTURE.md (the lift item), changelog.d/T0-REVIEW-RULE-RERAISE.md
hygiene: "Issue 906, option 1 of Expected; the owner chooses between the options. Prototype on a scratch worktree detached at 9f663fc3, `git diff --numstat` with `git add -N`: review-policy.ts 8 added 1 deleted, card-findings.ts 5 and 2, controller.ts 13 and 3, review-rule-ship.test.ts 93 and 0, OPERATIONS.md 3 and 2, ARCHITECTURE.md 1 and 1, fragment 1: 133 lines; budget 150. Evidence: `_local/issue-cards-2026-12-13/906/` (`red.txt`, `green.txt`, `dod.txt`, `mutants.txt`, `proto.diff`)."
---

# T0-REVIEW-RULE-RERAISE

Issue: 906

## Deliverable
`aidlc review rule`, given a finding's recorded ruling again, lifts a stop whose merge-blocking findings all hold rulings. It records no new ruling.

## Context
On 2026-12-08 the owner ruled F1 of T0-RELEASE-DEADLINE-EXTEND deferred, which lifted a stop. The ship's base sync then made a merge candidate. The base-sync decision on it re-raised F1 and stopped the card again. `aidlc review rule` refused F1 as already ruled, so no ruling path lifted the stop. With this card the owner runs the same ruling command again. The lift then applies only the rulings the owner recorded, and only to findings of the stopping decision.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/review-rule-ship.test.ts tests/scenarios/review-rule.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/advisory-withdraw.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass and fail on main 9f663fc3; every other DoD test passes with no existing line changed.

## Draft evidence
| Check | Result |
|---|---|
| The five new tests on main 9f663fc3 source (`red.txt`) | 5 fail: items 1 and 3 with `aidlc: F1 is already ruled (deferred)` or `(rejected)`; item 2 the message lacks `, issue 880` |
| The same tests on the prototype (`green.txt`) | 5 pass |
| The dod_command on the prototype (`dod.txt`) | exit 0; `check:tree` 466 pass; DoD files 149 pass, the fault-point check included |
| `aidlc cards validate --worktree` (`validate.txt`, `validate-all.txt`) | ok, one `[CARD-TIER]` warn; no blocking finding |
| Mutants, each alone in its own copy (`mutants.txt`) | M1 to M4 fail item 2, each on its own row; M2 also fails the `already ruled` rerun row of `review-rule.test.ts`; M5 fails items 1 and 3; M6 and M7 fail item 1 |
| Files | `_local/issue-cards-2026-12-13/906/proto.diff` |
