---
id: T0-EVAL-EXAMPLE-LIMIT
title: "The eval case `example-regression-tests-stay-green` gives `npm test` 900000 ms (issue 1448)"
status: merged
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
