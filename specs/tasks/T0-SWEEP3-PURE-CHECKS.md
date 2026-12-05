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

## PR summary

### What
The library loses three pure checks: `unattendedMutationAllowed`, `binaryRollbackCompatible` and `reviewerIndependent`. Only their unit tests called them. Rows MA3, LC4 and LC9 of the traceability matrix now say what no code checks.

### Why / Intent
Issue 778: on 2026-12-06 the owner asked to remove code that only tests call. This reverses the keep of card T1-SWEEP2-TEST-ONLY of 2026-10-14. The option not taken: wire the checks into the release runner, `aidlc migrate` or the review path; each is a separate feature.

### How / Behaviour
Each function leaves its source file with its doc comment, and nothing else changes there. Each test import drops the removed name only. Read in this order: `src/coordination/reconcile.ts`, `src/core/migrate.ts`, `src/core/roles.ts`, then the tests and the matrix.

### System impact
The library loses three functions. A caller outside this repository that used them fails at compile time.
CLI/API/state compatibility: No command, option, exit code, key or record changes. The library API loses the three functions.
Performance and resource lifetime: Not applicable: no process, file or loop changes.
Concurrency and locking: Not applicable: no lock changes.

### Security
No trust boundary changes. The removed checks were never on a production path, so no control is lost.
Permissions and trust boundaries: Not applicable: the change adds no path and removes functions no command called.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.

### Tests and review
Three new tests in `tests/surface/removed-surface.test.ts` check the exports, the three rows and the changelog fragment. The four removed tests C1 to C4 are tests of removed code, not weakened tests. The new test C5 keeps the assertions C4 made on the default role profiles. Test `T1-SWEEP2-TEST-ONLY acceptance 4` loses its `rows` array and loop, on the owner's instruction of 2026-12-06 (issue 778).
Failure cases: Acceptance 1 fails when the library exports a removed check. Acceptance 2 fails on a base row. Acceptance 3 fails on a missing fragment.
Evidence and verification limits: The DoD passed on Windows 11 and Node 22.23.1 (Attempt evidence). CI runs the full suite and the build.

### Risk
Low: the change removes code that no production path calls.
Failure and detection: A missed caller fails `npm run typecheck` with a missing-export error.
Rollback and state recovery: Revert the commit. The change writes no state.

### Ownership
Card T0-SWEEP3-PURE-CHECKS, goal g-20261205225952-d13796, issue 778.

### Docs
`docs/REQUIREMENTS-TRACEABILITY.md`: rows MA3, LC4 and LC9. `changelog.d/T0-SWEEP3-PURE-CHECKS.md` holds the entry.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22.23.1, base origin/main dd59a6fc. Effort: medium, as the directive gave. RED commit ef98237b holds the three new tests and test C5 alone.

| Item | Proof | Result |
|---|---|---|
| 1 | test "T0-SWEEP3-PURE-CHECKS acceptance 1: the library drops the three pure checks and keeps their neighbours [R1] [R2]" | pass |
| 2 | test "T0-SWEEP3-PURE-CHECKS acceptance 2: rows MA3, LC4 and LC9 say what no code checks; no row calls a check uncalled [R3]" | pass |
| 3 | test "T0-SWEEP3-PURE-CHECKS acceptance 3: the changelog fragment names the three removed checks [R4]" | pass |
| 4 | test "T1-SWEEP2-TEST-ONLY acceptance 4: row R25-R27 says the loop calls findingMarker; ship.ts names classifyCiFailure as the decoder; the CHANGELOG names the card [R4] [R5]"; the diff removes only its `rows` array, its loop and the old title | pass |
| 5 | Diff against dd59a6fc: C1 and C2 (with its comment) leave `tests/infra/reconcile.test.ts`, C3 leaves `tests/core/migrate.test.ts`, C4 leaves `tests/core/roles.test.ts`; each import drops the removed name only; test "MA3: a cross-family reviewer requirement flips the reviewer family only" is unchanged | pass |
| 6 | test "MA3: the default GPT reviewer is read-only and differs from the default Claude implementer in provider and in model or pool" in suite "role profiles (MA1 / MA3)"; passes in the RED run as test 6 of that suite | pass |
| 7 | the complete RED output below (`# tests 71`, `# pass 68`, `# fail 3`): tests 26, 27 and 28 fail on `ERR_ASSERTION`, every other test passes | fail as expected |
| 8 | Diff against dd59a6fc: in the three source files only the three functions and their doc comments leave | reviewer |
| 9 | `npm run typecheck` with `check:tree`: tests 193, pass 193, fail 0, skipped 0; DoD tests: tests 75, pass 75, fail 0, skipped 0; exit 0 | pass |

