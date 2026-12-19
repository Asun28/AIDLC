---
id: T0-REVIEW-REPLAY-CONFLICT
title: "A review replay that conflicts with its record, such as a pass over a recorded block, gets `stop-review` (issue 1230)"
status: todo
branch: T0-REVIEW-REPLAY-CONFLICT
worktree: D:\wt\AIDLC\T0-REVIEW-REPLAY-CONFLICT
allow_paths:
  - src/core/review-policy.ts
  - tests/core/review-policy.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-REVIEW-REPLAY-CONFLICT.md
  - specs/tasks/T0-REVIEW-REPLAY-CONFLICT.md
dod_command: npm run typecheck && node --test tests/core/review-policy.test.ts tests/scenarios/ship-replay-decision.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF `recordReviewOutcome` replays an invocation id whose record has no `stopReview` and differs from the replay in its stored outcome or its recorded `mergeBlocking`, THEN it shall return `stop-review` naming both outcomes and the input ledger unchanged.
  - R2. WHEN a replay matches its record, or the record holds `stopReview`, `recordReviewOutcome` shall return the input ledger unchanged and the decision it returned before this card.
  - R3. docs/OPERATIONS.md and docs/ARCHITECTURE.md shall each state (a) a recorded stop is returned on replay; (b) a matching replay gets the stored ledger's decision; (c) a conflicting outcome or recorded flag gets `stop-review` naming both and changes nothing; (d) when the ship path reaches it; (e) this card.
  - R4. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `tests/core/review-policy.test.ts` test `T0-REVIEW-REPLAY-CONFLICT`, three rows: a block replayed as a pass, a no-verdict replayed as a pass, a `mergeBlocking: true` block replayed as advisory. Each gives the exact `stop-review` detail; the returned and input ledgers equal a `structuredClone` taken before the replay. RED on 7e812526: `proceed-merge`. [R1] [dod arm 2]
  - 2. Same test, control: a second block recorded with its stop, replayed as a pass, returns `second substantive block`. [R2] [dod arm 2]
  - 3. The test `Q6: duplicate invocation identity is idempotent`: an identical block replay returns `review-fix` with 1 remaining; the returned and input ledgers equal the clone, with one invocation and one substantive block. [R2] [dod arm 2]
  - 4. `tests/scenarios/ship-replay-decision.test.ts` passes unchanged. `standingFor` answers its same-document replays before `recordReviewOutcome`, so it guards the ship path, not R1. The typecheck, `check:tree` included, is clean. [R2] [dod arm 1] [dod arm 2]
  - 5. Attempt evidence: each mutant of `hygiene`, applied alone, fails a named test of items 1 to 3. [R1] [R2]
  - 6. Reviewer-verified against the diff: R3 and R4. [R3] [R4]
budget: 50
tdd: true
diagnosis:
  root_cause: "On 7e812526 review-policy.ts:156-160 finds the recorded invocation but decides with the replay's `classified`, so a pass replayed over a recorded block returns `proceed-merge`."
  same_class: "The same branch returns `proceed-merge` for a pass over a recorded no-verdict or quota hold, and for an advisory block over a merge-blocking block. R1 refuses each."
sweep: "Callers on 7e812526: card-formal-review.ts:522 first drops every invocation with the id (`dropReservation`, :497), so it never replays. card-ship-result.ts:139 replays `ship:<operationId>` unless `standingFor` (:121, read at :138) finds the same document recorded as a pass or block. Another document, a missing verdict, or the same no-verdict or quota-hold document reaches the branch. The prototype passed the 96 test files that read review-policy.ts, `applyShipResult` or `DryRunShipPath`, fault-points excluded."
forbid: [network, "a new persisted field"]
non_goals:
  - "records without `mergeBlocking`: compared on the outcome alone"
  - "an external merge refusal: the `merged` and CI ship outcomes do not read the decision"
  - "`decideStanding`, the allowances, the stale and unsuccessful-run checks, a lifted stop's replay, and issue 1235"
