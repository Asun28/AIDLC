---
id: T0-JOURNAL-PAYLOAD-CARD
title: "`src/loop/card-runner.ts` reads journal payload keys through `src/core/types.ts`"
status: merged
branch: T0-JOURNAL-PAYLOAD-CARD
worktree: D:\wt\AIDLC\T0-JOURNAL-PAYLOAD-CARD
allow_paths:
  - src/loop/card-runner.ts
  - tests/surface/task-ps1-argv.test.ts
  - changelog.d/T0-JOURNAL-PAYLOAD-CARD.md
  - specs/tasks/T0-JOURNAL-PAYLOAD-CARD.md
dod_command: npm run typecheck && node --test tests/surface/task-ps1-argv.test.ts tests/core/journal-payload.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/side-write-faults.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/takeover-foreign-line.test.ts tests/scenarios/takeover-done-goal.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the same state, clock and session, `CardRunner` shall write the records, journal lines and lease files, and return the results, that it gives on the base.
  - R2. Of the `.ts` files under `src/`, only `src/core/types.ts` shall hold a string literal whose value is `eventKey`, `operationId` or `leaseGeneration`.
  - R3. `changelog.d/T0-JOURNAL-PAYLOAD-CARD.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/task-ps1-argv.test.ts`, new test `T0-JOURNAL-PAYLOAD-CARD acceptance 1`, with `sourceFiles`, `parse` and `holdsLiteral`. The files under `src/` that hold one of the three literals are `['src/core/types.ts']`. [R2] [dod arm 2]
  - 2. The base tests of the DoD files pass with no line changed, `fault-points.test.ts` and the takeover rows of `two-windows.test.ts:296-307` among them. [R1] [dod arm 2]
  - 3. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R3] [dod arm 2]
  - 4. RED receipt: the complete raw TAP of item 1 on the base, main with T0-JOURNAL-PAYLOAD-GOAL merged; it fails. [R2]
  - 5. Reviewer-verified against the diff. `journalHolds` leaves; `owedWith` and `owedDue` call `journalHoldsOwed`. `owe` returns `cardOwedEvent(randomUUID(), type, goal.generation, data)`. `owedDue` and the ship intent check call `operationIdOf`. The takeover calls `leaseEventFor`, and `takeoverIntentFor` with `card-takeover-intent`, the key, `existing.generation`, `existing.acquiredAt` and `me`. Writers do not change. [R1]
depends_on: [T0-JOURNAL-PAYLOAD-GOAL]
budget: 45
tdd: true
sweep: "Main fc44690b, `src/loop/card-runner.ts`, from the quoted-key grep of T0-JOURNAL-PAYLOAD-AUDIT: `journalHolds` `:208-215` (callers `:1045`, `:1050`), `owe` `:1035-1039`, `owedDue` `:1050`, takeover `events` `:1446`, intent lookup `:1461-1464`, ship intent check `:1922`. `randomUUID` stays imported (`:2682`, `:3299`)."
forbid: [network, credentials]
non_goals:
  - "a writer change; readers of other keys, such as `previousOwner` (`:1465`)"
  - "the journal hash check of issue 549: T0-JOURNAL-PAYLOAD-AUDIT acceptance 6"
hygiene: "Checked 2026-12-07 against the fifteen newest lessons, T0-REVIEW-EVIDENCE-IDS to T0-LOCK-ORDER-HARNESS. card-runner.ts is in the verify-card-run-writes coverage record: fault-points.test.ts is in the DoD, which exceeds the 540 s loop-run limit; run it in the background first (T0-SHIP-READ-TIMEOUTS). The DoD holds every text reader of card-runner.ts (T0-GATE-LINE-CORE). Complete RED TAP, TEMP outside the user profile (T0-SWEEP3-METHODS). Overlap: card-runner.ts with T0-WORKTREE-PATH-ONE, T0-SHIP-CI-WAIT-RESULTS, -ON, T0-EFFORT-LADDER-ONE, T0-LEASE-RULES-LOOP. Base DoD without fault-points: 25 s. Issue 549, card 3 of 3."
---

# T0-JOURNAL-PAYLOAD-CARD