Budget: added plus deleted lines against dd59a6fc outside this file: `src/coordination/reconcile.ts` 9, `src/core/migrate.ts` 8, `src/core/roles.ts` 8, `tests/infra/reconcile.test.ts` 24, `tests/core/migrate.test.ts` 8, `tests/core/roles.test.ts` 15, `tests/surface/removed-surface.test.ts` 44, `docs/REQUIREMENTS-TRACEABILITY.md` 6, fragment 1. Total 123 against the card's 133.

The comment above the T1-SWEEP2-TEST-ONLY tests drops its clause on the pure-check rows, because this card removes the checks of those rows; no assertion changes with it.

DoD summary lines (`npm run typecheck && node --test tests/surface/removed-surface.test.ts tests/infra/reconcile.test.ts tests/core/migrate.test.ts tests/core/roles.test.ts tests/surface/doc-claims.test.ts tests/surface/changelog-fragments.test.ts`, exit 0):

```text
# tests 193
# suites 34
# pass 193
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 6534.0111
# tests 75
# suites 10
# pass 75
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1638.2345
```

### RED

Commit ef98237b. Command, with stdout and stderr redirected to `red-pure-checks.tap`:

```powershell
node --test tests/surface/removed-surface.test.ts tests/infra/reconcile.test.ts tests/core/migrate.test.ts tests/core/roles.test.ts
```

The complete content of `red-pure-checks.tap`:

