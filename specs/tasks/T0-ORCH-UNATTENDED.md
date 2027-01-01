---
id: T0-ORCH-UNATTENDED
title: "Report the open goals that no session works on (issue 1762)"
status: todo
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
  - changelog.d/T0-ORCH-UNATTENDED.md
  - specs/tasks/T0-ORCH-UNATTENDED.md
sweep: "On b46cda8b the directive is built in one place, the `orch` action of src/cli/main.ts, and parsed by `OrchDirective` in src/core/types.ts. The brief keys are pinned in tests/surface/orch-cli.test.ts, and the text of the skill in tests/surface/templates.test.ts."
dod_command: npm run typecheck && node --test tests/core/orch-unattended.test.ts tests/core/orch-contract.test.ts tests/core/orch.test.ts tests/core/orch-groups.test.ts tests/core/orch-select.test.ts tests/surface/orch-cli.test.ts tests/surface/templates.test.ts tests/surface/lane-fresh-agent.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `aidlc orch` shall print a list `unattended` with the open goals that rows U1 to U12 of the table list, in the order of the goals.
  - R2. Each entry shall hold `goal`, `cards`, `claim` with the item and generation of the last live claim that binds the goal or null, `updatedAt`, `unreadable` and `show`, which is the command `aidlc goal status` with the goal id.
  - R3. IF a lease or a run record of the goal cannot be read, THEN `unreadable` shall name the card and the kind of record, which counts neither as a live lease nor as an update.
  - R4. `aidlc orch --brief` shall print `unattendedCount`, the number of entries, in place of the list.
  - R5. `kind`, `cpuBusy`, `lanes`, `items`, `holds` and `reasons` shall be those of main for the same records, with no file written by the command.
  - R6. Step 9 of the `orch` skill shall tell the session to look at `unattended` before it waits, and then to take the goal over or to ask the owner whether to cancel it, in both copies.
  - R7. `docs/OPERATIONS.md` (Orchestrator) shall describe (a) the two conditions, (b) the entry, (c) the count in the brief view and (d) that the list changes no lane count, claim, lease or goal.
acceptance:
  - 1. tests/core/orch-unattended.test.ts :: rows U1 to U12, each with its complete entry or no entry [R1] [R2] [R3] [dod arm 2]
  - 2. tests/surface/orch-cli.test.ts :: an old open goal is in the full output and counted in the brief one, no file changes, and the other fields equal those without the goal's age [R4] [R5] [dod arm 2]
  - 3. tests/surface/templates.test.ts :: the two copies of the orch skill are equal [R6] [dod arm 2]
  - 4. Reviewer-verified against the diff - step 9 and the four statements of R7. [R6] [R7]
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
The last update is the newest `updatedAt` of the goal record and of its readable run records. Ages are in minutes.

| Row | Leases of the cards | Last update | Other | Listed |
|---|---|---|---|---|
| U1 | expired | 61 | live claim | yes, with the claim |
| U2 | expired | 59 | | no |
| U3 | expired | 60 | | no |
| U4 | one live, one expired | 14400 | | no |
| U5 | released | 61 | no claim | yes, `claim` null |
| U6 | none | 61 | goal without a card | yes, `cards` empty |
| U7 | expired | goal 61, run 59 | | no |
| U8 | unreadable | 61 | | yes, the lease is named |
| U9 | expired | goal 61, run unreadable | | yes, the run is named |
| U10 | one live, one unreadable | 61 | | no |
| U11 | expired | 61 | goal is terminal | no |
| U12 | expired | 61 | the card was claimed again and both claims bind the goal | yes, with the later claim |

## Decisions
Decision D20 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option as in issue 1762. Checked again by decision D24 on b46cda8b.

- Take the live claims from `liveClaims`. Since T0-ORCH-REPLACED-CLAIM it leaves out a claim whose running cards a later claim names (row U12). If that later claim has ended, `claim` is null.
- `readWatch` and `statusRows` (`aidlc status`) already read these records without a write and report an unreadable one. Use them, or say in the pull request why not.
- `aidlc orch` loads src/core/orch.ts inside its action, because the start of the CLI has a module limit. Add no import at the top.
- The size is an estimate without a draft: about 45 lines of source, 55 of tests and 10 of text. Above 120 lines the lane stops and asks.
- PR text: `Closes #1762`.
