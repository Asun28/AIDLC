---
id: T0-CARD-REASONS-ONCE
title: "`src/core/card-machine.ts` exports four `selectCardState` reasons as constants, and the card runner uses them in place of its five string copies"
status: merged
branch: T0-CARD-REASONS-ONCE
worktree: D:\wt\AIDLC\T0-CARD-REASONS-ONCE
allow_paths:
  - src/core/card-machine.ts
  - src/loop/card-runner.ts
  - tests/core/card-machine.test.ts
  - tests/scenarios/card-state-stored.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-CARD-REASONS-ONCE.md
  - specs/tasks/T0-CARD-REASONS-ONCE.md
dod_command: npm run typecheck && node --test tests/core/card-machine.test.ts tests/core/review-exhausted.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/card-machine.ts` shall export the four constants of section Reasons, each holding the base text of one `selectCardState` reason and returned there in place of that text.
  - R2. Each site of section Sites shall use the constant the table names in place of its string copy.
  - R3. For the same state and evidence, `selectCardState` and the card runner shall return the decisions and directives, and append the `CARD_STATE` reasons, that they give on the base.
  - R4. Of `src/core/card-machine.ts` and `src/loop/card-runner.ts`, only `card-machine.ts` shall hold each of the four reason texts, once.
  - R5. `tests/surface/public-surface.txt` shall list the four names in code-unit order.
  - R6. `changelog.d/T0-CARD-REASONS-ONCE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/card-machine.test.ts`, new test `T0-CARD-REASONS-ONCE acceptance 1`: each text of section Reasons occurs once in `src/core/card-machine.ts` and never in `src/loop/card-runner.ts` (asserted on the matched lists), and each constant equals its text. RED on the base. [R1] [R4] [dod arm 2]
  - 2. `tests/scenarios/card-state-stored.test.ts`, T0-CARD-STATE-STORED R3 decisions 2 and 3, one added assertion: a `CARD_STATE` to `REVIEW_FIX` carries the literal REVIEW_FIX text (the `review-blocked` outcome, site `:3688`). Passes on the base. [R3] [dod arm 2]
  - 3. The base tests of the DoD files pass with no other line changed, among them the CLOSE reason at `card-state-stored.test.ts:92`, the SHIP reason at `:309` and `:338`, the review STOP guidance of the history case at `review-rule-goal.test.ts:419-431` (site `:1210`), and `fault-points.test.ts`. [R1] [R2] [R3] [dod arm 2]
  - 4. RED receipt: the complete raw TAP of items 1 and 2 on the base. Item 1 fails; item 2 passes. [R3] [R4]
  - 5. Guard sweep in the attempt evidence, each row alone in a scratch copy, the named test file run alone: the rows of section Guard sweep. [R1] [R2] [R3]
  - 6. `npm run typecheck` passes `public-surface.test.ts` through `check:tree`. [R5] [dod arm 1]
  - 7. Each changed line under `src/` is a site of section Sites, a constant of R1 or an import (reviewer-verified against the diff). [R2]
  - 8. The changelog line states R6 (reviewer-verified against the diff), and `changelog-fragments.test.ts` passes. [R6] [dod arm 2]
depends_on: []
budget: 60
tdd: true
sweep: "Main a230896a. `git grep -n -F` of each text outside `specs/` and `talk/`: `card-machine.ts:100`, `:114`, `:124`, `:131`; the five sites; `card-state-stored.test.ts:92`, `:268`; `review-exhausted.test.ts:21` (a ledger value, unchanged). `src/index.ts` re-exports card-machine.ts; in `public-surface.txt` `CLOSE_REASON` follows `CARD_RULES` (`:13`), the two `REVIEW_` names follow `REVIEW_AREAS` (`:166`), `SHIP_REASON` follows `SECURITY_CHECK_NAME` (`:193`). No test pins the texts at `:1304` and `:2289` (reached only when the selection did not pick REVIEW_FIX); items 1 and 7 cover them. Estimate: card-machine.ts 13, card-runner.ts 12, card-machine.test.ts 9, card-state-stored.test.ts 1, public-surface.txt 4, changelog 1; total 40."
forbid: [network, credentials]
non_goals:
  - "the seven WAIT sequences of issue 566: card T0-WAIT-TOKEN-ONCE"
  - "a change of a reason text, a journal value or a decision"
hygiene: "Issue 566, part 1 of 2; part 2 T0-WAIT-TOKEN-ONCE shares no line. Lessons checked 2026-12-08: expected reasons as literals (T0-REVIEW-R3-AREAS); matched lists (T0-TEMP-CHECKOUT-BENCH); no git checkout of a probe (T1-DOD-GATE-FIXTURES-SCAFFOLD); own TEMP and TMP (T0-BUDGET-COUNT-RULE); `loopDod.timedOut` (T0-JOURNAL-PAYLOAD-GOAL). verify-card-run-writes: no write changes, in sync."
doc_sync: none
---

# T0-CARD-REASONS-ONCE

From issue 566 (audit index 532), part 1 of 2.

## Deliverable
The four `selectCardState` reasons the card runner copies are constants of `src/core/card-machine.ts`, used at each copy, with the same journal reasons and decisions.

## Reasons
- `CLOSE_REASON`: `merge verified; complete only missing closure steps`
- `REVIEW_EXHAUSTED_REASON`: `review allowance exhausted`
- `REVIEW_FIX_REASON`: `resolve candidate defects or document dispute within remaining review allowance`
- `SHIP_REASON`: `dispatch/resume the existing ship path with preserved base and mode`

## Sites
`src/loop/card-runner.ts` at main a230896a; issue 566 cites `:1201`, `:2248`, `:3570`, `:3641` at fc3b8684, and `:1304` is a copy added since.

| Site | Method | Uses |
|---|---|---|
| `:1210` | `assess`, the review STOP guidance | `REVIEW_EXHAUSTED_REASON` |
| `:1304` | `dispatch`, the CI-wait resume branch | `SHIP_REASON` |
| `:2289` | the formal gate, an unanswered block | `REVIEW_FIX_REASON` |
| `:3615` | `applyShipResult`, a verified merge | `CLOSE_REASON` |
| `:3688` | `applyShipResult`, a review block | `REVIEW_FIX_REASON` |

## Guard sweep
- G1. `CLOSE_REASON` loses its final `s`: T0-CARD-STATE-STORED acceptance 1 (merged) fails.
- G2. `SHIP_REASON` loses its final `e`: T0-CARD-STATE-STORED R3 decisions 2 and 3 fail.
- G3. `REVIEW_FIX_REASON` loses its final `e`: item 2 fails.
- G4. Site `:1210` compares with `SHIP_REASON`: the history case of `review-rule-goal.test.ts` "R3 decision 1, F3 and F4" fails at `:430`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/card-machine.test.ts tests/core/review-exhausted.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; item 2 and every base test pass on both.
