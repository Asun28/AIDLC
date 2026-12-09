---
id: T1-AMBITION-COMPARE-PROTOCOL
title: "eval/ambition-comparison/PROTOCOL.md states the protocol of the controlled comparison of planning with and without the ambition assessment, before any task or run exists"
status: merged
branch: T1-AMBITION-COMPARE-PROTOCOL
worktree: D:\wt\AIDLC\T1-AMBITION-COMPARE-PROTOCOL
plan_ref: plans/ambition-step.md#controlled-comparison-outcome-4-of-the-intent
allow_paths:
  - eval/ambition-comparison/PROTOCOL.md
  - specs/tasks/T1-AMBITION-COMPARE-PROTOCOL.md
dod_command: npm run typecheck
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `eval/ambition-comparison/PROTOCOL.md` shall state (a) the one question of the comparison, (b) the unit, an outcome family with its first typed request, (c) the two arms and that the model, its settings, the tools and the repository snapshot are the same in both.
  - R2. The protocol shall state the frame; (a) its sources and period, (b) each eligibility rule and exclusion, (c) the held-out rule, which excludes every pilot request identified by the plan's appendix, every request in a related pilot outcome family under the protocol's family rule, and every request typed at or after the experiment window's `from`, (d) the family rule, (e) the seed and the draw, (f) that a shortage of eligible families is reported and never repaired by a weaker rule.
  - R3. The protocol shall state the needs list of a task; (a) who lists the later needs and who audits labels and omissions, (b) the origin labels and that only `stated` and `knowable` needs enter the primary endpoint, (c) that the lists are frozen with a recorded hash before any arm runs.
  - R4. The protocol shall state the measures; (a) the primary endpoint, the share of frozen identifiable needs that an arm's plan covers with an outside check judged adequate, as a paired difference by task, (b) the guards reported apart, namely lost requirements of the request, unsupported additions, targets without a judge, card count, declared budgets, tokens and time, (c) that a review pass share is no measure of correctness here.
  - R5. The protocol shall state the scoring; (a) scorers blind to the arm, (b) a seeded item order, (c) decoy items from unrelated families and the decoy threshold, (d) the share of items scored twice and the agreement statistic.
  - R6. The protocol shall state the checks proved before any run; (a) each deterministic check rejects a fixture with a known omission, (b) each run is audited for writes, paths outside its snapshot and network use, (c) an invalid run is replaced at most once and both are reported.
  - R7. The protocol shall state the analysis; (a) the test and its two-sided 5% level, (b) the effect that counts as shown, fixed before any run, (c) the sensitivity of 30 families with 3 trials an arm and of 20 families with 1 trial an arm, (d) no interim look and no exclusion after a result is read.
  - R8. The protocol shall state what is frozen before execution; both arm references, the model and settings, the tasks, the needs lists, the checks and a counterbalanced order.
  - R9. The protocol shall state the two harness routes with the cost estimate of each, as the owner's decision, and that no experimental model call starts before the owner decides the route and the spending limits.
acceptance:
  - 1. Reviewer-verified against the diff. `eval/ambition-comparison/PROTOCOL.md` exists and states R1 (a) to (c) and R2 (a) to (f), with the pilot's count of 26 eligible requests among 175 candidates as the reason for R2 (f). [R1] [R2]
  - 2. Reviewer-verified against the diff. The protocol states R3 (a) to (c), R4 (a) to (c) and R5 (a) to (d). [R3] [R4] [R5]
  - 3. Reviewer-verified against the diff. The protocol states R6 (a) to (c), R7 (a) to (d) and R8, with the sensitivities 0.53 and 0.66 standard deviations of the task-level paired difference. [R6] [R7] [R8]
  - 4. Reviewer-verified against the diff. The protocol states R9 with the two estimates of the plan section Controlled comparison, and names no route as chosen. [R9]
  - 5. `npm run typecheck` exits 0, which runs the tree checks on documents. [R1] [dod arm 1]
depends_on: []
budget: 150
tdd: false
sweep: "Main c48dc4d7. `eval/` holds `text-ablation/` only; `eval/ambition-comparison/` is new. `tests/surface/text-inventory.test.ts` reads `eval/text-ablation` and fixed file lists at a base SHA, so a new directory under `eval/` does not reach it. `evals/` (with an s) holds the cases of `aidlc evals run`; this card adds none. No file under `.claude/`, `templates/` or `CLAUDE.md` names the new directory."
forbid: [network, credentials]
non_goals:
  - "the frame, the task packets, the validators and the arm binding; register the frame after this protocol merges, without waiting for the harness decision. Register the task packets after the frame reports its count and the owner chooses the harness; register the checks after the task packets, and the binding after the checks and the harness decision."
  - "any model call; this card writes one document"
  - "a choice of harness route or spending limit; both are owner decisions"
  - "a change of the keep rule of the live experiment; the comparison is a separate study"
hygiene: "Docs only, no RED. Estimate 120 lines for the protocol; budget 150. The plan section Controlled comparison and intent/ambition-study.md, section The pilot of 2026-12-09, hold every number the protocol cites. Lessons checked (docs/LESSONS.md, 2026-12-09)."
---

# T1-AMBITION-COMPARE-PROTOCOL

## Deliverable
`eval/ambition-comparison/PROTOCOL.md` fixes the question, the frame, the arms, the measures, the scoring, the checks and the analysis of the controlled comparison before any task is drawn.

## Context
The owner's brief of 2026-12-09: "The controlled comparison of outcome 4 stays as planned. Prepare its protocol, tasks and checks." This card writes the protocol. The frame, the tasks and the checks follow as later cards (`plans/ambition-step.md`, section 7).

The arms. Control: the planning directive of a goal outside the experiment window. Treatment: the same directive with the generated instruction, and the assessment checked by `validateAmbitionAssessment`. Each arm plans one historical request on a snapshot of the repository at the time of the request, with read-only tools, and produces plan points and card drafts. No arm writes code.

The pilot of 2026-12-09 used this method on 26 requests: seeded frame, later-ask lists frozen by hash, blind scoring against decoys. Its request times are the appendix of the plan and are held out.

The two planners recommend different sizes and harness routes. The protocol states both and chooses neither.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck
```
- Expected exit code: 0
- Assertion: the typecheck and the tree checks pass; items 1 to 4 are for the reviewer.

## PR summary
### What
The protocol of the controlled comparison.

### Why / Intent
Outcome 4 of `intent/ambition-study.md`. The protocol is fixed before tasks and runs exist, so no result can shape it.

### How / Behaviour
One new document. No code.

### System impact
None.

### Security
None.

### Tests and review
Docs only. The reviewer checks each statement of R1 to R9.

### Risk
Low.

### Ownership
`eval/ambition-comparison`.

### Docs
`eval/ambition-comparison/PROTOCOL.md`.
