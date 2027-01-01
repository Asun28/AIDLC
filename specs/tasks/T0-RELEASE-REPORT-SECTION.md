---
id: T0-RELEASE-REPORT-SECTION
title: "A release report and the release runner write an attempt in one section, and no attempt is opened under a used id (issue 1778)"
status: todo
branch: T0-RELEASE-REPORT-SECTION
worktree: D:\wt\AIDLC\T0-RELEASE-REPORT-SECTION
allow_paths:
  - src/loop/controller.ts
  - src/loop/release-runner.ts
  - src/state/goal-store.ts
  - src/cli/main.ts
  - tests/scenarios/release.test.ts
  - tests/scenarios/release-terminal-replay.test.ts
  - tests/scenarios/release-lease.test.ts
  - tests/infra/lock-order.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-RELEASE-REPORT-SECTION.md
  - specs/tasks/T0-RELEASE-REPORT-SECTION.md
resources:
  - release-admission
  - journal-lock-tests
sweep: "On the branch of T0-RELEASE-REPORT-OWNER: src/loop/controller.ts opens an attempt in one place (L570) and saves a report in one place (`release-result`, L911); `GoalStore.saveRelease` is the one write; `attemptSection` of src/loop/release-runner.ts (L202) is the section. Search again on the base, because T0-DEPLOY-ACTIVE-GOAL changes the runner."
dod_command: npm run typecheck && node --test tests/scenarios/release.test.ts tests/scenarios/release-terminal-replay.test.ts tests/scenarios/release-report-step.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-lease.test.ts tests/infra/lock-order.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a record exists under the id of the release attempt that `aidlc next` is about to open, THEN `aidlc next` shall refuse, name the id and write nothing.
  - R2. A `release-result` report shall read, check and save its attempt in one section of `release-attempt:<id>`, and each save of an attempt by `aidlc release next` and `aidlc release report` shall be in a section of the same key.
  - R3. WHEN the stored attempt is missing or differs from the one that a report or a save was decided on, the command shall refuse and leave the attempt and the goal as they are. This holds for each save of `aidlc release next`, a settlement, a stop and the recovery step included. The refused save shall append no journal event. A command that already ran keeps its ledger record and its events, and the next `aidlc release next` settles it on the stored attempt.
  - R4. The sections shall keep the order goal, attempt, environment, and no provider command shall run inside one.
  - R5. WHEN the report after `aidlc release next` is refused, the command shall first print the directive of the runner, then the refusal, and exit 1.
  - R6. `docs/OPERATIONS.md` shall state R1, R3 and R5.
acceptance:
  - 1. tests/scenarios/release.test.ts :: a record of another goal under the next id stays byte-identical, and a valid new attempt opens as before [R1] [dod arm 2]
  - 2. tests/scenarios/release.test.ts :: a runner write between the read and the save of a report, and a report between the read and the save of the runner, with one row each for a transition, a settled deploy, a settled recovery, a stop, a stop for an expired environment lease while the ledger is empty, a step status taken from the ledger, and the save after a command - the later writer refuses, the earlier write stays, and the next call settles without a second command [R2] [R3] [dod arm 2]
  - 3. tests/infra/lock-order.test.ts :: the three sections are taken in the order of R4 [R4] [dod arm 2]
  - 4. tests/scenarios/release-terminal-replay.test.ts :: an attempt of an earlier goal generation prints the directive, then the refusal, and exits 1 [R5] [dod arm 2]
  - 5. Reviewer-verified against the diff - the guide states R1, R3 and R5, and no sentence on the concurrent writes of an attempt is false. [R6]
  - 6. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 7. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff - the fragment states the change in one line. [R1] [dod arm 2]
  - 8. Reviewer-verified against the diff - in tests/scenarios/release-lease.test.ts only the setup of `the admission and the cleanup of one attempt never interleave across two environments` changes, so that the stored attempt is the RECOVER copy when its recovery is saved. No assertion on leases, commands or records changes. [R3]
depends_on: [T0-RELEASE-REPORT-OWNER, T0-DEPLOY-ACTIVE-GOAL]
budget: 120
tdd: true
forbid:
  - a provider command in a test
  - a change of the record formats or a rewrite of stored records
non_goals:
  - The id check of the other report kinds, `goal extend`, `review rule`, `card continue`, `card adopt-merge` and `goal takeover` (the rest of issue 1778).
---

# T0-RELEASE-REPORT-SECTION

## Deliverable
Two commands that write the same release attempt cannot undo each other. An attempt never replaces a record that is already there. The next steps of a finished attempt are printed even when its report is refused.

## Decisions
The owner set the scope on 2027-01-01: three points, one card, after T0-DEPLOY-ACTIVE-GOAL (comment on issue 1778). The rest is decision D14, under the owner's delegation of 2027-01-01T08:57Z. R3 and acceptance 2 and 8 are decision D16 of the same day.

- R1 refuses and does not take the next free number. A foreign record under this id is a damaged state that a person has to look at.
- T0-DEPLOY-ACTIVE-GOAL brings the order goal, attempt, environment. Read its merged code first and use its section. If it already covers a save of R2, leave that save as it is.
- The draft is counted before the first review. Over 120 lines, R1 and R5 with acceptance 1 and 4 become the next card, T0-RELEASE-ATTEMPT-ID, and this card keeps R2 to R4.
- PR text: `Related to #1778`. The issue stays open for the commands under non_goals.
