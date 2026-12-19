---
id: T0-HEALTH-BOUNDARY-TESTS
title: "Health tests check each threshold operator on both sides of the threshold, at exactly the sample minimum, and an HTTP 500 against an expected 200 (issue 1226)"
status: todo
branch: T0-HEALTH-BOUNDARY-TESTS
worktree: D:\wt\AIDLC\T0-HEALTH-BOUNDARY-TESTS
allow_paths:
  - tests/core/health.test.ts
  - specs/tasks/T0-HEALTH-BOUNDARY-TESTS.md
dod_command: npm run typecheck && node --test tests/core/health.test.ts tests/scenarios/health-op.test.ts tests/scenarios/release.test.ts tests/scenarios/release-lease.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. A new test of `tests/core/health.test.ts` shall assert from a literal table that `evaluateSignal` gives PASS or BREACH for `<`, `<=`, `>`, `>=` and `==` against 99 at observed 98, 99 and 100, with 5 samples and `minSamples` 5.
  - R2. A new test of `tests/core/health.test.ts` shall assert that `evaluateHealth` gives BREACH for observed HTTP status 500 under threshold `==` 200, with the last sample inside the window and within `maxStalenessMs`.
  - R3. The card shall leave every existing line of `tests/core/health.test.ts`, the below-minimum test included, and every file under `src/` unchanged.
acceptance:
  - 1. The new test `T0-HEALTH-BOUNDARY-TESTS acceptance 1` passes on unchanged `src/`. [R1] [dod arm 2]
  - 2. The new test `T0-HEALTH-BOUNDARY-TESTS acceptance 2` passes on unchanged `src/`. [R2] [dod arm 2]
  - 3. Mutant sweep, in the attempt evidence. Each mutant of the Mutants table, applied alone in a disposable checkout of the candidate, fails each test that its row names. [R1] [R2]
  - 4. Every existing test of the four DoD files passes. No existing line of `tests/core/health.test.ts` changes (reviewer-verified). [R3] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 28
tdd: false
sweep: "Main 5a1208d6. `src/core/health.ts`: `compare` :26-41, the sample check :47. Neither file changed since the issue's commit 85278e07. No open card lists either file."
forbid:
  - network
  - credentials
non_goals:
  - "the staleness and window comparisons of `evaluateSignal` (:52, :56): the issue names only the operators and the sample minimum"
  - "the mutant `<=` made `>=` (:31): main's release scenarios already fail 9 tests on it"
hygiene: "Issue 1226, from the test audit of 85278e07. Lessons T0-RELEASE-EXTEND-GUARDS and T0-RELEASE-DEADLINE-EXTEND apply. No behaviour of aidlc changes, so no changelog fragment and no document change."
doc_sync: none
---

# T0-HEALTH-BOUNDARY-TESTS

Issue: 1226

## Deliverable
`tests/core/health.test.ts` fails on five one-line mutants of `src/core/health.ts` that main's health and release tests pass.

## What the tests pin
Acceptance 1 expects this table, threshold value 99, `samples` 5, `minSamples` 5:

| op | 98 | 99 | 100 |
|---|---|---|---|
| `<` | PASS | BREACH | BREACH |
| `<=` | PASS | PASS | BREACH |
| `>` | BREACH | BREACH | PASS |
| `>=` | BREACH | PASS | PASS |
| `==` | BREACH | PASS | BREACH |

## Mutants
Lines of `src/core/health.ts` on 5a1208d6. M1 to M3 are the issue's.

| Id | Change | Fails |
|---|---|---|
| M1 | `observed > value` made `observed < value` (:33) | acceptance 1 |
| M2 | `observed === value` made `observed >= value` (:37) | acceptance 1 and 2 |
| M3 | `signal.samples < signal.minSamples` made `<=` (:47) | acceptance 1 |
| M4 | `observed < value` made `observed <= value` (:29) | acceptance 1 |
| M5 | `observed >= value` made `observed <= value` (:35) | acceptance 1 |

