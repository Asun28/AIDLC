---
id: T0-INTAKE-BUSY-CARD-HELD
title: "`aidlc goal new` refuses a card that another open goal lists, naming that goal, its state and its goal lease"
status: merged
branch: T0-INTAKE-BUSY-CARD-HELD
worktree: D:\wt\AIDLC\T0-INTAKE-BUSY-CARD-HELD
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/goal-card-busy.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-INTAKE-BUSY-CARD-HELD.md
  - specs/tasks/T0-INTAKE-BUSY-CARD-HELD.md
dod_command: npm run typecheck && node --test tests/scenarios/goal-card-busy.test.ts tests/scenarios/goal-merged-card.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/ask-reclassify.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/goal-card-reason.test.ts tests/scenarios/intake-target.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/registry-per-call.test.ts tests/core/goal-machine.test.ts tests/scenarios/directive-base.test.ts tests/surface/enum-once.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a request not routed as `card-amendment` gives a card that a goal record with `terminal` false lists in `cards`, in any state, `createGoal` shall throw before it writes a goal, a lease or a journal record.
  - R2. WHEN such a card also has `status: merged` in the registry, `createGoal` shall throw the merged-card text of the base and no R3 text.
  - R3. The refusal shall give, per such goal G, `card <C> is held by goal <G> (<state>, <lease>): continue it there with aidlc next --goal <G>`.
  - R4. `<lease>` shall describe G's goal lease at the intake clock: `lease of session <S> until <expiresAt>` when `leaseLive`, `lease of session <S> expired at <expiresAt>` when unreleased and past, `lease of session <S> released`, or `no lease`.
  - R5. The refusal shall be one error that joins every R3 text with `; `, cards in the order of the goal's cards, then goals in `listGoals` order.
  - R6. WHEN a request is routed as `card-amendment`, `createGoal` shall create its goal as on the base, whatever goal holds its card.
  - R7. A new paragraph after the T0-GOAL-MERGED-CARD paragraph of `docs/OPERATIONS.md` shall state that (a) intake refuses a card an open goal lists, before any write, (b) naming that goal, its state and lease, and (c) exempting `card-amendment`.
  - R8. `changelog.d/T0-INTAKE-BUSY-CARD-HELD.md` shall hold one line that states the deliverable.
  - R9. A new paragraph after the intake paragraph of `docs/ARCHITECTURE.md`, Goal state machine, shall state that (a) `createGoal` refuses a card an open goal lists, before any write, and (b) exempts `card-amendment`.
