---
id: T0-RELEASE-REPORT-SAVE
title: "A release report saves its attempt in the section of the runner, and no attempt is opened under a used id (issue 1778, second part)"
status: todo
branch: T0-RELEASE-REPORT-SAVE
worktree: D:\wt\AIDLC\T0-RELEASE-REPORT-SAVE
allow_paths:
  - src/loop/controller.ts
  - src/loop/release-runner.ts
  - src/cli/main.ts
  - tests/scenarios/release.test.ts
  - tests/scenarios/release-terminal-replay.test.ts
  - tests/infra/lock-order.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-RELEASE-REPORT-SAVE.md
  - specs/tasks/T0-RELEASE-REPORT-SAVE.md
resources:
  - release-admission
  - journal-lock-tests
sweep: "With T0-RELEASE-REPORT-SECTION merged: src/loop/controller.ts opens an attempt in one place, saves a report in one place (`release-result` of `decideReport`) and replays it in one place (`nextInDeliver`). src/loop/release-runner.ts saves without a comparison in `reportStep` and `setCandidate`. `aidlc goal extend` is the last save without one. Search again on the base."
dod_command: npm run typecheck && node --test tests/scenarios/release.test.ts tests/scenarios/release-terminal-replay.test.ts tests/scenarios/release-report-step.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-lease.test.ts tests/infra/lock-order.test.ts tests/surface/doc-claims.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a record exists under the id of the release attempt that `aidlc next` is about to open, THEN `aidlc next` shall refuse, name the id and write nothing.
  - R2. A `release-result` report and its replay by `aidlc next` shall compare the stored attempt and save it in one section of `release-attempt:<id>`. Each save of an attempt by `aidlc release report` and `aidlc release candidate` shall be in a section of the same key.
  - R3. WHEN the stored attempt is missing or differs from the one that a command of R2 was decided on, the command shall refuse and leave the attempt, the goal and the journal as they are.
  - R4. The sections shall keep the order goal, attempt, environment, and no provider command shall run inside one.
  - R5. WHEN the report after `aidlc release next` is refused, the command shall first print the directive of the runner, then the refusal, and exit 1.
  - R6. `docs/OPERATIONS.md` shall state R1, R3 and R5.
acceptance:
  - 1. tests/scenarios/release.test.ts :: a record of another goal under the next id stays byte-identical, and a valid new attempt opens as before [R1] [dod arm 2]
  - 2. tests/scenarios/release.test.ts :: a runner write between the read and the save of a report, and the same for the replay, `aidlc release report` and `aidlc release candidate` - the later writer refuses, and each stored goal, journal and attempt stays byte-identical. Without that write each one saves inside the section [R2] [R3] [dod arm 2]
  - 3. tests/infra/lock-order.test.ts :: a report takes the attempt section inside the lock of the goal record [R4] [dod arm 2]
  - 4. tests/scenarios/release-terminal-replay.test.ts :: an attempt of an earlier goal generation prints the directive, then the refusal, and exits 1 [R5] [dod arm 2]
  - 5. Reviewer-verified against the diff - the guide states R1, R3 and R5, and no sentence on the concurrent writes of an attempt is false. [R6]
  - 6. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 7. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff - the fragment states the change in one line. [R1] [dod arm 2]
depends_on: [T0-RELEASE-REPORT-SECTION]
budget: 120
tdd: true
forbid:
  - a provider command in a test
  - a change of the record formats or a rewrite of stored records
non_goals:
  - The id check of the other report kinds, `goal extend`, `review rule`, `card continue`, `card adopt-merge` and `goal takeover` (the rest of issue 1778).
---

# T0-RELEASE-REPORT-SAVE

## Deliverable
A release report cannot undo a write of `aidlc release next`. An attempt never replaces a record that is already there. The next steps of a finished attempt are printed even when its report is refused.

## Decisions
The owner set three points for issue 1778 on 2027-01-01 (comment on the issue). T0-RELEASE-REPORT-SECTION has the saves of the runner, this card has the rest. Decision D59 split them on 2027-01-02, before the first review.

- R1 refuses and does not take the next free number. A foreign record under this id is a damaged state that a person has to look at.
- `GoalStore.withRelease` and `saveOver` come from T0-RELEASE-REPORT-SECTION. This card uses them and removes `save` of src/loop/release-runner.ts, which then has no caller.
- Size: the draft has 110 lines. Over 120 before the first review, stop and report.
- PR text: `Related to #1778`. The issue stays open for the commands under non_goals.
