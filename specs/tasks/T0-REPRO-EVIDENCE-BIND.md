---
id: T0-REPRO-EVIDENCE-BIND
title: "finding-repro.test.ts binds each repro line to the line after its own finding, picks its child CLI run per test, and compares a fixture temporary directory, not the system one (issues 1107, 1108)"
status: merged
branch: T0-REPRO-EVIDENCE-BIND
worktree: D:\wt\AIDLC\T0-REPRO-EVIDENCE-BIND
allow_paths:
  - tests/scenarios/finding-repro.test.ts
  - specs/tasks/T0-REPRO-EVIDENCE-BIND.md
dod_command: npm run typecheck && node --test tests/scenarios/finding-repro.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `promptAfterRepro` of `tests/scenarios/finding-repro.test.ts` shall assert that the second formal prompt holds `## Prior findings` before it slices that section.
  - R2. The tests starting `acceptance 3: the next formal prompt` and `R3 decision 1 F2` shall each assert that a line starting `- F1 (` exists and that the next line equals the expected repro line.
  - R3. The test starting `T0-REPRO-SAME-SHA acceptance 1` shall set `TMPDIR`, `TMP` and `TEMP` of its CLI environment to a new directory under the fixture and compare the `aidlc-repro-` entries of that directory only.
  - R4. `setup` shall take the mode of its first CLI call as an argument, so that only the test starting `acceptance 1: review repro` runs `bin/aidlc.js` as a child, whatever tests a run selects.
acceptance:
  - 1. R2 assertions. Mutant J1 moves each repro line after the last finding line (`src/review/pre-review.ts:297`). Both tests pass main and fail after the change; acceptance 3 fails with `the evidence immediately follows F1` and the F2 line as actual. [R2] [dod arm 2]
  - 2. R2 assertions. Mutant J2 makes the repro line replace its finding line (`lines.splice(-1, 1, ...)` at :297). Both tests pass main, where the F1 index is -1, and fail after the change with `F1 is present`. [R2] [dod arm 2]
  - 3. R1 assertion. No mutant passes main here, since a prompt with no heading already fails acceptance 3. The assertion names that cause and prints the prompt (reviewer-verified). [R1] [dod arm 2]
  - 4. R3 isolation. A concurrent process creates one `aidlc-repro-` directory in the system temporary directory every 20 ms. Main fails the test with `T1-SAME: no aidlc-repro- checkout or state directory is created`, and the change passes. [R3] [dod arm 2]
  - 5. R3 strength. Mutant J3 leaves a directory from `mkdtempSync(path.join(tmpdir(), 'aidlc-repro-'))` at the start of `runRepro` (`src/review/repro.ts:189`). It fails the test on main and after the change. [R3] [dod arm 2]
  - 6. R4 child choice. Mutant J4 puts `process.exit(3)` at the top of `bin/aidlc.js`. On main, runs filtered to `acceptance 2 and 10` or `acceptance 5` fail, as their first CLI call becomes the child. After the change both pass, and a run filtered to `acceptance 1: review repro` fails with 3 for 0. [R4] [dod arm 2]
  - 7. Every test of the file passes on Windows and on Linux. No existing assertion is removed or weakened (reviewer-verified). [R1] [R2] [R3] [R4] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 34
tdd: false
diagnosis:
  root_cause: "Acceptance 3 compared two `findIndex` values, so a missing F1 (-1) or a repro line after another finding passed. The same-sha test compared the `aidlc-repro-` entries of the shared system temporary directory, which another process can change. A module-level `childRan` gave the child run to the first CLI call of whatever tests a run selected."
  same_class: "The stale-candidate test (R3 decision 1 F2) checked only that its line exists: R2. `src/review/pre-review.ts:297` already pushes the repro line right after its finding line, and `history` and `quoted` emit no line feed, so no source change is needed. No other test of the file reads the system temporary directory."
forbid:
  - network
  - "a change under src/ or bin/"
  - "removing or weakening an existing assertion"
non_goals:
  - "a change to `src/review/pre-review.ts`: issue 1107 names it as possible, and the code already emits each repro line right after its finding line"
  - "the temporary directories of the repro runs in acceptance 1, 5 and 10: those tests compare `git worktree list` and the run's own state directory, not the system temporary directory"
