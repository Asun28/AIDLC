---
id: T0-ORCH-UNATTENDED
title: "Report the open goals that no session works on (issue 1762)"
status: merged
branch: T0-ORCH-UNATTENDED
worktree: D:\wt\AIDLC\T0-ORCH-UNATTENDED
allow_paths:
  - src/core/orch.ts
  - src/core/types.ts
  - src/cli/main.ts
  - tests/core/orch-unattended.test.ts
  - tests/core/orch-contract.test.ts
  - tests/surface/orch-cli.test.ts
  - tests/surface/templates.test.ts
  - .claude/skills/orch/SKILL.md
  - templates/claude/skills/orch/SKILL.md
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-ORCH-UNATTENDED.md
  - specs/tasks/T0-ORCH-UNATTENDED.md
sweep: "On b46cda8b the directive is built in one place, the `orch` action of src/cli/main.ts, and parsed by `OrchDirective` in src/core/types.ts. The brief keys are pinned in tests/surface/orch-cli.test.ts, and the text of the skill in tests/surface/templates.test.ts."
dod_command: npm run typecheck && node --test tests/core/orch-unattended.test.ts tests/core/orch-contract.test.ts tests/core/orch.test.ts tests/core/orch-groups.test.ts tests/core/orch-select.test.ts tests/surface/orch-cli.test.ts tests/surface/templates.test.ts tests/surface/lane-fresh-agent.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `aidlc orch` shall print a list `unattended` with the open goals that rows U1 to U16 of the table list, in the order of the goals.
  - R2. Each entry shall hold `goal`, `cards`, `claim` with the item and generation of the last live claim that binds the goal or null, `updatedAt`, `unreadable` and `show`, which is the command `aidlc goal status` with the goal id.
  - R3. IF the goal lease, or a lease or a run record of a card, cannot be read, THEN `unreadable` shall name the kind of record and the card, null for the goal lease. Such a record counts neither as a live lease nor as an update or a renewal.
  - R4. `aidlc orch --brief` shall print `unattendedCount`, the number of entries, in place of the list.
  - R5. `kind`, `cpuBusy`, `lanes`, `items`, `holds` and `reasons` shall be those of main for the same records, with no file written by the command.
  - R6. Step 9 of the `orch` skill shall tell the session, in both copies, to look at `unattended` before it waits, to report each goal to the owner and to act on none without the owner, as rows S1 to S4 of the table state.
  - R7. `docs/OPERATIONS.md` (Orchestrator) shall describe (a) the two conditions, (b) the entry, (c) the count in the brief view, (d) that the list changes no lane count, claim, lease or goal and gives no right to act on a goal, and (e) that a takeover of the goal leaves its claim with the old session, and the command that ends the claim. `docs/ARCHITECTURE.md` shall name `unattendedCount` in its sentence on the brief view.
acceptance:
  - 1. tests/core/orch-unattended.test.ts :: rows U1 to U16, each with its complete entry or no entry [R1] [R2] [R3] [dod arm 2]
  - 2. tests/surface/orch-cli.test.ts :: an old open goal is in the full output and counted in the brief one, no file changes, and the other fields equal those without the goal's age [R4] [R5] [dod arm 2]
  - 3. tests/surface/templates.test.ts :: the two copies of the orch skill are equal, and step 9 holds the sentences of rows S1 to S4 once, in order, and no other rule on `unattended` [R6] [dod arm 2]
  - 4. Reviewer-verified against the diff - step 9, the five statements of R7 and the sentence of `docs/ARCHITECTURE.md`. [R6] [R7]
  - 5. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff - the fragment states the change in one line. [R1] [dod arm 2]
depends_on: ["T0-ORCH-AGREE-OWN-GOAL", "T0-ORCH-REPLACED-CLAIM"]
budget: 120
tdd: true
forbid:
  - a write, a release, a takeover or a cancel by the report
  - a test of process ids
non_goals:
  - A dead lane in a session that is still open, which is issue 1763.
  - A configuration field for the 60 minutes.
