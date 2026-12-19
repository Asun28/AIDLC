---
id: T0-REVIEW-BLOCK-BEFORE-SKIP
title: "A review block with `routed_skip` keeps the block rules, so a required block stops the ship (issue 1224)"
status: todo
branch: T0-REVIEW-BLOCK-BEFORE-SKIP
worktree: D:\wt\AIDLC\T0-REVIEW-BLOCK-BEFORE-SKIP
allow_paths:
  - src/core/review-policy.ts
  - tests/core/review-policy.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-REVIEW-BLOCK-BEFORE-SKIP.md
  - specs/tasks/T0-REVIEW-BLOCK-BEFORE-SKIP.md
dod_command: npm run typecheck && node --test tests/core/review-policy.test.ts tests/scenarios/t0-flow.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a current, successful verdict is `block` and carries `routed_skip`, THEN `classifyVerdict` shall classify it by the block rules and keep its reasons.
  - R2. WHEN a current, successful `pass` carries `routed_skip`, `classifyVerdict` shall give `routed-skip`, which `recordReviewOutcome` stores as `pass` with no substantive decision.
  - R3. `classifyVerdict` shall classify a stale verdict and an unsuccessful run before it reads `routed_skip`.
  - R4. docs/OPERATIONS.md and docs/ARCHITECTURE.md shall each state (a) that only a `pass` with `routed_skip` is `routed-skip`; (b) that a `block` with it takes the block rules and keeps its reasons; (c) that stale and unsuccessful verdicts come first; (d) this card.
  - R5. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `tests/core/review-policy.test.ts` test `T0-REVIEW-BLOCK-BEFORE-SKIP`, `gateRequired` true, empty ledger: `specBlock` with `routed_skip` gives `['block-defect', true, 'block', 'review-fix']`, its own reasons, one substantive decision and one substantive block. RED on 05209c6d. [R1] [dod arm 2]
  - 2. Same test: `pass` with `routed_skip` gives `routed-skip`, stored `pass`, `proceed-merge` and no substantive decision. At tier S without the gate, `standardsBlock` with it is `block-advisory`. [R1] [R2] [dod arm 2]
  - 3. Same test: with `routed_skip`, a block and a pass bound to another sha are stale, and with `run_status` `tool_error` are `no-verdict`. [R3] [dod arm 2]
  - 4. The typecheck, `check:tree` included, and every other DoD test pass. [dod arm 1] [dod arm 2]
  - 5. Attempt evidence: each mutant fails item 1, 2 or 3: the `pass` check removed; the skip check moved above the stale or the run-status check; a block with `routed_skip` forced to `block-defect`, or given the skip reason; `routed-skip` counted as substantive. [R1] [R2] [R3]
  - 6. Reviewer-verified against the diff: R4 and R5. [R4] [R5]
budget: 30
tdd: true
diagnosis:
  root_cause: "On 05209c6d review-policy.ts:102 returns `routed-skip` for every current, successful verdict with `routed_skip`, before the block rules at :104-105 read `verdict`."
  same_class: "No other reader of `routed_skip` in `src/` (see sweep)."
sweep: "On 05209c6d, `grep -rn routed_skip src/`: review-policy.ts:80-88 (parse) and :102 (classify), types.ts:270 (schema). The callers of `classifyVerdict` (card-formal-review.ts:395, card-review-common.ts:510, card-ship-result.ts:80 and :102) act on `outcome` and `mergeBlocking`."
forbid: [network]
non_goals:
  - "replay in `recordReviewOutcome` (issue 1230) and the routed-skip ship scenario (issue 1235)"
  - "invocations stored before this card, `parseVerdict` and the `routed_skip` schema"
  - "allowances, quota holds, and the stale and unsuccessful-run checks"
hygiene: "Issue 1224 (test audit of 85278e07). `src/core/review-policy.ts` is outside the verify-card-run-writes coverage."
doc_sync: "docs/OPERATIONS.md and docs/ARCHITECTURE.md, at the hunks of Shared hunks."
---

# T0-REVIEW-BLOCK-BEFORE-SKIP

