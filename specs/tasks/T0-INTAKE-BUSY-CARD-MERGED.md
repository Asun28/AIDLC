---
id: T0-INTAKE-BUSY-CARD-MERGED
title: "`aidlc goal new` refuses a card whose card run in any goal records a verified merge, naming that goal and the PR"
status: merged
branch: T0-INTAKE-BUSY-CARD-MERGED
worktree: D:\wt\AIDLC\T0-INTAKE-BUSY-CARD-MERGED
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/goal-card-busy.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-INTAKE-BUSY-CARD-MERGED.md
  - specs/tasks/T0-INTAKE-BUSY-CARD-MERGED.md
dod_command: npm run typecheck && node --test tests/scenarios/goal-card-busy.test.ts tests/scenarios/goal-merged-card.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/ask-reclassify.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/goal-card-reason.test.ts tests/scenarios/intake-target.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/registry-per-call.test.ts tests/core/goal-machine.test.ts tests/scenarios/directive-base.test.ts tests/surface/enum-once.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a request not routed as `card-amendment` gives a card whose card run in any goal has `mergeVerified` true, `createGoal` shall throw before it writes a goal, lease or journal record.
  - R2. The refusal shall give, per such goal G, `card <C> has a verified merge in goal <G> (PR <n>): put the new requirement on a successor card and pass it with --card`, with `(no PR number recorded)` when the run has no `pr.number`.
  - R3. The refusal shall be one error that joins every R2 text and every T0-INTAKE-BUSY-CARD-HELD R3 text with `; `: cards in the order of the goal's cards, then goals in `listGoals` order, per goal its held text first.
  - R4. WHEN such a card also has `status: merged` in the registry, `createGoal` shall throw the merged-card text of the base and no R2 text.
  - R5. WHEN a request is routed as `card-amendment`, `createGoal` shall create its goal as on the base, whatever run of its card records a verified merge.
  - R6. `createGoal` shall read the card runs from the local state only, with no GitHub call.
  - R7. In `docs/OPERATIONS.md`, the last sentence of the T0-GOAL-MERGED-CARD paragraph shall become: (a) intake refuses a card with a verified-merge run in any goal, (b) naming that goal and the PR.
  - R8. `changelog.d/T0-INTAKE-BUSY-CARD-MERGED.md` shall hold one line that states the deliverable.
  - R9. The paragraph T0-INTAKE-BUSY-CARD-HELD added to `docs/ARCHITECTURE.md` shall also state that `createGoal` refuses a card with a verified-merge run in any goal.
acceptance:
  - 1. `tests/scenarios/goal-card-busy.test.ts`, new test `T0-INTAKE-BUSY-CARD-MERGED acceptance 1`. Goal A of `T0-A` cancelled (`report` `cancel`), its run of `T0-A` stored with `mergeVerified: true`, `state: 'CLOSE'` and `pr.number` 638. `createGoal` with `cards: ['T0-A']` throws exactly the R2 text with `(PR 638)`; so does the text `implement T0-A` with no `cards`; so does the first form after A's `cards` are set to `[]`. A run with no `pr` gives `(no PR number recorded)`. Nothing is written. [R1] [R2] [dod arm 2]
  - 2. Same file, test `acceptance 2`. `cards: ['T0-B', 'T0-A']`; `T0-B` held by goal B; `T0-A` held by goals A1 and, one minute later, A2, each with a run of `T0-A` with a verified merge. The message equals B's held text, A2's held text, A2's R2 text, A1's held text and A1's R2 text, joined by `; `. [R3] [dod arm 2]
  - 3. Same file, test `acceptance 3`. With `T0-A` also `status: merged` in the registry and a verified run, the base merged-card text exactly. [R4] [dod arm 2]
  - 4. Same file, test `acceptance 4`, each created as on the base: a terminal goal with a run of `T0-A` whose `mergeVerified` is false; the text `reword the card text of T0-A` while open goal A holds `T0-A` with a verified merge (routing `card-amendment`). [R1] [R5] [dod arm 2]
  - 5. RED receipt: the complete raw TAP of the tests of items 1 and 2 on the lane base, which holds T0-INTAKE-BUSY-CARD-SETUPS and -HELD (the investigation used main 5882b793); item 1 fails because `createGoal` returns a goal, and item 2 because the message lacks the R2 texts. [R1] [R2] [R3]
  - 6. The base tests of the DoD files pass with no line changed. [R1] [R5] [dod arm 2]
  - 7. Guard sweep in the attempt evidence. Each row is one edit, run alone against `goal-card-busy.test.ts`, then restored by copy. G1: runs read only for goals that list the card; fails item 1 (`cards` `[]`). G6: runs read only for `options.cards`; fails item 1 (`implement T0-A`). G2: terminal goals skipped; fails item 1. G3: any run counted, `mergeVerified` ignored; fails item 4. G4: `card-amendment` not exempted; fails item 4. G5: the R2 text before the held text; fails item 2. [R1] [R3] [R5] [dod arm 2]
  - 8. Reviewer-verified against the diff: the guard makes no GitHub or network call; the OPERATIONS sentence states R7 (a) and (b) in place of `A card whose PR merged but whose close has not yet written status: merged passes.`; the ARCHITECTURE paragraph states R9; no other paragraph changes. `tests/surface/prose.test.ts` passes in the typecheck. [R6] [R7] [R9] [dod arm 1]
  - 9. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R8] [dod arm 2]
