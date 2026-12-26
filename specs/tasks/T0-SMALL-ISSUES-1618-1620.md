---
id: T0-SMALL-ISSUES-1618-1620
title: "The JSON error line names the file of a system error and of a config that cannot be used, and the comment of `repairCanonical` states its whole condition (issues 1618, 1620)"
status: todo
branch: T0-SMALL-ISSUES-1618-1620
worktree: D:\wt\AIDLC\T0-SMALL-ISSUES-1618-1620
allow_paths:
  - src/cli/main.ts
  - src/config.ts
  - src/loop/card-formal-gate.ts
  - tests/surface/json-errors.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-SMALL-ISSUES-1618-1620.md
  - specs/tasks/T0-SMALL-ISSUES-1618-1620.md
dod_command: npm run typecheck && node --test tests/surface/json-errors.test.ts tests/core/config.test.ts tests/surface/config.test.ts tests/surface/hooks.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a command with `--json` fails with a system error that has a path, or because `aidlc.config.json` cannot be used, the error line shall have `file` with that path. The path of a program that could not be started is no file. The code, the message, the exit code and the text without `--json` shall stay as on f6266552.
  - R2. The comment of `repairCanonical` shall state that a decision stands for a ship result only when its own record says that it does not stop the merge.
  - R3. `docs/OPERATIONS.md` (Errors of the CLI) and `changelog.d/T0-SMALL-ISSUES-1618-1620.md` shall state R1.
acceptance:
  - "1. tests/surface/json-errors.test.ts :: `T0-SMALL-ISSUES-1618-1620 acceptance 1`: a missing `--bands` file gives `ENOENT` and its path; a config that is not JSON and one that breaks the schema give `ERROR` and the path of the config. [R1] [dod arm 2]"
  - "2. Same file :: `T0-CLI-JSON-ERRORS acceptance 1` passes with one stricter input: the error of the program that the CLI starts now has `syscall` and `path`, and its line still has no `file`. No expectation changes. [R1] [dod arm 2]"
  - "3. The other tests of the DoD files pass unchanged. [R1] [dod arm 2]"
  - "4. Attempt evidence: each of the 5 mutants in `mut.mjs` of the draft folder alone fails a test of 1 or 2. [R1]"
  - "5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R2 and R3. [R2] [R3] [dod arm 2]"
depends_on: [T0-CLI-JSON-ERRORS, T0-REPAIR-BLOCKING-BLOCK]
budget: 50
tdd: true
sweep: "`ConfigError` is made in two places, both in `loadProjectConfig`; no test makes one. `errorText` is the only place that prints an error of the CLI."
forbid:
  - "a new error code for a config that cannot be used"
  - "a change of `repairCanonical` other than its comments"
non_goals:
  - "the second note of issue 1620: the changelog line of T0-CLI-JSON-ERRORS on main already states the codes, `--no-json` and stdout"
doc_sync: "docs/OPERATIONS.md, one sentence of the paragraph Errors of the CLI."
---

# T0-SMALL-ISSUES-1618-1620

## Deliverable
The review follow-ups of PR 1617 and PR 1619.

## RED
`acceptance 1` fails on the base: the line has no `file`.

## Order
After T0-RED-TESTS-KEPT, which holds `docs/OPERATIONS.md`.

## PR text
Closes #1618
Closes #1620
