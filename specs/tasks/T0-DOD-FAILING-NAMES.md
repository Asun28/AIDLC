---
id: T0-DOD-FAILING-NAMES
title: "Two red loop DoD runs with different failing tests are two causes (issue 1827)"
status: todo
branch: T0-DOD-FAILING-NAMES
worktree: D:\wt\AIDLC\T0-DOD-FAILING-NAMES
allow_paths:
  - src/core/effort.ts
  - src/core/types.ts
  - src/delivery/ship.ts
  - src/loop/card-attempt.ts
  - src/loop/card-runner.ts
  - tests/infra/dod-failures.test.ts
  - tests/scenarios/dod-record.test.ts
  - tests/surface/public-surface.txt
  - docs/OPERATIONS.md
  - changelog.d/T0-DOD-FAILING-NAMES.md
  - specs/tasks/T0-DOD-FAILING-NAMES.md
sweep: "The same-cause rule stands in one place, `nextEffortAction` of src/core/effort.ts. `finishAttempt` and `afterShipFailure` call it. `loopDod` is made in one place, `CardRunner.loopDod`, and a red one is counted in one place, `recordAttempt`. `outputTail` is read by no source file, only by tests/scenarios/dod-record.test.ts and dod-virtualenv.test.ts. The guide paragraph is read by dod-receipt-required, success-candidate and surface/pre-review."
dod_command: npm run typecheck && node --test tests/infra/dod-failures.test.ts tests/scenarios/dod-record.test.ts tests/scenarios/dod-virtualenv.test.ts tests/core/effort.test.ts tests/infra/ship.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/success-candidate.test.ts tests/surface/pre-review.test.ts tests/surface/doc-claims.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the loop's DoD run ends with an exit code other than `dod_exit`, the record `loopDod` shall hold its failing lines in the optional field `failures`, read from the whole stdout, then stderr.
  - R2. The field `failures` shall hold each failing line of three forms, which are TAP `not ok`, `✖` of the spec reporter of Node (held as the same TAP line), and the file of `file(line,column)` with `error TS<n>`. A TAP parent is left out only when its block begins exactly as Node prints it for failed subtests. Numbers and the time are left out, and a line ends at 160 characters.
  - R3. IF no failing line is found, the output has a failure of another form, there are over 50 different lines, or the run timed out or ended without an exit code, THEN the record shall hold no `failures`. Another form is a TAP failure without a name, or a line that begins with `ERROR` (a log line too), `FAIL`, `FAILED`, `FAILURE` or `--- FAIL:`, ends with ` FAILED`, or holds `error TS<n>:` in another place. A passed test and a TAP comment are no such line.
  - R4. Two failures in a row with equal normalised causes shall be two causes only when both records hold `failures` and share no line. Every other pair stays the same cause, one with an older record among them.
  - R5. The number of attempts, the escalation, the effect of `--progress`, the stored cause and the failing line of a ship shall stay as they are.
  - R6. The guide shall state the rule of R4 and when a worker passes `--progress`, in at most two sentences.
acceptance:
  - 1. tests/infra/dod-failures.test.ts :: two red DoD runs are two causes only when both name failing lines and share none, in either order - one row per case of the table below, each record stored and read through the schema between two attempts; and :: a failure of a form that is not read hides every name, and the same text in a passed test or a TAP comment does not [R2] [R3] [R4] [dod arm 2]
  - 2. tests/infra/dod-failures.test.ts :: a run without names is the same cause, and a third failure without progress stops the card - a record without the field, no output, a crash text and Gradle; the failures a, a and a, b, b stop as the same cause, and a, b, a stops as exhausted [R3] [R4] [R5] [dod arm 2]
  - 3. tests/scenarios/dod-record.test.ts :: red DoD runs with other failing lines are two causes, and two timeouts are one - through `CardRunner`, with one name on stdout and one on stderr [R1] [R3] [R4] [dod arm 2]
  - 4. No existing assertion, expected value or row of a test file changes; tests/surface/public-surface.txt gains one name (reviewer-verified against the diff). tests/core/effort.test.ts, tests/infra/ship.test.ts and the cases of T1-DOD-GATE pass as they are. [R5] [dod arm 2]
  - 5. The guide and the changelog fragment state the rule (reviewer-verified against the diff). [R6] [dod arm 2]
  - 6. Typecheck and tree checks pass. [R1] [dod arm 1]