```text
TAP version 13
# Subtest: data impact detection (LC2 / Q20)
    # Subtest: Q20: ORM builder calls outside any migration directory are strong signals
    ok 1 - Q20: ORM builder calls outside any migration directory are strong signals
      ---
      duration_ms: 2.5505
      type: 'test'
      ...
    # Subtest: Q20: ORM class definitions and entity annotations are strong signals
    ok 2 - Q20: ORM class definitions and entity annotations are strong signals
      ---
      duration_ms: 0.1762
      type: 'test'
      ...
    # Subtest: Q20: embedded DDL and backfill scripts are strong signals
    ok 3 - Q20: embedded DDL and backfill scripts are strong signals
      ---
      duration_ms: 0.129
      type: 'test'
      ...
    # Subtest: migration directories are only hints
    ok 4 - migration directories are only hints
      ---
      duration_ms: 0.1947
      type: 'test'
      ...
    # Subtest: schema files and storage contracts are strong; UI code is not data impact
    ok 5 - schema files and storage contracts are strong; UI code is not data impact
      ---
      duration_ms: 0.6224
      type: 'test'
      ...
    1..5
ok 1 - data impact detection (LC2 / Q20)
  ---
  duration_ms: 4.585
  type: 'suite'
  ...
# Subtest: migration phase graph (LC8 / Q20)
    # Subtest: expand -> deploy -> backfill -> verify -> contract with contract prerequisites
    ok 1 - expand -> deploy -> backfill -> verify -> contract with contract prerequisites
      ---
      duration_ms: 0.3237
      type: 'test'
      ...
    # Subtest: a default verify step is inserted when none is declared
    ok 2 - a default verify step is inserted when none is declared
      ---
      duration_ms: 0.2063
      type: 'test'
      ...
    # Subtest: Q20: contraction may never run first or before verify; dependency order is checked
    ok 3 - Q20: contraction may never run first or before verify; dependency order is checked
      ---
      duration_ms: 0.5066
      type: 'test'
      ...
    # Subtest: irreversible steps are classified by id or description
    ok 4 - irreversible steps are classified by id or description
      ---
      duration_ms: 1.1735
      type: 'test'
      ...
    1..4
ok 2 - migration phase graph (LC8 / Q20)
  ---
  duration_ms: 2.6008
  type: 'suite'
  ...
# Subtest: recovery (LC9 / Q21)
    # Subtest: reversible steps rehearse apply/reverse without extra authorization
    ok 1 - reversible steps rehearse apply/reverse without extra authorization
      ---
      duration_ms: 0.1944
      type: 'test'
      ...
    # Subtest: Q21: irreversible steps need a forward repair or a verified recovery point; otherwise blocked
    ok 2 - Q21: irreversible steps need a forward repair or a verified recovery point; otherwise blocked
      ---
      duration_ms: 0.172
      type: 'test'
      ...
    # Subtest: Q21: an old binary is never rolled back onto a contracted schema
    ok 3 - Q21: an old binary is never rolled back onto a contracted schema
      ---
      duration_ms: 0.0978
      type: 'test'
      ...
    1..3
ok 3 - recovery (LC9 / Q21)
  ---
  duration_ms: 0.5954
  type: 'suite'
  ...
# Subtest: role profiles (MA1 / MA3)
    # Subtest: defaults: Claude roles resolve to Opus 5.5 (investigator Sonnet 5.5); GPT roles to the configured seat [T1-OPUS55-MODELS R5] [T1-EFF-REVIEW-CONFIG R3]
    ok 1 - defaults: Claude roles resolve to Opus 5.5 (investigator Sonnet 5.5); GPT roles to the configured seat [T1-OPUS55-MODELS R5] [T1-EFF-REVIEW-CONFIG R3]
      ---
      duration_ms: 1.1342
      type: 'test'
      ...
    # Subtest: reviewer and investigator are read-only; implementer gets write tools
    ok 2 - reviewer and investigator are read-only; implementer gets write tools
      ---
      duration_ms: 0.1856
      type: 'test'
      ...
    # Subtest: configured seats override defaults and carry pool/tools
    ok 3 - configured seats override defaults and carry pool/tools
      ---
      duration_ms: 0.5111
      type: 'test'
      ...
    # Subtest: MA3: a cross-family reviewer requirement flips the reviewer family only
    ok 4 - MA3: a cross-family reviewer requirement flips the reviewer family only
      ---
      duration_ms: 0.1213
      type: 'test'
      ...
    # Subtest: MA3: reviewer independence: read-only, not the author seat, cross-family when required
    ok 5 - MA3: reviewer independence: read-only, not the author seat, cross-family when required
      ---
      duration_ms: 0.1746
      type: 'test'
      ...
    # Subtest: MA3: the default GPT reviewer is read-only and differs from the default Claude implementer in provider and in model or pool
    ok 6 - MA3: the default GPT reviewer is read-only and differs from the default Claude implementer in provider and in model or pool
      ---
      duration_ms: 0.1376
      type: 'test'
      ...
    # Subtest: MA2: task effort is assessed from the task itself and never starts at the ladder top
    ok 7 - MA2: task effort is assessed from the task itself and never starts at the ladder top
      ---
      duration_ms: 0.3814
      type: 'test'
      ...
    1..7
ok 4 - role profiles (MA1 / MA3)
  ---
  duration_ms: 3.6736
  type: 'suite'
  ...
# Subtest: Claude defaults on Opus 5.5 (T1-OPUS55-MODELS acceptance 1 and 2)
    # Subtest: DEFAULT_MODELS.claude names claude-opus-5-5 for four roles and claude-sonnet-5-5 for the investigator [R5] [T1-EFF-REVIEW-CONFIG R3]
    ok 1 - DEFAULT_MODELS.claude names claude-opus-5-5 for four roles and claude-sonnet-5-5 for the investigator [R5] [T1-EFF-REVIEW-CONFIG R3]
      ---
      duration_ms: 0.2699
      type: 'test'
      ...
    # Subtest: the comment above DEFAULT_MODELS.claude names Opus 5.5 [R5]
    ok 2 - the comment above DEFAULT_MODELS.claude names Opus 5.5 [R5]
      ---
      duration_ms: 1.0238
      type: 'test'
      ...
    # Subtest: task effort over the Claude ladder reaches xhigh and never max [R5]
    ok 3 - task effort over the Claude ladder reaches xhigh and never max [R5]
      ---
      duration_ms: 0.6351
      type: 'test'
      ...
    1..3
ok 5 - Claude defaults on Opus 5.5 (T1-OPUS55-MODELS acceptance 1 and 2)
  ---
  duration_ms: 2.3151
  type: 'suite'
  ...
# Subtest: Claude defaults documentation (T1-OPUS55-MODELS acceptance 5)
    # Subtest: docs/OPERATIONS.md names claude-opus-5-5 as the Claude role default [R5]
    ok 1 - docs/OPERATIONS.md names claude-opus-5-5 as the Claude role default [R5]
      ---
      duration_ms: 2.7474
      type: 'test'
      ...
    # Subtest: docs/ARCHITECTURE.md names claude-opus-5-5 for the roles and the API provider [R5]
    ok 2 - docs/ARCHITECTURE.md names claude-opus-5-5 for the roles and the API provider [R5]
      ---
      duration_ms: 1.4998
      type: 'test'
      ...
    # Subtest: CHANGELOG.md carries the entry under Unreleased [R5]
    ok 3 - CHANGELOG.md carries the entry under Unreleased [R5]
      ---
      duration_ms: 1.8317
      type: 'test'
      ...
    1..3
ok 6 - Claude defaults documentation (T1-OPUS55-MODELS acceptance 5)
  ---
  duration_ms: 6.3251
  type: 'suite'
  ...
# Subtest: baselineEffort: the controller baseline rule (T1-ORCH-EFFORT-RULE acceptance 1 and 2)
    # Subtest: row (a) no diag, 1 path, no tier, no tdd, Claude: low [R1] [R2]
    ok 1 - row (a) no diag, 1 path, no tier, no tdd, Claude: low [R1] [R2]
      ---
      duration_ms: 6.1658
      type: 'test'
      ...
    # Subtest: row (b) as (a) with tdd: medium [R1] [R2]
    ok 2 - row (b) as (a) with tdd: medium [R1] [R2]
      ---
      duration_ms: 0.2793
      type: 'test'
      ...
    # Subtest: row (c) no diag, 3 paths, tier S, tdd, Claude: medium [R1] [R2]
    ok 3 - row (c) no diag, 3 paths, tier S, tdd, Claude: medium [R1] [R2]
      ---
      duration_ms: 0.2135
      type: 'test'
      ...
    # Subtest: row (c) diag, 3 paths, tier S, tdd, Claude: high [R1] [R2]
    ok 4 - row (c) diag, 3 paths, tier S, tdd, Claude: high [R1] [R2]
      ---
      duration_ms: 2.2604
      type: 'test'
      ...
    # Subtest: row (d) diag, 3 paths, tier S, no tdd, Claude: medium [R1] [R2]
    ok 5 - row (d) diag, 3 paths, tier S, no tdd, Claude: medium [R1] [R2]
      ---
      duration_ms: 0.2164
      type: 'test'
      ...
    # Subtest: row (d) diag, 4 paths, tier S, no tdd, Claude: high [R1] [R2]
    ok 6 - row (d) diag, 4 paths, tier S, no tdd, Claude: high [R1] [R2]
      ---
      duration_ms: 0.1281
      type: 'test'
      ...
    # Subtest: row (e) diag, 4 paths, tier 1, no tdd, Claude: medium [R1] [R2]
    ok 7 - row (e) diag, 4 paths, tier 1, no tdd, Claude: medium [R1] [R2]
      ---
      duration_ms: 0.0997
      type: 'test'
      ...
    # Subtest: row (e) diag, 4 paths, tier S, no tdd, Claude: high [R1] [R2]
    ok 8 - row (e) diag, 4 paths, tier S, no tdd, Claude: high [R1] [R2]
      ---
      duration_ms: 0.0906
      type: 'test'
      ...
    # Subtest: row (e) diag, 4 paths, tier 0, no tdd, Claude: medium [R1] [R2]
    ok 9 - row (e) diag, 4 paths, tier 0, no tdd, Claude: medium [R1] [R2]
      ---
      duration_ms: 0.4866
      type: 'test'
      ...
    # Subtest: row (e) diag, 4 paths, no tier, no tdd, Claude: medium [R1] [R2]
    ok 10 - row (e) diag, 4 paths, no tier, no tdd, Claude: medium [R1] [R2]
      ---
      duration_ms: 0.1993
      type: 'test'
      ...
    # Subtest: row (f) diag, 3 paths, tier S, no tdd, Claude: medium [R1] [R2]
    ok 11 - row (f) diag, 3 paths, tier S, no tdd, Claude: medium [R1] [R2]
      ---
      duration_ms: 0.1155
      type: 'test'
      ...
    # Subtest: row (f) diag, 3 paths, tier S, tdd, Claude: high [R1] [R2]
    ok 12 - row (f) diag, 3 paths, tier S, tdd, Claude: high [R1] [R2]
      ---
      duration_ms: 0.1098
      type: 'test'
      ...
    # Subtest: row (g) diag, 4 paths, tier S, tdd, Claude: high [R1] [R2]
    ok 13 - row (g) diag, 4 paths, tier S, tdd, Claude: high [R1] [R2]
      ---
      duration_ms: 0.079
      type: 'test'
      ...
    # Subtest: row (g) diag, 4 paths, tier S, tdd, GPT: medium [R1] [R2]
    ok 14 - row (g) diag, 4 paths, tier S, tdd, GPT: medium [R1] [R2]
      ---
      duration_ms: 0.0616
      type: 'test'
      ...
    # Subtest: row (g) diag, 4 paths, tier S, tdd, the ladder medium alone: medium [R1] [R2]
    ok 15 - row (g) diag, 4 paths, tier S, tdd, the ladder medium alone: medium [R1] [R2]
      ---
      duration_ms: 0.0629
      type: 'test'
      ...
    # Subtest: row (h) as (b), GPT: low [R1] [R2]
    ok 16 - row (h) as (b), GPT: low [R1] [R2]
      ---
      duration_ms: 0.0985
      type: 'test'
      ...
    # Subtest: row (i) diag, 3 paths, tier S, tdd, the ladder low, medium, high: medium [R1] [R2]
    ok 17 - row (i) diag, 3 paths, tier S, tdd, the ladder low, medium, high: medium [R1] [R2]
      ---
      duration_ms: 0.0588
      type: 'test'
      ...
    1..17
ok 7 - baselineEffort: the controller baseline rule (T1-ORCH-EFFORT-RULE acceptance 1 and 2)
  ---
  duration_ms: 11.0939
  type: 'suite'
  ...
# Subtest: GPT defaults on gpt-6.2-sol (T0-ROLES-GPT-62-SOL acceptance 1 and 2)
    # Subtest: DEFAULT_MODELS.gpt names openai and gpt-6.2-sol for the five roles [R1]
    ok 1 - DEFAULT_MODELS.gpt names openai and gpt-6.2-sol for the five roles [R1]
      ---
      duration_ms: 0.1501
      type: 'test'
      ...
    # Subtest: resolveRoleProfile gives gpt-6.2-sol for each role of the gpt family, and a configured reviewer model replaces it [R1]
    ok 2 - resolveRoleProfile gives gpt-6.2-sol for each role of the gpt family, and a configured reviewer model replaces it [R1]
      ---
      duration_ms: 0.1463
      type: 'test'
      ...
    1..2
ok 8 - GPT defaults on gpt-6.2-sol (T0-ROLES-GPT-62-SOL acceptance 1 and 2)
  ---
  duration_ms: 0.3684
  type: 'suite'
  ...
# Subtest: coordination/reconcile (Q18 operation recovery)
    # Subtest: records intent durably before anything is issued
    ok 1 - records intent durably before anything is issued
      ---
      duration_ms: 33.7795
      type: 'test'
      ...
    # Subtest: reconcile keeps UNKNOWN explicit when the provider cannot resolve the outcome
    ok 2 - reconcile keeps UNKNOWN explicit when the provider cannot resolve the outcome
      ---
      duration_ms: 31.0517
      type: 'test'
      ...
    # Subtest: reconcile reports running with the provider id and keeps it unresolved
    ok 3 - reconcile reports running with the provider id and keeps it unresolved
      ---
      duration_ms: 13.6865
      type: 'test'
      ...
    # Subtest: unresolved() lists intended/issued/running/UNKNOWN and nothing terminal
    ok 4 - unresolved() lists intended/issued/running/UNKNOWN and nothing terminal
      ---
      duration_ms: 50.8025
      type: 'test'
      ...
    # Subtest: findDuplicate detects an equivalent in-flight operation (same target + candidate, honouring idempotency keys)
    ok 5 - findDuplicate detects an equivalent in-flight operation (same target + candidate, honouring idempotency keys)
      ---
      duration_ms: 18.9651
      type: 'test'
      ...
    # Subtest: unattended external mutations need an idempotency key or a status lookup
    ok 6 - unattended external mutations need an idempotency key or a status lookup
      ---
      duration_ms: 0.2774
      type: 'test'
      ...
    # Subtest: an intent that omits externallyVisible is treated as externally visible (fail closed)
    ok 7 - an intent that omits externallyVisible is treated as externally visible (fail closed)
      ---
      duration_ms: 0.0933
      type: 'test'
      ...
    # Subtest: unknown operation ids throw
    ok 8 - unknown operation ids throw
      ---
      duration_ms: 3.8294
      type: 'test'
      ...
    1..8
ok 9 - coordination/reconcile (Q18 operation recovery)
  ---
  duration_ms: 157.4034
  type: 'suite'
  ...
# Subtest: recordIntent refuses a record the ledger cannot read (T0-OPS-INTENT-KIND)
    # Subtest: writes no file for an unsupported kind, and the existing record stays readable
    ok 1 - writes no file for an unsupported kind, and the existing record stays readable
      ---
      duration_ms: 3.4658
      type: 'test'
      ...
    1..1
ok 10 - recordIntent refuses a record the ledger cannot read (T0-OPS-INTENT-KIND)
  ---
  duration_ms: 4.4392
  type: 'suite'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 1: the library exports neither MAX_LIFECYCLE_REPAIR_CYCLES nor resetRepoIdentityCache [R1] [R4]
ok 11 - T1-SWEEP-DEAD-CODE acceptance 1: the library exports neither MAX_LIFECYCLE_REPAIR_CYCLES nor resetRepoIdentityCache [R1] [R4]
  ---
  duration_ms: 1.0683
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 3: the README Limits table states the lifecycle repair bound as unenforced [R1] [T0-README-PLAIN R4]
ok 12 - T1-SWEEP-DEAD-CODE acceptance 3: the README Limits table states the lifecycle repair bound as unenforced [R1] [T0-README-PLAIN R4]
  ---
  duration_ms: 1.7333
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 4: a config that still carries cardPolicy parses and drops it [R2]
ok 13 - T1-SWEEP-DEAD-CODE acceptance 4: a config that still carries cardPolicy parses and drops it [R2]
  ---
  duration_ms: 5.8142
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 5: targetSelection config is refused; arg, env and none parse [R3]
ok 14 - T1-SWEEP-DEAD-CODE acceptance 5: targetSelection config is refused; arg, env and none parse [R3]
  ---
  duration_ms: 2.0187
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 6: the obsolete script and the two duplicate plan copies are deleted; the transfer manifest stays [R5]
ok 15 - T1-SWEEP-DEAD-CODE acceptance 6: the obsolete script and the two duplicate plan copies are deleted; the transfer manifest stays [R5]
  ---
  duration_ms: 0.3789
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 7: the CHANGELOG names the card, the removed exports, the dropped field and the refused value [R6]
ok 16 - T1-SWEEP-DEAD-CODE acceptance 7: the CHANGELOG names the card, the removed exports, the dropped field and the refused value [R6]
  ---
  duration_ms: 1.1845
  type: 'test'
  ...
# Subtest: T1-SWEEP2-DUPLICATES acceptance 1: the library exports none of the seven copies and keeps the production rules; CardRunner has no classify or newId [R1] [R2]
ok 17 - T1-SWEEP2-DUPLICATES acceptance 1: the library exports none of the seven copies and keeps the production rules; CardRunner has no classify or newId [R1] [R2]
  ---
  duration_ms: 0.1551
  type: 'test'
  ...
# Subtest: T1-SWEEP2-DUPLICATES acceptance 6: the traceability rows cite the production code and the new tests; the CHANGELOG names the card and the nine removed names [R5]
ok 18 - T1-SWEEP2-DUPLICATES acceptance 6: the traceability rows cite the production code and the new tests; the CHANGELOG names the card and the nine removed names [R5]
  ---
  duration_ms: 1.8748
  type: 'test'
  ...
# Subtest: T1-SWEEP2-TEST-ONLY acceptance 1: the library exports none of the eight test-only names and keeps the production entry points; the Claude API provider always omits thinking [R1]
ok 19 - T1-SWEEP2-TEST-ONLY acceptance 1: the library exports none of the eight test-only names and keeps the production entry points; the Claude API provider always omits thinking [R1]
  ---
  duration_ms: 0.4597
  type: 'test'
  ...
# Subtest: T1-SWEEP2-TEST-ONLY acceptance 4: the rows of the uncalled pure checks say the loop does not call them; ship.ts names classifyCiFailure as the decoder; the CHANGELOG names the card [R4] [R5]
ok 20 - T1-SWEEP2-TEST-ONLY acceptance 4: the rows of the uncalled pure checks say the loop does not call them; ship.ts names classifyCiFailure as the decoder; the CHANGELOG names the card [R4] [R5]
  ---
  duration_ms: 1.8254
  type: 'test'
  ...
# Subtest: T0-STALE-DOCS-REMOVE acceptance 1: the dated project snapshot and the v3 plan archive are gone, and nothing live names them [R1] [R2]
ok 21 - T0-STALE-DOCS-REMOVE acceptance 1: the dated project snapshot and the v3 plan archive are gone, and nothing live names them [R1] [R2]
  ---
  duration_ms: 1.0847
  type: 'test'
  ...
# Subtest: T0-SWEEP3-METHODS acceptance 1: GitProbe, GhProbe and LeaseStore lose the four test-only methods and keep the others [R1] [R2]
ok 22 - T0-SWEEP3-METHODS acceptance 1: GitProbe, GhProbe and LeaseStore lose the four test-only methods and keep the others [R1] [R2]
  ---
  duration_ms: 0.2224
  type: 'test'
  ...
# Subtest: T0-SWEEP3-METHODS acceptance 2: the changelog fragment names the four removed methods [R5]
ok 23 - T0-SWEEP3-METHODS acceptance 2: the changelog fragment names the four removed methods [R5]
  ---
  duration_ms: 0.6609
  type: 'test'
  ...
# Subtest: T0-SWEEP3-AMEND-ROUTE acceptance 1: the library drops routeAmendment and keeps mapRevision and droppedCards; amendments.ts names no route [R1] [R2]
ok 24 - T0-SWEEP3-AMEND-ROUTE acceptance 1: the library drops routeAmendment and keeps mapRevision and droppedCards; amendments.ts names no route [R1] [R2]
  ---
  duration_ms: 0.3033
  type: 'test'
  ...
# Subtest: T0-SWEEP3-AMEND-ROUTE acceptance 2: row Q5 says no command selects among the five routes; the legend defines partial with implementation; the fragment names the card [R4] [R5] [R7]
ok 25 - T0-SWEEP3-AMEND-ROUTE acceptance 2: row Q5 says no command selects among the five routes; the legend defines partial with implementation; the fragment names the card [R4] [R5] [R7]
  ---
  duration_ms: 0.6263
  type: 'test'
  ...
# Subtest: T0-SWEEP3-PURE-CHECKS acceptance 1: the library drops the three pure checks and keeps their neighbours [R1] [R2]
not ok 26 - T0-SWEEP3-PURE-CHECKS acceptance 1: the library drops the three pure checks and keeps their neighbours [R1] [R2]
  ---
  duration_ms: 0.7933
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SWEEP3-PURE-CHECKS\\tests\\surface\\removed-surface.test.ts:184:1'
  failureType: 'testCodeFailure'
  error: |-
    unattendedMutationAllowed is not exported
    
    true !== false
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: false
  actual: true
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SWEEP3-PURE-CHECKS/tests/surface/removed-surface.test.ts:185:111)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-SWEEP3-PURE-CHECKS acceptance 2: rows MA3, LC4 and LC9 say what no code checks; no row calls a check uncalled [R3]
not ok 27 - T0-SWEEP3-PURE-CHECKS acceptance 2: rows MA3, LC4 and LC9 say what no code checks; no row calls a check uncalled [R3]
  ---
  duration_ms: 0.5177
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SWEEP3-PURE-CHECKS\\tests\\surface\\removed-surface.test.ts:189:1'
  failureType: 'testCodeFailure'
  error: |-
    row MA3
    + actual - expected
    
    + '| MA3 reviewer independence and resource bounds | `src/core/roles.ts` (`reviewerIndependent`), `src/coordination/review-queue.ts` | `tests/core/roles.test.ts` | partial: `reviewerIndependent` exists as a pure function the loop does not call |'
    - "| MA3 reviewer independence and resource bounds | `src/core/roles.ts` (`resolveRoleProfile`), `src/coordination/review-queue.ts` | `tests/core/roles.test.ts` | partial: no code compares the reviewer's profile with the author's (card T0-SWEEP3-PURE-CHECKS removed `reviewerIndependent`, which the loop never called) |"
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: "| MA3 reviewer independence and resource bounds | `src/core/roles.ts` (`resolveRoleProfile`), `src/coordination/review-queue.ts` | `tests/core/roles.test.ts` | partial: no code compares the reviewer's profile with the author's (card T0-SWEEP3-PURE-CHECKS removed `reviewerIndependent`, which the loop never called) |"
  actual: '| MA3 reviewer independence and resource bounds | `src/core/roles.ts` (`reviewerIndependent`), `src/coordination/review-queue.ts` | `tests/core/roles.test.ts` | partial: `reviewerIndependent` exists as a pure function the loop does not call |'
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SWEEP3-PURE-CHECKS/tests/surface/removed-surface.test.ts:196:40)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-SWEEP3-PURE-CHECKS acceptance 3: the changelog fragment names the three removed checks [R4]
not ok 28 - T0-SWEEP3-PURE-CHECKS acceptance 3: the changelog fragment names the three removed checks [R4]
  ---
  duration_ms: 0.2153
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SWEEP3-PURE-CHECKS\\tests\\surface\\removed-surface.test.ts:200:1'
  failureType: 'testCodeFailure'
  error: |-
    the changelog fragment exists
    
    false !== true
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: true
  actual: false
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SWEEP3-PURE-CHECKS/tests/surface/removed-surface.test.ts:201:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..28
# tests 71
# suites 10
# pass 68
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 588.0321
```

### Guard sweep

This card adds no guard. It removes three functions and adds no bound, comparison, filter or early return. The new tests compare whole rows, export names and the fragment text against literals.
