---
id: T1-AMBITION-PROJECTION-REPORT
title: "A cards-projected report of an enrolled goal is refused without a valid ambition assessment whose in-scope targets name acceptance items of the projected cards"
status: merged
branch: T1-AMBITION-PROJECTION-REPORT
worktree: D:\wt\AIDLC\T1-AMBITION-PROJECTION-REPORT
plan_ref: plans/ambition-step.md#6-contracts-and-core-interfaces
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/ambition-projection-report.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T1-AMBITION-PROJECTION-REPORT.md
  - specs/tasks/T1-AMBITION-PROJECTION-REPORT.md
dod_command: npm run typecheck && node --test tests/scenarios/ambition-projection-report.test.ts tests/scenarios/ambition-plan-report.test.ts tests/scenarios/goal-owed.test.ts tests/surface/card-plan-ref.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `decideReport` handles `cards-projected` for an enrolled goal, it shall validate `data.assessment` against the binding of the goal and against the acceptance item numbers of each card of `data.cards`.
  - R2. The acceptance item numbers of a card shall be the integers that start the entries of its `acceptance` list, each read from the decimal digits before the first `.` of the entry.
  - R3. IF that validation fails, THEN the report shall throw `cards-projected needs a valid ambition assessment (--assessment <file>; form in docs/OPERATIONS.md, Ambition assessment)` followed by `: ` and the problems joined by `; `, and shall write nothing.
  - R4. The R3 refusal shall come after the refusals that `cards-projected` has on main, so a report that main refuses keeps its message.
  - R5. WHEN the validation passes, the `CARDS_PROJECTED` event of the report shall hold the validated assessment under `assessment`.
  - R6. The check shall apply to every `cards-projected` report of an enrolled goal, in each goal state that accepts the report and on every routed size.
  - R7. WHEN the goal is not enrolled, a `cards-projected` report shall behave as on main, and its `CARDS_PROJECTED` event shall hold no `assessment` key.
  - R8. The section `Ambition assessment` of `docs/OPERATIONS.md` shall state (a) that `cards-projected` of an enrolled goal needs the assessment, also for a T0 goal on an existing card, (b) the form `<card id>#<n>` of an acceptance entry, (c) that a `deferred` or `owner-decision` target names no entry and that the report registers no card for it, (d) that `CARDS_PROJECTED` holds the accepted assessment, (e) that `goal amend`, `goal repair` and `goal resume` take no assessment.
  - R9. `changelog.d/T1-AMBITION-PROJECTION-REPORT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/scenarios/ambition-projection-report.test.ts`, a window that holds the fixture clock, a T0 goal created for one registered card. `cards-projected` without an assessment throws the R3 text with a `V1` problem; the stored goal record deep-equals the record before, and `fx.events` has no new event. Fails on main. [R1] [R3] [R6]
  - 2. Same file. With empty `types`, a `noneReason` and one `preserved` quote, the goal is in CARDS and the `CARDS_PROJECTED` event holds `assessment` deep-equal to the input beside `cards`. Fails on main. [R5]
  - 3. Same file, a T1 goal after an accepted `plan-produced`, two registered cards with acceptance items 1 and 2. A `within-scope` target with the entry `<card A>#2` passes. One test per refused row, each with `V10` and no write; no entry, `<card A>#3`, an entry for a registered card that `data.cards` leaves out, `<card A>#x`. [R1] [R2] [R3]
  - 4. Same file. One `within-scope` target with an entry and one `deferred` target without one pass, and `goal.cards` equals `data.cards`. The `deferred` target with an entry is refused with `V10`. [R1] [R5]
  - 5. Same file, one test per refused case, with an enrolled goal and no assessment; an unknown card id gets the `cards not found` message; nonterminal goals in VERIFY_ARC, DELIVER and CLOSE get their respective existing state refusal; a report without `data.cards` gets `cards-projected requires data.cards (ids)`; a stale generation gets the stale-report message; a terminal goal gets the terminal-goal message. Every case preserves the stored goal and adds no journal event. [R4]
  - 6. Same file. An enrolled goal in RUN that reports `cards-projected` again without an assessment is refused with the R3 text, and with a valid one passes. [R6]
  - 7. Same file, one test per fixture; no window, and a window that ends at the fixture clock. `cards-projected` passes without an assessment and with an invalid one, and no `CARDS_PROJECTED` event has an `assessment` key. [R7]
  - 8. Reviewer-verified against the diff. The validation is inside `decideReport`; the docs state R8 (a) to (e); the fragment states the deliverable in one line. [R1] [R8] [R9]
