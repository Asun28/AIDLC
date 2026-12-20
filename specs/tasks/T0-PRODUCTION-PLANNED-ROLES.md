---
id: T0-PRODUCTION-PLANNED-ROLES
title: "The approval packet of a production attempt lists only `deploy`, with or without a database, because `release next` runs no `migration-apply` for it (issue 1285)"
status: todo
branch: T0-PRODUCTION-PLANNED-ROLES
worktree: D:\wt\AIDLC\T0-PRODUCTION-PLANNED-ROLES
allow_paths:
  - src/loop/release-runner.ts
  - tests/scenarios/checkpoint-packet.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-PRODUCTION-PLANNED-ROLES.md
  - specs/tasks/T0-PRODUCTION-PLANNED-ROLES.md
dod_command: npm run typecheck && node --test tests/scenarios/checkpoint-packet.test.ts tests/scenarios/release.test.ts tests/scenarios/release-lease.test.ts tests/core/authorization.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a `production` attempt is at CHECKPOINT, `ReleaseRunner` shall list `deploy` alone in the packet `operations` and in the narration's `--ops`, with or without a `database`.
  - R2. WHEN an authority names the packet's candidate, environment and `deploy` alone, `release next` shall move such an attempt with a `database` to OBSERVE through one production deploy and no other production operation.
  - R3. WHEN an authority differs from the packet in candidate digest or in environment, `release next` shall leave the attempt at CHECKPOINT.
  - R4. The packet of a `migration` attempt with a `database` shall keep `deploy` and `migration-apply`.
  - R5. docs/ARCHITECTURE.md, after the paragraph of card T0-MIGRATION-EVIDENCE-STOP, shall state: (a) `plannedRoles` gives a production attempt `deploy` alone, with or without a `database` [R1]; (b) its APPLY issues only a deploy; (c) this card.
  - R6. docs/OPERATIONS.md, after the paragraph on the packet at CHECKPOINT, shall state: (a) a production packet lists `deploy` alone, also with a `database` [R1]; (b) `release next` runs no `migration-apply` for it; (c) this card and issue 1285.
  - R7. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. New test `T0-PRODUCTION-PLANNED-ROLES acceptance 1` (checkpoint-packet.test.ts) drives a production attempt with database `main-db` to CHECKPOINT. It checks R1, then rows `{ candidateDigest: 'c2' }` and `{ environment: 'live' }` of R3, then R2. RED on 822ffe55: the packet lists `migration-apply`. [R1] [R2] [R3] [dod arm 2]
  - 2. The test `without an injected runner the controller packet equals the CLI's for every ops configuration` expects `['deploy']` for the attempt with a database. RED on 822ffe55. [R1] [dod arm 2]
  - 3. The test `a migration attempt at CHECKPOINT carries the runner's packet` passes unchanged, and so does every other DoD test. [R4] [dod arm 2]
  - 4. Attempt evidence: each mutant of `hygiene`, applied alone, fails the DoD test named there. [R1] [R2] [R3] [R4]
  - 5. Reviewer-verified against the diff: R5, R6 and R7 hold. [R5] [R6] [R7] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
budget: 34
tdd: true
diagnosis:
  root_cause: "`plannedRoles` (src/loop/release-runner.ts:613-615 on 822ffe55) groups `production` with `migration` and adds `migration-apply` for a `database`. APPLY of a production attempt issues only `deploy` (:377)."
  same_class: "`git grep -n \"'migration-apply'\" src/` on 822ffe55: release-runner.ts:287 and src/cli/main.ts:599 map a ledger `migrate` record to its binding; src/delivery/ops.ts:117 lists the roles a migration target binds. None asks for authority."
sweep: "`aidlc cards impact` lists 13 test files that reference release-runner.ts and 3 that mention it. With authorization.test.ts and release-machine.test.ts, the prototype ran 18 files: 224 tests, 0 fail, 3 skip. `git grep -n \"'migration-apply'\" tests/` finds packet assertions only at checkpoint-packet.test.ts:152 and :168."
forbid:
  - network
  - "a real deploy, migration or rollback command"
  - "a production, tag or publish action"
non_goals:
  - "a migration executor: `release next` still runs no `migration-apply` (issue 1209)"
  - "the planned roles of a `migration` attempt: such an attempt stops for `capability` before its first deploy (card T0-MIGRATION-EVIDENCE-STOP)"
  - "an authority recorded before this card that also names `migration-apply`: it still matches, because the check asks only that the record covers the planned roles"
