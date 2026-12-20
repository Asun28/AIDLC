---
id: T0-ROUTED-SKIP-SHIP-TEST
title: "The routed-skip scenario of t0-flow.test.ts ships the skipped candidate and pins its review record (issue 1235)"
status: todo
branch: T0-ROUTED-SKIP-SHIP-TEST
worktree: D:\wt\AIDLC\T0-ROUTED-SKIP-SHIP-TEST
allow_paths:
  - tests/scenarios/t0-flow.test.ts
  - specs/tasks/T0-ROUTED-SKIP-SHIP-TEST.md
dod_command: npm run typecheck && node --test --test-name-pattern "routed skip is not a decision" tests/scenarios/t0-flow.test.ts && node --test tests/core/review-policy.test.ts tests/scenarios/t0-flow.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The test `T1-REVIEW-FINDINGS: a routed skip is not a decision ...` shall keep its `DryRunShipPath` in a constant, fail on a formal review with no scripted reply, and give each `routed_skip` a reason that matches `src/t1-skip.ts`.
  - R2. The test shall give its first R3 block a `routed_skip` and assert that this block classifies as `block-defect` with one finding.
  - R3. After the skip, the test shall assert 1 substantive decision before and after, a last invocation `pass`, then `close` from `runner.next`, one ship request for `T1-SKIP` at `sha-1`, and F1 still disputed and unresolved.
  - R4. The card shall keep the test's name and every assertion it has on main, and change no other test and no file under `src/`.
acceptance:
  - 1. The changed test passes when run alone (`--test-name-pattern`) on unchanged `src/`. [R1] [R2] [R3] [dod arm 2]
  - 2. Every test of `tests/core/review-policy.test.ts` and `tests/scenarios/t0-flow.test.ts` passes on unchanged `src/`. [R4] [dod arm 3]
  - 3. Mutant sweep, in the attempt evidence. Each mutant of the Mutants table, applied alone in a disposable checkout of the candidate, fails the changed test run alone at the assertion its row names. [R2] [R3]
  - 4. Reviewer-verified against the diff: R1 and R4. [R1] [R4]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-REVIEW-REPLAY-CONFLICT]
budget: 25
tdd: false
sweep: "Main 2501b4eb. The test, tests/scenarios/t0-flow.test.ts:1400-1438, and the record mapping, src/core/review-policy.ts:162-171, are unchanged since the issue's commit 85278e07. Of the open cards, T0-REVIEW-REPLAY-CONFLICT and T1-R3-PANEL-FOLD change review-policy.ts; none changes t0-flow.test.ts."
forbid:
  - network
  - credentials
non_goals:
  - "a routed skip that the ship path reads from a verdict document: this `DryRunShipPath` holds none, and the issue keeps real shipping out of scope"
  - "the mutant that makes a skip resolve findings (card-formal-review.ts:526): main's test already fails it"
hygiene: "Issue 1235, from the test audit of 85278e07. Lessons T0-CARD-SIZE-PATHS and T0-EVALS-EXIT-LOAD apply. No behaviour changes: no changelog fragment, no document change."
doc_sync: none
---

# T0-ROUTED-SKIP-SHIP-TEST

Issue: 1235

## Deliverable
The routed-skip scenario of `tests/scenarios/t0-flow.test.ts` ships the skipped candidate through `runner.next` and fails on mutants M1 to M4, which main's test passes.

## Mutants
Lines of `src/core/review-policy.ts` on 2501b4eb. M1 is the issue's. M3 reverts T0-REVIEW-BLOCK-BEFORE-SKIP; R2 exists to fail it. Refuse a mutant unless its anchor occurs exactly once in its file.

| Id | Change | Fails at |
|---|---|---|
| M1 | `classified.outcome === 'pass' \|\| classified.outcome === 'routed-skip'` made `classified.outcome === 'pass'` (:164) | the pass-and-count assertion: `no-verdict` |
| M2 | `!repeatedPass && (` made `!repeatedPass && (classified.outcome === 'routed-skip' \|\| ` (:181) | the pass-and-count assertion: 2 decisions |
| M3 | `verdict.routed_skip && verdict.verdict === 'pass'` made `verdict.routed_skip` (:102) | the first block's outcome |
| M4 | the line `case 'routed-skip':` deleted (:223) | `close`: a `stop` directive |

