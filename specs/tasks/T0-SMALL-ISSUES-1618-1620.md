---
id: T0-SMALL-ISSUES-1618-1620
title: "The JSON error line names the file of a system error and of a config that cannot be used, a test pattern that does not compile is named, and the comment of `repairCanonical` states its whole condition (issues 1618, 1620, 1622)"
status: todo
branch: T0-SMALL-ISSUES-1618-1620
worktree: D:\wt\AIDLC\T0-SMALL-ISSUES-1618-1620
allow_paths:
  - src/cli/main.ts
  - src/config.ts
  - src/loop/card-formal-gate.ts
  - src/loop/card-review-common.ts
  - tests/surface/json-errors.test.ts
  - tests/scenarios/red-tests.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-SMALL-ISSUES-1618-1620.md
  - specs/tasks/T0-SMALL-ISSUES-1618-1620.md
dod_command: npm run typecheck && node --test tests/surface/json-errors.test.ts tests/scenarios/red-tests.test.ts tests/surface/card-runner-family.test.ts tests/core/config.test.ts tests/surface/config.test.ts tests/surface/hooks.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a command with `--json` fails with a system error that has a path, or because `aidlc.config.json` cannot be used, the error line shall have `file` with that path. The path of a program that could not be started is no file. A refusal in the words of a command (`REFUSED`) gets no `file`. The code, the message, the exit code and the text without `--json` shall stay as on f6266552.
  - R2. The comment of `repairCanonical` shall state that a decision stands for a ship result only when its own record says that it does not stop the merge.
  - R3. IF an entry of `hooks.testPathPatterns` is not a valid regular expression, THEN the comparison with the RED commit in `aidlc card attempt` and `aidlc review r3` shall fail with an error that names the file, the key and the index of the entry, in the words of `loadHookConfig`.
  - R4. `docs/OPERATIONS.md` (Errors of the CLI) shall state R1, and `changelog.d/T0-SMALL-ISSUES-1618-1620.md` shall state R1 and R3.
acceptance:
  - "1. tests/surface/json-errors.test.ts :: `T0-SMALL-ISSUES-1618-1620 acceptance 1`: a missing `--bands` file gives `ENOENT` and its path; a config that is not JSON and one that breaks the schema give `ERROR` and the path of the config. [R1] [dod arm 2]"
  - "2. Same file :: `T0-CLI-JSON-ERRORS acceptance 1` passes with one stricter input: the error of the program that the CLI starts now has `syscall` and `path`, and its line still has no `file`. No expectation changes. [R1] [dod arm 2]"
  - "3. tests/scenarios/red-tests.test.ts :: `T0-RED-TESTS-KEPT acceptance 1` gains one assertion: with two entries of which the second does not compile, the error names entry 1. [R3] [dod arm 2]"
  - "4. The other tests of the DoD files pass unchanged. [R1] [R3] [dod arm 2]"
  - "5. Attempt evidence: each of the 6 mutants in `mut.mjs` of the draft folder alone fails a test of 1 to 3. [R1] [R3]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R2 and R4. [R2] [R4] [dod arm 2]"
depends_on: [T0-CLI-JSON-ERRORS, T0-REPAIR-BLOCKING-BLOCK, T0-RED-TESTS-KEPT, T0-RED-TESTS-BASE]
budget: 65
tdd: true
sweep: "`ConfigError` is made in two places, both in `loadProjectConfig`; no test makes one. `errorText` is the only place that prints an error of the CLI."
forbid:
  - "a new error code for a config that cannot be used"
  - "a change of `repairCanonical` other than its comments"
  - "a refusal of such an entry by the config schema: it would change what the hooks and every other command do with that config"
non_goals:
  - "a `file` for a refusal that names a missing file in its own words, as `review bench compare` and `report --assessment` do"
  - "the second note of issue 1620: the changelog line of T0-CLI-JSON-ERRORS on main already states the codes, `--no-json` and stdout"
  - "the two other notes of issue 1622: `docs/OPERATIONS.md` on main already states them"
doc_sync: "docs/OPERATIONS.md, one sentence of the paragraph Errors of the CLI."
---

# T0-SMALL-ISSUES-1618-1620

## Deliverable
The review follow-ups of PR 1617, PR 1619 and PR 1621.

## RED
The new test of the JSON line fails on the base, since the line has no `file`, and the new assertion of `red-tests.test.ts` fails on the words of the error.

## Order
After T0-GUARD-FILE-IDENTITY, which holds `docs/OPERATIONS.md`.

## PR text
Closes #1618
Closes #1620
Closes #1622


## Attempt evidence
RED is commit a71237d2, which changes the two test files only. All results are of Windows 11; Linux runs in CI.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-SMALL-ISSUES-1618-1620 acceptance 1`, one comparison of all cases | On RED each case has no `file`; now it passes. The test also has a config that is a directory: Node's error for it has no path, and R1 asks for `file`. |
| 2 | `T0-CLI-JSON-ERRORS acceptance 1` with `syscall` and `path` on the error of the program | It passes on the base too, because the base never gives the `path` of an error as `file`. It guards the new code: the second mutant fails it. |
| 3 | `T0-RED-TESTS-KEPT acceptance 1`, the new assertion | On RED the error is `Invalid regular expression: /(/i: Unterminated group`; now it names entry 1. The error is a `ConfigError`, so it also has `file`, and the test compares that. |
| 4 | `dod_command` | The typecheck passes, and the DoD test files give 328 pass, 0 fail, 4 skipped. |
| 5 | the 6 mutants of `mut.mjs`, and 2 for the two additions in rows 1 and 3 | The control passes and each of the 8 fails a test of 1 to 3. The anchor of `the bare error of the pattern` follows the new class of the error. |
| 6 | `tests/surface/changelog-fragments.test.ts` | It passes. Each sentence of Errors of the CLI that names an error class was compared with a real command, except the note of the worktree sweep and the failed start, which the test of item 2 covers. |

Guard sweep: the test of the `syscall` without its rule is mutant 2. Its anchor `^` is `equivalent:` no system call of Node has `spawn` after its first letter.
`tests/scenarios/fault-points.test.ts` of the skill `verify-card-run-writes` passes (51 tests): no write of a card run changes.
