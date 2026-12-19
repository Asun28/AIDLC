---
id: T0-WINDOWS-TYPECHECK-ONCE
title: "Only shard 1 of the Windows matrix of `ci.yml` runs the typecheck, and all four shards still run their tests (issue 1216)"
status: todo
branch: T0-WINDOWS-TYPECHECK-ONCE
worktree: D:\wt\AIDLC\T0-WINDOWS-TYPECHECK-ONCE
allow_paths:
  - .github/workflows/ci.yml
  - tests/surface/ci-shard.test.ts
  - changelog.d/T0-WINDOWS-TYPECHECK-ONCE.md
  - specs/tasks/T0-WINDOWS-TYPECHECK-ONCE.md
dod_command: npm run typecheck && node --test tests/surface/ci-shard.test.ts tests/surface/ci-facts.test.ts tests/surface/ci-macos.test.ts tests/surface/ci-node24.test.ts tests/surface/install-smoke.test.ts tests/surface/workflow-permissions.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7|T1-INIT-BASE-CI acceptance 4" tests/surface/review-bench.test.ts tests/surface/init-base-ci.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In the `check-windows-shard` job of `.github/workflows/ci.yml`, the `npm run typecheck` step shall carry `if: matrix.shard == 1` and no other new key.
  - R2. The card shall leave the other steps and the matrix of that job, the `check-windows` aggregate, the other jobs and the triggers of `ci.yml` as on its base.
  - R3. WHEN the typecheck of shard 1 fails, the check `check (windows-latest, 22)` shall fail.
  - R4. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `tests/surface/ci-shard.test.ts`, `T1-CI-SHARD acceptance 1` (:55): the shard steps between setup-node and doctor deep-equal `npm ci`, the typecheck with `if: matrix.shard == 1`, the shard test command and the build, with no other key. RED on 3c84169f. [R1] [R2] [dod arm 2]
  - 2. Same file: acceptance 2 to 4 pass with no line changed by this card. The aggregate fails unless every shard succeeded, and each test file runs in exactly one shard. [R2] [R3] [dod arm 2]
  - 3. The typecheck and every other DoD test pass with no line changed. [R2] [dod arm 1] [dod arm 2] [dod arm 3]
  - 4. Attempt evidence: each mutant of the Mutants section fails the test it names. [R1] [R3]
  - 5. Reviewer-verified against the diff: R2, R4, and that `ci.yml` gains only the `if` line and one comment sentence. [R2] [R4]
depends_on: [T0-CI-MERGE-GROUP]
budget: 14
tdd: true
sweep: "Main 3c84169f. ci.yml: shard job :54-74, typecheck :69, aggregate :78-86. `npm run typecheck` is tsc plus `check:tree` (package.json:31); every `check:tree` file also matches the shard glob, and the Linux `check` job still typechecks (:39). The DoD tests are the readers of ci.yml. docs/reliability/test-audit.md:117 cites ci-shard.test.ts:73, which stays in place."
forbid: [network, credentials]
non_goals:
  - "the issue's comparison of the next five comparable runs (coverage, runner time, last required check): a later observation outside the DoD; a coverage change or an escaped failure becomes a follow-up issue that reverts the condition"
  - "a separate Windows typecheck job, test selection, and any change to `github.requiredChecks` or the rulesets"
hygiene: "Issue 1216, from the audit of eb96133a; no comments (gh, 2026-12-20). No file is in the verify-card-run-writes coverage. Lessons checked (twenty newest, 2026-12-18): T0-EVAL-TRANSCRIPT-FIXTURES (the test parses the YAML); T0-STRAY-LISTING-LOAD (no test file is added, so the shard split is unchanged)."
doc_sync: "None: no file in docs/ or README.md describes the shard steps."
---

# T0-WINDOWS-TYPECHECK-ONCE

Issue: 1216

