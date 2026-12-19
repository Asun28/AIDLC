---
id: T0-ESCALATION-EXCLUDED-RETRY
title: "An escalated attempt that a quota wait or a tool outage ends as not counted leaves the escalation unspent (issue 1225)"
status: todo
branch: T0-ESCALATION-EXCLUDED-RETRY
worktree: D:\wt\AIDLC\T0-ESCALATION-EXCLUDED-RETRY
allow_paths:
  - src/core/effort.ts
  - tests/core/effort.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-ESCALATION-EXCLUDED-RETRY.md
  - specs/tasks/T0-ESCALATION-EXCLUDED-RETRY.md
dod_command: npm run typecheck && node --test tests/core/effort.test.ts tests/scenarios/review-block.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF each escalated attempt of an effort episode is `not-counted`, THEN `nextEffortAction` shall offer the escalation again at the same effort and ladder number, after the existing progress, time and justification checks.
  - R2. IF an escalated attempt failed, THEN `nextEffortAction` shall stop the episode as `escalation-failed`.
  - R3. WHEN an escalated attempt starts, `startAttempt` shall mark `escalationUsed`, and `repairAction` and a ship failure that refutes nothing (`afterShipFailure`) shall give that running attempt as the next step.
  - R4. docs/OPERATIONS.md shall state (a) that an escalated attempt recorded as not counted does not spend the escalation; (b) that the next step offers it again at the same effort and ladder number; (c) that the same checks apply; (d) this card. docs/ARCHITECTURE.md shall state (a), (b) and (d).
  - R5. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `tests/core/effort.test.ts` test `T0-ESCALATION-EXCLUDED-RETRY`: three medium failures with progress, then a high attempt ended `not-counted` with `quota`, then one with `tool-outage`. Before and after each, `nextEffortAction` gives `{action:'attempt', effort:'high', n:4, escalated:true}`, with three counted failures. RED on c3510f1e. [R1] [dod arm 2]
  - 2. Same test: after each interruption, `limitsPermit: false` gives a stop. [R1] [dod arm 2]
  - 3. Same test: a high failure then gives four counted failures, terminal `escalation-failed` and a stop. [R2] [dod arm 2]
  - 4. Same test: each running high attempt has `escalationUsed` true, and `repairAction` and `afterShipFailure` give it as attempt 4 at high; `afterShipFailure` sets no terminal. [R3] [dod arm 2]
  - 5. The typecheck, `check:tree` included, and every other DoD test pass. [dod arm 1] [dod arm 2]
  - 6. Attempt evidence: each mutant fails the item it names: the guard reads `escalationUsed` again (1); the guard counts not-counted records (1); the guard forced false (3); `startAttempt` stops marking the escalation (4). [R1] [R2] [R3]
  - 7. Reviewer-verified against the diff: R4 and R5. [R4] [R5]
budget: 35
tdd: true
diagnosis:
  root_cause: "On c3510f1e `startAttempt` (effort.ts:183) sets `escalationUsed` at start, and `nextEffortAction` (:87) stops as `escalation-failed` on that flag, whatever the attempt's outcome."
  same_class: "The other readers of `escalationUsed`, board.ts:82 and bounds.ts:62, only report."
sweep: "On c3510f1e, `grep -rn escalationUsed src/`: effort.ts:17, :87, :170, :183; types.ts:699; board.ts:82; bounds.ts:62. The loop reaches the guard through `nextEffortAction`, `repairAction` and `afterShipFailure` only."
forbid: [network]
non_goals:
  - "the stored `escalationUsed` flag, the board's escalation mark and the `Implementation attempts` bound statistic, which still count an interrupted escalation"
  - "`selectCardState` precedence, the allowance constants in `core/types.ts` and the review budget"
hygiene: "Issue 1225 (test audit of 85278e07). `src/core/effort.ts` and `tests/core/effort.test.ts` are outside the verify-card-run-writes coverage."
doc_sync: "docs/OPERATIONS.md and docs/ARCHITECTURE.md, at the lines of Hunks."
---

