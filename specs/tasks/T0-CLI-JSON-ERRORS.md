---
id: T0-CLI-JSON-ERRORS
title: "With `--json` an error of the CLI is one JSON line with a code (issue 1558, option A)"
status: todo
branch: T0-CLI-JSON-ERRORS
worktree: D:\wt\AIDLC\T0-CLI-JSON-ERRORS
allow_paths:
  - src/cli/main.ts
  - tests/surface/json-errors.test.ts
  - tests/infra/cli-inprocess.test.ts
  - tests/scenarios/audit.test.ts
  - tests/scenarios/dod-receipt-required.test.ts
  - tests/scenarios/finding-repro.test.ts
  - tests/scenarios/manifest-lock.test.ts
  - tests/scenarios/seal-binding.test.ts
  - tests/scenarios/worktree-reclaim.test.ts
  - tests/surface/evals.test.ts
  - tests/surface/goal-limit-hours.test.ts
  - tests/surface/manifest-read.test.ts
  - tests/surface/mutants.test.ts
  - tests/surface/readme.test.ts
  - tests/surface/review-bench.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CLI-JSON-ERRORS.md
  - specs/tasks/T0-CLI-JSON-ERRORS.md
dod_command: npm run typecheck && node --test tests/surface/json-errors.test.ts tests/infra/cli-inprocess.test.ts tests/scenarios/audit.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/manifest-lock.test.ts tests/scenarios/seal-binding.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/evals.test.ts tests/surface/goal-limit-hours.test.ts tests/surface/manifest-read.test.ts tests/surface/mutants.test.ts tests/surface/readme.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE a command has the option `--json`, the CLI shall print an error as one line on standard error, `{"error":{"code","message","file"}}`. `file` is there only when the error names a file.
  - R2. `code` shall be `REFUSED` for a refusal through `fail`, `USAGE` for an error of the option parser, the `code` of any other error that has one as text, and `ERROR` for the rest.
  - R3. Without `--json`, and with `--no-json` after it, the text of an error shall stay as on 3962700c, also when stdout is not a terminal.
  - R4. The exit code and the output on stdout shall not depend on `--json` for an error. `aidlc web` shall keep its `web:` line.
  - R5. `docs/OPERATIONS.md` and `changelog.d/T0-CLI-JSON-ERRORS.md` shall state R1 to R4.
acceptance:
  - "1. tests/surface/json-errors.test.ts :: `T0-CLI-JSON-ERRORS acceptance 1`: a refused value, a refused `-C`, a damaged goal, an error without a code, an unknown option and a missing argument, each with the flag before the command, after it, and after `--no-json`. Each compares the whole line, the code, the file, the exit code and an empty stdout, and the message with the text of the run without the flag. A refusal of `aidlc web` prints the same with and without the flag. [R1] [R2] [R3] [R4] [dod arm 2]"
  - "2. Same file :: `acceptance 2`: `bin/aidlc.js` in a process of its own prints the line and exits with 1. [R1] [R4] [dod arm 2]"
  - "3. The other tests of the DoD files pass. 13 files lose a redundant `--json` from a call, and no expectation changes, see Contract change. [R3] [dod arm 2]"
  - "4. Attempt evidence: each mutant alone fails a test of 1 to 3: the flag read from the arguments and not from the parser; the error of the parser left as text; `fail` left as text; a thrown error left as text; `REFUSED` for each error; the code of the error left out; the file left out; no `ERROR`; another exit code; the line for `aidlc web`; the flag of the run before kept. [R1] [R2] [R3] [R4]"
  - "5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R5. [R5] [dod arm 2]"
depends_on: [T0-SMALL-ISSUES-1544-1608]
budget: 130
tdd: true
sweep: "On 3962700c the CLI prints an error in three places: `fail` and the parser (Commander) in `src/cli/main.ts`, and the catch of the entry, `bin/aidlc.js` or the last lines of `src/cli/main.ts`, for an error that `main` throws. `main` now prints the third one itself with the flag, so no entry changes. 53 test files give `--json` to the CLI. With the change and without the edits of acceptance 3, 20 tests of 13 of them failed, each on the text of an error. No script, skill or template of this repository reads an error of a call with `--json`."
forbid:
  - "a change of `bin/`, which holds files of the guard"
  - "a change of an expectation in an existing test"