## Deliverable
Only shard 1 of the Windows matrix runs `npm run typecheck`; all four shards still run their tests, the build and doctor.

On eb96133a each shard ran the same typecheck. The issue measured 146.3 runner-seconds a pull request in shards 2 to 4.

## Mutants
Each is applied alone to `ci.yml` and restored. M1 removes the condition. M2 sets it to shard 5. M3 adds `continue-on-error: true` to the typecheck. M4 puts the condition on the test step. M5 removes the typecheck step. M6 makes the aggregate run `true`. M1 to M5 fail `T1-CI-SHARD acceptance 1`; M6 fails acceptance 2.

## Shared hunks
T0-CI-MERGE-GROUP (issue 1215) runs first. It follows T0-INIT-SCANNER-BASE and T0-INIT-PRESERVE-EVAL-SUITE, which change neither file. Hunks on 3c84169f:
- ci.yml :54-55 (comment) and :69 (typecheck step); issue 1215 changes :13.
- ci-shard.test.ts :42 (title) and :55; issue 1215 changes :81.

The 1213, 1214, 1215 and 1216 prototypes apply in that order without conflict, and the 1215 and 1216 DoDs pass on the result. T1-BASELINE-REPORT (todo) adds a `ci.yml` job and changes no existing one.

## Size estimate
The card PR, run records included, stays within the issue's 99-line cap. The prototype changes 11 lines, and `budget: 14` leaves 85 lines for run records. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ci-shard.test.ts tests/surface/ci-facts.test.ts tests/surface/ci-macos.test.ts tests/surface/ci-node24.test.ts tests/surface/install-smoke.test.ts tests/surface/workflow-permissions.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7|T1-INIT-BASE-CI acceptance 4" tests/surface/review-bench.test.ts tests/surface/init-base-ci.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on 3c84169f item 1 fails.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | RED at 95d01338 (base 22031ef3): T1-CI-SHARD acceptance 1 | fails on the missing `if` |
| 1 to 3 | the DoD after the fix | exit 0; `check:tree` 470 pass; the DoD tests 38 and 2 pass |
| 4 | M1 to M6, each applied alone and restored | M1 to M5 fail T1-CI-SHARD acceptance 1; M6 fails acceptance 2 |
| 5 | the diff | for R3 |

Guard sweep: the one guard is `if: matrix.shard == 1`. Removed (M1) or set to shard 5 (M2), it fails T1-CI-SHARD acceptance 1.

## PR summary
### What
Only shard 1 of the Windows matrix of `ci.yml` runs `npm run typecheck`. All four shards still run their tests, the build and doctor.
### Why / Intent
Issue 1216. Each shard ran the same typecheck, about 146 runner-seconds a pull request in shards 2 to 4. A separate typecheck job was not taken: it adds a job start and a runner.
### How / Behaviour
The typecheck step gains `if: matrix.shard == 1`. A typecheck failure fails shard 1, so `check (windows-latest, 22)` fails.
### System impact
CLI/API/state compatibility: Not applicable: no command, key or record changes.
Performance and resource lifetime: shards 2 to 4 skip one step; the Linux `check` job still typechecks.
Concurrency and locking: Not applicable: the concurrency group is unchanged.
### Security
Permissions and trust boundaries: Not applicable: no permission changes.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none.
Dependency changes: Not applicable: none.
### Tests and review
T1-CI-SHARD acceptance 1 now matches the Windows step list exactly, with the condition.
Failure cases: six mutants each fail a named test.
Evidence and verification limits: the DoD passed on Windows. The five-run timing comparison of the issue is a later observation.
### Risk
Low: one step condition.
Failure and detection: a type error that only Windows shows still fails shard 1 and the aggregate check.
Rollback and state recovery: revert the commit; no state is stored.
### Ownership
Card T0-WINDOWS-TYPECHECK-ONCE, issue 1216.
### Docs
Not applicable: no document describes the shard steps. The changelog fragment records the change.
