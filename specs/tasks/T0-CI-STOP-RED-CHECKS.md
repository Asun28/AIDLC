---
id: T0-CI-STOP-RED-CHECKS
title: "The `ci` stop and the `CI_CLASSIFIED` event of an unclassified red GitHub gate name its red checks, with the failed step and job where the records give exactly one (issue 1492)"
status: merged
branch: T0-CI-STOP-RED-CHECKS
worktree: D:\wt\AIDLC\T0-CI-STOP-RED-CHECKS
allow_paths:
  - src/core/ci-red-checks.ts
  - src/core/quoted-text.ts
  - src/loop/card-ship-result.ts
  - tests/core/ci-observation.test.ts
  - tests/scenarios/ci-narrative.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-CI-STOP-RED-CHECKS.md
  - specs/tasks/T0-CI-STOP-RED-CHECKS.md
dod_command: npm run typecheck && node --test tests/core/ci-observation.test.ts tests/scenarios/ci-narrative.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a red gate observation gets class `unknown`, the card run shall add the descriptions of its checks to the end of the `ci` stop detail, after `; red: `, and to `CI_CLASSIFIED` as `red`.
  - R2. The descriptions shall follow gate order, name at most five checks, and end with `<n> more` when there are others.
  - R3. A description shall be the check name, and, WHERE exactly one check and one job record have that name, also `actions/runs/<run>/job/<job>` and the failed step, or `an unknown step` for a missing or blank step name.
  - R4. Each check and step name shall be a JSON string of its first 80 characters, followed by `...` when cut, with each control, format, line-separator and paragraph-separator character as `\uXXXX` or its JSON short form.
  - R5. Every class, evidence and rerun decision, and the stop and event of a timeout gate, another class or no observation, shall stay as they are.
  - R6. `docs/OPERATIONS.md`, row `ci` of the stop table, shall state (a) what R1 names, (b) the limit of five and (c) the condition of R3.
  - R7. The `src/core/` paragraph of `docs/ARCHITECTURE.md` shall state what `ci-red-checks.ts` and `quoted-text.ts` do.
  - R8. `changelog.d/T0-CI-STOP-RED-CHECKS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. tests/core/ci-observation.test.ts :: `T0-CI-STOP-RED-CHECKS acceptance 1` (ten rows, with missing step and job records, a blank step name, duplicate check and job names, and a timeout gate) [R2] [R3] [R4] [R5] [dod arm 2]
  - 2. tests/scenarios/ci-narrative.test.ts :: `T0-CI-STOP-RED-CHECKS acceptance 2` (an `unknown` gate that keeps its evidence, a `transient` and a `code-defect` gate) [R1] [R5] [dod arm 2]
  - 3. The other tests of both files pass unchanged. [R5] [dod arm 2]
  - 4. Attempt evidence: each mutant alone fails a new test: any class; no stop text; no event field; no evidence; a timeout gate; a shared check name; the first of two jobs; no limit of five; no `more`; a blank step name printed; no length limit; no `...`; each character class of R4 left raw. [R1] [R2] [R3] [R4] [R5]
  - 5. reviewer-verified against the diff: the texts of R6, R7 and R8. [R6] [R7] [R8]
depends_on: []
budget: 73
tdd: true
sweep: "`git grep -n CI_CLASSIFIED -- src` on 228dbb7e: only card-ship-result.ts writes it, and no reader refuses another field. T1-R3-PANEL (todo) shares that file, for the R3 dispatch, and both docs."
forbid:
  - network
  - "a change to `classifyCiFailure`, `classifyCiObservation`, `canRerun` or the ship path"
non_goals:
  - "more than three job records: the ship path reads at most three, so a later check is named alone"
  - "the log excerpt of a job: it stays on the pull request"
doc_sync: none
---

# T0-CI-STOP-RED-CHECKS

Issue: 1492

## Deliverable
The stop names what failed: `unclassified failure: diagnose before any rerun; red: "check" at step "Run npm run bench -- --check" (actions/runs/123/job/456)`.

## RED
On the base with a stand-in `redChecks` that returns `[]`, nine of the ten rows of acceptance 1 and acceptance 2 fail on their assertion. The timeout row pins what stays.