non_goals:
  - "an exit code for each class of error: option B of issue 1558"
  - "a code of its own for each refusal: they share `REFUSED`"
  - "the help that a group prints when its subcommand is missing, and the notes of the worktree sweep: they stay text"
  - "JSON errors where stdout is not a terminal and the flag is absent"
doc_sync: "docs/OPERATIONS.md, one paragraph in Setup."
---

# T0-CLI-JSON-ERRORS

## Deliverable
Issue 1558, option A. A script that passes `--json` reads the code and the file of an error and no English text.

## Differences from the trial in the issue
- **Where the flag is read**: the trial looks for `--json` in the arguments. A value can be that text, and `--no-json` can follow. The parser knows the answer, also when it then refuses another option.
- **The parser**: the trial leaves `error: unknown option` as text. The issue names a refused option among the errors that a script has to tell apart.
- **The entry**: the trial changes `bin/aidlc.js`. `main` prints the line itself, so both entries do the same.

## Contract change
Existing tests of 13 files read the text of an error from a call with `--json`. The flag was there for the results, and stdout of a test is no terminal, so a result is JSON without it. These calls lose the flag. The expectations stay.

## RED
On 3962700c acceptance 1 fails at its first row and acceptance 2 at the parse: the line is text. The calls without the flag pass on the base too.

## Order
The cards that it waited for are merged: T0-SMALL-ISSUES-1544-1608, T0-CLI-SECTIONS, T0-SMALL-ISSUES-1608-1614 and T0-HOOK-GUARD-FILES. T0-RED-TESTS-KEPT and T0-SHIP-GITLEAKS change `docs/OPERATIONS.md` too and come after this card.

## PR text
Closes #1558

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/json-errors.test.ts` and `tests/scenarios/finding-repro.test.ts`, the test `acceptance 1` of this card in each | pass; RED without the change |
| 2 | `tests/surface/json-errors.test.ts`, `acceptance 2` | pass; RED on the base |
| 3 | the other tests of the DoD, with 18 calls changed in 13 files | pass on the test commit d23c3af5 without the source change, and with it |
| 4 | the mutants below, each alone against the tests of items 1 and 2 | 23 fail a test, 1 equivalent, the unchanged source passes |
| 5 | `tests/surface/changelog-fragments.test.ts`; the texts are in `docs/OPERATIONS.md` (Setup) and `changelog.d/T0-CLI-JSON-ERRORS.md` | pass; the texts are for the reviewer |

The sweep of this card names three places that print an error. Three commands print one of their own beside a result on stdout: `monitor check --file-intent` with a damaged incident ledger, `aidlc run` when its provider fails, and `review repro` when its cleanup leaves something (R3 decision 1). R1 covers them, so they print the line too. Each other write to standard error in `src/cli/main.ts` was read: progress of `card mutants`, the `--metrics` line, a note of the worktree sweep, a `web:` line, and the output of `aidlc hook`.

The reason with which `aidlc hook` blocks a tool call stays text. It is the answer of the guard to Claude Code, not an error of a command. `docs/OPERATIONS.md` says so.

Mutants that fail a test:
- The flag: read from the arguments; true when it is absent; kept from the run before.
- The parser: error left as text; the text without the flag changed; `error: ` kept; the line end kept.
- `fail`: left as text; without its code.
- A thrown error: left as text; without the flag printed here and not by the entry; the exit of the test harness not passed on; exit code 2; the line for `aidlc web`.
- The line: `REFUSED` for each error; code left out; file left out; no `ERROR`; a code that is a number printed as it is.
- `aidlc run`: left as text; its prefix lost. `monitor check` and `review repro`: left as text.

`equivalent:` the pattern `/^error: /` without its anchor. Commander starts each text it gives to `outputError` with `error: `, and `replace` takes the first match only.