depends_on: []
budget: 140
tdd: true
forbid:
  - A change of the number of attempts, of R3, of its budget or of its severity rule
  - A change in src/core/orch.ts, src/state/**, src/audit/** or .claude/skills/tdd/**
non_goals:
  - A cause that names the failing line. The JSON of `aidlc card attempt` and the stored run show `failures`.
  - Tests of pytest, unittest, jest, vitest, Go and Gradle, and a compiler error without a place or in the pretty form. Such pairs stay the same cause.
  - Suites of the spec reporter, the default from Node 23. It prints a failed suite as a line like a test, so two tests of one suite stay the same cause there.
  - Causes that a worker records with `--outcome fail`, ship failures, and a card that has already stopped. `aidlc card status` prints no `failures`.
  - The limit of 3 s in tests/infra/web-devtools-stop.test.ts.
---

# T0-DOD-FAILING-NAMES

## Deliverable

A card whose DoD fails on test A, and after the repair on test B, gets its next attempt. A card that fails twice on the same test still stops.

## Decision

Decided by D55 on 2027-01-02, under the owner's delegation of 2027-01-01T19:25Z.

- The issue asks for a cause that names the first failing line. This card compares all failing lines instead. With the first line alone, the same set in another order would be two causes, and the stop would be lost.
- One shared line is enough for the same cause. The worker that repaired one of two failures says so with `--progress`.
- The stored cause stays `loop DoD exit 1, expected 0`. So an older record and a record without names compare as before.
- The names come from the whole output, because the stored tail of 4096 bytes does not hold them.

| Two red runs in a row | Cause | Reason |
|---|---|---|
| The same test, with another number or time | same | The same failure |
| The same set in another order | same | Files end in another order on a busy computer |
| One test more, or one less | same | A shared test failed twice |
| Two tests of one suite (TAP) | two | The line of the suite only repeats its tests |
| A failure without a name, or no output, in one run | same | Nothing proves a difference |
| A crash with no failing line | same | As above |
| A crash of the same file | same | The file is the name |
| A crash of a file, then a test of another file | two | Two names |
| A timeout, then a timeout | same | The output is not complete |
| Type errors in the same file | same | Line, code and message change while the file stays broken |
| Type errors in two files | two | Two names |
| pytest, the same test with another message | same | pytest is not read |
| pytest, two tests | same | pytest is not read; no stored run holds it |
| A name, and a failure of another form in the same output | same | It can be the same failure |
| A TAP parent with another block than Node prints | same | Its line stays |
| The same test in TAP and in the spec reporter | same | One form of the name |
| pytest with an `ERROR` line | same | A file that did not load can hide the same failure |
| Gradle | same | No shape is known |
| 50 different lines, or 51 | two, same | Over the limit the list is not stored |
| 100000 lines between two names | same | The whole output is read |
| Names with a tab, an emoji or a Windows path | by the name | A tab is a space; the cut never splits an emoji |
| Long names that differ only after 160 characters | same | The cut leaves them equal |
| An older record without the field | same | The old rule |

An alternating worker (a, b, a) stops after the third failure as `exhausted`, because three baseline attempts stay the limit.

## Replay on the stored runs (read only, 2027-01-02T01:25Z)

1213 stored card runs, 2371 attempts, 1514 loop DoD runs. All 1213 runs parse with the changed schema.

- Four attempts failed on a red loop DoD with an exit code, in three runs. Each stays a counted failure.
- 23 pairs of two failures in a row. One is a pair of red loop DoD runs: attempts 2 and 3 of T0-WEB-LISTING-REASON, the case of the issue. The other 22 keep their result.
- Three runs stopped as the same cause. T0-DOD-SCAFFOLD-SHELL-3 (two red CI runs) and T0-CLI-PROTOCOLS-REVIEW (two timeouts) stop as before.
- The stop of T0-WEB-LISTING-REASON would not happen. Its attempt 2 failed in the tree checks on "no exported value of a module in scope is left without an importer". Its attempt 3 failed 1 of 582 tests after those checks had passed. This is a deduction: the stored tail of attempt 3 holds no name.
- No changed result is wrong. The records of today have no `failures`, so no stored stop changes.

## Size

The draft has 104 changed lines without this file: source 34, tests 67, guide and changelog 3. At most 120. Over 120, stop and report. Decision D71 of 2027-01-02 replaces the reader, 136 lines, at most 140.
