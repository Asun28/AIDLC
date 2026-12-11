---
id: T1-TEXT-PILOT-RUN
title: "T1-TEXT-PILOT-RUN: the text-audit pilot's two dry runs and six scored runs, with the score, exposure and spend records and the report of the decision (owner ruling P3)"
status: todo
branch: T1-TEXT-PILOT-RUN
plan_ref: plans/agent-text-audit.md#pilot-owner-ruling-p3-2026-12-12
allow_paths:
  - eval/text-ablation/pilot/scores.csv
  - eval/text-ablation/pilot/reach.csv
  - eval/text-ablation/pilot/runs.csv
  - eval/text-ablation/pilot/REPORT.md
  - eval/text-ablation/pilot/prereg.md
  - eval/text-ablation/STATE.md
  - specs/tasks/T1-TEXT-PILOT-RUN.md
dod_command: npm run typecheck && node --test tests/surface/text-pilot.test.ts && node eval/text-ablation/scripts/pilot.ts decide --scores eval/text-ablation/pilot/scores.csv
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Before this card is dispatched, dispatch evidence shall record the owner's explicit US$70 aggregate-cap confirmation, its timestamp, the owner's words and a reproducible reference to the original owner statement. The lane shall verify that evidence before starting any model session and copy its reference into runs.csv. A lane-authored assertion or CSV row order alone is not approval evidence.
  - R2. The lane shall run one unscored dry run per condition. It shall show loop execution, isolation, accounting, continuation accounting and cleanup, and record each in `runs.csv`. An infrastructure correction found by a dry run shall go into `prereg.md` as a dated deviation before the first scored run, and `prereg.md` shall not change after it. Permitted corrections under this card are launch-recipe or infrastructure settings documented in prereg.md; they shall not change the task, conditions, probes, score criteria or outcome rules. If scripts, probes, fixtures or tests require changes, stop before scored execution and return the defect to the harness scope. Do not repair those files under this card. Record the commit that freezes the corrected protocol before the first scored session.
  - R3. The lane shall attempt the six planned scored runs sequentially in the frozen order, behind MyInspection work and only while no orch lane runs, using pilot.ts launch. Before every session, including dry runs, continuations and replacements, it shall record the applicable reservation and check that reconciled spend plus outstanding reservations plus the new reservation does not exceed US$70. It shall start no session while prior spend is unreconciled. Continuations share their worker run's US$10 cap. Replacements follow the frozen limits; cap exhaustion and task failure are scored outcomes, not retry reasons. If the remaining runs cannot proceed within these constraints, retain the completed evidence and report INCONCLUSIVE.
  - R4. `runs.csv` shall hold one row per session with the run id, condition, order position, start and end time, CLI version, returned model identity, cost, turns, cap hit, continuations, validity, replacement of, and the reference of the raw evidence kept outside the repository. Each row shall also identify its dry-run or scored role, owner-approval reference, launch reservation and timestamp, cumulative run spend and reconciliation evidence. Retain failed and unusable attempts. Reservation and continuation accounting shall avoid double-counting cumulative cost.
  - R5. scores.csv shall retain the score output and decision-status fields for every scored attempt, including unusable attempts, in the harness's frozen schema. reach.csv shall retain exposure output for every attempted run in both conditions. The tables shall reconcile by run id with runs.csv; excluded attempts shall retain their exclusion reasons, contamination status and required-measurement availability.
  - R6. `REPORT.md` shall give every criterion score, totals, medians, ranges, cap hits, costs and deviations. It shall give the outcome `pilot.ts decide` prints, with its deciding criteria. It shall name at most one bounded follow-up tied to a concrete failure, and the product files with their exposure for the owner's rulings (ruling D1 (b)).
  - R7. STATE.md section Pilot shall record each checklist item's actual status and evidence. Mark only completed items done; retain incomplete items and their reasons when the result is INCONCLUSIVE.
acceptance:
  - 1. Reviewer-verified against the original owner statement and dispatch evidence: cap approval preceded dispatch and every session launch. runs.csv retains the two dry-run records and every scored attempt, continuation and replacement, with launch reservations and reconciled spend. Six usable scored runs are required for a conclusive outcome. Fewer than three usable runs in either condition, unresolved contamination or unavailable required measurements produce INCONCLUSIVE without discarding attempt records. Replacements are at most one per infrastructure-invalid run and two overall; total execution cost, including dry runs, continuations and replacements, is at most US$70. [R1] [R2] [R3] [R4] [R5]
  - 2. Reviewer-verified: dry-run evidence demonstrates loop execution, isolation, accounting, continuation accounting and cleanup before scored execution. Any prereg.md changes satisfy R2 and are included in the recorded freeze commit preceding the first scored session. [R2]
  - 3. The committed scores.csv reconciles with runs.csv and contains every decision input required by the frozen schema. DoD arm 3 exits 0 on that file, and its printed outcome and deciding reasons match REPORT.md, including for INCONCLUSIVE. [R4] [R5] [R6] [dod arm 3]
  - 4. Reviewer-verified: `REPORT.md` meets R6, proposes no deletion, and closes or resumes no card of issue 912 or 913. [R6] STATE.md accurately records completed and incomplete pilot checklist items with evidence. [R7]
  - 5. Scope: the diff names only the allow_paths; no transcript or raw evidence is committed; the tests pass with no line changed. [dod arm 1] [dod arm 2] [R4]
depends_on: [T1-TEXT-PILOT-HARNESS]
budget: 250
tdd: false
sweep: "Main 977eee94. Plan section Pilot (owner ruling P3, 2026-12-12). Caps: US$10 per worker run with at most two continuations, US$2 per dry run, US$70 aggregate; six runs and two dry runs reserve US$64. Issue 914 constraint 11 applies: no script fed to an interpreter on standard input; no process left running, stopped by pid and named in the report. The budget is an estimate."
non_goals:
  - "a grading model, blinded packages, condition B, the prune rule, product-text deletion"
  - "acting on the outcome: the follow-up the report names becomes a card only by the owner's request"
  - "raising a cap after scores are seen"
hygiene: "Owner request of 2026-12-12. Dispatch needs the owner's US$70 cap confirmation (R1) and a window with no orch lane. Scheduled behind MyInspection lanes (ruling P4). The plan asks for no changelog fragment."
---

# T1-TEXT-PILOT-RUN

## Deliverable
The pilot's execution records for six planned scored runs and two dry runs, including unsuccessful or unusable attempts, with score, exposure and spend records and REPORT.md containing the outcome printed by pilot.ts decide.

## Context
T1-TEXT-PILOT-HARNESS froze the protocol and built the tools. This card spends at most US$70 of model sessions, within the owner's confirmed cap.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-pilot.test.ts && node eval/text-ablation/scripts/pilot.ts decide --scores eval/text-ablation/pilot/scores.csv
```
- Expected exit code: 0
- Assertion: the printed outcome matches `REPORT.md`.
