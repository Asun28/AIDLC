---
id: T0-CONTEXT-LOCKED-REMEDY
title: "The `[CARD-CONTEXT-SIZE]` finding and `docs/OPERATIONS.md` keep every binding term in the contract fields, move only examples and supporting evidence to the card body, and say to split a card still over the limit (issue 1371)"
status: merged
branch: T0-CONTEXT-LOCKED-REMEDY
worktree: D:\wt\AIDLC\T0-CONTEXT-LOCKED-REMEDY
allow_paths:
  - src/artifacts/card.ts
  - tests/surface/card-plan-ref.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CONTEXT-LOCKED-REMEDY.md
  - specs/tasks/T0-CONTEXT-LOCKED-REMEDY.md
dod_command: npm run typecheck && node --test tests/surface/card-plan-ref.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `[CARD-CONTEXT-SIZE]` message shall say: shorten `acceptance` and `non_goals`; keep required behaviours, proof ids, edge cases and exclusions in contract fields; move only examples and supporting evidence to the body; split a card still over the limit.
  - R2. `validateRegistry` shall keep the `[CARD-CONTEXT-SIZE]` limit, the reported size, the block and warning severities and the archive exemption that it applies on c9ff5667.
  - R3. The Context size remedy in `docs/OPERATIONS.md` shall state (a) shorten `acceptance` and `non_goals`; (b) keep required behaviours, proof ids, edge cases and exclusions in contract fields; (c) digests and the Card contract section exclude the body; (d) move only examples and supporting evidence; (e) split a card still over the limit.
  - R4. `changelog.d/T0-CONTEXT-LOCKED-REMEDY.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/card-plan-ref.test.ts` test `T0-CARD-CONTEXT-MINIMUM acceptance 1` passes with the new message in its `over` helper. RED on the base at its first deep-equal, `the issue card`. [R1] [dod arm 2]
  - 2. Every other line of `card-plan-ref.test.ts` is unchanged and passes. This covers the 8609-byte case, the at-limit and one-byte-over cases, both warning cases, the archived case and `T0-CARD-CONTEXT-MINIMUM acceptance 2`. [R2] [dod arm 2]
  - 3. Replaced code, reviewer-verified against the diff: the remedy `move case detail from acceptance and non_goals into a Test cases section of the card body` is removed from `src/artifacts/card.ts` and from the `over` helper. The message up to the limit, the sentinel, the severity rule, `CONTEXT_PACK_BUDGET`, `mandatoryContextPack`, `CONTRACT_FIELDS`, the digests and the review prompts are unchanged. [R1] [R2]
  - 4. Reviewer-verified against the diff: in the Context size paragraph of `docs/OPERATIONS.md`, the sentence `Remedy: move case detail ...` is replaced by text that meets R3. No other line changes. [R3]
  - 5. Reviewer-verified against the diff, the fragment meets R4, and `tests/surface/changelog-fragments.test.ts` passes. [R4] [dod arm 2]
  - 6. Attempt evidence: each mutant, applied alone to `src/artifacts/card.ts`, fails acceptance 1. M1 restores the remedy of the base. M2 drops the shorten clause. M3 drops the contract-fields clause. M4 drops `only`. M5 drops the split clause. [R1]
  - 7. The typecheck is clean, `check:tree` included. [R1] [R2] [R3] [R4] [dod arm 1]
depends_on: [T0-PROJECT-TASK-ANCHOR]
budget: 8
tdd: true
diagnosis:
  root_cause: "The `[CARD-CONTEXT-SIZE]` remedy (`src/artifacts/card.ts:339`) and `docs/OPERATIONS.md:128` send case detail from `acceptance` and `non_goals` to the card body. The contract digests (`CONTRACT_FIELDS`, `src/core/types.ts:944`) and the Card contract section of the review prompts (`src/review/pre-review.ts:456-462`) do not read the body. So a binding case moved there can disappear with no contract change."
  same_class: "No other text in `src/`, `templates/`, `.claude/`, `README.md`, `CLAUDE.md` or `REVIEW.md` gives this remedy (grep `Test cases section`, `case detail`, `CARD-CONTEXT-SIZE`). `docs/LESSONS.md:309` gives the same advice; this card leaves it unchanged."
sweep: "66 test files that name `docs/OPERATIONS.md` under tests/surface or tests/core, or `validateRegistry`, `cards validate`, `doctor` or `CARD-CONTEXT`, plus `changelog-fragments.test.ts`: 1791 pass, 16 skipped, 0 fail with the change (sweep-run.txt). `aidlc cards impact` lists 17 other todo cards on `docs/OPERATIONS.md` (impact.txt); none changes or quotes the Context size paragraph."
forbid: [network, credentials]
non_goals:
  - "the size check: its limit, size, severities, archive exemption and `mandatoryContextPack` are unchanged (R2)"
  - "the card schema, the contract digests and the review prompts: unchanged; the card body stays outside both"
  - "a check that binding terms stay in the contract fields: none; the finding gives guidance only"
  - "historical cards whose binding cases sit in a body section: not edited"
  - "`docs/LESSONS.md:309`, which gives the old advice: not edited by this card"
hygiene: "Prototype on c9ff5667 plus the T0-CARD-SINGLE-DOD and T0-PROJECT-TASK-ANCHOR prototypes: 7 changed lines outside the card file by `git diff --numstat` (card.ts 2, card-plan-ref.test.ts 2, OPERATIONS.md 2, fragment 1). Budget 8 is 114% of 7."
doc_sync: "docs/OPERATIONS.md, as acceptance 4 states: the Context size paragraph, line 128 on c9ff5667 and line 130 after T0-PROJECT-TASK-ANCHOR. docs/ARCHITECTURE.md, README.md, CLAUDE.md, the card templates and the skill files give no context-size remedy."
---

# T0-CONTEXT-LOCKED-REMEDY

Issue: 1371

## Deliverable
The `[CARD-CONTEXT-SIZE]` finding and the Context size paragraph of `docs/OPERATIONS.md` keep every binding term in the contract fields. They move only examples and supporting evidence to the card body, and say to split a card still over the limit.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A18.txt`, section `#1371`, READY, order 5. This card edits `src/artifacts/card.ts` after T0-CARD-SINGLE-DOD. It edits `docs/OPERATIONS.md` after T0-PROJECT-TASK-ANCHOR, which depends on T0-CARD-SINGLE-DOD. Other cards also change `docs/OPERATIONS.md`, so the lane syncs the base before it ships.

## Design
The message keeps its text up to the limit and replaces the remedy after it. The contract digests read `CONTRACT_FIELDS`. The Card contract section of the R2 and R3 prompts prints front-matter fields. Neither reads the card body. The new guide sentences add no hit of the issue 1342 inventory search (inventory-hits.txt).

## RED
On the base with the test line changed, one test fails at its assertion (red.txt). The verbatim `not ok` line and first error line:

```
not ok 5 - T0-CARD-CONTEXT-MINIMUM acceptance 1: a card whose smallest context pack is over 8192 bytes blocks, or warns once merged or superseded
    the issue card
```

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 7 lines outside this file. A18 forecasts 50 to 65 lines for the whole PR. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Draft evidence
`_local/orch-2026-12-19/issue-1371/`, on c9ff5667 plus the T0-CARD-SINGLE-DOD and T0-PROJECT-TASK-ANCHOR prototypes.
