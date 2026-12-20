---
id: T0-CI-OBSERVATION-CONTRACT
title: "A typed CI observation of the GitHub ship gate gets the class and evidence of its printed lines, read from its excerpts and never a job header (issue 1116)"
status: todo
branch: T0-CI-OBSERVATION-CONTRACT
worktree: D:\wt\AIDLC\T0-CI-OBSERVATION-CONTRACT
allow_paths:
  - src/core/ci-policy.ts
  - src/delivery/ship.ts
  - tests/core/ci-observation.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-CI-OBSERVATION-CONTRACT.md
  - specs/tasks/T0-CI-OBSERVATION-CONTRACT.md
dod_command: npm run typecheck && node --test tests/core/ci-observation.test.ts tests/core/ci-policy.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/ci-policy.ts` shall export the type `CiObservation`, which holds a gate (`red` or `timeout`), checks with name, status and conclusion, and jobs with check, run, job, failed step or null, and optional excerpt lines.
  - R2. `classifyCiObservation` shall return `security` when a check with a failed conclusion is named for a secret or security scan, or an excerpt holds scanner output.
  - R3. Otherwise, `classifyCiObservation` shall return `code-defect` when an excerpt matches a code-defect pattern, and `unknown` in every other case.
  - R4. `classifyCiObservation` shall read only excerpt lines as log text, each job's lines apart from the others, never a check name, a step name or a status.
  - R5. Outside `transient`, the scan setup exemption and a match a printed job header completes, the class and evidence of `classifyCiObservation` shall equal those `classifyCiFailure` gives the printed `ciEvidence` lines.
  - R6. `failedJobs` shall name every check of a red gate, and each check of a timeout whose conclusion is a failure.
  - R7. `ShipResult` shall have an optional field `ciObservation` of type `CiObservation`.
  - R8. `changelog.d/T0-CI-OBSERVATION-CONTRACT.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/core/ci-observation.test.ts`, new, acceptance 1: each case of the Test cases section gets its class, the evidence of its printed lines and the `failedJobs` the case names. RED on the base: the file fails at import, since `classifyCiObservation` does not exist. [R2] [R3] [R4] [R5] [R6] [dod arm 2]
  - 2. `T0-CI-OBSERVATION-CONTRACT acceptance 2` of the same file passes: `RuleID:` ending the excerpt of one of two jobs is `unknown` with no evidence. Its printed lines are `security`, with `security: RuleID:\n[CI-GATE-LOG]`. [R4] [R5] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants section, applied alone, fails the cases it names. [R2] [R3] [R4] [R6]
  - 4. No line of `tests/core/ci-policy.test.ts` or `tests/surface/removed-surface.test.ts`, which reads src/delivery/ship.ts, changes, and both pass. [dod arm 2]
  - 5. The changelog fragment meets R8, and `tests/surface/changelog-fragments.test.ts` passes. [R8] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included, so `tests/surface/public-surface.txt` lists `classifyCiObservation`. Reviewer-verified against the diff: R1 and R7. [R1] [R7] [dod arm 1]
depends_on: []
budget: 58
tdd: true
sweep: "Base 7f1d4d8f. `grep -n` there: `classifyCiFailure` at src/core/ci-policy.ts:280, `ciEvidence` at src/delivery/ship.ts:54, its producer `fail` at src/delivery/github-ship.ts:454-458, its one reader at src/loop/card-ship-result.ts:390-394. `src/index.ts:14` re-exports ci-policy.ts, so the new function is public API. `aidlc cards impact` output: impact-1.txt."
forbid: [network]
non_goals:
  - "the `transient` class and duplicate, blank or unresolved records: T0-CI-OBSERVATION-POLICY; the scan setup exemption: T0-CI-OBSERVATION-SCAN. Until then security and code evidence keep their precedence, every other case is `unknown`, and nothing calls the classifier"
  - "a match that a printed `[CI-GATE-LOG]` job header completes, such as `RuleID:` at the end of one excerpt and the next job's header: the header is no log text, so the observation is no hit where its printed lines are (acceptance 2)"
  - "setting `ciObservation` in `GitHubShipPath`: T0-SHIP-CI-OBSERVATION"
  - "reading `ciObservation` in the card runner: T0-CARD-CI-OBSERVATION"
  - "`classifyCiFailure`, `ciEvidence`, the scaffold receipt and `aidlc ci classify --log`: unchanged"
hygiene: "Issue 1116. Prototype on 7f1d4d8f: 55 changed lines outside the card file (src 22, the test 31, the list 1, the fragment 1). Budget 58. RED, Windows, Node 22.23.1: the new test exits 1 with SyntaxError, no export named `classifyCiObservation` (red-1.txt). Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (mutants run alone, restored after each); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base)."
doc_sync: "none: no loop behaviour changes. T0-CARD-CI-OBSERVATION updates docs/OPERATIONS.md and docs/ARCHITECTURE.md when the card runner reads the observation."
---

# T0-CI-OBSERVATION-CONTRACT

Issue: 1116

## Deliverable
`classifyCiObservation` classifies a typed `CiObservation` of a red or timed-out GitHub CI gate. Outside the `transient` class and the scan setup exemption, it gives the class and evidence that `classifyCiFailure` gives the printed CI lines of the same records. A match that a printed job header completes is the one other difference: the observation has no header. `ShipResult` gains the optional field `ciObservation`.

## Decision
PR 1148 (T0-SHIP-CI-NARRATIVE) fixed the misclassification of issue 1116 with text evidence. The owner's ruling of 2026-12-18 kept the issue open for option A, the typed CI observation. FINAL-REPORT.md lists #1116 among the carried-over owner items. On 2026-12-20 the owner asked for Codex's solutions on all open issues ("25 issues left ask codex for solutions"). Codex's solution for #1116 is the decision: section "### #1116" of `_local/orch-2026-12-19/solutions/answer-A1.txt`, class READY. That instruction settles the owner question of whether the typed form is still wanted. The solution sets four cards in order: this card, T0-CI-OBSERVATION-POLICY, T0-SHIP-CI-OBSERVATION, then T0-CARD-CI-OBSERVATION. The second is split in two for the size cap: T0-CI-OBSERVATION-POLICY, then T0-CI-OBSERVATION-SCAN.

## Design
The classifier reads typed records and no text format. It reuses the pattern lists and `SECURITY_CHECK_NAME` of `classifyCiFailure`, so both apply one policy. A scan name counts only on a failed conclusion, as `classifyCiFailure` counts it. Each pattern is matched job by job, so no match spans two jobs. On the printed lines the `[CI-GATE-LOG]` header of the next job stops most such matches. A pattern that ends in `\S+` can take the header itself, as `RuleID:` at the end of an excerpt does; the observation reads no header and gives no hit. This card never returns `transient` and grants no scan setup exemption, so such a case is `security` on security evidence, else `code-defect` on code evidence, else `unknown`. The test prints each observation with `gateChecksPayload` and `gateStepPayload`, as `GitHubShipPath` prints it, and compares the two classifiers.

## Test cases
Acceptance 1 holds eight observations, each with its class and `failedJobs`:
- a timeout with a pending check named `T1-RUFF-LINT`: `unknown`, none;
- a timeout with checks of conclusion `success`, `neutral`, `skipped`, `failure` (`d`) and null: `unknown`, `d`;
- a red check and its failed step named for ruff, no excerpt: `unknown`;
- a ruff diagnostic beside `socket hang up` in an excerpt: `code-defect`;
- `FAIL` in the excerpt of one job and `tests` in the next: `unknown`, both checks;
- a failed `gitleaks` check beside a failing test: `security`;
- `leaks found: 2` in the excerpt of a build check: `security`;
- a required `gitleaks` check that was skipped: `unknown`.

## Mutants
| Id | Change in `classifyCiObservation` | Fails |
|---|---|---|
| M1 | check and step names read as log text | the RUFF timeout and the ruff check |
| M2 | a scan name counts whatever its conclusion | the skipped scan |
| M3 | scanner output in excerpts not read | the leaks excerpt |
| M4 | code before security | gitleaks beside a failing test |
| M5 | every check of a timeout in `failedJobs` | the RUFF timeout; the finished checks |
| M6 | excerpts not read | the ruff diagnostic, gitleaks beside a failing test, the leaks excerpt |
| M7 | the excerpts of all jobs matched as one log | `FAIL` and `tests` in two jobs; acceptance 2 |
| M8 | a timeout check with any conclusion in `failedJobs` | the finished checks |

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered first, so the PR changes this file by run records only. The prototype changes 55 lines outside this file. Recent card PRs wrote 32 to 52 lines of run records, most 39 to 43. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/ci-observation.test.ts tests/core/ci-policy.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the eight cases of acceptance 1 and the test of acceptance 2 pass, ci-policy.test.ts and removed-surface.test.ts pass unchanged, and the typecheck and `check:tree` are clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1116/` on 7f1d4d8f, Windows 11, Node 22.23.1: `red-1.txt`, `dod-1.txt`, `mutants-1.txt` (script `mutants.sh`, table `mutants-1.json`), `validate-1.txt`, prototype `proto-1.diff`, Codex round answers `answer-<n>.txt`.