## Mutation evidence replacing RED
The changed test passes on main's `src/`, so the card sets `tdd: false` and the loop asks no RED receipt. `aidlc card attempt` records the success with `--dod-receipt` alone. Run each mutant in a detached `git worktree add` of the candidate with a `node_modules` junction, never in the card worktree. Record each result in `## Attempt evidence`.

## Shared hunks
T0-REVIEW-REPLAY-CONFLICT runs first and changes no line of `tests/scenarios/t0-flow.test.ts`. It moves review-policy.ts:156-160 below line 172. After it, the anchors of M1 to M4 still occur once, at lines 159, 186, 102 and 228. On 2501b4eb this card changes lines 1409, 1411, 1422, 1424 and 1428 of `t0-flow.test.ts`. It adds one line after each of lines 1410 and 1427, and 5 after line 1434.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. The card is registered on main first, so its PR changes this file by run records only. The prototype changes 17 lines outside the card file. The card PR, run records included, stays within 99 changed lines: 82 are left for run records and R3 repairs. Recent card PRs wrote 30 to 51 lines of run records. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test --test-name-pattern "routed skip is not a decision" tests/scenarios/t0-flow.test.ts && node --test tests/core/review-policy.test.ts tests/scenarios/t0-flow.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 5 pass. The isolated run lists the changed test as `ok`; a pattern that matches no test also exits 0.

## Draft evidence
In `_local/orch-2026-12-19/issue-1235/`, Windows 11, Node 22.23.1, on 2501b4eb. The prototype adds 12 lines and deletes 5 (`proto.diff`). DoD exit 0 in 85 s: `check:tree` 470 of 470, the isolated run 1 of 1, then 175 of 175 (`dod.txt`). Main's test passes each of M1 to M4, and the changed test fails each at its row's assertion (`mutants.txt`). G2: without the pass-and-count assertion, M2 passes (`gaps.txt`). With the T0-REVIEW-REPLAY-CONFLICT prototype also applied, `git apply` has no conflict and the three files of both DoDs pass 180 of 180. There, M1 to M4 typecheck and fail as above (`merge.txt`, `mutants-1230.txt`).

## PR summary
### What
The routed-skip scenario of `t0-flow.test.ts` now ships the skipped candidate and pins its review record. No source changes.
### Why / Intent
Issue 1235: the test promised a ship but stopped after the skip, so four review-policy mutants passed it.
### How / Behaviour
The first R3 block carries `routed_skip` and must stay `block-defect`. After the skip, the test asserts one decision, a `pass` record, `close`, one ship request and the standing dispute. A formal review with no scripted reply fails.
### System impact
Only the test changes.
CLI/API/state compatibility: Not applicable: no command, option, key or record changes.
Performance and resource lifetime: Not applicable: one test, same fixture.
Concurrency and locking: Not applicable: no lock changes.
### Security
Permissions and trust boundaries: Not applicable: test only.
Untrusted input: Not applicable: test only.
Secrets and personal data: Not applicable: none.
Dependency changes: Not applicable: none.
### Tests and review
The test keeps its name and every assertion, and only gets stricter.
Failure cases: mutants M1 to M4 of `review-policy.ts` pass main's test and fail the changed test.
Evidence and verification limits: the DoD passes on Windows, Node 22.23.1, main 33ce896d; CI runs the full suite.
### Risk
Low. Test only.
Failure and detection: a later change to routed-skip handling fails this test.
Rollback and state recovery: revert the commit; no state is written.
### Ownership
Card T0-ROUTED-SKIP-SHIP-TEST, issue 1235.
### Docs
Not applicable: no behaviour change.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1, 5 | DoD arms 1 and 2: typecheck and `check:tree` 470/470; the test alone 1/1 | pass |
| 2 | DoD arm 3: review-policy.test.ts and t0-flow.test.ts 176/176 | pass |
| 3 | Detached worktree at 33ce896d; anchors at lines 159, 186, 102, 228, once each. Main's test passes each mutant. M1: `no-verdict` and M2: 2 decisions, at the pass-and-count assertion; M3: `routed-skip` at the first block's outcome; M4: `close` assertion, narration `unclassified review outcome` | pass |
| 4 | R1, R4: diff changes one test only | for R3 |
