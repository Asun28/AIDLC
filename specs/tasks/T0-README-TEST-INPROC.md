---
id: T0-README-TEST-INPROC
title: "readme.test.ts runs 39 of its aidlc init calls in the test process, so the typecheck of each DoD is shorter"
status: merged
branch: T0-README-TEST-INPROC
worktree: D:\wt\AIDLC\T0-README-TEST-INPROC
allow_paths:
  - tests/surface/readme.test.ts
  - specs/tasks/T0-README-TEST-INPROC.md
dod_command: npm run typecheck && node --test tests/surface/readme.test.ts tests/infra/cli-inprocess.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The calls of `aidlc init` in the two T0-INIT-SHIP-PATH-VALIDATION tests and in the four T0-INIT-CARDS-DIR-VALIDATION tests shall run through `runCliInProcess` of tests/infra/cli-inprocess.ts, one after the other, with the working directory and the environment of the test process.
  - R2. Each command that the file runs shall keep a child process of `bin/aidlc.js`. The three `init` calls of T1-INIT-PROFILE acceptance 4, each `--help` call of T1-INIT-PROFILE acceptance 7 and the call of T0-INIT-NO-HOOKS-HELP stay as they are.
  - R3. No assertion, expected value, row, test name or order of tests shall change.
acceptance:
  - 1. tests/surface/readme.test.ts passes with the 36 test names of main in their order. [R1] [R3] [dod arm 2]
  - 2. The diff changes an existing line only by `async`, by `await` and by the name of the call, and adds the import, the helper and two comments (reviewer-verified against the diff). [R1] [R2] [R3]
  - 3. Each of four faults put into the source of `init` fails the same tests as on main, and the card lists them - no check of `--ship-path`, no check of a blank `--cards-dir`, a `--cards-dir` that is trimmed, and a write before the refusal. [R3]
  - 4. The card gives the wall time of `npm run check:tree` with the old and the new file, four runs each, alternating on one machine, and the median of the new file is lower. [R1]
  - 5. Typecheck and tree checks pass. [dod arm 1]
depends_on: []
budget: 30
tdd: false
sweep: "`npm run check:tree` has 38 files. Run one by one, tests/surface/readme.test.ts took 66 of 188 seconds, and the next file 15. It starts about 50 CLI processes, 39 of them in the six tests of R1."
forbid: ["A change under src/, bin/ or tests/infra/", "A removed or weaker assertion", "Concurrent CLI calls", "Exceeding 30 changed lines"]
non_goals:
  - "A change of the file list of check:tree."
  - "The other tests of check:tree."
hygiene: "tdd is false: no behaviour changes, so no RED exists. The proof is acceptance 1 to 4. No changelog fragment, as for T0-TEST-INPROC-608-REST: nothing changes for a user."
doc_sync: none
---

# T0-README-TEST-INPROC

## Deliverable

`tests/surface/readme.test.ts` starts a process only where the process itself is under test.

## Use

Each DoD in this repository starts with `npm run typecheck`, which runs this file. The worker runs the DoD, and `aidlc card attempt` runs it again. The file was the slowest one, and its time was the time of the whole step.

Wall time of `npm run check:tree`, 2027-01-02, one Windows machine with other work on it, in this order:

| Round | First | Second |
|---|---|---|
| 1 | old 58.5 s | new 39.3 s |
| 2 | new 30.9 s | old 130.2 s |
| 3 | old 97.4 s | new 57.7 s |
| 4 | new 39.9 s | old 96.8 s |

Median: old 97.1 s, new 39.6 s. The file alone took 40.9 s before and 12.0 s after, one run each.

## Faults

Each fault stood alone in `src/cli/main.ts`. The old and the new file failed the same tests.

| Fault | Failing tests |
|---|---|
| `--ship-path` not checked | T0-INIT-SHIP-PATH-VALIDATION acceptance 1 |
| a blank `--cards-dir` not checked | T0-INIT-CARDS-DIR-VALIDATION acceptance 1, three tests |
| `--cards-dir` trimmed | T0-INIT-CARDS-DIR-VALIDATION acceptance 2 |
| a directory written before the refusal | T1-INIT-PROFILE acceptance 4, T0-INIT-SHIP-PATH-VALIDATION acceptance 1, T0-INIT-CARDS-DIR-VALIDATION acceptance 1 (three tests) |

## Decisions

Decision D72 of 2027-01-02, under the owner's delegation of 2027-01-02T07:56Z.

- The rule is that of T1-TEST-INPROC-REST and T0-TEST-INPROC-608-REST: one child process stays for each command that a file runs.
- tests/infra/cli-inprocess.test.ts compares the status, stdout and stderr of both ways. This card does not repeat that.