---

# T0-ORCH-UNATTENDED

## Deliverable
A new orchestrator session sees which open goals hold a lane although no session works on them.

## Rows
The last update is the newest `updatedAt` of the goal record and of its readable run records, or the newest `heartbeatAt` of the goal lease and the card leases when that is later. Ages are in minutes. A lease was last renewed 90 minutes ago unless its row names another time.

| Row | Leases of the cards | Last update | Other | Listed |
|---|---|---|---|---|
| U1 | expired | 61 | live claim | yes, with the claim |
| U2 | expired | 59 | | no |
| U3 | expired | 60 | | no |
| U4 | one live, one expired | 14400 | | no |
| U5 | released, renewed 60.5 minutes ago | 60.5 | no claim | yes, `claim` null and the time of the renewal |
| U6 | none | 61 | goal without a card | yes, `cards` empty |
| U7 | expired | goal 61, run 59 | | no |
| U8 | unreadable | 61 | | yes, the lease is named |
| U9 | expired | goal 61, run unreadable | | yes, the run is named |
| U10 | one live, one unreadable | 61 | | no |
| U11 | expired | 61 | goal is terminal | no |
| U12 | expired | 61 | the card was claimed again and both claims bind the goal | yes, with the later claim |
| U13 | expired | 61 | the goal lease is live | no |
| U14 | none | 61 | the goal lease is unreadable | yes, the lease is named |
| U15 | one expired, one expired and renewed 59 minutes ago | 59 | | no |
| U16 | expired | 59 | the goal lease has expired and was renewed 59 minutes ago, as after a takeover | no |

Step 9 of the skill:

| Row | Goal on the list | The session |
|---|---|---|
| S1 | a lane that this session still runs | skips it |
| S2 | any other | reports the entry to the owner once and asks |
| S3 | any other | starts no lane and takes over, extends, cancels, continues or releases nothing, except on the owner's instruction or under a delegation of the owner |
| S4 | an item that another session claimed | step 5 starts no later member card, and the owner is asked |

## Decisions
Decision D20 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option as in issue 1762. Checked again by decision D24 on b46cda8b, changed by decision D33 on 418685db.

- Take the live claims from `liveClaims`. Since T0-ORCH-REPLACED-CLAIM it leaves out a claim whose running cards a later claim names (row U12). If that later claim has ended, `claim` is null.
- `readWatch` and `statusRows` (`aidlc status`) already read these records without a write and report an unreadable one. Use them, or say in the pull request why not.
- `aidlc orch` loads src/core/orch.ts inside its action, because the start of the CLI has a module limit. Add no import at the top.
- A draft has 115 lines. Above 120 lines, R6 with its test row moves to a card of its own (6 lines), and the lane asks for no larger budget.
- Changed before the start: rows U13 to U16. `aidlc goal takeover` renews the goal lease and writes no goal record, so without them a goal that a session has just taken over is on the list, at once or after 10 minutes. U15 keeps a lane off the list whose lease ended during one long command. An entry comes at most 60 minutes later than by the two conditions of the issue.
- Changed before the start: R6, which allowed a takeover of each goal on the list. A goal without a claim, or with a card that the claim does not name, can be the work of the owner in another window. `aidlc orch hold` on one card of a group leaves the claim of the group live. A goal past its deadline, or with a card stopped for review, stops at the next `aidlc next`; then `aidlc orch` offers the card again, and a second goal starts with a new deadline and new review allowances, without the owner's extension or ruling.
- `docs/ARCHITECTURE.md` was added before the start: its sentence on `--brief` names `holdCount` as the only change of the directive.
- PR text: `Closes #1762`.
- Changed by decision D45 of 2027-01-01, under the owner's delegation of 2027-01-01T19:25Z, after four R3 blocks: step 9 takes over no goal. It replaces the R6 rule of D33. A takeover leaves the claim with the old session, and a session that is only quiet for 60 minutes could lose its goal.
