---
id: T0-CI-OBSERVATION-POLICY
title: "A typed CI observation is transient only on the structured evidence and resolved records the text classifier requires (issue 1116)"
status: todo
branch: T0-CI-OBSERVATION-POLICY
worktree: D:\wt\AIDLC\T0-CI-OBSERVATION-POLICY
allow_paths:
  - src/core/ci-policy.ts
  - tests/core/ci-observation.test.ts
  - changelog.d/T0-CI-OBSERVATION-POLICY.md
  - specs/tasks/T0-CI-OBSERVATION-POLICY.md
dod_command: npm run typecheck && node --test tests/core/ci-observation.test.ts tests/core/ci-policy.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `classifyCiObservation` shall take the option `transientSteps` of `classifyCiFailure`, with the same default.
  - R2. WHEN no security or code evidence exists, `classifyCiObservation` shall return `transient` only if no check is unresolved, the gate has a red check and every red check is evidenced.
  - R3. A check shall be unresolved when its name is blank, or when the gate is `red` and the check has no conclusion.
  - R4. A red check shall be evidenced only when no other check has its name, and its conclusion is `startup_failure` or its step is listed in `transientSteps`.
  - R5. A check's step shall count only when exactly one job names the check and that job's step has the conclusion `failure`.
  - R6. `changelog.d/T0-CI-OBSERVATION-POLICY.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/core/ci-observation.test.ts`, acceptance 1 of T0-CI-OBSERVATION-POLICY: each case of the Test cases section gets its class, the evidence of its printed lines and the `failedJobs` it names. The printed lines get the same class, except the one case the section names. RED on T0-CI-OBSERVATION-CONTRACT: the four `transient` cases fail. [R1] [R2] [R3] [R4] [R5] [dod arm 2]
  - 2. Attempt evidence: each mutant of the Mutants section, applied alone, fails the cases it names. [R2] [R3] [R4] [R5]
  - 3. The cases of T0-CI-OBSERVATION-CONTRACT keep their class, evidence and `failedJobs`. No line of `tests/core/ci-policy.test.ts` changes, and it passes. [dod arm 2]
  - 4. The changelog fragment meets R6, and `tests/surface/changelog-fragments.test.ts` passes. [R6] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CI-OBSERVATION-CONTRACT]
budget: 50
tdd: true
sweep: "The rules mirrored, at `grep -n` on 7f1d4d8f: an unresolved red line at src/core/ci-policy.ts:140 (a blank name, or a red element with no string conclusion); `evidenced` at :341; the transient condition at :368, unique red names included. The pinned text cases: tests/core/ci-policy.test.ts:49-215 (T0-CI-RERUN-STRUCTURED)."
forbid: [network]
non_goals:
  - "the scan setup exemption and the record checks it needs: T0-CI-OBSERVATION-SCAN; until then a red scan check stays `security`"
  - "a check with two job records: neither record counts, where the text classifier reads any step line of the check; the ship path reads one job record per check run, so only a malformed observation holds two"
  - "setting or reading `ciObservation`: T0-SHIP-CI-OBSERVATION and T0-CARD-CI-OBSERVATION"
  - "`classifyCiFailure` and `aidlc ci classify --log`: unchanged"
hygiene: "Issue 1116. Prototype on the T0-CI-OBSERVATION-CONTRACT prototype over 7f1d4d8f: 46 changed lines outside the card file (src 16, the test 29, the fragment 1). Budget 50. RED, Windows, Node 22.23.1: 4 of 21 tests fail (red-2.txt). Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (mutants run alone, restored after each); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base)."
doc_sync: "none: no loop behaviour changes. T0-CARD-CI-OBSERVATION updates docs/OPERATIONS.md and docs/ARCHITECTURE.md."
---

# T0-CI-OBSERVATION-POLICY

Issue: 1116

## Deliverable
`classifyCiObservation` gives the `transient` class by the rules of `classifyCiFailure`, read from typed records. A blank name or a red check with no conclusion denies every rerun. A repeated name earns no rerun, and a check with more than one job earns none from a step.

## Decision
The owner's ruling of 2026-12-18 kept issue 1116 open for the typed CI observation, and FINAL-REPORT.md carries #1116 as an owner item. On 2026-12-20 the owner asked for Codex's solutions on all open issues ("25 issues left ask codex for solutions"). Codex's solution, section "### #1116" of `_local/orch-2026-12-19/solutions/answer-A1.txt`, is the decision: class READY, four cards in order. This card is the first half of the second, "classification parity for security, transient and ambiguous records". It covers the transient rule; T0-CI-OBSERVATION-SCAN covers the scan setup exemption. The split keeps each PR within 99 lines. The instruction settles the owner question, and the solution sets the design.

