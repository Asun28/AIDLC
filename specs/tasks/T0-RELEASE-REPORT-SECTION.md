---
id: T0-RELEASE-REPORT-SECTION
title: "aidlc release next saves an attempt only over the copy it was decided on (issue 1778, first part)"
status: todo
branch: T0-RELEASE-REPORT-SECTION
worktree: D:\wt\AIDLC\T0-RELEASE-REPORT-SECTION
allow_paths:
  - src/loop/release-runner.ts
  - src/state/goal-store.ts
  - tests/scenarios/release.test.ts
  - tests/scenarios/release-lease.test.ts
  - tests/infra/lock-order.test.ts
  - docs/OPERATIONS.md
  - docs/DELIVERY-OPS.md
  - templates/docs/DELIVERY-OPS.md
  - changelog.d/T0-RELEASE-REPORT-SECTION.md
  - specs/tasks/T0-RELEASE-REPORT-SECTION.md
resources:
  - release-admission
  - journal-lock-tests
sweep: "On main af5e07b1: src/loop/release-runner.ts saves an attempt in 16 places through `save`. 14 of them belong to `aidlc release next`, and the other two are `reportStep` and `setCandidate`. `GoalStore.saveRelease` is the one write. The guides speak of concurrent saves in docs/OPERATIONS.md (Remaining risk) and in the two copies of DELIVERY-OPS.md."
dod_command: npm run typecheck && node --test tests/scenarios/release.test.ts tests/scenarios/release-terminal-replay.test.ts tests/scenarios/release-report-step.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-lease.test.ts tests/infra/lock-order.test.ts tests/surface/doc-claims.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R2. Each save of an attempt by `aidlc release next` shall compare the stored attempt and write it in one section of `release-attempt:<id>`.
  - R3. WHEN the stored attempt is missing or differs from the one that a save of `aidlc release next` was decided on, the command shall refuse and leave the attempt and the goal as they are. This holds for each save, a settlement, a stop and the recovery step included. The refused save shall append no journal event. A command that already ran keeps its ledger record and its events, and the next `aidlc release next` settles it on the stored attempt.
  - R4. The sections shall keep the order goal, attempt, environment, and no provider command shall run inside one.
  - R6. `docs/OPERATIONS.md` shall state R3 and name the commands that still save an attempt without this comparison.
acceptance:
  - 2. tests/scenarios/release.test.ts :: a report between the read and the save of the runner, with one row each for a transition, a settled deploy, a settled recovery, a stop, a stop for an expired environment lease while the ledger is empty, a step status taken from the ledger, and the save after a command - the later writer refuses, the earlier write stays, and the next call settles without a second command. One more row holds a health result, whose refused save appends no event. A refused save gives the environment lease back only when the stored attempt has ended [R2] [R3] [dod arm 2]
  - 3. tests/infra/lock-order.test.ts :: the three sections are taken in the order of R4, and the save of the runner takes the attempt section alone, after the command [R4] [dod arm 2]
  - 5. Reviewer-verified against the diff - the guide states R3 and the commands of R6, and no sentence on the concurrent writes of an attempt is false, those of both copies of DELIVERY-OPS.md included. [R6]
  - 6. Typecheck and tree checks pass. [R2] [dod arm 1]
  - 7. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff - the fragment states the change in one line. [R3] [dod arm 2]
  - 8. Reviewer-verified against the diff - in tests/scenarios/release-lease.test.ts only the setup of `the admission and the cleanup of one attempt never interleave across two environments` changes, so that the stored attempt is the RECOVER copy when its recovery is saved. No assertion on leases, commands or records changes. [R3]
depends_on: [T0-RELEASE-REPORT-OWNER, T0-DEPLOY-ACTIVE-GOAL]
budget: 150
tdd: true
forbid:
  - a provider command in a test
  - a change of the record formats or a rewrite of stored records
non_goals:
  - The saves of `aidlc report`, `aidlc next`, `aidlc release report` and `aidlc release candidate`, the id of a new attempt, and the order of directive and refusal. T0-RELEASE-REPORT-SAVE has them.
  - The id check of the other report kinds, `goal extend`, `review rule`, `card continue`, `card adopt-merge` and `goal takeover` (the rest of issue 1778).
---

# T0-RELEASE-REPORT-SECTION

## Deliverable
`aidlc release next` refuses a save when its comparison finds that the stored attempt changed after its read, for example by a report during a long deploy command. It waits, and the next call goes on from the stored attempt. A write without the attempt lock that lands between the comparison and the save can still be lost, and the guide says so.

## Decisions
The owner set three points for issue 1778 on 2027-01-01 (comment on the issue), after T0-DEPLOY-ACTIVE-GOAL. This card and T0-RELEASE-REPORT-SAVE deliver them together. R3 and acceptance 2 and 8 come from decisions D16 and D22.

- Split by decision D59 on 2027-01-02, before the first review: the whole draft had 219 lines, and about 230 with the guides. The numbers of the requirements and the acceptance items stay, so 1 and 4, R1 and R5 are in the other card.
- This part comes first. The runner can hold its copy for as long as a provider command runs. A report decides and saves inside the goal lock, in a much shorter time.
- `save` stays for `reportStep` and `setCandidate` only. T0-RELEASE-REPORT-SAVE removes it.
- Size: the draft had 120 lines. Decision D74 set the budget to 150 on 2027-01-02, after the fourth R3 block, under the owner's delegation.
- PR text: `Related to #1778`.