## Mutation evidence replacing RED
The new tests pass on main, so no commit of the branch fails for the right reason. The card sets `tdd: false`, so the loop asks no RED receipt. `aidlc card attempt` records the success with `--dod-receipt` alone. The mutant sweep of item 3 replaces RED and creates no RED receipt. Run each mutant in a detached `git worktree add` of the candidate with a `node_modules` junction, never in the card worktree. Record each result in `## Attempt evidence`.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. The card PR, run records included, stays at most 99 changed lines. The card is registered on main first, so the PR changes this file by run records only. The prototype has 22 lines outside the card file. That leaves 77 lines for run records and R3 repairs, or 71 at the budget of 28. Recent card PRs wrote 33 to 46 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/health.test.ts tests/scenarios/health-op.test.ts tests/scenarios/release.test.ts tests/scenarios/release-lease.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 4 pass, and the typecheck is clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1226/`, Windows 11, on 5a1208d6. The prototype adds 22 lines, deletes none (`proto.diff`). DoD exit 0: `check:tree` 470 of 470, then 94 tests, 91 pass, 3 POSIX-only skips (`dod.txt`). Each of M1 to M5 passes main's four files, 89 pass and 3 skips, and fails the tests its row names (`mutants.txt`). Without `samples: 5, minSamples: 5`, acceptance 1 passes under M3, so the exact minimum is what fails M3 (`mutants.txt`, G1).

## PR summary
### What
`tests/core/health.test.ts` gains two tests. They check each threshold operator at 98, 99 and 100 against 99, and HTTP 500 against an expected 200.
### Why / Intent
Issue 1226: five one-line mutants of `src/core/health.ts` passed every health and release test. The card adds tests only and changes no code.
### How / Behaviour
Acceptance 1 checks a literal table of 15 results with exactly 5 samples and `minSamples` 5. Acceptance 2 calls `evaluateHealth` with a fresh sample inside the window.
### System impact
Not applicable: only a test file changes.
CLI/API/state compatibility: Not applicable: no code changes.
Performance and resource lifetime: Not applicable: two fast unit tests.
Concurrency and locking: Not applicable: no shared state.
### Security
Permissions and trust boundaries: Not applicable. Untrusted input: Not applicable: literal values only.
Secrets and personal data: none. Dependency changes: none.
### Tests and review
The new tests fail on each mutant M1 to M5 of the card, and main's four DoD files pass on each.
Failure cases: an inverted, widened or narrowed comparison, and a sample check off by one.
Evidence and verification limits: DoD exit 0 on Windows 11, 91 pass and 3 POSIX-only skips. CI runs the full suite.
### Risk
Low: tests only.
Failure and detection: a later change to `compare` or the sample check fails these tests.
Rollback and state recovery: revert the commit; no state.
### Ownership
Card T0-HEALTH-BOUNDARY-TESTS, goal g-20261219134417-464240, issue 1226.
### Docs
Not applicable: no behaviour of aidlc changes.

## Attempt evidence
`tdd: false`: no RED receipt. Mutant sweep on candidate 2d0be369 in a detached worktree, since removed (`_local/lanes/T0-HEALTH-BOUNDARY-TESTS/mutants.txt`).

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-HEALTH-BOUNDARY-TESTS acceptance 1` | pass |
| 2 | `T0-HEALTH-BOUNDARY-TESTS acceptance 2` | pass |
| 3 | M1, M3, M4, M5 fail acceptance 1; M2 fails acceptance 1 and 2; main's four files pass each mutant, 89 pass and 3 skips | 5 of 5 killed |
| 4 | DoD: 94 tests, 91 pass, 3 POSIX-only skips; `git diff` adds 22 lines and deletes none | pass |
| 5 | `npm run typecheck` exit 0, check:tree 470 of 470 | pass |

Guard sweep: the tests add no guard. Guard G1: without `samples: 5, minSamples: 5`, acceptance 1 passes under M3, so the exact minimum is what kills M3.
