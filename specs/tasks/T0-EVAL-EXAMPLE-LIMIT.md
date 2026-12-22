---
id: T0-EVAL-EXAMPLE-LIMIT
title: "The eval case `example-regression-tests-stay-green` gives `npm test` 900000 ms (issue 1448)"
status: todo
branch: T0-EVAL-EXAMPLE-LIMIT
worktree: D:\wt\AIDLC\T0-EVAL-EXAMPLE-LIMIT
allow_paths:
  - evals/example-regression.json
  - templates/evals/example-regression.json
  - tests/surface/evals.test.ts
  - changelog.d/T0-EVAL-EXAMPLE-LIMIT.md
  - specs/tasks/T0-EVAL-EXAMPLE-LIMIT.md
dod_command: npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/eval-test-temp.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The only check of case `example-regression-tests-stay-green` in `evals/example-regression.json` shall be the command `npm test` with expected exit 0 and a `timeoutMs` of 900000.
  - R2. WHEN `runEval` runs that case with `skipModel`, the eval runner shall start `npm test` once, with a limit of 900000 ms.
  - R3. `templates/evals/example-regression.json` shall stay byte-identical to `evals/example-regression.json`.
  - R4. `changelog.d/T0-EVAL-EXAMPLE-LIMIT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. tests/surface/evals.test.ts :: T0-EVAL-EXAMPLE-LIMIT acceptance 1: the example case runs the full npm test, expects exit 0 and gives the runner a 900000 ms limit [R1] [R2] [dod arm 2]
  - 2. RED on the base with the test change alone: the new test fails at its first `deepEqual`, `timeoutMs: 600000` against `900000`. [R1]
  - 3. tests/surface/mirror.test.ts :: every file aidlc init writes equals the repository file at the same path, apart from the exception table [R3] [dod arm 1]
  - 4. Attempt evidence: each mutant alone fails item 1's test: no `timeoutMs` (the old default); `timeoutMs` 600000; `timeoutMs` 899999; the key spelt `timeout`; the command `npm run test:core`; `expectExit` 1. The base template fails item 3's test. [R1] [R3]
  - 5. Every other DoD test passes unchanged, `T1-EVAL-VARIANT acceptance 4` included. [R1] [dod arm 2]
  - 6. reviewer-verified against the diff: the fragment meets R4. [R4] [dod arm 2]
  - 7. CI evidence, after the ship: the card PR's `Deterministic eval checks, no model run` job concludes success. The session that runs CLOSE records its run id and the case's `durationMs` in Attempt evidence, or that the artifact holds no case result. A failure opens a follow-up issue. [R1]
budget: 18
tdd: true
forbid:
  - network
  - credentials
  - "a model-backed eval run or a paid model call (issue 914 hold)"
  - "a card PR over 99 changed lines by `git diff --numstat`, run records included: the lane stops before ship"
non_goals:
  - "the 600000 ms `timeoutMs` default in `src/evals/runner.ts`, which every other command check keeps"
  - "a change to `.github/workflows/agent-evals.yml`"
---

# T0-EVAL-EXAMPLE-LIMIT

Issue: 1448

## Deliverable
The eval case `example-regression-tests-stay-green` gives the full `npm test` 900000 ms, and a test fixes that limit.

## Decision
Owner decision (issue 1448 comment, 2026-12-22): 900 s, pinned by a test, with the full `npm test`.
The 600 s is the `timeoutMs` default of a `command` check (`src/evals/runner.ts:21`), which the case does not set.
The workflow and `aidlc.config.json` set no command limit, and no doc states one.
900 s is about 1.5 times the slowest passing run, 590 s.
T0-TEMPLATE-MIRROR-ALL keeps the template copy equal, so `aidlc init` installs 900 s too.
Order: no registered card changes these paths.
Evidence: `_local/orch-2026-12-19/issue-1448/`; 15 changed lines outside this file.

## PR summary

### What
The eval case `example-regression-tests-stay-green` gives the full `npm test` 900000 ms. Before, it used the 600000 ms default of a command check.

### Why / Intent
Issue 1448. The Agent evals job timed out on `npm test` near 600 s; the slowest passing run took 590 s. The owner chose 900 s and the full suite over a smaller command.

### How / Behaviour
The case's command check sets `timeoutMs: 900000`. The template copy under `templates/evals/` holds the same bytes, so `aidlc init` installs the same limit.

### System impact
CLI/API/state compatibility: Not applicable: one eval case file and its template copy change.
Performance and resource lifetime: the eval runner can let `npm test` run up to 300 s longer before it stops the process tree.
Concurrency and locking: Not applicable: no lock changes.

### Security
Permissions and trust boundaries: Not applicable: no new path or grant.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable.
Dependency changes: none.

### Tests and review
A new test in `tests/surface/evals.test.ts` pins the case's only check and the limit the runner receives. `tests/surface/mirror.test.ts` keeps the template copy equal.
Failure cases: six mutants of the case and one of the template each fail a test.
Evidence and verification limits: the DoD passed on Windows. The full suite and the build run in CI.

### Risk
Low. Only one eval case gets a longer limit.
Failure and detection: a run over 900 s fails the Agent evals job with a timeout of the case.
Rollback and state recovery: revert the commit. It leaves no state.

### Ownership
Card T0-EVAL-EXAMPLE-LIMIT, issue 1448.

### Docs
Not applicable: no document states the limit.

## Attempt evidence
RED: commit 344a8be5; on the base the new test fails at its first `deepEqual`, `timeoutMs: 600000` against `900000` (`not ok 1 - T0-EVAL-EXAMPLE-LIMIT acceptance 1: ...`).

| Item | Proof | Result |
|---|---|---|
| 1 | `evals.test.ts` `T0-EVAL-EXAMPLE-LIMIT acceptance 1` | pass |
| 2 | RED commit 344a8be5, first `deepEqual` | fail as stated |
| 3 | `mirror.test.ts`, 11 pass | pass |
| 4 | mutants below, each run alone and restored | all killed |
| 5 | the other DoD tests, no line changed | pass |
| 6 | `changelog.d/T0-EVAL-EXAMPLE-LIMIT.md` | reviewer |
| 7 | CI after ship | pending |

Guard sweep (the change adds one bound, `timeoutMs: 900000`):
- no `timeoutMs`: item 1 fails, `timeoutMs: 600000`.
- `timeoutMs` 600000: item 1 fails.
- `timeoutMs` 899999: item 1 fails.
- key spelt `timeout`: item 1 fails, `timeoutMs: 600000`.
- command `npm run test:core`: item 1 fails.
- `expectExit` 1: item 1 fails.
- template left at the base line: item 3 fails, `evals/example-regression.json: differs from the repo`.
