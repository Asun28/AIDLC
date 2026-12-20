---
id: T0-MIGRATION-EVIDENCE-STOP
title: "`release next` stops a migration attempt for `capability` before its first deploy, because aidlc records no evidence that a migration ran (issue 1209)"
status: todo
branch: T0-MIGRATION-EVIDENCE-STOP
worktree: D:\wt\AIDLC\T0-MIGRATION-EVIDENCE-STOP
allow_paths:
  - src/loop/release-runner.ts
  - tests/scenarios/release-lease.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - docs/REQUIREMENTS-TRACEABILITY.md
  - changelog.d/T0-MIGRATION-EVIDENCE-STOP.md
  - specs/tasks/T0-MIGRATION-EVIDENCE-STOP.md
dod_command: npm run typecheck && node --test tests/scenarios/release.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/release-lease.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a `migration` attempt in PREPARE lacks nothing, `release next` shall save the stop of R3 before the STAGE transition.
  - R2. WHEN a deploy step of a `migration` attempt has no ledger record and passes the binding, publication and directory checks, `release next` shall save the stop of R3 and record no intent.
  - R3. The stop shall have reason `capability`, disposition `failed`, a detail naming `migration-apply`, `migration-status` and issue 1209, and a next action to run and verify the migration outside aidlc.
  - R4. For a `migration` attempt, `release next` shall keep the PREPARE needs and their `release-config` stop, the binding, publication and directory stops of a deploy, the settling of a deploy the ledger holds, and the recovery step.
  - R5. docs/OPERATIONS.md shall state (a) a migration attempt stops for `capability` in PREPARE once it lacks nothing, and before a deploy the ledger does not hold [R1] [R2]; (b) aidlc runs no `migration-apply` and reads no `migration-status`; (c) a held deploy still settles, a recovery still runs and a missing binding still stops with `release-config` [R4]; (d) this card and issue 1209. Its `capability` stop row shall name (e) no evidence that a migration ran and (f) running and verifying the migration outside aidlc [R3].
  - R6. docs/ARCHITECTURE.md shall state that `release next` saves STOP/capability for a migration attempt in PREPARE once it lacks nothing, and before a deploy that has no ledger record and passes the binding, publication and directory checks, and name this card [R1] [R2]. The LC8 row of docs/REQUIREMENTS-TRACEABILITY.md shall be `partial`, state that `release next` runs no bound `migration-apply`, and name this card and its test. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. Rows 16 to 20 of `T0-RELEASE-STOP-ONE acceptance 1` (release-lease.test.ts) compare the whole stored attempt and directive. Rows 17 to 19 (PREPARE, STAGE, APPLY) get the stop of R3; rows 16 and 20 get the `release-config` stops. RED on 05ae4b05: row 17 `release-auth`, row 18 a staging deploy, row 19 a production deploy. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. New test `T0-MIGRATION-EVIDENCE-STOP acceptance 2`: a STAGE attempt whose ledger holds its succeeded deploy gets `stage`, a RECOVER attempt gets `recover`, and the ledger holds 2 records. [R4] [dod arm 2]
  - 3. Every other DoD test passes unchanged. [R4] [dod arm 2]
  - 4. Attempt evidence: each mutant of `hygiene`, applied alone, fails the DoD test named there. [R1] [R2] [R4]
  - 5. Reviewer-verified against the diff: R5 and R6 hold. [R5] [R6] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 42
tdd: true
diagnosis:
  root_cause: "`release next` runs a migration attempt as a production one: it issues both deploys (src/loop/release-runner.ts:344, :376) and never the `migration-apply` that `plannedRoles` (:606-607) asks authority for."
  same_class: "`git grep -n \"'migration'\" src/` on 05ae4b05: `plannedRoles` also lists `migration-apply` for a `production` attempt with a `database` (non_goals)."
sweep: "106 test files from `aidlc cards impact`: 2864 tests, 0 fail, 27 skip."
forbid:
  - network
  - "a real deploy, migration or rollback command"
  - "a production, tag or publish action"
non_goals:
  - "a migration executor, schema changes or real database commands"
  - "the stage credit of a delivered attempt: card T0-MIGRATION-CREDIT-WITHHELD"
  - "the `migration-apply` that `plannedRoles` lists for a `production` attempt with a `database`"
