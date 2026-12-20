---
id: T0-CARD-CI-OBSERVATION
title: "The card runner classifies a GitHub CI failure, and takes its rerun run id, from the typed ciObservation alone (issue 1116)"
status: todo
branch: T0-CARD-CI-OBSERVATION
worktree: D:\wt\AIDLC\T0-CARD-CI-OBSERVATION
allow_paths:
  - src/loop/card-ship-result.ts
  - tests/scenarios/ci-narrative.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-CARD-CI-OBSERVATION.md
  - specs/tasks/T0-CARD-CI-OBSERVATION.md
dod_command: npm run typecheck && node --test tests/scenarios/ci-narrative.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-rerun.test.ts tests/infra/github-ship.test.ts tests/core/ci-observation.test.ts tests/core/ci-policy.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a `ci-red` or `ci-timeout` result carries `ciObservation`, `applyShipResult` shall classify it with `classifyCiObservation` and the configured `ci.transientSteps` and `ci.scanSetupSteps`, and read no `ciEvidence` or receipt text.
  - R2. WHEN such a result carries `ciObservation`, `applyShipResult` shall take the rerun run id from the first job of the observation, else `ship-<operation id>`.
  - R3. WHEN the GitHub ship path's check-run read fails until the CI timeout, the card runner shall keep the CI wait on the PR, whatever the error text.
  - R4. WHEN a `ci-red` or `ci-timeout` result carries no `ciObservation`, `applyShipResult` shall classify it, and read its run id, from `ciEvidence`, else from the receipt, as before.
  - R5. `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` shall state the rules of R1 to R4 and the scan setup exemption of a `ciObservation`, as the Docs section lists them.
  - R6. `changelog.d/T0-CARD-CI-OBSERVATION.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `T0-CARD-CI-OBSERVATION acceptance 1` of `tests/scenarios/ci-narrative.test.ts`, three rows of the Test cases section, passes: each row reads `ciEvidence` zero times. RED on T0-SHIP-CI-OBSERVATION: each row gets `build`, class `code-defect` and one read. [R1] [R2] [R3] [dod arm 2]
  - 2. The T0-SHIP-CI-NARRATIVE tests of `ci-narrative.test.ts` pass, now through `ciObservation`. Every test of `ci-wait-resume.test.ts` and `ci-rerun.test.ts`, whose results carry no `ciObservation`, passes. Every test of `github-ship.test.ts`, `ci-observation.test.ts` and `ci-policy.test.ts` passes; the last reads docs/OPERATIONS.md. [R1] [R4] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants section, applied alone, fails the tests it names. [R1] [R2] [R3] [R4]
  - 4. Reviewer-verified against the diff: R5, each statement of the Docs section. [R5]
  - 5. The changelog fragment meets R6, and `tests/surface/changelog-fragments.test.ts` passes. [R6] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included, `tests/surface/card-runner-family.test.ts` among it. [dod arm 1]
depends_on: [T0-SHIP-CI-OBSERVATION]
budget: 45
tdd: true
diagnosis:
  root_cause: "After T0-SHIP-CI-NARRATIVE, `applyShipResult` still classifies the printed `ciEvidence` lines (src/loop/card-ship-result.ts:390-392) and reads the run id with a regex on them (:394). Display text decides both, as option A of issue 1116 says, and an unreadable check-run read passes its error text to the log patterns."
  same_class: "`aidlc ci classify --log` (src/cli/main.ts:1551) classifies a file an operator gives: it stays on the text classifier. The scaffold and dry-run paths set no `ciObservation`: R4 keeps their reading."
sweep: "At `grep -n` on 7f1d4d8f: the CI branch of `applyShipResult` at src/loop/card-ship-result.ts:387-443; docs/OPERATIONS.md:963 and the outcome map at docs/ARCHITECTURE.md:265 (:967 and :267 on 476a31ca) state the T0-SHIP-CI-NARRATIVE rule. card-ship-result.ts is a card runner file, 50477 bytes on 7f1d4d8f, under the 53000-byte cap of rule A9; the prototype adds 345. `aidlc cards impact` output: impact-4.txt."
forbid: [network]
non_goals:
  - "removing `ciEvidence` from `ShipResult` or the ship path: library callers may read it, and R4 reads it for a result without `ciObservation`"
  - "`aidlc ci classify --log` and the scaffold receipt: the text classifier, unchanged"
  - "choosing the run of an evidenced job over the first job: the first job is the run the text reading took, the first `runs/<id>`"
hygiene: "Issue 1116. Prototype on the T0-SHIP-CI-OBSERVATION prototype over 7f1d4d8f: 41 changed lines outside the card file (src 15, the test 19, the docs 6, the fragment 1). Budget 45. RED, Windows, Node 22.23.1: the three new tests fail with `build`, `code-defect` and one `ciEvidence` read (red-4.txt). Lessons checked (docs/LESSONS.md, ten newest): T1-RUNNER-SPLIT-ATTEMPT (card-ship-result.ts is a card runner file: run every test that `cards impact` lists for it, and every test naming a CI outcome, before R3; impact-4.txt, impact-tests-4.log); T1-TEXT-PILOT-EGRESS (the tests check what the runner does with the observation, not only the field); T0-EVALS-EXIT-LOAD (mutants run alone, restored after each)."
doc_sync: "docs/OPERATIONS.md, Ship gates (GitHub ship path), the scan setup paragraph and the paragraph of T0-SHIP-CI-NARRATIVE; docs/ARCHITECTURE.md, the card runner outcome map and its scan setup clause; changelog.d/T0-CARD-CI-OBSERVATION.md."
---

# T0-CARD-CI-OBSERVATION

Issue: 1116

## Deliverable
The card runner classifies a GitHub ship's `ci-red` or `ci-timeout`, and takes its rerun run id, from `ciObservation` alone. No line of the ship output decides either. A result without the field is read as before.

## Decision
The owner's ruling of 2026-12-18 kept issue 1116 open for the typed CI observation, and FINAL-REPORT.md carries #1116 as an owner item. On 2026-12-20 the owner asked for Codex's solutions on all open issues ("25 issues left ask codex for solutions"). Codex's solution, section "### #1116" of `_local/orch-2026-12-19/solutions/answer-A1.txt`, is the decision: class READY, four cards in order. The second is split in two for the size cap. This card is the last: "consume observations and typed run identity in `card-ship-result.ts`, extend scenarios and synchronize loop documentation". The instruction settles the owner question, and the solution sets the design. This card closes issue 1116.

## Test cases
Acceptance 1 wraps the `ship` of the T0-SHIP-CI-NARRATIVE rig, card T1-LINT. The wrapper puts `AssertionError: expected 1 to equal 2` and `[CI-GATE-LOG] actions/runs/7/job/1` before `ciEvidence` and the receipt. Its `ciEvidence` is a getter that counts each read; every row expects none.
- Pending checks at the CI timeout: `wait`, class `unknown`, no rerun.
- The check-run read gives no `check_runs` array until the CI timeout: `wait`, class `unknown`, no rerun.
- Job 456 of run 123 failed at `Set up job`: `ship`, class `transient`, one rerun of run `123`.

## Mutants
| Id | Change in `applyShipResult` | Fails |
|---|---|---|
| C1 | the text classifier decides with `ciObservation` too | the three rows of acceptance 1 |
| C2 | the run id read from the text with `ciObservation` too | the three rows of acceptance 1 (each reads `ciEvidence`) |
| C3 | an observation with no check falls back to the text | the unreadable-read row |
| C4 | the configured steps not passed to `classifyCiObservation` | three card runner tests of `github-ship.test.ts` (T0-CI-RED-LOGS-2 acceptance 3, T0-CI-RED-LOGS-BOUNDS acceptance 4, T0-CI-STEP-NAMED acceptance 2) |
| C5 | a result without `ciObservation` classified from no text | three tests of `ci-wait-resume.test.ts` |
| C6 | the fallback text built with `ciObservation` too | the three rows of acceptance 1 |

## Docs
`docs/OPERATIONS.md`, the T0-SHIP-CI-NARRATIVE paragraph of Ship gates, states: (a) the card runner classifies a GitHub CI failure, and reads its run id, from `ciObservation`; (b) it holds the red or pending checks and each Actions job read, with run and job ids, failed step and step lines; (c) only the step lines are log text, so no output line decides the class; (d) the run id is that of the first job; (e) a timeout with no check list is `unknown` whatever its error text; (f) a result without `ciObservation` is read from `ciEvidence`, else from its receipt whole. (g) The scan setup paragraph says that for a `ciObservation`, `classifyCiObservation` reads its conditions from the records, not from gate lines: a `red` gate, resolved checks that are `completed` and not `success`, jobs and steps in the printed form, and a unique check with one job at a listed step. Its text conditions are stated for classified text. `docs/ARCHITECTURE.md`, the outcome map: (a), (d) and (f); its scan setup clause: (g) in short.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered first, so the PR changes this file by run records only. The prototype changes 41 lines outside this file. Recent card PRs wrote 32 to 52 lines of run records, most 39 to 43. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ci-narrative.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-rerun.test.ts tests/infra/github-ship.test.ts tests/core/ci-observation.test.ts tests/core/ci-policy.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: acceptance 1 passes, every existing test of the DoD files passes unchanged, and the typecheck and `check:tree` are clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1116/`, Windows 11, Node 22.23.1: `red-4.txt`, `dod-4.txt`, `mutants-4.txt` (table `mutants-4.json`), `impact-tests-4.log`, `validate-4.txt`, prototype `proto-4.diff` on top of `proto-3.diff`, Codex round answers `answer-<n>.txt`.

