---
id: T0-SWEEP3-PURE-CHECKS
title: "`unattendedMutationAllowed`, `binaryRollbackCompatible` and `reviewerIndependent` are removed: only their unit tests called them, and rows LC4, LC9 and MA3 say what no code checks"
status: merged
branch: T0-SWEEP3-PURE-CHECKS
worktree: D:\wt\AIDLC\T0-SWEEP3-PURE-CHECKS
allow_paths:
  - src/coordination/reconcile.ts
  - src/core/migrate.ts
  - src/core/roles.ts
  - tests/infra/reconcile.test.ts
  - tests/core/migrate.test.ts
  - tests/core/roles.test.ts
  - tests/surface/removed-surface.test.ts
  - docs/REQUIREMENTS-TRACEABILITY.md
  - changelog.d/T0-SWEEP3-PURE-CHECKS.md
  - specs/tasks/T0-SWEEP3-PURE-CHECKS.md
dod_command: npm run typecheck && node --test tests/surface/removed-surface.test.ts tests/infra/reconcile.test.ts tests/core/migrate.test.ts tests/core/roles.test.ts tests/surface/doc-claims.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/index.ts` shall export none of `unattendedMutationAllowed`, `binaryRollbackCompatible` and `reviewerIndependent`.
  - R2. Every other export of `src/coordination/reconcile.ts`, `src/core/migrate.ts` and `src/core/roles.ts` shall keep the behaviour of the base.
  - R3. Rows MA3, LC4 and LC9 of `docs/REQUIREMENTS-TRACEABILITY.md` shall each equal its row of `## Row text`.
  - R4. `changelog.d/T0-SWEEP3-PURE-CHECKS.md` shall equal the line of `## Changelog line`.
  - R5. The test `T1-SWEEP2-TEST-ONLY acceptance 4` shall keep its assertions on row R25-R27, on `src/delivery/ship.ts` and on the CHANGELOG entry, and assert no row of a removed check.
  - R6. `tests/core/roles.test.ts` shall assert directly the properties of the default role profiles that the removed MA3 test asserted through `reviewerIndependent`.
acceptance:
  - 1. `tests/surface/removed-surface.test.ts`, new test `T0-SWEEP3-PURE-CHECKS acceptance 1`. None of `unattendedMutationAllowed`, `binaryRollbackCompatible` and `reviewerIndependent` is in `lib`. `OperationLedger`, `assessRecovery`, `checkMigrationOrdering`, `resolveRoleProfile` and `baselineEffort` are. Fails on the base. [R1] [R2] [dod arm 2]
  - 2. Same file, new test `T0-SWEEP3-PURE-CHECKS acceptance 2`, one assertion per row with the row id in its message. The lines of the matrix that start `| MA3 `, `| LC4 ` and `| LC9 ` each equal the row of `## Row text`. No line of the matrix holds `exists as a pure function the loop does not call`. Fails on the base. [R3] [dod arm 2]
  - 3. Same file, new test `T0-SWEEP3-PURE-CHECKS acceptance 3`. `fragmentEntry(root, 'T0-SWEEP3-PURE-CHECKS')` equals the line of `## Changelog line`. Fails on the base. [R4] [dod arm 2]
  - 4. Same file, the test `T1-SWEEP2-TEST-ONLY acceptance 4`. It has no `rows` array and no loop over one. Its title names row R25-R27, `ship.ts` and the CHANGELOG. Its assertions on those three have no changed line. [R5] [dod arm 2]
  - 5. The tests of `## Test cases`, rows C1 to C4, leave. Each import line drops the removed name only. The MA3 test at `tests/core/roles.test.ts:38` has no changed line. [R1] [R2] [dod arm 2]
  - 6. `tests/core/roles.test.ts`, new test of row C5. With the default Claude implementer as author and the default GPT reviewer as reviewer, `reviewer.readOnly` is `true`, `reviewer.provider` differs from `author.provider`, and `reviewer.model` or `reviewer.pool` differs from the author's. Passes on the base. [R2] [R6] [dod arm 2]
  - 7. RED receipt, raw TAP lines. On the base, items 1, 2 and 3 fail, and every other test of the four changed test files passes, the test of item 6 included. [R1] [R3] [R4]
  - 8. Reviewer-verified against the diff. C1 to C3 assert removed checks only. C4 also runs `resolveRoleProfile`; item 6 keeps its assertions on the default profiles. No other test assertion changes except item 4. In the three source files, only the three functions and their doc comments leave. [R1] [R2] [R5] [R6]
  - 9. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. `tests/surface/doc-claims.test.ts` and `tests/surface/changelog-fragments.test.ts` pass. [R2] [R4] [dod arm 1] [dod arm 2]
