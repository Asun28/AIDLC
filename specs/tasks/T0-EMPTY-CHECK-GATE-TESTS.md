---
id: T0-EMPTY-CHECK-GATE-TESTS
title: "Ship gate tests: with no required check names, empty check-run pages never merge and a later green check merges (issue 1233)"
status: todo
branch: T0-EMPTY-CHECK-GATE-TESTS
worktree: D:\wt\AIDLC\T0-EMPTY-CHECK-GATE-TESTS
allow_paths:
  - tests/infra/github-ship.test.ts
  - specs/tasks/T0-EMPTY-CHECK-GATE-TESTS.md
dod_command: npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/gh.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. A new test shall assert that `GitHubShipPath`, with `requiredChecks: []` and only `{"check_runs":[]}` pages up to the CI deadline, ends `ci-timeout` with no `[CI-GATE-PASS]`, merge call or merge token.
  - R2. A new test shall assert that, with `requiredChecks: []`, a `{"check_runs":[]}` page and then one successful check give two check-run reads, one merge call, `[CI-GATE-PASS]`, outcome `merged` and a token for PR 42.
  - R3. The new tests shall reach GitHub only through `runnerWith` and wait only through an injected sleep.
  - R4. The card shall change no file under `src/` and no existing line of `tests/infra/github-ship.test.ts`.
acceptance:
  - 1. The new tests `T0-EMPTY-CHECK-GATE-TESTS acceptance 1` and `acceptance 2` pass on unchanged `src/`. [R1] [R2] [dod arm 2]
  - 2. Attempt evidence: each mutant of the Mutants table, applied alone in a disposable checkout of the candidate, fails the tests its row names. [R1] [R2]
  - 3. Every existing test of the two DoD files passes. Reviewer-verified against the diff: R3 and R4. [R3] [R4] [dod arm 2]
  - 4. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CHECK-PAGE-COMPLETE]
budget: 35
tdd: false
sweep: "Main 7e555247: `src/delivery/github-ship.ts` :650 and :663, unchanged since the issue's commit 85278e07. Open cards on the test file: Shared hunks."
forbid:
  - network
  - credentials
non_goals:
  - "the mutant that drops `!pending.length &&` (:663): 20 of main's tests fail on it"
  - "`requiredChecks` left out: the gate reads it as `[]` (:650), the config default"
  - "a page with no `check_runs` array: card T0-CHECK-PAGE-COMPLETE"
hygiene: "Lessons T0-RELEASE-EXTEND-GUARDS and T0-RELEASE-DEADLINE-EXTEND apply. No behaviour changes, so no changelog fragment and no document change."
doc_sync: none
---

# T0-EMPTY-CHECK-GATE-TESTS

Issue: 1233

## Deliverable
`tests/infra/github-ship.test.ts` fails on the issue's mutant of the CI gate guard, which main's tests pass.

## Mutants
Guard `if (!pending.length && runs.length > 0) break;` in `src/delivery/github-ship.ts`: :663 on 7e555247, :672 after the cards of Shared hunks.

| Id | Change | Fails | Main's tests |
|---|---|---|---|
| M1 | `&& runs.length > 0` removed (the issue's) | acceptance 1 and 2 | pass |
| M2 | `runs.length > 0` made `>= 0` | acceptance 1 and 2 | pass |
| M3 | `&&` made `\|\|` | acceptance 1 and 2 | 20 fail |
| M4 | `runs.length > 0` made `> 1` | acceptance 2 | not run |

Acceptance 1 sets `ciTimeoutMs` 0 and `ciPollMs` 1. Acceptance 2 keeps the default timeout, and its sleep stub throws on a second wait, so M4 fails at once.

The new tests pass on main, so `tdd: false`: `aidlc card attempt` takes `--dod-receipt` alone, and the sweep of item 2 replaces RED. Run each mutant in a detached worktree of the candidate with a `node_modules` junction. Under M4, run only `--test-name-pattern T0-EMPTY-CHECK-GATE-TESTS`: main's one-check tests would poll for 30 minutes.

## Shared hunks
T0-RETAINED-PR-BASE, T0-QUEUE-MERGE-RECHECK and T0-CHECK-PAGE-COMPLETE run first, in that order. On 7e555247 this card inserts after line 274 of the test file, in its second describe. The earlier cards insert after 245, 1120, 2034, 2070 and 2087, and change 2082. After T0-CHECK-PAGE-COMPLETE, `{"check_runs":[]}` is still a valid empty page.

## Size estimate
The issue caps the card PR, run records included, below 100 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype adds 28 lines. At the budget of 35, 64 lines remain for run records and R3 repairs. Recent card PRs wrote 30 to 46 lines of run records. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/gh.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 3 pass, and the typecheck is clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1233/` on 7e555247, Windows 11: DoD exit 0 (`dod.txt`). The sweep matches the table on main and on the three earlier prototypes stacked (`mutants.txt`). The four prototypes apply in order by `git apply --3way`, and the DoD then passes (`merge.txt`).

## PR summary
### What
Two ship tests pin the CI gate guard for empty check-run pages when no check names are required.
### Why / Intent
Issue 1233: main's tests pass when the gate drops `runs.length > 0`, so empty pages could merge.
### How / Behaviour
Test 1 serves empty pages until the deadline and expects a timeout. Test 2 serves an empty page, then one green check, and expects one merge.
### System impact
None. No file under `src/` changes.
### Security
No change. The tests use a scripted runner and reach no network.
### Tests and review
The DoD passes. Mutants M1 to M4 of the guard each fail a new test. R3 reviews the diff.
### Risk
Low. The change only adds tests.
### Ownership
The aidlc maintainers own `tests/infra/github-ship.test.ts`.
### Docs
Not applicable: behaviour does not change.

## Attempt evidence
Candidate 6f082bfa on main 82d50e69. The guard is at `src/delivery/github-ship.ts:672`, as Mutants predicts.

| Item | Proof | Result |
|---|---|---|
| 1 | DoD: `T0-EMPTY-CHECK-GATE-TESTS acceptance 1` and `acceptance 2` | pass |
| 2 | Mutant sweep in a detached worktree of 6f082bfa: M1, M2, M3 fail both new tests; M4 fails acceptance 2 (only new tests run) | as the table |
| 3 | DoD: github-ship.test.ts and gh.test.ts, 167 tests | 167 pass, 0 fail |
| 4 | DoD: `npm run typecheck` with `check:tree` | exit 0 |

Guard sweep: the card adds no guard. Control M0 passes; M5 (`!pending.length &&` removed, a non-goal) fails 20 of main's tests.
