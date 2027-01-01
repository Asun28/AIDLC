---
id: T0-R3-STARTUP-HOLD
title: "Keep explicit Codex startup failures out of the quota fallback path"
status: merged
branch: T0-R3-STARTUP-HOLD
worktree: D:\wt\AIDLC\T0-R3-STARTUP-HOLD
allow_paths:
  - src/loop/card-formal-review.ts
  - src/review/pre-review.ts
  - tests/scenarios/r3-fallback.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-R3-STARTUP-HOLD.md
  - specs/tasks/T0-R3-STARTUP-HOLD.md
sweep: "On a9d7ecd8 the quota text match of a failed process is in src/review/pre-review.ts, and the formal dispatch that reads it is in src/loop/card-formal-review.ts. The guide states it in the paragraph on quota holds."
dod_command: npm run typecheck && node --test tests/scenarios/r3-fallback.test.ts tests/scenarios/base-sync-review.test.ts tests/core/parse-guard.test.ts tests/surface/pre-review.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For formal codex exec, nonzero exit without verdict and a leading unknown field, unexpected argument or sandbox setup failed diagnostic on either stream shall yield no-verdict and tool_error despite quota words.
  - R2. The diagnostic match shall accept optional whitespace, Error prefix and case variation while excluding quoted discussion later in ordinary provider output.
  - R3. The failed attempt shall retain its diagnostic and consume the existing no-verdict allowance without a quota deadline, pool hold, fallback dispatch or pass.
  - R4. An unambiguous 429 or quota-exceeded reply shall retain the existing retry delay and primary fallback selection.
  - R5. Timeouts, valid verdicts, held base-sync and dual holds shall preserve their existing outcomes.
  - R6. The changelog fragment shall state the deliverable in one line.
  - R7. `docs/OPERATIONS.md` (quota holds) shall name the three startup diagnostics that are no quota hold.
acceptance:
  - 1. tests/scenarios/r3-fallback.test.ts :: Codex startup diagnostics on either stream do not hold a pool or switch reviewer [R1] [R2] [R3] [dod arm 2]
  - 2. tests/scenarios/r3-fallback.test.ts :: authentic quota fixtures still dispatch backup with the recorded delay [R4] [dod arm 2]
  - 3. tests/scenarios/r3-fallback.test.ts :: timeouts and successful verdicts retain precedence [R5] [dod arm 2]
  - 4. Existing base-sync acceptance 3 and dual-hold WAIT scenarios pass. [R5] [dod arm 2]
  - 5. Reviewer-verified against the diff, the fragment has one entry. [R6]
  - 6. Typecheck and check:tree pass. [R1] [dod arm 1]
  - 7. Reviewer-verified against the diff: the sentence of R7. [R7]
depends_on: []
budget: 110
tdd: true
diagnosis:
  root_cause: "The shared text detector sees quota words inside local diagnostics before their source is distinguished."
  same_class: "Primary and base-sync share formal dispatch. Agreement handles nonzero exit separately."
forbid:
  - "Network, credentials and paid calls"
  - "Changes to R2, shared quota matching, provider commands or retry limits"
non_goals:
  - "Arbitrary diagnostic parsing, translated messages and authenticated provider status. Unrecognised output keeps current classification."
  - "Other ways to start Codex: a prompt or an unknown option before `exec`, or another program that starts it, such as `npx` or `node`. They keep the current classification and belong to issue 1796. R1 covers the program `codex` with the subcommand `exec`, first or after the top-level options of codex-cli 0.179.0."
---

# T0-R3-STARTUP-HOLD

## Deliverable

A local formal Codex startup error stays on the existing no-verdict path. Test each synthetic diagnostic with a quota word and an ordinary field name.

## Decisions
Decision D14 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Option A of issue 1684.

- R7 and docs/OPERATIONS.md come from decision D1 of 2027-01-01: the guide says today that a failed process with a quota message in either stream is a quota hold.
- The second non-goal comes from decision D26 of 2027-01-01, under the same delegation. It names the command forms that R1 covers; the other forms go to issue 1796.