hygiene: "Prototype on 822ffe55: 34 lines. Mutants (src/loop/release-runner.ts unless named): M1 production grouped with migration again: acceptance 1 and 2. M2 migration also gets `deploy` alone: acceptance 3. M5 narration lists `migration-apply` for a database: acceptance 1. M3 no candidate check in src/core/authorization.ts: acceptance 1, row `c2`. M4 no environment check there: acceptance 1, row `live`. release-runner.ts is not in the verify-card-run-writes coverage."
doc_sync: "ARCHITECTURE.md after line 157; OPERATIONS.md after line 290."
---

# T0-PRODUCTION-PLANNED-ROLES

Issue: 1285

## Deliverable
The approval packet of a production attempt asks only for the `deploy` authority that its APPLY uses, with or without a database.

## Owner authority
The owner, asun28, decided in the session of 2026-12-20 (about 07:00Z) to "accept Codex's recommendation" for issue 1285. The decision is recorded on issue 1285 as comment 7882342585. It authorizes this change to aidlc's code only. It authorizes no production, tag, publish, deploy or migration run.

## Design
`plannedRoles` moves `case 'production'` to the `staging` branch, which returns `['deploy']`. The packet, the narration and the APPLY authority check read that one list. The candidate, environment and configuration checks of `src/core/authorization.ts` are unchanged. Both #1209 safeguards stay: the migration stop and the withheld migration credit.

## Shared hunks
On 822ffe55: release-runner.ts lines 606-615; checkpoint-packet.test.ts line 152 and a new test before line 159; the doc_sync lines. Open cards T0-DONE-LESSON-GUIDANCE, T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON change other sections of both docs.

## Size estimate
The owner caps the card PR at 99 changed lines by `git diff --numstat`, run records included. The prototype has 34 lines outside the card file. The card PR changes this file by run records only, which leaves 65 lines for them. The merged #1209 card PRs added 40 lines of run records each, so the forecast is about 74 lines. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/checkpoint-packet.test.ts tests/scenarios/release.test.ts tests/scenarios/release-lease.test.ts tests/core/authorization.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on 822ffe55 items 1 and 2 fail.

## PR summary
### What
The approval packet of a production attempt with a database lists `deploy` alone. Before, it also listed `migration-apply`.
### Why / Intent
Issue 1285: the packet asked for an authority that no production step uses. A migration executor was not added (issue 1209).
### How / Behaviour
`plannedRoles` in `src/loop/release-runner.ts` returns `['deploy']` for `production`. The packet, the narration and the APPLY authority check read it.
### System impact
A production packet with a database loses `migration-apply`. A migration packet does not change.
CLI/API/state compatibility: an older authority that also names `migration-apply` still covers the planned roles.
Performance and resource lifetime: Not applicable: no new process or file.
Concurrency and locking: Not applicable: no lock changes.
### Security
Permissions and trust boundaries: the authority asks for less. The candidate and environment checks do not change.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.
### Tests and review
`checkpoint-packet.test.ts` acceptance 1 checks the packet, two mismatched authorities and one production deploy. The CLI packet test expects `['deploy']`.
Failure cases: an authority with another candidate digest or environment leaves the attempt at CHECKPOINT.
Evidence and verification limits: DoD exit 0 on Windows 11, Node 22. CI runs the full suite.
### Risk
Low: one switch branch moves.
Failure and detection: a packet that lists `migration-apply` again fails acceptance 1 and 2.
Rollback and state recovery: revert the commit. No state is left.
### Ownership
Card T0-PRODUCTION-PLANNED-ROLES, goal g-20261220081057-6d93ea, issue 1285.
### Docs
docs/ARCHITECTURE.md, docs/OPERATIONS.md and the changelog fragment, one paragraph each.

## Attempt evidence
RED: commit 4815ba57 fails acceptance 1 and 2 at `assert.deepEqual`: the packet holds `migration-apply`.
Guard sweep: the change adds no guard. Mutants M1-M5 of `hygiene`, each alone, fail the named test.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 3 | DoD: checkpoint-packet.test.ts | pass |
| 4 | M1: items 1, 2; M2: item 3; M5: item 1; M3: row `c2`; M4: row `live` | pass |
| 5 | diff | reviewer |
| 6 | `npm run typecheck`: 470 pass, 0 fail | pass |