depends_on: [T0-INTAKE-BUSY-CARD-HELD]
budget: 85
tdd: true
sweep: "Main 5882b793. `GoalStore.getCardRun` `src/state/goal-store.ts:108`; `mergeVerified` `src/core/types.ts:973`, `pr` `:960`. The guard joins the held loop of T0-INTAKE-BUSY-CARD-HELD in `createGoalInScope`. A trial of both guards over the full suite on 2026-12-07 refused, for a verified run, only `arc-reentry.test.ts:200`, `:246` and `ask-reclassify.test.ts:154`, which card T0-INTAKE-BUSY-CARD-SETUPS changes. `docs/OPERATIONS.md:135`, last sentence: `A card whose PR merged but whose close has not yet written status: merged passes.`; no test pins it."
forbid: [network, a GitHub call, a flag or environment variable that skips the refusal, deleting or weakening an existing test]
non_goals:
  - "a merge that no card run records: the guard reads `.aidlc/` only, and a merge done outside the loop passes until the close writes `status: merged`"
  - "a card added by `cards-projected`, `aidlc goal amend`, `goal repair` or `goal resume`: intake only"
  - "the registry merged-card guard and its text (card T0-GOAL-MERGED-CARD)"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-TEMP-CHECKOUT-EVALS to T0-CONFIG-DEFAULTS-ONE. Items 1 to 3 compare whole messages. Item 7 sweeps each clause (T0-JOURNAL-PAYLOAD-AUDIT). Fixed clock `T0`. Wait for the DoD exit; edit no test while a run reads it; cite the loop-run DoD time and check `loopDod.timedOut`. Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. No new module, export or whole-tree scan. The guard reads one card-run path per goal and card. No verify-card-run-writes file changes: the guard reads runs and writes none. Issue 663, case 2."
---

# T0-INTAKE-BUSY-CARD-MERGED

From issue 663, case 2. Card 3 of 3, after T0-INTAKE-BUSY-CARD-HELD.

