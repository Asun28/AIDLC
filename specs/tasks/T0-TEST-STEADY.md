---
id: T0-TEST-STEADY
title: "Two tests no longer depend on unrelated files or on the speed of the PC (issue 1772)"
status: merged
branch: T0-TEST-STEADY
worktree: D:\wt\AIDLC\T0-TEST-STEADY
allow_paths:
  - tests/surface/convention-checks.test.ts
  - tests/infra/update-json.test.ts
  - specs/tasks/T0-TEST-STEADY.md
sweep: "On a9d7ecd8: convention-checks.test.ts L148 reads the extension of two files under eval/, and update-json.test.ts L340 compares a real time with 900 ms at a lock deadline of 1000 ms."
dod_command: npm run typecheck && node --test tests/surface/convention-checks.test.ts tests/infra/update-json.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The check of the script extensions shall use file names that the test makes itself, and shall pass when no `.mjs` file is under `src`, `scripts`, `bench` and `eval`.
  - R2. The check shall fail when the extension pattern of the walk no longer takes one of `.js`, `.cjs`, `.mjs`, `.ts`, `.cts` and `.mts`, or takes `.json` or `.md`.
  - R3. The EPERM test of acceptance 15 shall still prove that the third refusal is thrown before the lock deadline, with at least 20 seconds between the time limit of the test and that deadline.
acceptance:
  - 1. tests/surface/convention-checks.test.ts :: the pattern of the walk takes the six script extensions and refuses `.json` and `.md`, on names the test makes [R1] [R2] [dod arm 2]
  - 2. Reviewer-verified against the diff: the walk over the four folders and the list `DIRECT_GIT` use the same pattern as acceptance 1, and no number of the list changes. [R1]
  - 3. tests/infra/update-json.test.ts :: acceptance 15, EPERM with an absent lock path - the same outcome, trace and error, with the longer deadline [R3] [dod arm 2]
  - 4. Reviewer-verified against the card evidence: with the retry limit of `withLock` removed in a scratch copy, the test of acceptance 3 fails. [R3]
  - 5. Typecheck and tree checks pass. [R1] [dod arm 1]
depends_on: []
budget: 40
tdd: false
forbid:
  - a change under src/
  - a removed assertion or a removed test
non_goals:
  - Other tests that read the real clock.
---

# T0-TEST-STEADY

## Deliverable
Both tests keep their claim and lose a cause of failure that lies outside the code under test. Removing two fixtures under eval/ cannot fail the check of the direct git calls. A busy PC cannot fail the lock test, which happened once on 2027-01-01 (three runs alone then passed).

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z.

- The lock test gets a deadline of 60000 ms and a limit of 30000 ms in place of 1000 ms and 900 ms. The claim is that the error comes before the deadline, and the recorded trace proves the number of waits. The test takes no longer, because the code waits twice for a short time.
- No behaviour changes, so there is no changelog fragment.
- PR text: `Closes #1772`.
