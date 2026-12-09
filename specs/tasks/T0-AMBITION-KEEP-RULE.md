---
id: T0-AMBITION-KEEP-RULE
title: "docs/reliability/rule-retirement.md records the keep rule of the ambition assessment as section 5, before the experiment window opens"
status: merged
branch: T0-AMBITION-KEEP-RULE
worktree: D:\wt\AIDLC\T0-AMBITION-KEEP-RULE
plan_ref: plans/ambition-step.md#keep-rule
allow_paths:
  - docs/reliability/rule-retirement.md
  - specs/tasks/T0-AMBITION-KEEP-RULE.md
dod_command: npm run typecheck
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/reliability/rule-retirement.md` shall hold a section `## 5. Ambition assessment keep rule` with the parts (a) to (f) in the form of sections 1 to 4, and the opening paragraph shall name it as a rule recorded before its cohort exists.
  - R2. Part (a) shall state (i) that a goal created inside the window gives the assessment at plan acceptance, (ii) that the step is kept only when the owner's measure meets its threshold and no guard is worse, (iii) that a filled assessment is no evidence of benefit.
  - R3. Part (b) shall state (i) the cohort of the first 30 outcome families enrolled after activation, on every routed size, (ii) that revisions, successor goals, replacement cards and follow-up issues join the family of their outcome, (iii) 30 days of observation from intake for each outcome, (iv) the window of 45 days.
  - R4. Part (c) shall state (i) the excluded asks (status questions, approvals, execution-only instructions, asks on a different outcome), (ii) that no goal is excluded for failing, supersession, cost or a missing record, (iii) that a missing record is reported as unknown.
  - R5. Part (d) shall state (i) the owner's measure with the origins `stated` and `knowable`, (ii) who lists and who audits the later asks, (iii) that an unresolved link or origin counts against the target, (iv) the four diagnostics, (v) the four guards with `summary_cohort_guards` and the two cohorts, (vi) that no count exists yet.
  - R6. Part (e) shall state (i) keep at zero of 30 fully observed outcomes with every guard inside its margin, (ii) the margin of each guard, (iii) that any other complete result is not kept unchanged, (iv) `pending` on insufficient observation, a missing guard value, or missing-data bounds that could reverse a guard comparison, (v) that a pass share alone decides nothing.
  - R7. Part (f) shall state (i) the result `pending`, (ii) the point of the read, (iii) that no later goal replaces a failed or unfinished one, (iv) the cost of the read, (v) the sensitivity of 30 outcomes, (vi) the two alternatives the owner may choose before activation, namely to count any later same-outcome ask, or to compare every guard without a margin.
  - R8. The section shall end with a recommendation line that says `pending` and names the missing observation.
acceptance:
  - 1. Reviewer-verified against the diff. Section 5 exists with parts (a) to (f) and a recommendation line, and sections 1 to 4 are byte-equal to main apart from the opening paragraph. [R1] [R8]
  - 2. Reviewer-verified against the diff. Each statement of R2 to R7 is present, with the values of the plan section Keep rule; cohort 30 families, observation 30 days, window 45 days, pass share margin 10 points, cost margins 25%, budget margin 10%. [R2] [R3] [R4] [R5] [R6] [R7]
  - 3. `npm run typecheck` exits 0, which runs the tree checks on documents. [R1] [dod arm 1]
depends_on: []
budget: 40
tdd: false
sweep: "Main c48dc4d7. `git grep -n rule-retirement -- tests src` gives no line. `git grep -ln rule-retirement -- docs intent plans specs` lists docs/OPERATIONS.md, intent/ambition-study.md, specs/tasks/T0-PROMPT-STUDY-RECORD.md and specs/tasks/T0-SUNSET-RULES-RECORD.md. The paragraph at docs/OPERATIONS.md:501 describes the four evaluated rules; those evaluations remain unchanged when this card adds a prospective fifth rule. The opening paragraph of the record must distinguish those four evaluations from the new rule recorded before its cohort exists. Card T0-AMBITION-EXPERIMENT-ENABLE changes the record after this card."
forbid: [network, credentials]
non_goals:
  - "a count or a result for the cohort; the window is not open, and card T0-AMBITION-EXPERIMENT-ENABLE adds the activation record"
  - "a change to sections 1 to 4 or to a rule they evaluate"
  - "a pilot record under docs/reliability; the pilot is in intent/ambition-study.md, section The pilot of 2026-12-09"
hygiene: "Docs only, no RED. Estimate 25 lines for section 5 and 1 changed line in the opening paragraph; budget 40. Lessons checked (docs/LESSONS.md, 2026-12-09)."
---

# T0-AMBITION-KEEP-RULE

## Deliverable
`docs/reliability/rule-retirement.md` holds the keep rule of the ambition assessment as section 5, so the rule exists before the experiment window opens.

## Context
The owner's brief of 2026-12-09 (appendix of `intent/ambition-study.md`): "Before it starts, record its keep rule in docs/reliability/rule-retirement.md: cohort, measures, threshold and the point of the read." The agreed text is the section Keep rule of `plans/ambition-step.md`. Card T0-AMBITION-EXPERIMENT-ENABLE depends on this card.

Guard margins, from the plan. A guard is worse when:
- the first R3 decision pass share is more than 10 points lower than in the current cohort;
- superseded spend, as a share of the attributed cost of the cohort, is more than 25% higher;
- the cost per card family is more than 25% higher at p50 or at p90;
- the median card budget is more than 10% higher.

The margins are decision tolerances fixed before the cohort read, not estimates of sampling error. A missing guard value, or missing-data bounds that could reverse a guard comparison, leaves the result `pending`. Unknown usage is not zero cost.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck
```
- Expected exit code: 0
- Assertion: the typecheck and the tree checks pass; items 1 and 2 are for the reviewer.

## PR summary
### What
Section 5 of the rule retirement record: the keep rule of the ambition assessment.

### Why / Intent
The owner asked for the keep rule on record before the step runs live.

### How / Behaviour
One new section and one changed opening paragraph. No rule of the loop changes.

### System impact
None.

### Security
None.

### Tests and review
Docs only. The reviewer checks each statement of R2 to R7.

### Risk
Low.

### Ownership
Reliability records.

### Docs
`docs/reliability/rule-retirement.md`.
