---
id: T0-CI-OBSERVATION-SCAN
title: "A typed CI observation exempts a scan check that failed installing its scanner only on the records the text classifier requires (issue 1116)"
status: todo
branch: T0-CI-OBSERVATION-SCAN
worktree: D:\wt\AIDLC\T0-CI-OBSERVATION-SCAN
allow_paths:
  - src/core/ci-policy.ts
  - tests/core/ci-observation.test.ts
  - changelog.d/T0-CI-OBSERVATION-SCAN.md
  - specs/tasks/T0-CI-OBSERVATION-SCAN.md
dod_command: npm run typecheck && node --test tests/core/ci-observation.test.ts tests/core/ci-policy.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `classifyCiObservation` shall take the option `scanSetupSteps` of `classifyCiFailure`, with the same default.
  - R2. WHEN the gate is `red` and every record is in the printed form, a failed scan check whose counted step is listed in `scanSetupSteps` shall give no security hit.
  - R3. Every record shall be in the printed form only when no check is unresolved and every check is `completed` with a conclusion other than `success`.
  - R4. Every record shall be in the printed form only when every job has a non-blank check and a job id of digits with no leading zero.
  - R5. Every record shall be in the printed form only when every job's step is null, or has a positive safe-integer number, a non-blank name and the conclusion `failure`.
  - R6. For each exempt check, `classifyCiObservation` shall add the `scan-setup:` evidence line `classifyCiFailure` adds for it.
  - R7. Scanner output in an excerpt shall remain a security hit beside an exempt scan check.
  - R8. `changelog.d/T0-CI-OBSERVATION-SCAN.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/core/ci-observation.test.ts`, acceptance 1 of T0-CI-OBSERVATION-SCAN: each case of the Test cases section gets its class, the evidence of its printed lines and the `failedJobs` it names. RED on T0-CI-OBSERVATION-POLICY: the two cases the section marks fail. [R1] [R2] [R3] [R4] [R5] [R6] [R7] [dod arm 2]
  - 2. `T0-CI-OBSERVATION-SCAN acceptance 2` of the same file passes: beside a red check whose job `0789` had no record read, a scan check at its install step is `security`. The lines printed for it hold no step line for that job and are `unknown`. It pins the divergence of the non_goals, so it passes on T0-CI-OBSERVATION-POLICY too. [R4] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants section, applied alone, fails the cases it names. [R2] [R3] [R4] [R5] [R6] [R7]
  - 4. The tests of T0-CI-OBSERVATION-CONTRACT and T0-CI-OBSERVATION-POLICY keep their class, evidence and `failedJobs`. No line of `tests/core/ci-policy.test.ts` changes, and it passes. [dod arm 2]
  - 5. The changelog fragment meets R8, and `tests/surface/changelog-fragments.test.ts` passes. [R8] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CI-OBSERVATION-POLICY]
budget: 45
tdd: true
sweep: "The rules mirrored, at `grep -n` on 7f1d4d8f: `isPrintedRed` and `isPrintedStep` at src/core/ci-policy.ts:216-225 and :235-246, the denial of every exemption at :123 and :130, `setupStep` at :347-357. The pinned text cases: tests/core/ci-policy.test.ts:452-626 (T0-SCAN-SETUP-STEP-2)."
forbid: [network]
non_goals:
  - "a red check whose status is empty: the text omits an empty status from the printed form, so it stays exemptible there; this card denies the exemption, since GitHub gives every check run a status"
  - "a job whose record the ship path could not read: it prints no step line for it, so the text never checks that job's id; this card checks every job's id and denies the exemption (acceptance 2). `GitHubShipPath` takes a job id only when it equals `String(id)` of the check run, so it never yields a leading zero"
  - "setting or reading `ciObservation`: T0-SHIP-CI-OBSERVATION and T0-CARD-CI-OBSERVATION"
  - "`classifyCiFailure` and `aidlc ci classify --log`: unchanged"
hygiene: "Issue 1116. Prototype on the T0-CI-OBSERVATION-POLICY prototype over 7f1d4d8f: 41 changed lines outside the card file (src 15, the test 25, the fragment 1). Budget 45. RED, Windows, Node 22.23.1: 2 of 36 tests fail (red-2s.txt). Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (mutants run alone, restored after each); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base)."
doc_sync: "none: no loop behaviour changes. T0-CARD-CI-OBSERVATION updates docs/OPERATIONS.md and docs/ARCHITECTURE.md."
---

# T0-CI-OBSERVATION-SCAN

Issue: 1116

## Deliverable
`classifyCiObservation` exempts a failed scan check at a listed setup step from `security` by the rules of `classifyCiFailure`, read from typed records. A timeout, an unresolved check or a record the ship path does not print denies every exemption.

## Decision
The owner's ruling of 2026-12-18 kept issue 1116 open for the typed CI observation, and FINAL-REPORT.md carries #1116 as an owner item. On 2026-12-20 the owner asked for Codex's solutions on all open issues ("25 issues left ask codex for solutions"). Codex's solution, section "### #1116" of `_local/orch-2026-12-19/solutions/answer-A1.txt`, is the decision: class READY, four cards in order. This card is the second half of the second, "classification parity for security, transient and ambiguous records". T0-CI-OBSERVATION-POLICY covers the transient rule; this card covers the scan setup exemption. The split keeps each PR within 99 lines. The instruction settles the owner question, and the solution sets the design.

