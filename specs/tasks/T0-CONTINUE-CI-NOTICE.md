---
id: T0-CONTINUE-CI-NOTICE
title: "`aidlc card continue` after a CI stop says when the repaired candidate needs a second authorisation for its review (issue 1678)"
status: merged
branch: T0-CONTINUE-CI-NOTICE
worktree: D:\wt\AIDLC\T0-CONTINUE-CI-NOTICE
allow_paths:
  - src/cli/main.ts
  - src/loop/card-runner.ts
  - tests/scenarios/card-continue-ci.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CONTINUE-CI-NOTICE.md
  - specs/tasks/T0-CONTINUE-CI-NOTICE.md
sweep: "On b46cda8b the `continue` action of src/cli/main.ts builds `next` in one place (L977), and `formalAllowance` of src/loop/card-review-common.ts (L564) is the one rule of the decisions left. Name only the src files that the change needs."
dod_command: npm run typecheck && node --test tests/scenarios/card-continue-ci.test.ts tests/scenarios/card-continue-command.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc card continue` lifts a `ci` stop under a command reviewer and no R3 decision is left for a new candidate, its `next` shall also name the second `aidlc card continue` with `--decisions` that the review of the repaired candidate needs.
  - R2. WHEN a decision is left for a new candidate, the stop is a `review` or `auth` stop, or the formal reviewer is not a command, the output shall be the one of main.
  - R3. The command shall admit no decision and write no record that it does not write on main.
  - R4. `docs/OPERATIONS.md` (Continuations) shall describe the case of R1.
  - R5. WHERE `formalReview.baseSync` is configured, the notice of R1 shall except a candidate that gets the base-sync decision.
acceptance:
  - 1. tests/scenarios/card-continue-ci.test.ts :: pass, block, pass, then a CI stop - the notice is in the JSON output and in the text, and the review of the repaired candidate is still refused. After one decision there is no notice [R1] [R2] [R3] [dod arm 2]
  - 2. tests/scenarios/card-continue-ci.test.ts :: each row has the notice exactly when the gate then stops the new candidate for review. A merge-blocking block below decision 4 as the last decision, an auth stop and a reviewer inside the ship script give none [R1] [R2] [R5] [dod arm 2]
  - 3. Reviewer-verified against the diff - the paragraph on Continuations describes the case. [R4]
  - 4. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff - the fragment states the change in one line. [R1] [dod arm 2]
depends_on: []
budget: 100
tdd: true
forbid:
  - a new allowance, or a change of `formalAllowance`
non_goals:
  - Options A and B of the issue.
---

# T0-CONTINUE-CI-NOTICE

## Deliverable
The person who continues a card after a CI stop learns at once that the review of the repair needs one more authorisation. Today the loop stops for it only after the repair is finished.

## Decisions
Option C of issue 1678, chosen by decision D1 of 2027-01-01. Text by decision D14, under the owner's delegation of 2027-01-01T08:57Z. Checked again by decision D24 on b46cda8b.

- The count comes from `formalAllowance` as it would read for a candidate with no decision of its own. No second rule is written.
- No notice without a reviewer command: `aidlc card continue` refuses a review stop there, so the notice would name a refused command.
- With `formalReview.baseSync` configured, the notice excepts a candidate that gets the base-sync decision. Such a candidate is reviewed with no second authorisation.
- After an advisory block as the second decision, and after a block as decision 4, no decision is left, so R1 applies.
- R1, R2, R5, acceptance 1 and 2, `allow_paths` and `budget` changed before the start by decision D30 of 2027-01-01, under the same delegation.
- PR text: `Closes #1678`.