depends_on: [T1-AMBITION-PLAN-REPORT]
budget: 150
tdd: true
sweep: "Main c48dc4d7. `cards-projected` (`src/loop/controller.ts:738` to `:754`) refuses VERIFY_ARC, DELIVER and CLOSE, then an empty `data.cards`, then ids the registry lacks; the registry is loaded at `:745`, unknown ids are computed at `:746` and refused at `:747`, and the new check reads the acceptance lists from that registry. `:730` and `:751` are the only transitions out of PLAN besides STOP and cancel, so after this card an enrolled goal leaves PLAN only with an accepted assessment. `git grep -n cards-projected -- tests` lists the scenario files; their fixtures have no window. `arc-failed` with repair cards (`:821`) and `revision` (`:845`) add cards without this report and stay as they are. Other open cards on these files (`aidlc cards impact`, 2026-12-09), none ordered with this card: T0-RELEASE-DEADLINE-EXTEND changes `src/loop/controller.ts` and `docs/OPERATIONS.md`; T0-AGENT-GIT-READONLY, T0-AUTHORIZE-OWNER-ONLY, T0-REVIEW-DIM6-SPECIAL-CASE, T1-R3-PANEL, T1-R3-PANEL-FOLD, T1-R3-PANEL-ON and T1-REVIEW-POLICY-PIN change `docs/OPERATIONS.md`."
forbid: [network, credentials]
non_goals:
  - "`goal amend`, `goal repair`, `goal resume` and `arc-failed` with repair cards; they are not planning reports and take no assessment"
  - "a check that an acceptance item fits its target, or that `preserved` is complete; the check is structural"
  - "an acceptance entry that does not start with digits and a `.`; it gives no item number, so a reference to it is refused as V10"
  - "a card for a `deferred` or `owner-decision` target; the owner decides on it, and the report registers nothing for it"
  - "the instruction text in directives; card T0-AMBITION-PLANNING-TEXT"
hygiene: "Estimate. controller.ts 16 lines, test 115, OPERATIONS.md 8, changelog 1; total 140. Budget 150. Item 5 tests the new refusal together with each earlier refusal of the report (lesson 2026-11-30 T0-EXEC-CMD-ARGV). Lessons checked (docs/LESSONS.md, 2026-12-09)."
---

# T1-AMBITION-PROJECTION-REPORT

## Deliverable
A goal created inside the experiment window cannot report `cards-projected` without a valid ambition assessment, on every routed size, and each in-scope target names an acceptance item of a projected card.

## Context
Plan `plans/ambition-step.md`, section 6, rule V10. `plan-produced` is checked after T1-AMBITION-PLAN-REPORT. A T0 goal never reports `plan-produced`: it goes from PLAN to CARDS with `cards-projected`, also when it runs an existing card. This card closes that route.

For a goal that runs an existing card, an assessment with empty `types` and a reason is normally enough. The card supplies the contract, and `preserved` quotes the request. A target that needs a change of the card's contract is `deferred` or `owner-decision`; the assessment does not authorize the change.

The owner's brief: "A higher aim that needs more work becomes more cards or a follow-up issue. Scope stays my decision." Rule V10 keeps a deferred target out of the projection.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ambition-projection-report.test.ts tests/scenarios/ambition-plan-report.test.ts tests/scenarios/goal-owed.test.ts tests/surface/card-plan-ref.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 7 pass; the existing files pass unchanged.

## PR summary
### What
`cards-projected` of an enrolled goal needs a valid ambition assessment with resolved acceptance references.

### Why / Intent
The step is enforced on every route out of PLAN, including a T0 goal for an existing card.

### How / Behaviour
`decideReport` validates before any mutation and puts the accepted assessment into `CARDS_PROJECTED`. An unenrolled goal behaves as before.

