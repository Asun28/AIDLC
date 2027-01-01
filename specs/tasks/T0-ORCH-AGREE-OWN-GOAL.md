---
id: T0-ORCH-AGREE-OWN-GOAL
title: "`aidlc orch agree` does not list a member of the item as a running card"
status: merged
branch: T0-ORCH-AGREE-OWN-GOAL
worktree: D:\wt\AIDLC\T0-ORCH-AGREE-OWN-GOAL
allow_paths:
  - src/cli/main.ts
  - tests/surface/orch-cli.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-ORCH-AGREE-OWN-GOAL.md
  - specs/tasks/T0-ORCH-AGREE-OWN-GOAL.md
dod_command: npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The prompt of `aidlc orch agree` shall list no member card of the item as a running card, also when an open goal that no claim binds lists it.
  - R2. An open goal that lists at least one card, each of them a member of the item, shall not count in `otherLanes` of `--metrics`. An open goal that lists no card shall count as on main.
  - R3. Each other card of such a goal shall stay a running card.
  - R4. `docs/OPERATIONS.md` (Agreement, Agreement metrics) shall state R1 and R2, and the order for a continued card - claim and agree while its goal is stopped, then re-admit the goal, then bind.
  - R5. `docs/OPERATIONS.md` (Claims) shall state that a bound claim also stops counting as live when later claims name each of its running members, also when a bound goal cannot be found.
acceptance:
  - 1. tests/surface/orch-cli.test.ts :: an open goal with only the member gives the prompt without a running lane and `otherLanes` 0, and an empty open goal beside it gives 1 [R1] [R2] [dod arm 2]
  - 2. tests/surface/orch-cli.test.ts :: an open goal with the member and another card lists the other card alone [R3] [dod arm 2]
  - 3. Reviewer-verified against the diff - the two paragraphs state R1 and R2 and the order of R4. [R4]
  - 4. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff - the fragment states the change in one line. [R1] [dod arm 2]
  - 6. Reviewer-verified against the diff - the paragraph on claims states R5, and no other sentence of it contradicts `liveClaims` of src/core/orch.ts. [R5]
depends_on: []
budget: 50
tdd: true
diagnosis:
  root_cause: "The `agree` action in src/cli/main.ts puts the cards of every open goal without a live claim into `running` and does not compare them with the members of the claim."
non_goals:
  - The count of lanes in `aidlc orch`, and `orch claim`.
---

# T0-ORCH-AGREE-OWN-GOAL

## Deliverable
An agreement for a card whose goal was already re-admitted is asked about the other lanes only. On 2027-01-01 the prompt showed the same card as member and as running card, and the answer was `disagree` for that reason alone.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Found in the run of T0-GUARD-GIT-KNOWN (decision D6). There is no issue.

- Decision D24 of 2027-01-01 corrected R2 and R5. T0-ORCH-REPLACED-CLAIM changed when a claim counts as live, also for a claim whose goal is open, and left the guide as it was.