## Deliverable
The card runner reads payload keys through `src/core/types.ts`, so that file alone names `eventKey`, `operationId` or `leaseGeneration` as a string under `src/`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/task-ps1-argv.test.ts tests/core/journal-payload.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/side-write-faults.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/takeover-foreign-line.test.ts tests/scenarios/takeover-done-goal.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; every base test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/loop/card-runner.ts` | 26 |
| `tests/surface/task-ps1-argv.test.ts` | 6 |
| Changelog fragment | 1 |
| Margin | 12 |

## PR summary

### What
The card runner reads the `eventKey`, `operationId` and `leaseGeneration` journal keys through the helpers of `src/core/types.ts`. No other file under `src/` names these keys as strings now. Behaviour does not change.

### Why / Intent
Issue 549, card 3 of 3. One file names each payload key, so a key rename changes one place. Cards T0-JOURNAL-PAYLOAD-AUDIT and T0-JOURNAL-PAYLOAD-GOAL added the helpers and moved the audit and the controller.

### How / Behaviour
The local `journalHolds` function is removed; `owedWith` and `owedDue` call `journalHoldsOwed`. `owe` returns `cardOwedEvent`. The takeover lookup calls `leaseEventFor` and `takeoverIntentFor`, and `owedDue` and the ship intent check call `operationIdOf`.

### System impact
The records, journal lines and lease files stay the same.
CLI/API/state compatibility: Not applicable: no command, option, key or record changes.
Performance and resource lifetime: Not applicable: the same journal reads run; only the comparisons move into functions.
Concurrency and locking: Not applicable: no lock or write order changes.

### Security
The change moves comparisons only.
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input; journal data goes through the same comparisons.
Secrets and personal data: Not applicable: nothing new reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
One new surface test checks that only `src/core/types.ts` holds the three key literals under `src/`.
Failure cases: the takeover, owed-event and ship-intent scenario tests pass with no line changed; three call-site mutants fail them.
Evidence and verification limits: the DoD result and the RED receipt are in the Attempt evidence section of the card. CI runs the full suite and the build.

### Risk
Low. The helpers hold the same conditions as the removed code, and the base tests pass unchanged.
Failure and detection: a wrong helper call shows as a failed takeover or owed-event scenario test.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T0-JOURNAL-PAYLOAD-CARD, goal g-20261206215335-3ab647, issue 549.

### Docs
Not applicable: no command, file or flag changes; `changelog.d/T0-JOURNAL-PAYLOAD-CARD.md` records the change.

## Attempt evidence

Attempt 1, 2026-12-07 UTC, Windows 11, Node 22, base origin/main cc06d961. Effort: medium. TEMP and TMP: default. Commits: RED test c7ece232, implementation and card text after it.

The sweep names main fc44690b. On cc06d961 the sites are: `journalHolds` `:208-215`, `owe` `:1030-1032`, `owedWith` `:1039`, `owedDue` `:1044`, takeover `events` `:1443`, intent lookup `:1458-1461`, ship intent check `:1919`. T0-LEASE-RULES-LOOP (PR 848) and earlier PRs moved them by a few lines; no site changed form. `randomUUID` stays imported (`:2679`, `:3296` on the base).

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/task-ps1-argv.test.ts` `T0-JOURNAL-PAYLOAD-CARD acceptance 1` | pass |
| 2 | DoD run below; `git diff cc06d961 -- tests/` adds 5 lines and deletes none | pass |
| 3 | `changelog.d/T0-JOURNAL-PAYLOAD-CARD.md`; `changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |
| 4 | RED receipt below: item 1 fails on cc06d961 with `src/loop/card-runner.ts` as the extra holder | pass |
| 5 | Diff: `journalHolds` removed; `owedWith` and `owedDue` call `journalHoldsOwed`; `owe` returns `cardOwedEvent(randomUUID(), type, goal.generation, data)`; `owedDue` and the ship intent check call `operationIdOf`; the takeover calls `leaseEventFor` and `takeoverIntentFor(e, 'card-takeover-intent', { resource: key, generation: existing.generation, acquiredAt: existing.acquiredAt, owner: me })`; writers unchanged | reviewer |

Budget (added plus deleted outside the card file, `git diff --numstat cc06d961`): `card-runner.ts` 27, `task-ps1-argv.test.ts` 5, changelog 1: 33 of 45.

### Guard sweep

The change adds no guard: each condition moves into a `types.ts` helper that T0-JOURNAL-PAYLOAD-AUDIT and T0-JOURNAL-PAYLOAD-GOAL swept. To show the call sites are covered, a script file outside the worktree applied each mutant to `src/loop/card-runner.ts`, ran the named files and restored the file.

| Call site | Mutant | Failing rows |
|---|---|---|
| M1 `takeoverIntentFor` kind | `'card-takeover-intentX'` | takeover-foreign-line acceptance 2 (two rows); two-windows T0-CARD-TAKEOVER command, T0-CARD-TAKEOVER-2 across goals |
| M2 ship intent check | `operationIdOf(e.data) !== opId` | op-intent-dup: the next ship continues under the merge intent a failed ship left (4 fail) |
| M3 `leaseEventFor` generation | `generation + 1` | takeover-foreign-line acceptance 2 (two rows), acceptance 4; two-windows: 4 rows (7 fail) |

### DoD

The card's `dod_command` on 67891952, run by hand in the background: `npm run typecheck` exits 0, then `node --test` of the twenty files.

```text
# tests 375
# suites 25
# pass 375
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 233489.1816
exit 0, 254 s wall time
```

### RED receipt

`node --test --test-name-pattern "T0-JOURNAL-PAYLOAD-CARD" tests/surface/task-ps1-argv.test.ts` with the new test on the base sources cc06d961 (RED commit c7ece232); exit 1. Complete raw TAP:

```text
TAP version 13
# Subtest: T0-JOURNAL-PAYLOAD-CARD acceptance 1: of the src files only src/core/types.ts holds an eventKey, operationId or leaseGeneration literal [R2]
not ok 1 - T0-JOURNAL-PAYLOAD-CARD acceptance 1: of the src files only src/core/types.ts holds an eventKey, operationId or leaseGeneration literal [R2]
  ---
  duration_ms: 932.6037
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-JOURNAL-PAYLOAD-CARD\\tests\\surface\\task-ps1-argv.test.ts:90:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        'src/core/types.ts',
    +   'src/loop/card-runner.ts'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'src/core/types.ts'
  actual:
    0: 'src/core/types.ts'
    1: 'src/loop/card-runner.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-JOURNAL-PAYLOAD-CARD/tests/surface/task-ps1-argv.test.ts:92:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..1
# tests 1
# suites 0
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1563.0951
```