## Design
T0-CI-OBSERVATION-CONTRACT never returns `transient`. This card adds the rule and the guards the text classifier applies before it. The text classifier denies every rerun when a red line is unresolved: a blank name, or a red element with no conclusion. This card reads the same from the records. A pending check of a timeout has no conclusion and stays resolved, as on a printed timeout line. A repeated name denies the rerun, as the text's unique-name test does. The ship path reads one job record per check run. So a check with two job records arises only from a malformed observation: this card counts neither record, where the text classifier reads any step line.

## Test cases
Acceptance 1 adds 12 observations, each with its `failedJobs`. Marked (RED) fail on T0-CI-OBSERVATION-CONTRACT.
- `transient`: a job failed at `Set up job` (RED); a `startup_failure` with no job (RED); a failed step listed in `transientSteps: ['Run npm ci']` (RED); a `startup_failure` beside a pending check at a timeout (RED).
- `unknown`: a project step beside `socket hang up`; a listed step that succeeded; a second red check with no evidence; a required skipped check beside a `startup_failure`; two red checks of one name with one job at `Set up job`; a blank name with `startup_failure`; a completed red check with no conclusion, its job at `Set up job`.
- `unknown`, printed lines `transient`: one red check with two job records, one at `Set up job`.

## Mutants
| Id | Change in `classifyCiObservation` | Fails |
|---|---|---|
| P1 | a blank name is not unresolved | blank name |
| P2 | a repeated name counts | two checks of one name |
| P3 | the first of several jobs counts | two job records |
| P4 | a listed step counts whatever its conclusion | the step that succeeded |
| P5 | `transientSteps` ignored | `Run npm ci` |
| P6 | `startup_failure` not counted | the two `startup_failure` rows |
| P7 | some red check evidenced, not every | the second check; the skipped check |
| P8 | a red gate counts only failed conclusions | the skipped check; no conclusion; the skipped scan of T0-CI-OBSERVATION-CONTRACT |
| P9 | a red check with no conclusion is not unresolved | no conclusion |
| P10 | a pending check of a timeout is unresolved | `startup_failure` beside a pending check |
| P11 | excerpt text grants a rerun | the project step |
| P12 | unresolved checks ignored | blank name; no conclusion |

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered first, so the PR changes this file by run records only. The prototype changes 46 lines outside this file. Recent card PRs wrote 32 to 52 lines of run records, most 39 to 43. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/ci-observation.test.ts tests/core/ci-policy.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the 21 tests pass, ci-policy.test.ts passes unchanged, and the typecheck and `check:tree` are clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1116/`, Windows 11, Node 22.23.1: `red-2.txt`, `dod-2.txt`, `mutants-2.txt` (script `mutants.sh`, table `mutants-2.json`), `validate-2.txt`, prototype `proto-2.diff` on top of `proto-1.diff`, Codex round answers `answer-<n>.txt`.

## PR summary
### What
`classifyCiObservation` now returns `transient` and takes the `transientSteps` option of `classifyCiFailure`. No caller uses it yet.
### Why / Intent
Issue 1116, card 2 of 5: a typed observation gets the class its printed lines get, `transient` included.
### How / Behaviour
Every red check needs a unique name and a `startup_failure` or a failed listed step of its one job. A blank name, or a red-gate check with no conclusion, denies `transient`.
### System impact
No caller uses the function yet, so no class changes.
CLI/API/state compatibility: one optional parameter; no record changes.
Performance and resource lifetime: Not applicable: a pure function.
Concurrency and locking: Not applicable: no state.
### Security
Permissions and trust boundaries: Not applicable: no new path runs.
Untrusted input: records are compared only; excerpt text never grants `transient`.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.
### Tests and review
`tests/core/ci-observation.test.ts` compares 13 new observations with `classifyCiFailure` on their printed lines.
Failure cases: blank names, repeated names, two job records, a succeeded step, pending and skipped checks.
Evidence and verification limits: DoD passed on Windows 11, Node 22.23.1. Linux runs in CI only.
### Risk
Low: no caller yet.
Failure and detection: a class that differs from the text classifier fails the parity test.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-CI-OBSERVATION-POLICY, goal g-20261220104428-9c054c, issue 1116.
### Docs
Not applicable: no loop behaviour changes (`doc_sync`).

## Attempt evidence
RED b6177dae: on the merged code the four `transient` cases fail at `deepStrictEqual`, 19 pass. P1 to P12 applied alone fail the cases the Mutants table names. Guard sweep: G1 no `red.length > 0` fails the RUFF timeout case; G2 no `trim` fails the blank name; G3 no lower-casing fails the added `STARTUP_FAILURE` case.

| Item | Proof | Result |
|---|---|---|
| 1, 3 | DoD: `ci-observation.test.ts` 24 tests, `ci-policy.test.ts` unchanged | pass |
| 2 | P1 to P12 applied alone | pass |
| 4 | DoD: `changelog-fragments.test.ts` | pass |
| 5 | DoD: typecheck and `check:tree` | pass |