hygiene: "`src/core/review-policy.ts` is outside the verify-card-run-writes coverage. Mutants: M1 no conflict check; M2 no outcome comparison; M3 no flag comparison; M4 an absent flag compared; M5 the conflict check before the recorded stop; M6 `classified.outcome` compared with the stored outcome. M1-M3 fail item 1, M5 item 2, M4 and M6 item 3."
doc_sync: "docs/OPERATIONS.md and docs/ARCHITECTURE.md, at the lines of Shared hunks."
---

# T0-REVIEW-REPLAY-CONFLICT

Issue: 1230

## Deliverable
A review replay that conflicts with its record gets `stop-review` and changes nothing, so a stored block never becomes `proceed-merge`.

## Shared hunks
Hunks on 7e812526. T0-REVIEW-BLOCK-BEFORE-SKIP (PR 1256, line 102) is merged and is no dependency.
- review-policy.ts lines 156-160 move below line 172. review-policy.test.ts: the Q6 test (lines 333-340) and one test after it.
- OPERATIONS.md: a paragraph after line 751. ARCHITECTURE.md: a bullet after line 251.
- Issue 1235 follows in `tests/scenarios/t0-flow.test.ts`. Open card T1-R3-PANEL-FOLD changes none of these lines.

## Size estimate
The prototype changes 48 lines outside the card file. The card PR, run records included, stays within the issue's cap of 99 changed lines: 51 lines are left for run records and any R3 repair. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/review-policy.test.ts tests/scenarios/ship-replay-decision.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; on 7e812526 the new test fails at item 1.

## Draft evidence
In `_local/orch-2026-12-19/issue-1230/`, on 7e812526: `red-7e81.txt`, `dod-7e81.txt`, `mutants-7e81.txt`, `regress-7e81.txt` (96 files, 1913 tests, 0 fail, 7 skipped).

## PR summary
### What
A review replay that conflicts with its record now gets `stop-review` and changes nothing. A stored block never becomes `proceed-merge`.
### Why / Intent
Issue 1230: `recordReviewOutcome` decided a replay with the replay's verdict, so a pass replayed over a recorded block merged.
### How / Behaviour
The replay branch moves below the record build. A recorded stop comes first. A different outcome, or a different recorded `mergeBlocking`, gets `stop-review` naming both.
### System impact
Only the replay branch of `recordReviewOutcome` changes. A record without `mergeBlocking` is compared on its outcome alone.
CLI/API/state compatibility: Not applicable: no command, option, key or record changes.
Performance and resource lifetime: Not applicable: one more comparison.
Concurrency and locking: Not applicable: no lock changes.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: the reviewer verdict is still classified first; a conflict now fails closed.
Secrets and personal data: the detail names the invocation id and outcomes only.
Dependency changes: Not applicable: none.
### Tests and review
review-policy.test.ts test `T0-REVIEW-REPLAY-CONFLICT` and the Q6 test cover items 1 to 3.
Failure cases: a block, a no-verdict and a merge-blocking block replayed as a pass or advisory.
Evidence and verification limits: the DoD passes on Windows, Node 22; CI runs the full suite.
### Risk
Low. A conflicting replay now stops the card for review instead of merging.
Failure and detection: the stop detail starts `conflicting replay of review invocation`.
Rollback and state recovery: revert the commit; no state is written.
### Ownership
Card T0-REVIEW-REPLAY-CONFLICT, issue 1230.
### Docs
docs/OPERATIONS.md, docs/ARCHITECTURE.md and the changelog fragment.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1, 2 | review-policy.test.ts `T0-REVIEW-REPLAY-CONFLICT` | pass; RED e9c49a6d: `proceed-merge` |
| 3 | review-policy.test.ts `Q6: duplicate invocation identity is idempotent` | pass |
| 4 | ship-replay-decision.test.ts unchanged; `npm run typecheck` exit 0 | pass |
| 5 | Guard sweep: M1-M3, M5 fail item 1 (M5 at the item 2 control); M4, M6 fail item 3 | pass |
| 6 | R3, R4: OPERATIONS.md, ARCHITECTURE.md, changelog fragment | for R3 |
