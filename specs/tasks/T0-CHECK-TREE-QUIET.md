---
id: T0-CHECK-TREE-QUIET
title: "`npm run check:tree` prints the failed, skipped and todo tests and the totals, not each passed test (follow-up of issue 1657)"
status: merged
branch: T0-CHECK-TREE-QUIET
worktree: D:\wt\AIDLC\T0-CHECK-TREE-QUIET
allow_paths:
  - scripts/quiet-reporter.ts
  - package.json
  - tests/surface/check-tree.test.ts
  - changelog.d/T0-CHECK-TREE-QUIET.md
  - specs/tasks/T0-CHECK-TREE-QUIET.md
dod_command: npm run typecheck && node --test tests/surface/check-tree.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The report of `npm run check:tree` shall hold no result line and no `# Subtest` line of a passed test, which is a test or suite that the runner reports as passed without a skip or todo directive.
  - R2. The report shall hold the TAP result line of each failed, skipped and todo test, with the number and name that the runner gives, the error message of each failed test, and the totals that `node --test` prints.
  - R3. The exit code of `npm run check:tree` and its list of test files shall stay as they are.
acceptance:
  - 1. tests/surface/check-tree.test.ts :: the report of check:tree names each failed, skipped and todo test with its message, and counts the passed ones [R1] [R2] [R3] [dod arm 2]
  - 2. tests/surface/check-tree.test.ts :: acceptance 1: check:tree runs the twenty-four test files, and each exists [R3] [dod arm 2]
  - 3. Typecheck and tree checks pass. [R3] [dod arm 1]
  - 4. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the fragment states the deliverable in one line. [R1] [dod arm 2]
depends_on: []
budget: 60
tdd: true
forbid:
  - a new dependency
  - a change of a test file's assertions other than the two in tests/surface/check-tree.test.ts that hold the text of the script
non_goals:
  - The second part of a DoD, `node --test <files>`, `npm test` and the CI test jobs keep their reporters.
  - Plan lines such as `1..3`, diagnostics and the output of the tests themselves stay in the report.
  - A passed test that holds a skipped or todo subtest is not named; the line of the subtest is.
  - The length of a failure message is not limited.
---

# T0-CHECK-TREE-QUIET

## Deliverable
A green `npm run check:tree` prints its totals in place of six lines for each passed test. Today a green run on main 044c9c7b prints 128,913 bytes for 488 tests, and the DoD of almost every card starts with it.

The reporter is a new file, `scripts/quiet-reporter.ts`. It hands the events of the runner to the `tap` reporter of `node:test/reporters`, without those of the passed tests. The comment at its head says how to see every test of one file: `node --test --test-reporter=tap <file>`.

## Decisions
Decision D9 of 2027-01-01, under the owner's delegation of 2027-01-01T01:33Z.

- Option A of the original proposal in issue 1657 is taken. T0-SURFACE-SHORT-DIFF left the output of passed tests out of its own scope.
- The CI step that runs `npm run typecheck` no longer names each passed test. The test jobs of `.github/workflows/ci.yml` run the same files with the `spec` reporter, which names them.
- The built-in `dot` reporter is not used. It prints no totals, and a DoD receipt needs the count of passed tests.
- `docs/OPERATIONS.md` does not change. No sentence of it describes this output.
- The existing test names stay, because `docs/reliability/test-audit.json` lists tests by name.