Issue: 1224

## Deliverable
A review block that carries `routed_skip` stays a block under the existing block rules; only a pass is a routed skip.

## Shared hunks
Issues 1230 (T0-REVIEW-REPLAY-CONFLICT) and 1235 (T0-ROUTED-SKIP-SHIP-TEST) follow in that order. Hunks on 05209c6d:
- src/core/review-policy.ts line 102 in `classifyVerdict`. `recordReviewOutcome` (lines 147-195) stays unchanged for issue 1230.
- tests/core/review-policy.test.ts: one test after line 185, the end of `describe('classifyVerdict (Q6)')`.
- docs/OPERATIONS.md: one paragraph after line 742.
- docs/ARCHITECTURE.md line 12: a parenthesis after `classifies them`.
- tests/scenarios/t0-flow.test.ts runs in the DoD only; issue 1235 changes it.

Open card T1-R3-PANEL-FOLD adds a function to review-policy.ts and changes none of these lines.

## Size estimate
The prototype changes 24 lines. The card PR, run records included, stays within the issue's cap of 99 changed lines: `budget: 30` leaves 69 lines for run records. IF the card PR exceeds that cap THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/review-policy.test.ts tests/scenarios/t0-flow.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; on 05209c6d the new test fails at item 1.

## PR summary
### What
A review block that carries `routed_skip` now stays a block under the existing block rules. Only a pass with `routed_skip` is a routed skip.
### Why / Intent
Issue 1224: `classifyVerdict` gave `routed-skip` to every current, successful verdict with `routed_skip`. A required block with that metadata then recorded a pass and let the ship go on.
### How / Behaviour
The routed-skip check in `classifyVerdict` now also needs `verdict` `pass`. The stale and unsuccessful-run checks still come first, and a missing or malformed verdict still fails closed.
### System impact
CLI/API/state compatibility: no command, option or record changes; stored invocations are read as before.
Performance and resource lifetime: Not applicable: one comparison more in a pure function.
Concurrency and locking: Not applicable: a pure function changes.
### Security
Permissions and trust boundaries: a reviewer's block can no longer be turned into a pass by skip metadata. Untrusted input: Not applicable: no new input.
Secrets and personal data: none. Dependency changes: none.
### Tests and review
One test in `tests/core/review-policy.test.ts` classifies and records a block and a pass with `routed_skip`.
Failure cases: a required spec block, a standards block at tier S, a stale sha and a `tool_error` run, each with `routed_skip`.
Evidence and verification limits: DoD exit 0 on Windows 11, Node 22.23.1. CI runs the full suite.
### Risk
Low: one condition in `classifyVerdict`.
Failure and detection: a wrong condition fails the new test or the Q6 tests.
Rollback and state recovery: revert the commit; stored ledgers are read as before.
### Ownership
Card T0-REVIEW-BLOCK-BEFORE-SKIP, goal g-20261219163059-b7cd4d, issue 1224.
### Docs
`docs/OPERATIONS.md`: one paragraph. `docs/ARCHITECTURE.md`: one parenthesis. Changelog fragment.

## Attempt evidence
RED on 2e540e5a (review-policy.ts and its test as on 05209c6d): the new test failed at item 1 with `routed-skip`, `pass`, `proceed-merge`. Mutants: `_local/lanes/T0-REVIEW-BLOCK-BEFORE-SKIP/mutants.txt`.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 3 | `T0-REVIEW-BLOCK-BEFORE-SKIP` test | pass |
| 4 | DoD: typecheck, review-policy, t0-flow and changelog-fragments tests | pass |
| 5 | M1 guard removed, M2 above stale, M3 above run status, M4 forced block-defect, M5 skip reason, M6 skip substantive: each fails the new test | 6 of 6 killed |
| 6 | OPERATIONS.md paragraph, ARCHITECTURE.md parenthesis, changelog fragment | for R3 |

Guard sweep: the new `verdict === 'pass'` guard removed (M1) fails item 1. `equivalent:` `!== 'block'` in its place, since `parseVerdict` admits only `pass` and `block`.