## Design
Until this card a red scan check is always `security`. The text classifier exempts one only when every gate line is in the form the ship path prints, and no line is a timeout or unresolved. This card reads the same from the records: a `red` gate, no unresolved check, every check `completed` and not `success`, and every job and step as the ship path prints them. The step must be the one job's failed step, as `T0-CI-OBSERVATION-POLICY` counts it. An exempt check stays red, so it is classified by its other evidence. The observation does not say whether a job's record was read, so this card checks every job. The printed lines skip a job whose record was not read; acceptance 2 builds those lines by hand, since the test helper prints a step line for every job.

## Test cases
Acceptance 1 adds 14 observations of the scan check `Gitleaks (committed history)`, each with its `failedJobs`. Its install step is `Install gitleaks (pinned version, checksum verified)`. Marked (RED) fail on T0-CI-OBSERVATION-POLICY.
- `unknown` with the `scan-setup:` line: red at the install step (RED).
- `security` with the `scan-setup:` line: at the install step beside `leaks found: 2` (RED).
- `security`: `scanSetupSteps: []`; at the scan step; two red checks of that name; in a timeout.
- `security`, records not in the printed form: beside a blank check; step number 0; job id `0456`; beside a step with a blank name; beside a step that succeeded; beside a job of a blank check; beside a red check in progress; beside a check that passed.

## Mutants
| Id | Change in `classifyCiObservation` | Fails |
|---|---|---|
| S1 | the exemption on a timeout too | in a timeout |
| S2 | `scanSetupSteps` ignored | `scanSetupSteps: []` |
| S3 | an exemption drops scanner output | beside `leaks found: 2` |
| S4 | an exempt check leaves `failedJobs` | the two (RED) cases |
| S5 | unresolved checks ignored | beside a blank check |
| S6 | the step number not checked | step number 0 |
| S7 | the job id not checked | job id `0456`; acceptance 2 |
| S8 | the step name not checked | a step with a blank name |
| S9 | the step conclusion not checked | a step that succeeded |
| S10 | the job's check not checked | a job of a blank check |
| S11 | the check status not checked | a red check in progress |
| S12 | a passed check not checked | a check that passed |
| S13 | no `scan-setup:` line | the two (RED) cases |

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered first, so the PR changes this file by run records only. The prototype changes 41 lines outside this file. Recent card PRs wrote 32 to 52 lines of run records, most 39 to 43. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/ci-observation.test.ts tests/core/ci-policy.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the 36 tests pass, ci-policy.test.ts passes unchanged, and the typecheck and `check:tree` are clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1116/`, Windows 11, Node 22.23.1: `red-2s.txt`, `dod-2s.txt`, `mutants-2s.txt` (script `mutants.sh`, table `mutants-2s.json`), `validate-2s.txt`, prototype `proto-2s.diff` on top of `proto-2.diff`, Codex round answers `answer-<n>.txt`.

## PR summary
### What
`classifyCiObservation` takes the `scanSetupSteps` option of `classifyCiFailure`. A failed scan check at a listed setup step is no `security` hit when every record is in the printed form. No caller uses it yet.
### Why / Intent
Issue 1116, card 3 of 5: a typed observation gets the class and evidence its printed lines get, the scan setup exemption included.
### How / Behaviour
The exemption needs a `red` gate, no unresolved check, every check `completed` and not `success`, and every job and step as the ship path prints them. Each exempt check adds the `scan-setup:` evidence line. Scanner output in an excerpt stays a security hit.
### System impact
No caller uses the function yet, so no class changes.
CLI/API/state compatibility: one optional parameter; no record changes.
Performance and resource lifetime: Not applicable: a pure function.
Concurrency and locking: Not applicable: no state.
### Security
Permissions and trust boundaries: Not applicable: no new path runs.
Untrusted input: records are compared only; any record outside the printed form denies every exemption.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.
### Tests and review
`tests/core/ci-observation.test.ts` compares 17 new scan observations with `classifyCiFailure` on their printed lines, and pins the unread-job divergence.
Failure cases: a timeout, an empty step list, scanner output, a repeated name, and nine records outside the printed form.
Evidence and verification limits: DoD passed on Windows 11, Node 22.23.1. Linux runs in CI only.
### Risk
Low: no caller yet.
Failure and detection: a class that differs from the text classifier fails the parity test.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-CI-OBSERVATION-SCAN, goal g-20261220111250-7f5b01, issue 1116.
### Docs
Not applicable: no loop behaviour changes (`doc_sync`).

## Attempt evidence
RED a03725e5: on the merged code the two (RED) cases fail at `deepStrictEqual`, 37 of 39 pass. S1 to S13 applied alone fail the cases the Mutants table names. Guard sweep, each fails one added `guard sweep:` case: G1 job id regex without `$` (`456x`); G2 no `isSafeInteger` (step 1.5); G3 no lower-casing of `success` (`SUCCESS`). Removing either `trim` fails the blank-name cases. The test file now has 42 tests, as earlier cards added three.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 4 | DoD: `ci-observation.test.ts` 42 tests, `ci-policy.test.ts` unchanged | pass |
| 3 | S1 to S13 applied alone | pass |
| 5 | DoD: `changelog-fragments.test.ts` | pass |
| 6 | DoD: typecheck and `check:tree` | pass |