hygiene: "Issues 1107 and 1108, from the audit of 34684061. tdd false: the test pins what main does, so no RED exists on main. Mutants J1 to J4 and the concurrent run of item 4 are the RED (lesson T0-RELEASE-EXTEND-GUARDS). Prototype on a worktree detached at 34684061, Windows 11, Node 22.23.1: 27 changed lines outside the card file (17 added, 10 deleted) in 1 file; budget 34, ceil(27 x 1.25). DoD on the prototype: exit 0, typecheck and check:tree 470 of 470, tests 10 of 10. WSL Ubuntu, Node 24.3.0: 10 of 10. Each mutant ran alone and failed only the tests its item names. Item 4: the creator made 83 directories in the main run and 165 in the changed run, and removed each. No behaviour of aidlc changes, so no changelog fragment and no document change."
doc_sync: none
---

# T0-REPRO-EVIDENCE-BIND

Issues: 1107, 1108

## Deliverable
`tests/scenarios/finding-repro.test.ts` fails when a repro line leaves its finding, and its results no longer depend on other processes or on which tests a run selects.

## Context
The audit of 34684061 found both gaps by reading the test. The main checkout holds the audit's draft edit for this file. It covers R3, R4 and the acceptance 3 part of R2, and is a starting point. R1 and the stale-candidate part of R2 are issue 1107 item 2.

The child run proves that `bin/aidlc.js` starts the command. On main it goes to the first CLI call of the run, so a filter that leaves out acceptance 1 moves it to acceptance 2 or 5.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/finding-repro.test.ts
```
- Expected exit code: 0
- Assertion: the typecheck is clean and every test of the file passes; each mutant J1 to J4 fails the tests its item names.

## PR summary

### What
The change edits only `tests/scenarios/finding-repro.test.ts`. The test binds each repro line to the line after its finding.

### Why / Intent
Issues 1107 and 1108 found weak checks. A missing F1 passed, and other processes or test filters could change results.

### How / Behaviour
`promptAfterRepro` asserts the `## Prior findings` heading. Both prompt tests assert that F1 exists and that the next line is the repro line. The same-sha test uses its own temporary directory. `setup` takes the mode of its first CLI call.

### System impact
No source or binary file changes. The behaviour of aidlc does not change.

### Security
Not applicable. The change touches one test file and no secret.

### Tests and review
The DoD passes: typecheck clean, 10 of 10 tests. Mutants J2 and J4 fail the named tests. R3 reviews the candidate.

### Risk
Low. Only test assertions become stricter.

### Ownership
The aidlc loop owns this test file.

### Docs
Not applicable. No behaviour changes, so no changelog fragment.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | Mutant J1 (repro line after the last finding) | Not run in this attempt; reasoned: `lines[f1 + 1]` then holds the F2 line, so both tests fail |
| 2 | Mutant J2 (`lines.splice(-1, 1, ...)` at pre-review.ts:297), filter `acceptance 3: the next\|R3 decision 1 F2` | 2 fail with `F1 is present`; main passes |
| 3 | `assert.ok(prompt2.includes('## Prior findings'), ...)` prints the prompt | Reviewer-verified |
| 4 | Concurrent `aidlc-repro-` creator | Not run in this attempt; the test reads only `<fixture>/repro-temp` |
| 5 | Mutant J3 | Not run in this attempt; the mutant's `tmpdir()` reads the TMPDIR/TMP/TEMP the test sets, so it lands in `repro-temp` |
| 6 | Mutant J4 (`process.exit(3)` in bin/aidlc.js) | `acceptance 2 and 10` pass 1, `acceptance 5` pass 1, `acceptance 1: review repro` fails with `3 !== 0` |
| 7 | `node --test tests/scenarios/finding-repro.test.ts` on Windows 11 | 10 of 10 pass; Linux left to CI |
| 8 | `npm run typecheck` | Exit 0 |

Guard sweep: the added guards are `f1 >= 0` (loosened: removed; J2 then fails on the equality with `-1` index, so the guard is equivalent in outcome but names the cause), `lines[f1 + 1] === expected` (loosened to `includes`: J1 and J2 pass, so the strict form is needed), and the heading check (loosened: removed; acceptance 3 still fails on an empty section, as item 3 states).
