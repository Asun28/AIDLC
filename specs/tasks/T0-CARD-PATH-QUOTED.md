---
id: T0-CARD-PATH-QUOTED
title: "`aidlc cards validate` reports a quoted path or resource of a card"
status: merged
branch: T0-CARD-PATH-QUOTED
worktree: D:\wt\AIDLC\T0-CARD-PATH-QUOTED
allow_paths:
  - src/artifacts/card.ts
  - tests/surface/card.test.ts
  - changelog.d/T0-CARD-PATH-QUOTED.md
  - specs/tasks/T0-CARD-PATH-QUOTED.md
dod_command: npm run typecheck && node --test tests/surface/card.test.ts tests/surface/card-render-lists.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF an item of the block list `allow_paths` or `resources` is one quoted string, THEN `aidlc cards validate` shall report `[CARD-LIST-QUOTED]` with the field and the item.
  - R2. The finding shall block a card that is neither `merged` nor superseded, and warn on each other card.
  - R3. A plain item, an item with a quote only inside it and an inline list shall give no such finding.
  - R4. The card readers shall return each list as they do on main.
acceptance:
  - 1. tests/surface/card.test.ts :: an item in double and in single quotes, also with a comment after it, in each of the two fields [R1] [dod arm 2]
  - 2. tests/surface/card.test.ts :: todo blocks, merged and superseded warn [R2] [dod arm 2]
  - 3. tests/surface/card.test.ts :: plain items, a quote inside an item and an inline list give no finding [R3] [dod arm 2]
  - 4. tests/surface/card-render-lists.test.ts passes without a change [R4] [dod arm 2]
  - 5. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff - the fragment states the change in one line. [R1] [dod arm 2]
depends_on: []
budget: 40
tdd: true
diagnosis:
  root_cause: "`blockList` keeps the quotes of an item. A quoted path then equals no changed file and overlaps no other card, and no check says so."
  same_class: "A quoted item of `depends_on` or `parallelizable_with` already fails the card schema. A quoted `dod_command` has its own finding."
non_goals:
  - Removal of the quotes by the card readers, which would change what `renderCard` and the contract digests read.
  - Quoted items of `requirements`, `acceptance`, `forbid` and `non_goals`, which are text.
---

# T0-CARD-PATH-QUOTED

## Deliverable
A card with quoted paths is refused before its run. On 2027-01-01 such a card was claimed and started: `aidlc review r3` would have refused each of its files as out of scope, and `aidlc orch claim` saw no overlap with it.

## Decisions
Decision D24 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Found in the run of T0-R3-STARTUP-HOLD. There is no issue. The card texts in the open issues 1683, 1685 and 1686 hold quoted paths too.

- The pattern for one quoted string exists for `dod_command`. Use it for both checks.
- docs/OPERATIONS.md needs no change: each of its sentences on card front matter stays true, and most findings of this command stand only in its output. If the review asks for a line there, stop and report, because another card holds that file.