acceptance:
  - 1. `tests/scenarios/goal-card-busy.test.ts`, new, test `T0-INTAKE-BUSY-CARD-HELD acceptance 1`. Goal A by `goalForCards(fx, ['T0-A'])` as `actorA`. As `actorB`, `createGoal` with `cards: ['T0-A']` and the text `Fix the thing`, and with the text `implement T0-A` alone, each throws exactly the R3 text with `(RUN, lease of session win-A until <A's expiresAt>)`. `listGoals()` stays `[A]`, and the journal and lease directories keep their file names and bytes. [R1] [R3] [R4] [dod arm 2]
  - 2. Same file, test `acceptance 2`, each refused with its whole R3 text and nothing written: the clock at `expiresAt` (`until`); the request as `actorA`; the clock 1 ms past `expiresAt` (`expired at`); A's lease released by `fx.leases.release` (`released`); its lease file removed (`no lease`); A rewritten with `state: 'STOP'` and `terminal: false` (`(STOP, `). With `T0-A` also `status: merged` in the registry, the base merged-card text exactly. [R1] [R2] [R4] [dod arm 2]
  - 3. Same file, test `acceptance 3`. `cards: ['T0-B', 'T0-A']`; `T0-B` held by goal B; `T0-A` held by goal A1 and, one minute later, by goal A2, which gets it by `cards-projected` after an intake with no card. The error message equals B's R3 text, A2's and A1's, joined by `; `. [R5] [dod arm 2]
  - 4. Same file, test `acceptance 4`, each created as on the base: A terminal (`report` `cancel`) holding `T0-A`; A open on `T0-B` only; the text `build the hello feature` with no `cards` while A holds `T0-A`; the text `reword the card text of T0-A` while A holds `T0-A` (routing `card-amendment`, `cards` `['T0-A']`). [R1] [R6] [dod arm 2]
  - 5. RED receipt: the complete raw TAP of the tests of items 1 to 3 on the base; each fails because `createGoal` returns a goal. [R1] [R3] [R4] [R5]
  - 6. The base tests of the DoD files pass with no line changed; card T0-INTAKE-BUSY-CARD-SETUPS gave their setups a card that no open goal lists. [R1] [R6] [dod arm 2]
  - 7. Guard sweep in the attempt evidence. Each row is one edit, run alone against `goal-card-busy.test.ts`, then restored by copy. G1: the predicate on `state` in place of `terminal`; fails item 2 (`STOP`). G2: terminal goals not skipped; fails item 4. G3: an expired or released lease admits the request; fails item 2. G4: the check after the lease claim; fails item 1. G5: the check before the merged-card refusal; fails item 2. G6: `card-amendment` not exempted; fails item 4. [R1] [R2] [R4] [R6] [dod arm 2]
  - 8. Reviewer-verified against the diff: the OPERATIONS paragraph states R7 (a) to (c), the ARCHITECTURE paragraph states R9 (a) and (b), and no other paragraph of either file changes. `tests/surface/prose.test.ts` passes in the typecheck, and `goal-card-count.test.ts` acceptance 3 still finds its ARCHITECTURE sentences. [R7] [R9] [dod arm 1] [dod arm 2]
  - 9. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R8] [dod arm 2]