### System impact
None while no configuration holds the window.

### Security
The assessment is data. A deferred target registers nothing.

### Tests and review
`tests/scenarios/ambition-projection-report.test.ts`.

### Risk
Medium. The change is on the report path of every goal; item 7 covers the unenrolled path.

### Ownership
Loop controller.

### Docs
`docs/OPERATIONS.md`, Ambition assessment.

## Attempt evidence
Base 45d0704b (main after T1-AMBITION-PLAN-REPORT), Node 22, Windows 11. RED commit 12c048e7 (test only): 8 of 18 tests fail with a missing exception or a missing `assessment` in `CARDS_PROJECTED`.

| Item | Proof | Result |
|---|---|---|
| 1 | `acceptance 1` of `tests/scenarios/ambition-projection-report.test.ts` | RED at 12c048e7: no exception. GREEN: ok |
| 2 | `acceptance 2` of the same file | RED at 12c048e7: no `assessment` in `CARDS_PROJECTED`. GREEN: ok |
| 3 | the five `acceptance 3` tests of the same file (one pass row, four refused rows) | refused rows RED at 12c048e7: no exception. GREEN: ok |
| 4 | `acceptance 4` of the same file | RED at 12c048e7: no exception. GREEN: ok |
| 5 | the seven `acceptance 5` tests of the same file; VERIFY_ARC, DELIVER and CLOSE are reached through `driveCardToDone` and `arc-verified`, the terminal goal through `cancel` | pass on main and after the change |
| 6 | `acceptance 6` of the same file; it also reports `revision` (the report `aidlc goal amend` sends), then `cancel` and `resume`, and checks the V2 binding each time | RED at 12c048e7: no exception. GREEN: ok |
| 7 | the two `acceptance 7` tests of the same file, each with no and with an invalid assessment | pass on main and after the change |
| 8 | `decideReport` in `src/loop/controller.ts`; `docs/OPERATIONS.md` Ambition assessment; `changelog.d/T1-AMBITION-PROJECTION-REPORT.md`, one line | reviewer item; fragment test pass |

The CLI needs no change: `aidlc report --assessment <file>` already sets `data.assessment` for every result, through `fileArg`, so `-C` applies.

Size: 147 lines added plus deleted outside this card file (test 130, controller.ts 11, OPERATIONS.md 5, changelog 1); budget 150.

Guard sweep (each loosened form applied alone; `ambition-projection-report.test.ts` run; source restored):
| Guard | Loosened form | Result |
|---|---|---|
| enrolled-only scope: `if (ambitionEnrolled(...))` | `if (true)` | the two acceptance 7 tests fail |
| refusal: `if (!checked.ok) throw` | never throws | acceptance 1, four acceptance 3 rows, 4 and 6 fail |
| projected cards passed to the validator | `cards` left out | four acceptance 3 rows fail |
| item numbers only of `data.cards` | of every registered card | acceptance 3 (T1-B left out) fails |
| item regex anchor `^` | dropped | acceptance 3 (`T1-A#3`, entry `+3. ...`) fails |
| item regex `\.` | dropped | acceptance 3 (`T1-A#3`, entry `3 no item number`) fails |
| item regex `\d+` | `\d` | acceptance 3 pass row (`T1-A#1` from `01.`) and 4 fail |
| item regex `\d` | `[^.]` | acceptance 3 (`T1-A#3`, entry `+3. ...`) fails |
| `CARDS_PROJECTED` holds `assessment` | left out | acceptance 2 fails |
| refusal after the state refusals | before them | acceptance 5 (VERIFY_ARC, DELIVER, CLOSE, unknown card, no data.cards) fails |
| refusal after the data.cards refusal | before it | acceptance 5 (no data.cards, unknown card) fails |
| refusal after the unknown-card refusal | before it | acceptance 5 (unknown card) fails |
| binding revision `goal.revision` | `0` | acceptance 6 fails |
| request text of the last revision | of the first revision | acceptance 6 fails |
| binding generation `goal.generation` | `0` | acceptance 6 fails |
| capture group `.slice(1)` | `.slice(0)` | equivalent: the whole match ends in `.`, so it adds `NaN`, and no schema-valid entry number equals `NaN` |