## PR summary
### What
New `classifyCiObservation` classifies a typed `CiObservation` of a red or timed-out GitHub CI gate. `ShipResult` gains an optional `ciObservation`; nothing sets or reads it yet.
### Why / Intent
Issue 1116: a text classifier read a check name holding RUFF as log text. Typed records keep names out of the log; card 1 of 5.
### How / Behaviour
It reuses the pattern lists and `SECURITY_CHECK_NAME` of `classifyCiFailure`. It matches excerpt lines only, job by job: security, then code, else `unknown`.
### System impact
No caller uses the function yet, so no class changes.
CLI/API/state compatibility: one new export and one optional field; no record changes.
Performance and resource lifetime: Not applicable: a pure function, no process or file.
Concurrency and locking: Not applicable: no state.
### Security
Permissions and trust boundaries: Not applicable: no new path runs.
Untrusted input: excerpt lines are matched only; evidence holds at most 80 characters of a hit.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.
### Tests and review
`tests/core/ci-observation.test.ts` compares each observation with `classifyCiFailure` on the lines `GitHubShipPath` prints.
Failure cases: names and steps holding ruff, finished timeout checks, matches across jobs, skipped scans.
Evidence and verification limits: DoD passed on Windows 11, Node 22.23.1. Linux runs in CI only.
### Risk
Low: new code with no caller.
Failure and detection: a class that differs from the text classifier fails the parity test.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-CI-OBSERVATION-CONTRACT, goal g-20261220101547-db67c8, issue 1116.
### Docs
Not applicable: no loop behaviour changes (`doc_sync`).

## Attempt evidence
RED 2f24dc37: a stand-in returns `transient`; all 9 tests fail at `deepStrictEqual`. Guard sweep G1 no trim, G2 no 80 cut, G3 no dedupe: each fails one of the two guard-sweep cases. Mutants M1 to M8 fail the cases the table names.

| Item | Proof | Result |
|---|---|---|
| 1, 2 | DoD: `ci-observation.test.ts`, 11 tests | pass |
| 3 | M1 to M8 applied alone (`mutants.txt`) | pass |
| 4, 5 | DoD: ci-policy, removed-surface, changelog-fragments tests; no test line changed | pass |
| 6 | DoD: typecheck and `check:tree`; R1, R7 by diff | pass; reviewer |