## PR summary
### What
The card runner classifies a GitHub `ci-red` or `ci-timeout`, and takes its rerun run id, from `ciObservation` alone. A result without it is read as before.
### Why / Intent
Issue 1116, card 5 of 5: printed text must not decide the CI class or the run id.
### How / Behaviour
`applyShipResult` calls `classifyCiObservation` with the configured steps when the result has `ciObservation`. The run id is the first job's run, else `ship-<operation id>`. Otherwise it classifies `ciEvidence`, else the receipt.
### System impact
A GitHub CI failure can get another class when the ship output text disagreed with the records.
CLI/API/state compatibility: no command, exit code or stored record changes.
Performance and resource lifetime: Not applicable: no new call, file or process.
Concurrency and locking: Not applicable: no lock changes.
### Security
Permissions and trust boundaries: Not applicable: no new path runs.
Untrusted input: card IDs, accounts, bases and forged output lines no longer reach the log patterns.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.
### Tests and review
Acceptance 1 of `tests/scenarios/ci-narrative.test.ts` forges a failing test and run 7 in the text and counts `ciEvidence` reads.
Failure cases: pending checks at the timeout, an unreadable check-run read, a failed `Set up job` step.
Evidence and verification limits: DoD passed on Windows 11, Node 22.23.1. Linux runs in CI only.
### Risk
Low: scaffold and dry-run results keep the text path.
Failure and detection: a wrong class fails acceptance 1 or the CI tests of the DoD.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-CARD-CI-OBSERVATION, goal g-20261220204423-e745f1, issue 1116.
### Docs
`docs/OPERATIONS.md` Ship gates and `docs/ARCHITECTURE.md` outcome map state the rules.

## Attempt evidence
RED ec43cc12: the three rows fail at `deepStrictEqual` with `build`, `code-defect` and one `ciEvidence` read. Guard sweep: C1 to C6 applied alone fail as the Mutants table names. The test files of `impact-tests-4.list`: 3102 pass, 0 fail.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 5, 6 | DoD | pass |
| 3 | C1 to C6 applied alone | pass |
| 4 | Docs section statements in the diff | for R3 |
