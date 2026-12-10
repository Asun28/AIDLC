---
id: T0-AMBITION-NONE-REASON
title: "Rule V5 of the ambition assessment gives a `noneReason` exactly when `types` is empty, so a `noneReason` next to a non-empty `types` list is refused (issue 987)"
status: merged
branch: T0-AMBITION-NONE-REASON
worktree: D:\wt\AIDLC\T0-AMBITION-NONE-REASON
allow_paths:
  - src/artifacts/ambition.ts
  - tests/surface/ambition-none-reason.test.ts
  - plans/ambition-step.md
  - docs/OPERATIONS.md
  - changelog.d/T0-AMBITION-NONE-REASON.md
  - specs/tasks/T0-AMBITION-NONE-REASON.md
dod_command: npm run typecheck && node --test tests/surface/ambition-none-reason.test.ts tests/surface/ambition-assessment.test.ts tests/scenarios/ambition-plan-report.test.ts tests/surface/ambition-config.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF an assessment of a valid shape holds a `noneReason` and a non-empty `types` list, THEN `validateAmbitionAssessment` shall report the problem `V5 noneReason`.
  - R2. For an assessment without that combination, `validateAmbitionAssessment` shall return the result main returns.
  - R3. Rule V5 in `plans/ambition-step.md` (section 6) and in `docs/OPERATIONS.md` (Ambition assessment) shall state that `noneReason` is given exactly when `types` is empty, and that `targets` is then empty; the rest of each V5 line stays.
  - R4. `changelog.d/T0-AMBITION-NONE-REASON.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/surface/ambition-none-reason.test.ts`. Three assessments with a `noneReason`, a non-empty `types` list and one target per type (`['depth']`, `['depth', 'range']`, `['altitude']`) each return exactly the problems `['V5 noneReason']`. RED on main, which returns `ok` for each. [R1] [dod arm 2]
  - 2. Same file. `types` `['depth']` with a `noneReason` and no target returns exactly `['V5 noneReason', 'V5 types[0]']`. RED on main, which returns `['V5 types[0]']`. [R1] [R2] [dod arm 2]
  - 3. Same file. Empty `types` with a `noneReason` and no target is `ok`; `['depth']` with one depth target and no `noneReason` is `ok`; empty `types` without `noneReason` returns `['V5 types']`; empty `types` with a `noneReason` and one target returns `['V5 targets[0].type']`. Each holds on main too. [R2] [dod arm 2]
  - 4. Every other test of the DoD files passes with no line changed, including the V5 rows of `tests/surface/ambition-assessment.test.ts` and the `four targets` row of `tests/scenarios/ambition-plan-report.test.ts`. [R2] [dod arm 2]
  - 5. Reviewer-verified against the diff. The V5 line of the plan and of `docs/OPERATIONS.md` each make the statement of R3 with the rest of the line unchanged, and the fragment states the deliverable in one line; `tests/surface/changelog-fragments.test.ts` passes. [R3] [R4]
  - 6. The typecheck and `npm run check:tree` pass. [R1] [dod arm 1]
depends_on: []
budget: 57
tdd: true
diagnosis:
  root_cause: "Rule V5 is ambiguous. `plans/ambition-step.md:79` reads \"`types` is empty exactly when `noneReason` is non-blank and `targets` is empty\", and `docs/OPERATIONS.md:381` says the same. With types and targets both non-empty, both sides of that equivalence are false, so the text allows a `noneReason` there. The contract describes `noneReason` as the reason no type applies (`docs/OPERATIONS.md:375`), so a `noneReason` beside named types contradicts the assessment it is in. `relationProblems` (`src/artifacts/ambition.ts:60`) checks only that empty `types` has a `noneReason`, so `{ types: ['depth'], noneReason: 'no cited gap', targets: [<depth target>] }` returns `ok` on main 45d0704b. Card T1-AMBITION-ASSESSMENT-RULES R3 asked for that one direction, and its lane recorded the gap as issue 987. This card takes the stronger reading the issue names (\"exactly when\") and states it in the plan and the guide."
  same_class: "The other parts of V5 are already checked on main: empty `types` with a target gives `V5 targets[i].type` (line 66), and a type without a target gives `V5 types[i]` (line 61). V3 already refuses a blank `noneReason`. No other rule of section 6 has a two-way condition."
sweep: "Main 45d0704b. `git grep -n noneReason` outside specs: src/artifacts/ambition.ts:42 and :60, docs/OPERATIONS.md:375 and :381, plans/ambition-step.md:63, :77 and :79, tests/surface/ambition-assessment.test.ts:21, :62, :102 and :103, tests/scenarios/ambition-plan-report.test.ts:26 and :59. No fixture holds a `noneReason` next to a non-empty `types` list: ambition-plan-report.test.ts:59 sets `noneReason: undefined` with `types: ['depth']`. No test pins the V5 line of the plan or of the guide. Main c6717f9c (T1-RUNNER-SPLIT-COMMON-PURE) changes none of these files."
forbid: [network, credentials]
non_goals:
  - "the shape rules V1, V3, V4, V7, V8 and the other relation rules: unchanged"
  - "the plan-produced report and its refusal text (`src/loop/controller.ts`): unchanged; they print the problems the function returns"
  - "assessments recorded before this card: no stored record is read again or rewritten"