hygiene: "Prototype at 05ae4b05: 38 lines. Mutants: A1 no PREPARE stop: row 17. A2 no deploy stop: rows 18-19. A3 deploy stop before the ledger read: item 2, row 20. A4 stop for every role: item 2. A5 deploy stop before the binding check: row 20. A6 PREPARE stop before the needs: row 16. A7 intent recorded: rows 18-19. release-runner.ts is not in the verify-card-run-writes coverage."
doc_sync: "OPERATIONS.md after line 292 and line 998; ARCHITECTURE.md after line 155; REQUIREMENTS-TRACEABILITY.md line 58."
---

# T0-MIGRATION-EVIDENCE-STOP

Issue: 1209

## Deliverable
A migration attempt stops for `capability` before it issues a deploy, because aidlc records no evidence that a migration ran.

## Owner authority
The owner, asun28, authorized this change in the session of 2026-12-20 (about 02:55Z), recorded on issue 1209 as comment 7879349208; it authorizes no production, tag, publish or migration run.

## Design
One method saves the stop. PREPARE calls it after the needs check, so a migration goal asks for no staging authority first. `issue` calls it after the ledger read and the existing deploy checks. The helper `stored` gives a migration attempt a migration goal, which has no staging authority.

## Shared hunks
Card T0-MIGRATION-CREDIT-WITHHELD runs after this card. On 05ae4b05: release-runner.ts after lines 332, 492 and 530, line 501, and a method before line 550; release-lease.test.ts line 73, after lines 931 and 967, and a test after line 989; the doc_sync lines. Open cards T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON change other OPERATIONS.md sections. The issue 1221 card changes src/evals/runner.ts only.

## Size estimate
The issue caps the change below 100 lines by `git diff --numstat`, and the card PR counts, run records included. The prototype has 38 lines outside the card file. The card PR changes this file by run records only, which leaves 61 lines for them. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/release.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/release-lease.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on 05ae4b05 rows 17 to 19 of item 1 fail.

## PR summary
### What
`release next` stops a `migration` attempt for `capability` before it issues a deploy. Before, it ran both deploys as a production attempt would.
### Why / Intent
Issue 1209: aidlc runs no `migration-apply` and reads no `migration-status`, so it has no evidence that a migration ran. The owner chose a stop over a migration executor.
### How / Behaviour
`migrationStop` saves the stop with disposition `failed`. PREPARE calls it once nothing is missing. `issue` calls it for a deploy that has no ledger record, after the binding, publication and directory checks, and records no intent.
### System impact
A migration attempt now ends in STOP/capability, never in a deploy. A deploy the ledger holds still settles, and recovery still runs.
CLI/API/state compatibility: no command, option or record changes. A stored migration attempt past PREPARE stops at its next deploy.
Performance and resource lifetime: Not applicable: the stop starts no process and writes one attempt record.
Concurrency and locking: the ledger read keeps its lease sections. The stop records no intent, so nothing stays open.
### Security
Permissions and trust boundaries: the change removes a path that ran deploy commands. It adds none.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: the stop text is fixed.
Dependency changes: Not applicable: no package changes.
### Tests and review
`release-lease.test.ts`: rows 16 to 20 of `T0-RELEASE-STOP-ONE acceptance 1`, and `T0-MIGRATION-EVIDENCE-STOP acceptance 2`.
Failure cases: missing bindings in PREPARE and STAGE still stop with `release-config`.
Evidence and verification limits: the DoD passed on Windows 11, Node 22. No real deploy or migration ran. CI runs the full suite.
### Risk
Low: the change only stops an attempt earlier.
Failure and detection: `aidlc release next` prints the stop with reason `capability` and the next action.
Rollback and state recovery: revert the commit. A stopped attempt stays stopped; start a new attempt.
### Ownership
Card T0-MIGRATION-EVIDENCE-STOP, goal g-20261220041004-7f5a38, issue 1209. The owner authorized it in issue comment 7879349208.
### Docs
docs/OPERATIONS.md, docs/ARCHITECTURE.md, the LC8 row of docs/REQUIREMENTS-TRACEABILITY.md, and the changelog fragment.

## Attempt evidence
RED: commit 08239491; row 17 got `release-auth`, rows 18 and 19 issued a deploy.

| Item | Proof | Result |
|---|---|---|
| 1, 2 | `release-lease.test.ts` rows 16-20; `T0-MIGRATION-EVIDENCE-STOP acceptance 2` | pass |
| 3, 6 | the DoD | pass |
| 4 | A1 row 17; A2 rows 18-19; A3 item 2, row 20; A4 item 2; A5 row 20; A6 row 16; A7 rows 18-19 | pass |
| 5 | diff | reviewer |
