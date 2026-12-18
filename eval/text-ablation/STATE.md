# Agent-text audit: state

Plan: `plans/agent-text-audit.md`. Owner's task: the plan appendix. Card of this frame: `specs/tasks/T1-TEXT-INVENTORY-FRAME.md`.

## Base
Every size, group, copy and unit count of `files.csv` is read from this commit with `git ls-tree` and `git cat-file`.

Base: 183f90d40667dae5b35f96d7533526250d279d18

## Baseline at the base
The repository has no linter. `npm run check` runs the typecheck (`npm run typecheck`) and then the full test suite.

Baseline: npm run check | exit 0 | ℹ fail 0
Baseline: npm run build | exit 0 | > node scripts/build.ts
Baseline: npm run bench -- --check | exit 0 | bench: every count within its ceiling (6 journeys)

Each result line is the output line that states the outcome. `npm run check` ends its summary with `ℹ tests 7875`, `ℹ pass 7829`, `ℹ fail 0`, `ℹ skipped 46` and a duration line. `npm run build` prints no line after its script line. `npm run bench -- --check` adds one advisory line after its result: `bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet`.

No prompt-audit file exists at `eval/text-ablation/prompt-audit.md`.

## Checklist
- [x] P1.1 Build, test, lint and typecheck commands with their results at the base, in section Baseline
- [x] P1.2 Every in-scope file with its bytes, group, reach and claim-unit count, in `files.csv`
- [ ] P1.3 Each file split into claims, each claim with one class and its evidence
- [ ] P1.4 `inventory.csv` filled, with byte totals per file and per class
- [ ] P2.1 The smallest reliable check for each enforceable claim
- [ ] P2.2 Each check proved on the tree and on a deliberate violation, recorded in the inventory
- [ ] P2.3 The new checks wired into the commands CI runs
- [ ] P2.4 Restates, stale and converted prose deleted; old-model items deleted or rewritten
- [ ] P2.5 The root instruction files cut to what no check catches
- [ ] P2.6 Two text guards: a size budget per always-loaded file and an old-model pattern check
- [ ] P2.7 The full suite run, no worse than the baseline
- [ ] P3.1 `prereg.md` drafted: tasks, rubric, conditions A, B and C, prune rule, run settings, re-run policy
- [ ] P3.2 Isolation built and checked: snapshots, condition diffs, explicit environment, dry runs
- [ ] P3.3 Judge design review of `prereg.md`, fixes, then `prereg.md` committed and frozen
- [ ] P3.4 Replicates run in the pre-registered interleaved order
- [ ] P3.5 Leak audit of every run
- [ ] P3.6 Grading: automated points, blinded packages, judge sessions, scores and decision
- [ ] P4.1 The decision applied and the full suite run
- [ ] P4.2 For each agent-facing file, how it reached the model during the runs
- [ ] P4.3 Each failure mode seen in two or more runs turned into a check, or reported
- [ ] P4.4 `REPORT.md` written, with the same summary in the final message

## Pilot
Owner ruling P3 of 2026-12-12 runs one bounded pilot before the checklist above continues. Plan: section Pilot. Pre-registration: `eval/text-ablation/pilot/prereg.md`.

Pilot base: dcf40990bf13d064632596be17167c72370dc473

The audit base above stays the base of `files.csv` and the inventory. The pilot base is the tree of the pilot snapshots.
The Codex R3 review of card T1-TEXT-PILOT-HARNESS replaces item P3.3 for the pilot only.

- [ ] PILOT-1 `prereg.md` frozen: the R3 review of T1-TEXT-PILOT-HARNESS passed
- [ ] PILOT-2 Two dry runs, one per condition, prove loop execution, isolation, accounting and cleanup
- [ ] PILOT-3 Six scored runs in the pre-registered order, within the caps
- [ ] PILOT-4 `scores.csv`, `reach.csv`, the spend and status records and the decision of `pilot.ts decide`
- [ ] PILOT-5 `REPORT.md` with every score, the outcome and at most one bounded follow-up