hygiene: "Issue 987 asks the owner to decide whether V5 also refuses this case; the drafter and Codex chose yes, as the issue's own reading of the plan, and the owner's pickup of this card records that decision. Prototype on a scratch worktree at 45d0704b, `git diff --numstat`: src/artifacts/ambition.ts 1 added; new test 40 lines; plans/ambition-step.md 1 and 1; docs/OPERATIONS.md 1 and 1; fragment 1: 46 lines; budget 57 adds 24%. Mutants the prototype tests catch, each applied alone and restored: the new line removed (acceptance 1 and 2), the condition `types.length >= 0` (acceptance 3, the valid row (a)), the problem path `V5 types` in place of `V5 noneReason` (acceptance 1 and 2)."
---

# T0-AMBITION-NONE-REASON

Issue: 987

## Deliverable
`validateAmbitionAssessment` refuses an assessment that holds a `noneReason` next to a non-empty `types` list, with the problem `V5 noneReason`, and the plan and the guide state V5 as "`noneReason` is given exactly when `types` is empty, and then `targets` is empty".

## Context
V5 as written allows a `noneReason` when both `types` and `targets` are non-empty: both sides of its equivalence are false there. A `noneReason` says why no type applies, so beside named types it contradicts the assessment. This card resolves the ambiguity: one check in `relationProblems`, and one reworded V5 line each in the plan and in `docs/OPERATIONS.md`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ambition-none-reason.test.ts tests/surface/ambition-assessment.test.ts tests/scenarios/ambition-plan-report.test.ts tests/surface/ambition-config.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; every other DoD test passes with no line changed.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test on the tree at 45d0704b | exit 1; tests 3, pass 1, fail 2 (acceptance 1: `ok` returned three times; acceptance 2: `['V5 types[0]']` returned) |
| Prototype test with the prototype change | exit 0; tests 3, pass 3 |
| Prototype (with the plan, guide and fragment lines), `npm run typecheck` | exit 0; check:tree 459 pass, 0 fail |
| Prototype, the six DoD test files | exit 0; tests 151, pass 151, fail 0 |
| Prototype diff | `_local/issue-cards-2026-12-10/proto-987.diff` |

## Attempt evidence
| Check | Result |
|---|---|
| RED, commit 85bc2045 on base 9dd3de83, `node --test tests/surface/ambition-none-reason.test.ts` | exit 1; tests 3, pass 1, fail 2 (acceptance 1: `ok` three times; acceptance 2: `['V5 types[0]']`) |
| DoD on the candidate | exit 0; typecheck and check:tree 459 pass, 0 fail; six DoD files 151 pass, 0 fail |
| Guard sweep: the new line removed | 2 fail: acceptance 1 and 2 of the new test |
| Guard sweep: `types.length >= 0` | 5 fail: acceptance 3 of the new test, ambition-assessment acceptance 1 (a), three ambition-plan-report rows |
| Guard sweep: the `noneReason !== undefined` condition dropped | 31 fail: acceptance 3 of the new test (row b) and the valid rows of ambition-assessment |
| Guard sweep: `types.length > 1` | 2 fail: acceptance 1 (rows 1 and 3) and acceptance 2 of the new test |
| Guard sweep: `\|\|` in place of `&&` | fail: acceptance 3 of the new test and the valid rows of ambition-assessment and ambition-plan-report |
| Guard sweep: problem path `V5 types` in place of `V5 noneReason` | 2 fail: acceptance 1 and 2 of the new test |
| Size outside the card file | 46 lines (budget 57) |

## PR summary
### What
Rule V5 of the ambition assessment now refuses a `noneReason` next to a non-empty `types` list. The problem is `V5 noneReason`. Closes issue 987.

### Why / Intent
A `noneReason` says why no ambition type applies. Next to named types it contradicts the assessment. The old V5 text allowed that case.

### How / Behaviour
`relationProblems` in `src/artifacts/ambition.ts` adds one check. The plan and the operations guide state V5 as: `noneReason` is given exactly when `types` is empty, and then `targets` is empty.

### System impact
Only `validateAmbitionAssessment` changes. Other assessments get the same result as before.

### Security
No change to secrets, credentials or network access.

### Tests and review
New test `tests/surface/ambition-none-reason.test.ts` was red on main and is green with the fix. A guard sweep of six mutants failed tests for each. Formal review runs through `aidlc review r3`.

### Risk
Low. A stored assessment is not read again, so no record changes.

### Ownership
The aidlc loop owns this change through card T0-AMBITION-NONE-REASON.

### Docs
`plans/ambition-step.md` section 6 and `docs/OPERATIONS.md` (Ambition assessment) state the new V5. A changelog fragment records it.