# T0-ESCALATION-EXCLUDED-RETRY

Issue: 1225

## Deliverable
An escalated attempt that a quota wait or a tool outage ends as not counted leaves the escalation unspent, so the next step offers it again.

## Hunks
Lines on c3510f1e:
- src/core/effort.ts line 87, in `nextEffortAction`: the guard reads the evaluated attempts at an effort other than the baseline, not `escalationUsed`.
- tests/core/effort.test.ts: one test after line 149.
- docs/OPERATIONS.md line 193: one sentence after the escalation sentence.
- docs/ARCHITECTURE.md line 12: one sentence after the `effort.ts` sentence. Card T0-REVIEW-BLOCK-BEFORE-SKIP also changes this line. Both cards list docs/OPERATIONS.md, so the scheduler never runs them in parallel (arc.ts:87).

## Size estimate
The prototype changes 29 lines. The card PR, run records included, stays within the issue's cap of 99 changed lines: `budget: 35` leaves 64 lines for run records. IF the card PR exceeds that cap THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/effort.test.ts tests/scenarios/review-block.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 pass; on c3510f1e the new test fails at item 1.

## PR summary
### What
An escalated attempt that a quota wait or a tool outage ends as not counted no longer ends the effort episode. The next step offers the escalation again at the same effort and ladder number.
### Why / Intent
Issue 1225: `nextEffortAction` stopped as `escalation-failed` on the `escalationUsed` flag, which `startAttempt` sets when the attempt starts. An interruption that spends no attempt then spent the escalation.
### How / Behaviour
The stop guard in `nextEffortAction` reads the evaluated attempts (success or fail) at an effort other than the baseline, not the flag. The progress, time and justification checks still come before the retry.
### System impact
CLI/API/state compatibility: no command, option or record changes; `escalationUsed`, the board mark and the bound statistic are unchanged.
Performance and resource lifetime: Not applicable: one array scan of the episode's attempts.
Concurrency and locking: Not applicable: a pure function changes.
### Security
Permissions and trust boundaries: Not applicable: no new path. Untrusted input: Not applicable: no new input.
Secrets and personal data: none. Dependency changes: none.
### Tests and review
One test in `tests/core/effort.test.ts` runs a quota wait and a tool outage on the escalation, then a real failure.
Failure cases: the limits refused after each interruption, a ship failure while the escalation runs, and the failed escalation.
Evidence and verification limits: DoD exit 0 on Windows 11, Node 22.23.1. CI runs the full suite.
### Risk
Low: one condition in `nextEffortAction`.
Failure and detection: a wrong guard fails the new test or the Q25 ladder tests.
Rollback and state recovery: revert the commit; stored episodes are read as before.
### Ownership
Card T0-ESCALATION-EXCLUDED-RETRY, goal g-20261219155000-37308a, issue 1225.
### Docs
`docs/OPERATIONS.md` and `docs/ARCHITECTURE.md`: one sentence each. Changelog fragment.

## Attempt evidence
RED on 59e7f993 (src/core/effort.ts as on c3510f1e): the new test failed at `after quota` with `escalation-failed`. Mutants: `_local/lanes/T0-ESCALATION-EXCLUDED-RETRY/mutants.txt`.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 3, 4 | `T0-ESCALATION-EXCLUDED-RETRY` test | pass |
| 5 | DoD: typecheck, effort, review-block and changelog-fragments tests | pass |
| 6 | M1 flag and M2 not-counted fail item 1 (`after quota`); M3 forced false fails item 3; M4 no mark fails item 4 (`running (quota)`) | 4 of 4 killed |
| 7 | OPERATIONS.md and ARCHITECTURE.md sentences; changelog fragment | for R3 |

Guard sweep: the new guard loosened to `false` (M3) and its comparison inverted (M5) each fail named tests; M5 fails item 1 at `before quota`.