## Deliverable
`aidlc goal new` refuses a card whose merge a card run has verified, before the close writes `status: merged`, and names the goal and the PR.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/goal-card-busy.test.ts tests/scenarios/goal-merged-card.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/ask-reclassify.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/goal-card-reason.test.ts tests/scenarios/intake-target.test.ts tests/scenarios/card-goal.test.ts tests/scenarios/registry-per-call.test.ts tests/core/goal-machine.test.ts tests/scenarios/directive-base.test.ts tests/surface/enum-once.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the tests of items 1 and 2 fail on the base and pass after; every base test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/loop/controller.ts` | 12 |
| `tests/scenarios/goal-card-busy.test.ts` | 58 |
| `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md` | 3 |
| Changelog fragment | 1 |
| Margin | 11 |

## PR summary

### What
`aidlc goal new` refuses a card whose card run in any goal records a verified merge. The message names that goal and the PR.

### Why / Intent
Issue 663, case 2. A merged card could start a second goal before its close wrote `status: merged`.

### How / Behaviour
`createGoalInScope` reads the run of each requested card in every goal, terminal goals included. Each goal adds its held text, then its verified-merge text. All texts form one error, joined with `; `.

### System impact
Intake reads one card-run file per goal and requested card. A request with no card or a `card-amendment` request reads no run.

### Security
The guard reads `.aidlc/` only. It makes no GitHub or network call and writes nothing.

### Tests and review
`tests/scenarios/goal-card-busy.test.ts` gains four acceptance tests. A guard sweep of six mutants made a test fail for each. The full suite passed.

### Risk
Low. The registry merged-card guard runs first and keeps its text. A merge that no card run records still passes until the close.

### Ownership
Goal intake in `src/loop/controller.ts`.

### Docs
`docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` state the refusal. `changelog.d/T0-INTAKE-BUSY-CARD-MERGED.md` holds the entry.

## Attempt evidence

Attempt 1. RED commit 4786438a adds the four tests alone on base ea95dbcc, which holds T0-INTAKE-BUSY-CARD-SETUPS and -HELD. Item 1 fails with `Missing expected exception.`: `createGoal` returns a goal. Item 2 fails because the message lacks both R2 texts. Items 3 and 4 pass on the base, as the card expects.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-INTAKE-BUSY-CARD-MERGED acceptance 1` (subtests `PR 638`, `no PR recorded`) | fail on base, pass after |
| 2 | `T0-INTAKE-BUSY-CARD-MERGED acceptance 2` | fail on base, pass after |
| 3 | `T0-INTAKE-BUSY-CARD-MERGED acceptance 3` | pass |
| 4 | `T0-INTAKE-BUSY-CARD-MERGED acceptance 4` (two subtests) | pass |
| 5 | RED TAP below, from `node --test tests/scenarios/goal-card-busy.test.ts` at 4786438a | recorded |
| 6 | DoD files: base tests unchanged and passing; full suite on the candidate: 7875 tests, 7827 pass, 0 fail, 48 skipped | pass |
| 7 | Guard sweep below, run in a copy of the worktree | each row fails its item |
| 8 | Diff: no GitHub call; OPERATIONS sentence replaced; ARCHITECTURE paragraph extended; `prose.test.ts` in the typecheck | reviewer |
| 9 | `tests/surface/changelog-fragments.test.ts` in the DoD | pass |

Guard sweep (each edit alone against `goal-card-busy.test.ts`, then restored by copy):

| Row | Edit | Failing tests |
|---|---|---|
| G1 | run read only when the goal lists the card | acceptance 1 `PR 638` (`cards` `[]`) |
| G6 | run read only when `options.cards` is set | acceptance 1 `PR 638`, `no PR recorded` (`implement T0-A`) |
| G2 | terminal goals skipped | acceptance 1 `PR 638`, `no PR recorded` |
| G3 | any run counted | acceptance 4 `terminal goal, run not verified` |
| G4 | `card-amendment` not exempted | acceptance 4 amendment subtest; HELD acceptance 4 amendment subtest |
| G5 | R2 text before the held text | acceptance 2 |

RED TAP of items 1 and 2:

```text
# Subtest: T0-INTAKE-BUSY-CARD-MERGED acceptance 1: a card with a verified-merge run in a cancelled goal is refused, naming the goal and the PR [R1] [R2]
    # Subtest: PR 638
    not ok 1 - PR 638
      ---
      duration_ms: 1467.8351
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-INTAKE-BUSY-CARD-MERGED\\tests\\scenarios\\goal-card-busy.test.ts:122:11'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        assertRefused (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:35:41)
        file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:125:5
        withHolder (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:19:5)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:122:32)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:122:11)
        Test.runInAsyncScope (node:async_hooks:214:14)
      ...
    # Subtest: no PR recorded
    not ok 2 - no PR recorded
      ---
      duration_ms: 1296.7344
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-INTAKE-BUSY-CARD-MERGED\\tests\\scenarios\\goal-card-busy.test.ts:129:11'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        assertRefused (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:35:41)
        file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:132:5
        withHolder (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:19:5)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:129:40)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:129:11)
        async Test.run (node:internal/test_runner/test:1054:7)
      ...
    1..2
not ok 5 - T0-INTAKE-BUSY-CARD-MERGED acceptance 1: a card with a verified-merge run in a cancelled goal is refused, naming the goal and the PR [R1] [R2]
  ---
  duration_ms: 2764.9616
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-INTAKE-BUSY-CARD-MERGED\\tests\\scenarios\\goal-card-busy.test.ts:121:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T0-INTAKE-BUSY-CARD-MERGED acceptance 2: one error joins held and merged texts, cards in request order, goals newest first, held text first [R3]
not ok 6 - T0-INTAKE-BUSY-CARD-MERGED acceptance 2: one error joins held and merged texts, cards in request order, goals newest first, held text first [R3]
  ---
  duration_ms: 2260.3383
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-INTAKE-BUSY-CARD-MERGED\\tests\\scenarios\\goal-card-busy.test.ts:136:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly equal:
    + actual - expected
    
    + 'card T0-B is held by goal g-20260911000000-67b881 (RUN, lease of session win-A until 2026-09-11T00:10:00.000Z): continue it there with aidlc next --goal g-20260911000000-67b881; card T0-A is held by goal g-20260911000100-5c8177 (RUN, lease of session win-A until 2026-09-11T00:11:00.000Z): continue it there with aidlc next --goal g-20260911000100-5c8177; card T0-A is held by goal g-20260911000000-3d8bd2 (RUN, lease of session win-A until 2026-09-11T00:10:00.000Z): continue it there with aidlc next --goal g-20260911000000-3d8bd2'
    - 'card T0-B is held by goal g-20260911000000-67b881 (RUN, lease of session win-A until 2026-09-11T00:10:00.000Z): continue it there with aidlc next --goal g-20260911000000-67b881; card T0-A is held by goal g-20260911000100-5c8177 (RUN, lease of session win-A until 2026-09-11T00:11:00.000Z): continue it there with aidlc next --goal g-20260911000100-5c8177; card T0-A has a verified merge in goal g-20260911000100-5c8177 (PR 639): put the new requirement on a successor card and pass it with --card; card T0-A is held by goal g-20260911000000-3d8bd2 (RUN, lease of session win-A until 2026-09-11T00:10:00.000Z): continue it there with aidlc next --goal g-20260911000000-3d8bd2; card T0-A has a verified merge in goal g-20260911000000-3d8bd2 (PR 638): put the new requirement on a successor card and pass it with --card'
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 'card T0-B is held by goal g-20260911000000-67b881 (RUN, lease of session win-A until 2026-09-11T00:10:00.000Z): continue it there with aidlc next --goal g-20260911000000-67b881; card T0-A is held by goal g-20260911000100-5c8177 (RUN, lease of session win-A until 2026-09-11T00:11:00.000Z): continue it there with aidlc next --goal g-20260911000100-5c8177; card T0-A has a verified merge in goal g-20260911000100-5c8177 (PR 639): put the new requirement on a successor card and pass it with --card; card T0-A is held by goal g-20260911000000-3d8bd2 (RUN, lease of session win-A until 2026-09-11T00:10:00.000Z): continue it there with aidlc next --goal g-20260911000000-3d8bd2; card T0-A has a verified merge in goal g-20260911000000-3d8bd2 (PR 638): put the new requirement on a successor card and pass it with --card'
  actual: 'card T0-B is held by goal g-20260911000000-67b881 (RUN, lease of session win-A until 2026-09-11T00:10:00.000Z): continue it there with aidlc next --goal g-20260911000000-67b881; card T0-A is held by goal g-20260911000100-5c8177 (RUN, lease of session win-A until 2026-09-11T00:11:00.000Z): continue it there with aidlc next --goal g-20260911000100-5c8177; card T0-A is held by goal g-20260911000000-3d8bd2 (RUN, lease of session win-A until 2026-09-11T00:10:00.000Z): continue it there with aidlc next --goal g-20260911000000-3d8bd2'
  operator: 'strictEqual'
  stack: |-
    Object.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:35:102)
    expectedException (node:assert:576:17)
    expectsError (node:assert:701:21)
    Function.throws (node:assert:757:3)
    assertRefused (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:35:41)
    file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:147:5
    withHolder (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:19:5)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-BUSY-CARD-MERGED/tests/scenarios/goal-card-busy.test.ts:137:3)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
  ...
```