depends_on: [T0-SWEEP3-AMEND-ROUTE]
budget: 150
tdd: true
sweep: "Main ea5bc3a8. The three checks: `unattendedMutationAllowed` (`src/coordination/reconcile.ts:133-140`), `binaryRollbackCompatible` (`src/core/migrate.ts:134-140`), `reviewerIndependent` (`src/core/roles.ts:90-96`). `git grep -n -w -E 'unattendedMutationAllowed|binaryRollbackCompatible|reviewerIndependent' -- src tests templates .claude bin scripts bench evals README.md docs` finds those lines, their tests (`tests/infra/reconcile.test.ts:5`, `:125-145`; `tests/core/migrate.test.ts:3`, `:109-113`; `tests/core/roles.test.ts:5`, `:45-54`), `tests/surface/removed-surface.test.ts:102-105` and `:124`, and `docs/REQUIREMENTS-TRACEABILITY.md:45`, `:54`, `:59` only. The CHANGELOG assertion at `:124` is a record and stays unchanged. What production does in each area, with no call of a check: the release runner makes its own idempotency key and records an intent before it runs an operation (`src/loop/release-runner.ts:521-567`); `executeOperation` passes that key only when the binding sets `idempotencyKeyArg` (`src/delivery/ops.ts:156`) and runs the command with or without it (`:159`); `:230` answers UNKNOWN when no status lookup is bound. No admission check requires either capability. The test C4 also asserts, through `reviewerIndependent`, three properties of the default profiles (`tests/core/roles.test.ts:53`): the default GPT reviewer is read-only, and it differs from the default Claude implementer in provider and in model or pool. No other test asserts the first: `:25-26` cover the Claude reviewer and the GPT investigator. The three checks are runtime exports of `src/index.ts`: if card T0-PUBLIC-SURFACE-LIST merges first, `tests/surface/public-surface.txt` lists the names, and this card then needs that file through an owner amendment. `contractApplied` and `schemaVersionDeployed` occur in `binaryRollbackCompatible` alone. The R3 reviewer is the configured external command, and `specs/opus-5-5.md:42-46` records that `reviewerIndependent` is not consulted on that path; `resolveRoleProfile` still gives a cross-family reviewer the other provider (`tests/core/roles.test.ts:38-43`), and the review queue bounds the pool (`tests/infra/review-queue.test.ts`, Q24). `OperationIntent` and `RoleProfile` keep their other uses, so no import changes under `src/`. The comment at `tests/infra/reconcile.test.ts:138-142` describes a defect that `src/coordination/reconcile.ts:135-136` already fixed; it leaves with its test. The keep this card reverses: `specs/dead-code-sweep-2.md` R6 and its non-goal on wiring the pure checks, decided by an agent on 2026-10-14 while the owner was away (`intent/dead-code-sweep-2.md`), carried out by card T1-SWEEP2-TEST-ONLY, whose `forbid` names the three checks and whose test `T1-SWEEP2-TEST-ONLY acceptance 4` pins the rows. `findingMarker`, the fifth check of that card, is called by the loop since card T1-REVIEW-FOLLOWUP-ISSUE-2 and stays. Plan text: `docs/plans/PLAN-aidlc-loop.md:230` (MA3), `:496` (Q21). Records that name the checks and stay: `CHANGELOG.md`, `intent/dead-code-sweep-2.md:44`, `specs/dead-code-sweep-2.md:19`, `:80-81`, `specs/opus-5-5.md:44`, and the cards T0-AUDIT-DOC-TRUTH and T1-SWEEP2-TEST-ONLY. Overlap with active cards: `src/core/roles.ts` and `tests/core/roles.test.ts` are in T0-ROLES-GPT-62-SOL, which changes the role defaults at `src/core/roles.ts:33-37`, and in the running goal g-20261205053424-58ed4d through the merged card T1-ORCH-EFFORT-RULE; `tests/surface/removed-surface.test.ts` is in T0-SMALL-ISSUES-542-564, T0-SWEEP3-METHODS and T0-SWEEP3-AMEND-ROUTE; `docs/REQUIREMENTS-TRACEABILITY.md` is in T0-SWEEP3-AMEND-ROUTE. This card integrates serially with each and starts when `aidlc orch claim` admits it."
forbid: [network, credentials]
non_goals:
  - "wiring any of the three checks into the release runner, `aidlc migrate` or the review path"
  - "a change to `OperationLedger`, `assessRecovery`, `checkMigrationOrdering`, `resolveRoleProfile`, the role defaults or the effort functions"
  - "a rewrite of rows MA3, LC4 and LC9 beyond the code column and the clause on the removed check"
  - "`findingMarker` and row R25-R27: the loop calls it"
  - "`CHANGELOG.md`, the specs, intents and cards that name the checks: records of their time"
hygiene: "Authority: the owner's instruction of 2026-12-06 in session (issue 778). The owner chose the scope that removes the four pure checks and was told that it reverses the keep of 2026-10-14 and changes the test that pins the rows. The removed tests are tests of removed code (precedent: card T1-SWEEP2-TEST-ONLY), not weakened tests; the PR summary says so. Paste the raw TAP lines of the RED run into the Attempt evidence. Write the rows and the changelog line with the Edit or Write tool, not through a shell heredoc. Restore a probe by copy from a backup: the PreToolUse hook refuses `git checkout --`."
doc_sync: "docs/REQUIREMENTS-TRACEABILITY.md rows MA3, LC4 and LC9"
---

# T0-SWEEP3-PURE-CHECKS

