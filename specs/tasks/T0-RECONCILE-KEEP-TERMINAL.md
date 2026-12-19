---
id: T0-RECONCILE-KEEP-TERMINAL
title: "An operation reconciliation keeps a result that another writer saved during its lookup, and `release next` journals the kept status (issue 1223)"
status: todo
branch: T0-RECONCILE-KEEP-TERMINAL
worktree: D:\wt\AIDLC\T0-RECONCILE-KEEP-TERMINAL
allow_paths:
  - src/coordination/reconcile.ts
  - src/loop/release-runner.ts
  - tests/infra/reconcile.test.ts
  - tests/scenarios/release.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-RECONCILE-KEEP-TERMINAL.md
  - specs/tasks/T0-RECONCILE-KEEP-TERMINAL.md
dod_command: npm run typecheck && node --test tests/infra/reconcile.test.ts tests/infra/ledger-update.test.ts tests/scenarios/release.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN another writer saves `succeeded`, `failed` or `cancelled` on the record after `OperationLedger.reconcile` read it, the ledger shall return that record unchanged and write nothing.
  - R2. `OperationLedger.reconcile` shall run the lookup outside the record lock and return an already settled record without running the lookup.
  - R3. `OperationLedger.reconcile` of a record still open in its locked update, and `markIssued`, `markRunning` and `markResult`, shall write as before.
  - R4. The `OPERATION_RECONCILED` event of `release next` shall name the status of the record the reconciliation returns.
  - R5. docs/OPERATIONS.md, after `nothing is written.` in the ledger-lock paragraph, shall state (a) where each of the three reconciling commands gets its answer outside the lock; (b) a record that another writer settles after the reconciliation read it is returned unchanged and not written [R1]; (c) the `OPERATION_RECONCILED` of each command names the returned status [R4]; (d) this card and issue 1223.
  - R6. docs/ARCHITECTURE.md, in a new line after the `src/coordination/` line, shall state (a) when another writer settles a record after its reconciliation read it, the reconciliation returns that record unchanged [R1]; (b) this card.
  - R7. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. New test `T0-RECONCILE-KEEP-TERMINAL acceptance 1` of reconcile.test.ts, rows `running`, `UNKNOWN` and `failed`: ledger B saves `succeeded` inside ledger A's lookup. The returned and reloaded records equal B's, and `unresolved` is empty. RED on 56a7cc98: each row returns its lookup status. [R1] [dod arm 2]
  - 2. New test `T0-RECONCILE-KEEP-TERMINAL acceptance 2` of release.test.ts: the async staging deploy's status lookup saves `succeeded`, then prints `pending`. `release next` returns `stage`, the deploy stays `succeeded`, and the one `OPERATION_RECONCILED` names `succeeded`. RED on 56a7cc98: `running`. [R4] [dod arm 2]
  - 3. Every other DoD test passes unchanged, among them reconcile.test.ts lines 54-77 and ledger-update.test.ts lines 17-33 and 70-108. [R2] [R3] [dod arm 2]
  - 4. Attempt evidence: each mutant of `hygiene`, applied alone, fails the DoD test named there. [R1] [R2] [R3] [R4]
  - 5. Reviewer-verified against the diff: R5, R6 and R7 hold. [R5] [R6] [R7] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-RELEASE-ATTEMPT-LEASE]
budget: 49
tdd: true
diagnosis:
  root_cause: "`OperationLedger.reconcile` (src/coordination/reconcile.ts:121-127) checks for a settled record only before the lookup. Its locked `update` (:143-148) then applies the lookup's patch to the record it reads. `release next` journals the lookup's status (src/loop/release-runner.ts:291)."
  same_class: "`git grep -n '\\.reconcile('` on 56a7cc98: `aidlc goal reconcile` (src/cli/main.ts:603-604) and `aidlc ops reconcile` (:1663-1664) journal the returned status and get the fix through the ledger."
sweep: "The four files the issue cites are unchanged from 85278e07 to 56a7cc98. On the prototype, 63 test files ran 1629 tests: 1611 pass, 18 skip. They are the 23 that `cards impact` lists for the src and test paths, op-intent-dup.test.ts and each test file that reads docs/ARCHITECTURE.md."
forbid:
  - network
  - "a real deploy, migration or rollback command"
  - "a change to what needs recorded owner authority"
non_goals:
  - "issue 1209, migration evidence: it waits for an owner decision"
  - "a refusal of `markIssued`, `markRunning` or `markResult` on a settled record"
hygiene: "Prototype at 56a7cc98: 46 lines. Mutants: M1 guard removed: item 1. M2 guard on every update: ledger-update acceptance 3-4. M3 lookup inside the lock: item 1. M4 journal the lookup status: item 2. M5 fast path removed: reconcile.test.ts line 54 and ledger-update acceptance 1-2. M6 no guard for a settled lookup result: item 1, row `failed`. Neither src file is in the verify-card-run-writes coverage."
doc_sync: "docs/OPERATIONS.md line 302. docs/ARCHITECTURE.md: a new line after line 16, because tests/scenarios/op-intent-dup.test.ts requires line 16 to end with the T0-OP-INTENT-DUP sentence."
---

