---
id: T0-EVAL-SUITE-HEAD-PIN
title: "A model-backed `aidlc evals run` suite checks out for every case the commit HEAD named at the start (issue 1221)"
status: todo
branch: T0-EVAL-SUITE-HEAD-PIN
worktree: D:\wt\AIDLC\T0-EVAL-SUITE-HEAD-PIN
allow_paths:
  - src/evals/runner.ts
  - tests/surface/evals.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-EVAL-SUITE-HEAD-PIN.md
  - specs/tasks/T0-EVAL-SUITE-HEAD-PIN.md
dod_command: npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/evals-exit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `runSuite` runs without `skipModel`, it shall check out for every case the commit HEAD names before its first case.
  - R2. IF HEAD names no commit in such a run, THEN `runSuite` shall fail each case at its `checkout` check with `no temporary checkout of HEAD: HEAD names no commit`, with no temporary directory or provider call.
  - R3. WHEN `runSuite` runs under `skipModel`, it shall run each case's checks in `cwd`, as on 05ae4b05, also where HEAD names no commit.
  - R4. `docs/OPERATIONS.md` shall state (a) suite runs without `--skip-model` pin HEAD once for every case; (b) later commits change no case; (c) unresolved HEAD: no checkout or provider call, each case failing with the R2 text; (d) `--skip-model` unchanged; (e) this card.
  - R5. `changelog.d/T0-EVAL-SUITE-HEAD-PIN.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/evals.test.ts`, `T0-EVAL-SUITE-HEAD-PIN acceptance 1`: HEAD moves during the first of 3 cases. Every case reads `hello world`, and 3 pass. RED on 05ae4b05: `hello world, bye, bye`, 1 passed. [R1] [dod arm 2]
  - 2. Same file, acceptance 2: with no commit, a suite of 2 cases makes 0 `os.tmpdir` calls, so no temporary directory, and 0 provider calls, and fails both with the R2 check; under `skipModel` both pass. RED on 05ae4b05: 4 calls, and the detail ends `fatal: invalid reference: HEAD`. [R2] [R3] [dod arm 2]
  - 3. Every existing DoD test passes unchanged, T0-EVAL-SUITE-QUOTA and T0-EVAL-TRIAL-HEAD-PIN included. [R1] [R3] [dod arm 2]
  - 4. Attempt evidence: each mutant alone fails a named test. No pin, and a pin at each case: item 1. A fallback to symbolic HEAD, a stop at the first unresolved case, the R2 failure under `skipModel`, a throw, and a checkout tried before the R2 result: item 2. [R1] [R2] [R3]
  - 5. Reviewer-verified against the diff: `runSuite` calls `commitOf` once, before its loop; R4 and R5 hold. [R1] [R4] [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 50
tdd: true
diagnosis:
  root_cause: "On 05ae4b05 `runSuite` passes no `ref` to `runEval` (src/evals/runner.ts:430), so each `openWorkspace` checks out what HEAD names at that moment (:171, :339)."
  same_class: "`git grep -n` on 05ae4b05: `runTrials` pins HEAD since T0-EVAL-TRIAL-HEAD-PIN (:562-567); src/review/bench.ts:341 and src/review/repro.ts:169 check out a named commit."
forbid: [network]
non_goals:
  - "a suite report field that names the pinned commit"
  - "`runTrials` behaviour; it only takes the shared error constant"
hygiene: "Prototype at 05ae4b05: 46 lines (runner.ts 13, evals.test.ts 30, OPERATIONS.md 2, fragment 1). The 16 test files that `aidlc cards impact --worktree` names passed (286 tests)."
doc_sync: "docs/OPERATIONS.md, Evals: one paragraph after :887. The eval READMEs and docs/ARCHITECTURE.md say a case checks out HEAD, which stays true."
---

# T0-EVAL-SUITE-HEAD-PIN

Issue: 1221

## Deliverable
A model-backed suite run checks out one commit for every case: the commit HEAD names when the run starts. Owner decision (issue 1221, comment 7879349438, 2026-12-20): plain suite runs pin HEAD once, as `runTrials` does. `runSuite` passes the existing `commitOf('HEAD')` result to each `runEval` as `ref`. The R2 text becomes one constant, `NO_HEAD_COMMIT`, shared with `runTrials`.

## Shared hunks
On 05ae4b05: runner.ts :428-430, a 3-line constant at :484 and :565; evals.test.ts :5 (`os` default import) and after :602; OPERATIONS.md after :887. `cards impact` lists no open card on runner.ts or the test. T1-R3-PANEL, -FOLD and -ON change other OPERATIONS.md sections.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The PR changes this registered file by run records only. The prototype changes 46 lines, which leaves 53 for run records, or 49 at the budget of 50. Recent card PRs wrote 30 to 51. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/evals-exit.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3 and 6 pass.

## PR summary
### What
`aidlc evals run` without `--skip-model` now checks out one commit for every case: the commit HEAD named at the start.
### Why / Intent
Issue 1221: a commit made during a suite run changed the later cases. The owner chose the pin that `runTrials` already uses.
### How / Behaviour
`runSuite` calls `commitOf('HEAD')` once before its loop and passes the commit to each `runEval` as `ref`. With no commit, each case fails its `checkout` check with `NO_HEAD_COMMIT`.
### System impact
The suite report keeps its fields. Under `--skip-model` nothing changes.
CLI/API/state compatibility: Not applicable: no command, option, exit code or record changes.
Performance and resource lifetime: one `git rev-parse` a suite. With no commit, no temporary directory is made.
Concurrency and locking: Not applicable: no lock or shared state.
### Security
Permissions and trust boundaries: Not applicable: the run reads the same repository.
Untrusted input: Not applicable: the ref is the fixed text `HEAD`.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.
### Tests and review
Two tests in `tests/surface/evals.test.ts`: HEAD moves during the first case, and HEAD names no commit.
Failure cases: no commit, with and without `skipModel`.
Evidence and verification limits: the DoD passed on Windows 11, Node 22. CI runs the full suite.
### Risk
Low: the suite reuses the trial pin.
Failure and detection: a wrong pin shows as a case that reads a later commit.
Rollback and state recovery: revert the commit. No stored state changes.
### Ownership
Card T0-EVAL-SUITE-HEAD-PIN, goal g-20261220033431-78aaf1, issue 1221.
### Docs
docs/OPERATIONS.md, Evals, one paragraph, and the changelog fragment.

## Attempt evidence
RED: commit 2134969a; acceptance 1 read `bye` and passed 1, acceptance 2 made 4 `tmpdir` calls.

| Item | Proof | Result |
|---|---|---|
| 1, 2 | `evals.test.ts`, `T0-EVAL-SUITE-HEAD-PIN` acceptance 1, 2 | pass |
| 3, 6 | the DoD | pass |
| 4 | mutants 1-2 fail item 1; 3-7 (fallback, break, skipModel, throw, checkout first) fail item 2 | pass |
| 5 | diff | reviewer |