## Deliverable
The library loses three pure checks that no command ever called. Rows MA3, LC4 and LC9 of the traceability matrix name what remains and say what no code checks.

## Why
Issue 778, owner instruction of 2026-12-06. The sweep of 2026-10-14 kept these checks and marked their rows `partial`, on an agent's decision while the owner was away. Each check was a tested function with no caller. A reader of the matrix could take the function for a control that runs. On 2026-12-06 the owner chose to remove the checks with their tests. Each row keeps the status `partial` and states the missing control in plain words.

## Row text
Three rows, one line each:
```
| MA3 reviewer independence and resource bounds | `src/core/roles.ts` (`resolveRoleProfile`), `src/coordination/review-queue.ts` | `tests/core/roles.test.ts` | partial: no code compares the reviewer's profile with the author's (card T0-SWEEP3-PURE-CHECKS removed `reviewerIndependent`, which the loop never called) |
| LC4 durable lifecycle identity and one owner; intent before mutation | `src/coordination/reconcile.ts` (`OperationLedger`), `src/loop/release-runner.ts` (`issue`), environment leases | `tests/infra/reconcile.test.ts` (Q18) | partial: no admission check requires provider-supported idempotency or a status lookup before an unattended external mutation (card T0-SWEEP3-PURE-CHECKS removed `unattendedMutationAllowed`, which the loop never called); `tests/scenarios/release.test.ts` (Q18 reconciliation, Q16/Q17/Q19/Q22) covers the rest |
| LC9 recovery matches data risk | `src/core/migrate.ts` (`assessRecovery`) | `tests/core/migrate.test.ts` (Q21) | partial: `aidlc migrate plan` reports `assessRecovery`; no code compares the deployed schema version with the previous binary's (card T0-SWEEP3-PURE-CHECKS removed `binaryRollbackCompatible`, which the loop never called) |
```

## Changelog line
```
- T0-SWEEP3-PURE-CHECKS: removed three pure checks from the library with their tests; only those tests called them: `unattendedMutationAllowed`, `binaryRollbackCompatible` and `reviewerIndependent`. This reverses the keep of card T1-SWEEP2-TEST-ONLY, on the owner's instruction of 2026-12-06. The traceability rows LC4, LC9 and MA3 now say what no code checks: provider-supported idempotency or a status lookup before an unattended external mutation, the deployed schema version against the previous binary's, and the reviewer's profile against the author's. One test of the default role profiles keeps the assertions the removed MA3 test made on them. No command changes.
```

## Test cases
Line numbers are those of main ea5bc3a8.

| Row | Test that leaves | Check |
|---|---|---|
| C1 | `tests/infra/reconcile.test.ts:125`, `unattended external mutations need an idempotency key or a status lookup` | `unattendedMutationAllowed` |
| C2 | `tests/infra/reconcile.test.ts:137`, `an intent that omits externallyVisible is treated as externally visible (fail closed)`, with its comment | `unattendedMutationAllowed` |
| C3 | `tests/core/migrate.test.ts:109`, `Q21: an old binary is never rolled back onto a contracted schema` | `binaryRollbackCompatible` |
| C4 | `tests/core/roles.test.ts:45`, `MA3: reviewer independence: read-only, not the author seat, cross-family when required` | `reviewerIndependent` |

The test that arrives, in `tests/core/roles.test.ts`:

| Row | Test | Assertions |
|---|---|---|
| C5 | `MA3: the default GPT reviewer is read-only and differs from the default Claude implementer in provider and in model or pool` | `author` is `resolveRoleProfile({ role: 'implementer', family: 'claude' })` and `reviewer` is `resolveRoleProfile({ role: 'reviewer', family: 'gpt' })`. `reviewer.readOnly` equals `true`. `reviewer.provider` does not equal `author.provider`. `reviewer.model !== author.model \|\| reviewer.pool !== author.pool` is true. |

Row C4 asserted these three through `reviewerIndependent(author, reviewer, true).ok` at `:53`. C5 passes on the base.

## Budget
Added plus deleted lines of the lane outside this card file. By the owner's ruling of 2026-12-05, the `## PR summary` and `## Attempt evidence` sections the lane adds to this file do not count.

| Part | Lines |
|---|---|
| `src/coordination/reconcile.ts`, `src/core/migrate.ts`, `src/core/roles.ts`: three functions with their comments | 25 |
| `tests/infra/reconcile.test.ts`: rows C1 and C2, the import | 24 |
| `tests/core/migrate.test.ts`, `tests/core/roles.test.ts`: rows C3, C4 and C5, two imports | 29 |
| `tests/surface/removed-surface.test.ts`: three tests, the `rows` array and its loop, the title | 48 |
| `docs/REQUIREMENTS-TRACEABILITY.md`: three rows | 6 |
| Changelog fragment | 1 |
| Total | 133 |

The budget of 150 leaves 17 lines.

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/removed-surface.test.ts tests/infra/reconcile.test.ts tests/core/migrate.test.ts tests/core/roles.test.ts tests/surface/doc-claims.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 fail on the base and pass after; every other test that exists on the base passes with no assertion changed except item 4.