# T0-RECONCILE-KEEP-TERMINAL

Issue: 1223

## Deliverable
A reconciliation no longer reopens an operation that another writer settled during the provider lookup. `release next` journals the status the ledger keeps.

## Design
`update` takes `keepSettled`. With it, the locked change returns a settled record as read, so `updateJson` writes nothing. The three writes of `reconcile` pass it. The fast path and the lookup stay where they are. `release next` journals the returned record's status, as both CLI callers do.

## Shared hunks
T0-RELEASE-ATTEMPT-LEASE runs first; issue 1231 follows. Hunks on 56a7cc98:
- reconcile.ts lines 125-127 and 143, and a line after 145. release-runner.ts lines 290-291; T0-RELEASE-ATTEMPT-LEASE changes line 311.
- reconcile.test.ts: a test loop after line 86.
- release.test.ts: the `scriptedRunner` import after line 7, which issue 1231 can reuse, and a test after Q18, which ends at line 131. Issue 1231 adds its tests elsewhere.
- OPERATIONS.md line 302 and a new ARCHITECTURE.md line after line 16. T0-RELEASE-ATTEMPT-LEASE inserts after lines 313 and 20.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`, counting the whole card PR. The prototype has 46 lines outside the card file. The card PR changes this file by run records only, which leaves 53 lines for them. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/reconcile.test.ts tests/infra/ledger-update.test.ts tests/scenarios/release.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on 56a7cc98 items 1 and 2 fail.

## Draft evidence
In `_local/orch-2026-12-19/issue-1223/`: RED, items 1 and 2 fail on unchanged src (`red.txt`). DoD exit 0: check:tree 470 tests, then 43 pass (`dod.txt`). M1 to M6 each fail a test (`mutants.txt`). The sweep (`sweep.txt`). `git merge-file` with the T0-RELEASE-ATTEMPT-LEASE prototype has no conflict (`merge.txt`). With that prototype applied on top, both cards' tests pass (`stacked.txt`).

## PR summary
### What
A reconciliation no longer reopens an operation that another writer settled during the provider lookup. `release next` journals the status the ledger keeps.
### Why / Intent
Issue 1223: `OperationLedger.reconcile` checked for a settled record only before the lookup, so a stale `running` could overwrite `succeeded`. A refusal in `markIssued`, `markRunning` or `markResult` stays out of scope.
### How / Behaviour
The private `update` takes `keepSettled`. With it, the locked change returns a settled record as read, so `updateJson` writes nothing. Only the three writes of `reconcile` pass it.
### System impact
CLI/API/state compatibility: no command, option, exit code or record format changes.
Performance and resource lifetime: no new read, write or process.
Concurrency and locking: the check runs inside the existing record lock; the lookup stays outside it.
### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.
### Tests and review
`reconcile.test.ts` has three rows where ledger B saves `succeeded` inside ledger A's lookup. A `release.test.ts` test settles the deploy during the status lookup.
Failure cases: lookups `running`, `UNKNOWN` and `failed` after a settle; a `pending` status after a settle.
Evidence and verification limits: the DoD ran on Windows with scripted runners; CI runs the full suite.
### Risk
Low: one condition in one locked update with three callers in `reconcile`.
Failure and detection: a wrong keep shows as an open operation in `aidlc goal reconcile` or a wait of `release next`.
Rollback and state recovery: revert the commit; no stored state changes.
### Ownership
Card T0-RECONCILE-KEEP-TERMINAL, goal g-20261219213817-347d97, issue 1223.
### Docs
docs/OPERATIONS.md and docs/ARCHITECTURE.md, and a changelog fragment.

## Attempt evidence
RED: 576c3ab2, items 1 (all three rows) and 2 fail; each returns its lookup status, item 2 journals `running`.
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-RECONCILE-KEEP-TERMINAL acceptance 1`, rows `running`, `UNKNOWN`, `failed` | pass |
| 2 | `T0-RECONCILE-KEEP-TERMINAL acceptance 2` | pass |
| 3 | the rest of the DoD tests, unchanged | 43 of 43 pass |
| 4 | guard sweep below | each mutant fails as named |
| 5 | the diff: R5 to R7 text | for R3 |
| 6 | `npm run typecheck` in the DoD | clean |
Guard sweep (`keepSettled` clause): M1 clause removed, M3 lookup in the lock and M6 no flag on the settled write fail item 1. M2 clause on every update fails ledger-update acceptance 3-4. M4 journal the lookup status fails item 2. M5 fast path removed fails reconcile.test.ts line 54 and ledger-update acceptance 1-2.