depends_on: [T0-INTAKE-BUSY-CARD-SETUPS]
budget: 125
tdd: true
sweep: "Main 5882b793. `createGoalInScope` `src/loop/controller.ts:174`: `explicitCards` `:187`, the merged-card refusal `:189-190`, the goal lease claim `:244`. `GoalStore.listGoals` `src/state/goal-store.ts:84` sorts newest `createdAt` first. `leaseLive` `src/core/types.ts:1253`; the goal lease is read as `controller.ts:295` does. A trial of both guards over the full suite on 2026-12-07 refused the setups of ten tests and no other; card T0-INTAKE-BUSY-CARD-SETUPS changes them. `docs/OPERATIONS.md:135` is the T0-GOAL-MERGED-CARD paragraph; no test pins it."
forbid: [network, a GitHub call, a flag or environment variable that skips the refusal, deleting or weakening an existing test]
non_goals:
  - "a card with a verified merge in a card run: card T0-INTAKE-BUSY-CARD-MERGED"
  - "a card added by `cards-projected`, `aidlc goal amend`, `goal repair` or `goal resume`: intake only"
  - "taking over, continuing or cancelling the holding goal"
  - "the registry merged-card guard and its text (card T0-GOAL-MERGED-CARD)"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-TEMP-CHECKOUT-EVALS to T0-CONFIG-DEFAULTS-ONE. Items 1 to 3 compare whole messages. Item 7 sweeps each clause of the guard (T0-JOURNAL-PAYLOAD-AUDIT). Bind actor literals to consts (T0-LEASE-RULES-CORE). Fixed clock `T0`, no real sleep. Wait for the DoD exit; edit no test while a run reads it; cite the loop-run DoD time and check `loopDod.timedOut` (T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. No new module or export; no whole-tree scan. The guard reads every goal record once per intake (`listGoals`) and one goal lease per holding goal. No verify-card-run-writes file changes. Each doc paragraph is a new line, so it does not touch `docs/ARCHITECTURE.md:52`, which T0-INTAKE-ROUTE-FACTS changes. Overlap: `controller.ts` with T0-INTAKE-ROUTE-FACTS (todo, the lines above the guard: merge-sync before R3) and T0-CLI-PROTOCOLS-TAKEOVER (todo, another method). Issue 663: this card and T0-INTAKE-BUSY-CARD-MERGED replace the parked draft T0-GOAL-CARD-BUSY (`_local/drafts/`), held for its 230-line budget."
---

# T0-INTAKE-BUSY-CARD-HELD

From issue 663, case 1. Card 2 of 3: after T0-INTAKE-BUSY-CARD-SETUPS, before T0-INTAKE-BUSY-CARD-MERGED.

## Deliverable
`aidlc goal new` refuses a card that another open goal lists, before any write, and names that goal, its state and its goal lease.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/goal-card-busy.test.ts tests/scenarios/goal-merged-card.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/ask-reclassify.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/goal-card-reason.test.ts tests/scenarios/intake-target.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/registry-per-call.test.ts tests/core/goal-machine.test.ts tests/scenarios/directive-base.test.ts tests/surface/enum-once.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the tests of items 1 to 3 fail on the base and pass after; item 4 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/loop/controller.ts` (guard, lease phrase) | 26 |
| `tests/scenarios/goal-card-busy.test.ts` | 85 |
| `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md` | 4 |
| Changelog fragment | 1 |
| Margin | 9 |

## PR summary

### What
`aidlc goal new` now refuses a card that another open goal lists. The error names each holding goal, its state and its goal lease. Before, intake opened a second goal on the same card.

### Why / Intent
Issue 663, case 1. Card 2 of 3, after T0-INTAKE-BUSY-CARD-SETUPS. Two goals on one card run two card runs against one branch. Taking over or cancelling the holder is out of scope: the message points to `aidlc next --goal <id>`.

### How / Behaviour
`createGoalInScope` reads `listGoals` once and keeps the goals with `terminal` false. Each card of the request that such a goal lists gives one text: `card <C> is held by goal <G> (<state>, <lease>): continue it there with aidlc next --goal <G>`. The texts join with `; ` into one error. The check runs after the merged-card refusal and before the goal lease claim. A `card-amendment` request skips it.

### System impact
CLI/API/state compatibility: `aidlc goal new` fails where it opened a duplicate goal before. No option, key or record changes.
Performance and resource lifetime: one `listGoals` read per intake with a card, and one lease read per holding goal. No write.
Concurrency and locking: Not applicable: the check takes no lock. Two intakes at the same moment can still both pass it.

### Security
Permissions and trust boundaries: Not applicable: no new path or command.
Untrusted input: Not applicable: the check reads only goal and lease records that aidlc wrote.
Secrets and personal data: the error names a session id, which `aidlc goal status` already shows.
Dependency changes: Not applicable: none.

### Tests and review
`tests/scenarios/goal-card-busy.test.ts` is new. Acceptance 1 to 3 check the whole error text and that no goal, journal or lease file changes. Acceptance 4 checks the four cases that still open a goal.
Failure cases: each lease phrase, a non-terminal STOP holder, a merged card, and several holders. The guard sweep loosened each of six guards; a test failed each time.
Evidence and verification limits: the DoD passed on Windows at the candidate. CI runs the full suite and the build.

### Risk
Low: the check adds one refusal before any write.
Failure and detection: a wrong refusal fails `aidlc goal new` with the text above; the user continues the named goal or cancels it.
Rollback and state recovery: revert the commit. The check writes no state.

### Ownership
Card T0-INTAKE-BUSY-CARD-HELD, issue 663.

### Docs
`docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` each have one new paragraph. `changelog.d/T0-INTAKE-BUSY-CARD-HELD.md`.

## Attempt evidence
Build attempt 1 on base `77fa97fc`. RED commit `434bf340`, test file only. On the base, items 1 to 3 failed with `Missing expected exception`: `createGoal` returned a goal. The merged row of item 2 and all of item 4 passed on the base, as expected. The RED commit typed two request consts `as const`, which the typecheck refused; the GREEN commit types them `GoalRequest` and changes no assertion. Node strips types, so the TAP is that of the same assertions. The complete raw TAP is below and is retained as goal evidence `T0-INTAKE-BUSY-CARD-HELD-red-tap`. Test runs used TEMP and TMP in `D:\tmp\T0-INTAKE-BUSY-CARD-HELD`.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-INTAKE-BUSY-CARD-HELD acceptance 1` | pass (failed at RED) |
| 2 | `acceptance 2`, seven subtests | pass (six failed at RED; the merged row passed) |
| 3 | `acceptance 3` | pass (failed at RED) |
| 4 | `acceptance 4`, four subtests | pass on base and candidate |
| 5 | raw TAP of items 1 to 3 on the base | below |
| 6 | the base tests of the DoD files, no line changed | pass: session DoD exit 0, 738 tests, 734 pass, 0 fail, 4 skipped, 917 s wall on a host shared with other lanes |
| 7 | guard sweep below | six of six caught |
| 8 | the two doc paragraphs; `prose.test.ts` in the typecheck; `goal-card-count.test.ts` acceptance 3 | reviewer-verified; pass in DoD |
| 9 | `changelog-fragments.test.ts` | pass in DoD |

Guard sweep. Each mutant was applied alone to `src/loop/controller.ts`, `goal-card-busy.test.ts` ran, and the file was restored by copy.

| Row | Mutant | Test that failed |
|---|---|---|
| G1 | `!['DONE', 'STOP'].includes(g.state)` in place of `!g.terminal` | acceptance 2 `state STOP with terminal false` |
| G2 | `.filter(() => true)`: terminal goals not skipped | acceptance 4 `holder cancelled` |
| G3 | a holder counts only when its lease phrase has ` until ` | acceptance 2 `expired at`, `released`, `no lease` |
| G4 | the check moved after the goal lease claim | acceptance 1, acceptance 2 rows 1 to 6, acceptance 3 |
| G5 | the check moved before the merged-card refusal | acceptance 2 `card also merged` |
| G6 | `card-amendment` not exempted | acceptance 4 `a card-text amendment` |

equivalent: the `!explicitCards.length` skip of `listGoals`. With no card, `flatMap` over an empty list gives no text, so no input tells the two apart.

<details><summary>RED TAP, goal-card-busy.test.ts at 434bf340 on base 77fa97fc</summary>

```text
TAP version 13
# Subtest: T0-INTAKE-BUSY-CARD-HELD acceptance 1: a card an open goal lists is refused, naming the goal, its state and its live lease [R1] [R3] [R4]
not ok 1 - T0-INTAKE-BUSY-CARD-HELD acceptance 1: a card an open goal lists is refused, naming the goal, its state and its live lease [R1] [R3] [R4]
  ---
  duration_ms: 988.9008
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-INTAKE-BUSY-CARD-HELD\\tests\\scenarios\\goal-card-busy.test.ts:42:1'
  failureType: 'testCodeFailure'
  error: 'Missing expected exception.'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  stack: |-
    assertRefused (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:35:41)
    file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:44:5
    withHolder (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:19:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:43:3)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-INTAKE-BUSY-CARD-HELD acceptance 2: each lease phrase, a non-terminal STOP and a merged card [R1] [R2] [R4]
    # Subtest: clock at expiresAt: until
    not ok 1 - clock at expiresAt: until
      ---
      duration_ms: 888.7166
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-INTAKE-BUSY-CARD-HELD\\tests\\scenarios\\goal-card-busy.test.ts:50:11'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        assertRefused (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:35:41)
        file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:52:5
        withHolder (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:19:5)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:50:51)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:50:11)
        Test.runInAsyncScope (node:async_hooks:214:14)
      ...
    # Subtest: request as the lease owner: until
    not ok 2 - request as the lease owner: until
      ---
      duration_ms: 989.1638
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-INTAKE-BUSY-CARD-HELD\\tests\\scenarios\\goal-card-busy.test.ts:54:11'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        assertRefused (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:35:41)
        file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:54:98
        withHolder (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:19:5)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:54:59)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:54:11)
        async Test.run (node:internal/test_runner/test:1054:7)
      ...
    # Subtest: clock 1 ms past expiresAt: expired at
    not ok 3 - clock 1 ms past expiresAt: expired at
      ---
      duration_ms: 1312.7642
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-INTAKE-BUSY-CARD-HELD\\tests\\scenarios\\goal-card-busy.test.ts:55:11'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        assertRefused (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:35:41)
        file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:58:5
        withHolder (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:19:5)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:55:63)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:55:11)
        async Test.run (node:internal/test_runner/test:1054:7)
      ...
    # Subtest: lease released: released
    not ok 4 - lease released: released
      ---
      duration_ms: 987.8867
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-INTAKE-BUSY-CARD-HELD\\tests\\scenarios\\goal-card-busy.test.ts:60:11'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        assertRefused (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:35:41)
        file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:62:5
        withHolder (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:19:5)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:60:50)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:60:11)
        async Test.run (node:internal/test_runner/test:1054:7)
      ...
    # Subtest: lease file removed: no lease
    not ok 5 - lease file removed: no lease
      ---
      duration_ms: 896.6894
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-INTAKE-BUSY-CARD-HELD\\tests\\scenarios\\goal-card-busy.test.ts:64:11'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        assertRefused (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:35:41)
        file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:66:5
        withHolder (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:19:5)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:64:54)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:64:11)
        async Test.run (node:internal/test_runner/test:1054:7)
      ...
    # Subtest: state STOP with terminal false
    not ok 6 - state STOP with terminal false
      ---
      duration_ms: 966.7382
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-INTAKE-BUSY-CARD-HELD\\tests\\scenarios\\goal-card-busy.test.ts:68:11'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        assertRefused (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:35:41)
        file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:70:5
        withHolder (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:19:5)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:68:56)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:68:11)
        async Test.run (node:internal/test_runner/test:1054:7)
      ...
    # Subtest: card also merged: the base merged-card text
    ok 7 - card also merged: the base merged-card text
      ---
      duration_ms: 600.0072
      type: 'test'
      ...
    1..7
not ok 2 - T0-INTAKE-BUSY-CARD-HELD acceptance 2: each lease phrase, a non-terminal STOP and a merged card [R1] [R2] [R4]
  ---
  duration_ms: 6643.783
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-INTAKE-BUSY-CARD-HELD\\tests\\scenarios\\goal-card-busy.test.ts:49:1'
  failureType: 'subtestsFailed'
  error: '6 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T0-INTAKE-BUSY-CARD-HELD acceptance 3: one error joins every holder, cards in request order, then goals newest first [R5]
not ok 3 - T0-INTAKE-BUSY-CARD-HELD acceptance 3: one error joins every holder, cards in request order, then goals newest first [R5]
  ---
  duration_ms: 2394.986
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-INTAKE-BUSY-CARD-HELD\\tests\\scenarios\\goal-card-busy.test.ts:78:1'
  failureType: 'testCodeFailure'
  error: 'Missing expected exception.'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  stack: |-
    assertRefused (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:35:41)
    file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:86:5
    withHolder (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:19:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-HELD/tests/scenarios/goal-card-busy.test.ts:79:3)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-INTAKE-BUSY-CARD-HELD acceptance 4: a terminal holder, another card, no card and a card-text amendment are created as on the base [R1] [R6]
    # Subtest: holder cancelled
    ok 1 - holder cancelled
      ---
      duration_ms: 1000.9852
      type: 'test'
      ...
    # Subtest: holder open on another card
    ok 2 - holder open on another card
      ---
      duration_ms: 855.6489
      type: 'test'
      ...
    # Subtest: a request with no card
    ok 3 - a request with no card
      ---
      duration_ms: 932.7621
      type: 'test'
      ...
    # Subtest: a card-text amendment
    ok 4 - a card-text amendment
      ---
      duration_ms: 855.6099
      type: 'test'
      ...
    1..4
ok 4 - T0-INTAKE-BUSY-CARD-HELD acceptance 4: a terminal holder, another card, no card and a card-text amendment are created as on the base [R1] [R6]
  ---
  duration_ms: 3645.7952
  type: 'test'
  ...
1..4
# tests 15
# suites 0
# pass 6
# fail 9
# cancelled 0
# skipped 0
# todo 0
# duration_ms 14030.5327
```

</details>
