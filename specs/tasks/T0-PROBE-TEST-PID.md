---
id: T0-PROBE-TEST-PID
title: "the toolchain probe test takes the pid of each child from its spawn"
status: merged
branch: T0-PROBE-TEST-PID
worktree: D:\wt\AIDLC\T0-PROBE-TEST-PID
allow_paths:
  - tests/infra/toolchain-probe.test.ts
  - specs/tasks/T0-PROBE-TEST-PID.md
dod_command: npm run typecheck && node --test tests/infra/toolchain-probe.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Acceptance 1 of tests/infra/toolchain-probe.test.ts shall take the pid of each child from the `spawn` call of `run`, so a child that is ended before it runs its first line does not fail the test.
  - R2. The test shall still require a report within 15 s, the three exact `unknown` lines, three children, a whole positive pid for each child, and that each child is no longer running.
  - R3. IF a probe gives its runner no bound, THEN acceptance 1 shall fail on the 15 s assertion.
acceptance:
  - 1. tests/infra/toolchain-probe.test.ts :: acceptance 1 passes with a child that blocks for 2 s before its timer, and with a bound of 1 ms (each tried alone, listed under Proof). [R1]
  - 2. The diff keeps the 500 ms bound, the 20 s limit of the test and each assertion of R2, and changes no other test (reviewer-verified against the diff). [R2]
  - 3. Each of seven faults put into src/probes/ fails acceptance 1, as listed under Proof. [R2] [R3]
  - 4. Typecheck, tree checks and the file pass. [dod arm 1] [dod arm 2]
depends_on: []
budget: 45
tdd: false
forbid: ["A change under src/", "A skip, a retry or a longer bound", "A removed or weaker assertion", "Exceeding 45 changed lines"]
non_goals:
  - "The other tests that need a child to write its pid within a fixed time, listed under Same weakness."
diagnosis:
  root_cause: "The child wrote its own pid to a file. The 500 ms bound runs from the spawn, so on a busy runner the child was ended between creating the file and writing to it. The file was empty."
  same_class: "Listed under Same weakness."
hygiene: "tdd is false: only a test changes, and the code under test was right, so no RED receipt exists. No changelog fragment: nothing changes for a user."
doc_sync: none
---

# T0-PROBE-TEST-PID

## Deliverable

The test of the toolchain bound no longer fails when a child is ended before it wrote its pid.

## The case

A Windows CI run on main failed with "git.pid holds a pid", 0.7 s after the start of the test. The code under test was right.

## Proof

One Windows machine, 2027-01-02. The old test fails with that message when the child creates the file and writes its pid 2 s later. The new test passes with a child that blocks for 2 s, and with a bound of 1 ms. Twelve runs of the new file passed, each in 1.3 to 3.4 s.

Each fault stood alone:

| Fault in src/probes/ | Acceptance 1, new test |
|---|---|
| `run` ends no tree | fails: the pid still runs |
| `createRun` does not call its tree kill | fails: the pid still runs |
| only the first child is ended | fails: the pid still runs |
| `createRun` has no bound | fails: 20 s limit of the test |
| the gh and pwsh probes pass no bound | fails: 15 s assertion |
| a reached bound is reported as MISSING | fails: the report |
| gh is not probed | fails: three children |

The old test passed acceptance 1 with the fifth fault, although its comment said otherwise: the fallback of 10 s was below the 15 s of the assertion. The fallback is now 16 s.

## Same weakness

A child must write a file within a fixed time that starts at its spawn, and the test fails when it did not.

- tests/infra/web-run-bin.test.ts, acceptance 5: 1500 ms, the closest twin.
- tests/infra/exec.test.ts, "a timed-out runner releases every handle at the bound": 1500 ms in tests/infra/exec-tree.child.ts, mode `runner`.
- tests/infra/exec.test.ts, the calibration tests with a limit of 5 s or 6 s.
- tests/scenarios/dod-record.test.ts, "a DoD past the timeout is ended with its process tree": 10 s.

## Decisions

Under the owner's delegation of 2027-01-02T07:56Z.

- The pid comes from `spawn`, as in tests/infra/git-prefetch-timeout.test.ts. `run` takes no spawner, so the test records the calls with `mock.method`, and the real `run` and its real tree kill stay under test.
