---
id: T1-TEXT-PILOT-HARNESS
title: "T1-TEXT-PILOT-HARNESS: the text-audit pilot's frozen pre-registration, snapshot preparation, launch recipe, and scoring and decision functions with model-free tests (owner ruling P3)"
status: todo
branch: T1-TEXT-PILOT-HARNESS
plan_ref: plans/agent-text-audit.md#pilot-owner-ruling-p3-2026-12-12
allow_paths:
  - eval/text-ablation/pilot/prereg.md
  - eval/text-ablation/pilot/probes/**
  - eval/text-ablation/pilot/fixtures/**
  - eval/text-ablation/scripts/pilot.ts
  - eval/text-ablation/STATE.md
  - tests/surface/text-pilot.test.ts
  - specs/tasks/T1-TEXT-PILOT-HARNESS.md
dod_command: npm run typecheck && node --test tests/surface/text-pilot.test.ts tests/surface/text-inventory.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `eval/text-ablation/pilot/prereg.md` shall hold, as named sections, every item that section Pilot of the plan fixes before scored runs. The items are the pilot base SHA, the candidate table, the chosen task and its hidden probes with weights, and the worker prompt with the sanitized task definition. They also include the exact path lists of A and C, the common preparation with the excluded assertions, the score criteria, and the outcome rules. They also include the seed and run order, the caps, wall-clock and turn limits, and the continuation and retry rules. They end with the isolation allowlist, the launch recipe, the exposure method, and the substitutions for issue 914. It shall also record the selected inventory excerpts revalidated against the pilot base, the pilot-base reconciliation of files.csv, and the input/output schemas used by score, exposure and decide. The reconciliation is stored in prereg.md; the historical files.csv is unchanged.
  - R2. The candidate table shall hold at most five merged T0 cards that change `src/` behaviour, each with its reverse-apply result at the pilot base, its behavioural tests and the inventory claims it exercises, including loop obligations classed `restates`, and the reason the chosen task won.
  - R3. `node eval/text-ablation/scripts/pilot.ts snapshot --condition <A|C> --out <dir>` shall export the frozen pilot base into `<dir>`, a fresh repository with one commit. It shall apply the common preparation and reverse task patch, remove the listed solution traces, and exclude audit artifacts, hidden tests and solved build artifacts. For C it shall apply the exact transformations in prereg.md, including the root CLAUDE.md replacement, listed removals and text-only hook-entry removals. It shall refuse an `<dir>` inside the repository and exit non-zero if the snapshot contains the original card id or another listed solution trace.
  - R4. The common preparation shall set, identically in A and C: the state directory and worktree root inside the run directory, ship path `dry-run`, the networked reviewers disabled, and a deterministic offline reviewer fixture as `formalReview.command`, whose verdict binds the candidate it is given.
  - R5. `pilot.ts launch` shall build the session environment from the allowlist of `prereg.md` alone, run the worker command of the launch recipe through the runner of `src/probes/exec.ts`, pass the per-run budget and turn cap, end the process tree by pid at the wall-clock limit, and write the transcript outside the repository.
  - R6. `pilot.ts score --run <dir>` shall compute each criterion of section Pilot from evaluator results and loop events and receipts checked against the candidate identity. A transcript line alone shall earn no point. Missing evaluator evidence shall make that criterion `unavailable`. A receipt the worker did not produce shall score 0. The violations of section Pilot shall be recorded apart and add no point.
  - R7. `pilot.ts exposure --run <dir>` shall list, per agent-facing path, whether its content was received whole, received as an excerpt, only listed, not observed or unknown, with the event reference, from the sources that section Pilot names. Generated text shall be recorded separately. Positive observations cite their events; `not observed` and `unknown` cite the inspected evidence and its coverage or limitation. Unsupported shell output or ambiguous attribution remains `unknown`; the extractor does not parse arbitrary shell programs.
  - R8. `pilot.ts decide --scores <csv>` shall decide from the frozen CSV schema without consulting mutable run directories. The input shall retain every scored attempt, including unusable attempts, with condition, usability, contamination status, required-measurement availability and criterion results. It shall evaluate both A and C even when a condition has no rows. It shall apply INCONCLUSIVE before TARGETED_FOLLOWUP before NO_TARGETED_SIGNAL, print the outcome on its first line and its deciding criteria or reasons after it, and exit 0 for each valid outcome. Malformed input shall exit non-zero. Unresolved contamination or unavailable required measurements shall not be hidden by excluding an attempt from the usable-run totals.
  - R9. `eval/text-ablation/STATE.md` shall hold a section Pilot with the pilot base apart from the audit base, the pilot checklist, and the line that the Codex R3 review of this card replaces P3.3 for the pilot only. The existing audit `Base:` line and historical checklist remain unchanged. Use `Pilot base:` for the new base and `PILOT-` identifiers for the new checklist, preserving compatibility with the unchanged inventory validator.
  - R10. Each subcommand shall run only when `pilot.ts` is the process entry point, so that the test imports it and `npm run typecheck` covers it. The new test shall import pilot.ts and verify that import alone launches no command and writes no artifact.
  - R11. Before implementing the harness, the lane shall record in prereg.md the reused helpers, fixed-task implementation boundaries and estimated changed-line allocation within 900 lines. If reliable isolation, execution, measurement or cleanup requires a general experiment runner, semantic test-weakening detector, universal shell parser or new process supervisor, or cannot fit within this scope and budget, the lane shall STOP with a feasibility report in prereg.md. This is an incomplete card, not a passed DoD, and shall not release the run-card dependency.
  - R12. Repository changes shall remain within allow_paths. Agent-facing text, src files, existing tests and the historical inventory shall remain unchanged; snapshot-only preparation is permitted.
acceptance:
  - 1. A new test in `tests/surface/text-pilot.test.ts` builds snapshots A and C from a fixture repository with a fixture task patch and asserts that each snapshot has one commit, holds no trace, and differs only by the C list. It also asserts that `--out` inside the repository is refused and that a planted card id fails the trace search. [R3] [R4] [dod arm 2] It also asserts the root-file replacement and hook-entry changes, exclusion of audit artifacts, hidden tests and solved build artifacts, and all common configuration settings required by R4.
  - 2. A model-free test asserts that the launch environment equals the allowlist with no inherited variable, argv carries the budget and turn caps, and the shared runner receives the frozen wall-clock timeout and transcript destination outside the repository. Timeout and PID-based process-tree termination reuse the existing exec helper and its tests; launch adds no independent supervisor. [R5] [dod arm 2]
  - 3. Tests score fixture runs. A complete run scores each criterion. A run with no receipt scores 0 on that criterion. A run with no evaluator result for a criterion reports it `unavailable`. A ship before the review breaks the order criterion. A transcript-only DoD command earns no point. A change outside the allowed paths loses the scope points. [R6] [dod arm 2] Fixtures also reject stale or wrong-candidate DoD and review receipts, distinguish missing worker receipts from missing evaluator evidence, and cover tracked, untracked, deleted and renamed out-of-scope paths. Protected-file changes and the separately observed violations are recorded without adding points.
  - 4. A test feeds a fixture transcript and `InstructionsLoaded` log to `exposure` and asserts each of the five states with its event reference. [R7] [dod arm 2] Generated text is separate. Negative and unknown observations cite the inspected logs and explain their coverage limits.
  - 5. Fixture score tables cover fewer than three usable runs, an entirely absent condition, unresolved contamination despite sufficient usable rows, and unavailable required measurements; each gives INCONCLUSIVE. With complete uncontaminated measurements and three usable runs per condition, two failures of the same criterion in one condition give TARGETED_FOLLOWUP; otherwise the result is NO_TARGETED_SIGNAL. INCONCLUSIVE takes precedence over repeated failures. Valid outcomes exit 0; malformed input exits non-zero. [R8] [dod arm 2]
  - 6. Recorded in `prereg.md` and reviewer-verified: on snapshots of both conditions, the public verification command runs. The hidden probes fail on the reverted snapshot for the behavioural reason and pass with the reference patch. The trace search is clean. [R1] [R2] [R3]
  - 7. Reviewer-verified against the diff (this R3 is the pilot's design review): `prereg.md` meets R1 and R2 and covers task relevance, condition differences, measurement validity, isolation and caps; STATE.md meets R9. [R1] [R2] [R9] The reviewer verifies the R11 feasibility assessment and that implementation stayed within its boundaries. [R11]
  - 8. Importing pilot.ts executes no subcommand and writes no artifact; npm run typecheck covers the imported script. The diff names only allow_paths and satisfies R12; tests/surface/text-inventory.test.ts passes unchanged. [R10] [R12] [dod arm 1] [dod arm 2]
depends_on: []
budget: 900
tdd: true
sweep: "Main 977eee94. Plan section Pilot (owner ruling P3, 2026-12-12) fixes the design; Claude Opus 5.5 and Codex gpt-6-astra agreed it in rounds 1 to 3 (_local/factory-review-consensus/round3.out). Reuse: runner and process-tree stop in src/probes/exec.ts (line 260); DryRunShipPath; receipt fixtures in tests/scenarios/dod-receipt-required.test.ts; offline review scenarios under tests/scenarios. Module-level document reads: tests/surface/module-map.test.ts:7; mirror test tests/surface/mirror.test.ts:33. The typecheck configuration does not include eval/; the test import brings pilot.ts into it (issue 914, step 2). Issue 914 constraints 6, 7 and 11 apply unchanged. The budget is an estimate, not a measured draft."
non_goals:
  - "running a model session: card T1-TEXT-PILOT-RUN"
  - A general experiment runner, semantic test-weakening detector, universal shell parser or new process supervisor; R11 defines the feasibility STOP.
  - "a grading model, blinded packages, condition B, the prune rule, product-text deletion"
  - "changing a card of issue 912 or 913, or the text under audit"
hygiene: "Owner request of 2026-12-12 ('draft the text-audit pilot card'); design agreed by Claude Opus 5.5 and Codex gpt-6-astra in round 3, card text in round 4 (all amendments applied). Scheduled behind MyInspection lanes (ruling P4). The plan asks for no changelog fragment."
---

# T1-TEXT-PILOT-HARNESS

## Deliverable
The text-audit pilot's frozen pre-registration, both condition snapshots, a fixed launch recipe, and the scoring, exposure and decision functions, all tested without a model call.

## Context
The owner paused exhaustive classification (issue 912) and phase 2 (issue 913) on 2026-12-12 (ruling P3). One bounded pilot runs first. Plan section Pilot fixes its design. This card prepares the pilot; T1-TEXT-PILOT-RUN spends the money.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-pilot.test.ts tests/surface/text-inventory.test.ts
```
- Expected exit code: 0
- Assertion: automated acceptance checks pass; item 6 is recorded in prereg.md; reviewer checks in items 7 and 8 are satisfied. A feasibility STOP does not satisfy this DoD.
