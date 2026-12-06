---
id: T0-SMALL-ISSUES-542-564
title: "Two small fixes in one card: `GoalController` and `ReleaseRunner` lose four public members that nothing calls (issue 542), and the R3 line and the board print the decision count with no `/2` (issue 564)"
status: merged
branch: T0-SMALL-ISSUES-542-564
worktree: D:\wt\AIDLC\T0-SMALL-ISSUES-542-564
allow_paths:
  - src/loop/release-runner.ts
  - src/loop/controller.ts
  - src/cli/main.ts
  - src/state/board.ts
  - tests/surface/removed-surface.test.ts
  - tests/scenarios/review-r3-areas.test.ts
  - tests/infra/board.test.ts
  - changelog.d/T0-SMALL-ISSUES-542-564.md
  - specs/tasks/T0-SMALL-ISSUES-542-564.md
dod_command: npm run typecheck && node --test tests/surface/removed-surface.test.ts tests/scenarios/review-r3-areas.test.ts tests/infra/board.test.ts tests/surface/changelog-fragments.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/release.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `ReleaseRunner` (`src/loop/release-runner.ts`) shall have no instance method `opsConfigured` and no static member `nextState`.
  - R2. `GoalController` (`src/loop/controller.ts`) shall have no instance method `cardDeadline` and no static member `addMs`.
  - R3. `src/index.ts` shall still export `ReleaseRunner`, `GoalController` and the function `addMs`.
  - R4. The human output of `aidlc review r3` shall print `decisions <n>, blocks <m>` on its first line, with no denominator after `<n>`.
  - R5. The board view shall print the Reviews cell of a card run as `decisions=<n> blocks=<m> nv=<k>`, read from the run's `substantiveDecisions`, `substantiveBlocks` and `noVerdictRetriesUsed`.
  - R6. The JSON output of `aidlc review r3` shall keep its `decisions` and `blocks` fields with the values of main.
  - R7. `changelog.d/T0-SMALL-ISSUES-542-564.md` shall name the four removed members and the two changed displays.
acceptance:
  - 1. `tests/surface/removed-surface.test.ts`, one new test. `'opsConfigured' in lib.ReleaseRunner.prototype`, `Object.hasOwn(lib.ReleaseRunner, 'nextState')`, `'cardDeadline' in lib.GoalController.prototype` and `Object.hasOwn(lib.GoalController, 'addMs')` are each false. `lib.ReleaseRunner`, `lib.GoalController` and `lib.addMs` are each a function. RED on main, where the four members exist. [R1] [R2] [R3] [dod arm 2]
  - 2. `tests/scenarios/review-r3-areas.test.ts`. The five expected first lines (`:123`, `:133`, `:144`, `:152`, `:165`) read `decisions 1, blocks 1`, `decisions 1, blocks 0` and `decisions 0, blocks 0` in place of `decisions 1/2`, `decisions 0/2`. No other line of the file changes. The five lines hold decisions 1 and 0 and blocks 1 and 0, so a fixed count fails one of them. RED on main. [R4] [dod arm 2]
  - 3. Same file. The JSON assertions of the file pass with no line changed. [R6] [dod arm 2]
  - 4. `tests/infra/board.test.ts`. The row match at `:64` and the row equality at `:248` expect `| decisions=0 blocks=0 nv=0 | 0/1 |`. RED on main. [R5] [dod arm 2]
  - 4a. Same file, one new test. A run with `review.substantiveDecisions` 4, `substantiveBlocks` 1 and `noVerdictRetriesUsed` 1 renders the Reviews cell `| decisions=4 blocks=1 nv=1 |`. A Reviews cell that does not read the three stored counters (`src/state/board.ts:80`) fails it. RED on main. [R5] [dod arm 2]
  - 5. `tests/surface/changelog-fragments.test.ts` passes with the new fragment. The fragment names `opsConfigured`, `nextState`, `cardDeadline`, `addMs` and both displays (reviewer-verified against the diff). [R7] [dod arm 2]
  - 6. `tests/scenarios/extend-running-card.test.ts` and `tests/scenarios/release.test.ts` pass with no line changed. They cover the `cardDeadline` directive field and the release runner after the removal. [R1] [R2] [dod arm 2]
  - 7. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. The imports that only the removed members used are gone: `existsSync` and `ReleaseState` in `release-runner.ts`, `addMs` in `controller.ts`. [R1] [R2] [dod arm 1]
depends_on: []
budget: 75
tdd: true
sweep: "Main 3cee0ac8. Issue 542: `src/loop/release-runner.ts:666` `opsConfigured()`, `:670` `static nextState`; `src/loop/controller.ts:1306-1309` `cardDeadline(goal, start)` with its comment, `:1311` `static addMs = addMs`. `git grep -n -E '\\.opsConfigured\\(|ReleaseRunner\\.nextState|\\.cardDeadline\\(|GoalController\\.addMs' -- src tests bench bin scripts` finds no caller. Same-named items that stay: the harness helper `opsConfigured()` (`tests/scenarios/_harness.ts:195`), the local `nextState` (`release-runner.ts:429`), the `run-card` directive field `cardDeadline` (`src/loop/directive.ts:29`, `controller.ts:456`, `run-driver.ts:61`), the free function `addMs` (`src/core/types.ts:1335`). Only use of `existsSync` in release-runner.ts: `:667`; of `ReleaseState`: `:670`; of the `addMs` import in controller.ts (`:48`): `:1311`. Both classes are library exports (`src/index.ts:56`, `:58`); `removed-surface.test.ts:59-66` holds the precedent (`Object.hasOwn(lib.CardRunner, 'classify')`). Issue 564: `src/cli/main.ts:1411` prints `decisions ${summary.decisions}/2`; `src/state/board.ts:80` prints `${substantiveDecisions}/2 blocks=`. Pins: `review-r3-areas.test.ts:123`, `:133`, `:144`, `:152`, `:165`; `board.test.ts:64`, `:248`. No doc, README, template or changelog holds `/2 blocks`, `blocks=` or `decisions N/2`. T0-PUBLIC-SURFACE-LIST (todo) lists the namespace keys of `src/index.ts`; class members are not keys, so its list loses no name."
forbid: [network, credentials]
non_goals:
  - "the `decisions` and `blocks` fields of the JSON output of `aidlc review r3`"
  - "the `/1` CI-rerun cell and the `/4` attempts cell of `src/state/board.ts:81-82`, the R2 narration `round N/2` and the `planning=0/2` Counters line: other allowances"
  - "a denominator read from `MAX_SUBSTANTIVE_REVIEW_DECISIONS` or `MAX_R3_DECISIONS`: the allowance depends on reviewer mode, continuation and second-pass eligibility (`src/loop/card-runner.ts:2217`), so no single constant is correct"
  - "other members with no caller, and the exports of `src/index.ts`"
  - "a change to `docs/` or `README.md`: neither shows the removed members or the `/2` text"
hygiene: "Line numbers are those of main 3cee0ac8; read the current lines at intake. Active cards (status `todo`, no `superseded_by`) at main 54304c2d that change the same files, none to run in parallel with this card: T0-GRACE-STORED-GE (`src/loop/release-runner.ts`); T0-RELEASE-DEADLINE-EXTEND and T1-ORCH-EFFORT-RULE (`src/loop/controller.ts`); T1-DOD-GATE, T1-INIT-PROFILE, T1-ORCH-AGREE, T1-ORCH-AGREE-2, T1-ORCH-CLAIM-CLI, T1-ORCH-CLI and T1-ORCH-HOLDS-CLI (`src/cli/main.ts`). The removed-surface test reads members through `lib`, the namespace of `src/index.ts`, so it also shows the classes stay exported."
doc_sync: none
---

# T0-SMALL-ISSUES-542-564

## Deliverable
Two small changes, one pull request.
Issue 542: four public members with no caller are removed. They are `ReleaseRunner.prototype.opsConfigured`, `ReleaseRunner.nextState`, `GoalController.prototype.cardDeadline` and `GoalController.addMs`.
Issue 564: the R3 line of `aidlc review r3` and the board's Reviews cell print the decision count with no `/2`.

## Why
Issue 542 (audit index 532). T0-LOOP-DEAD-PARAMS removed the private items and left the public members for the owner. Both classes are library exports, so the removal is an API change. The changelog fragment records it.
Issue 564 (audit index 532). T0-REVIEW-ALLOWANCE-CONST and T0-REVIEW-EXHAUSTED-CORE moved the allowance rules to core and left the display for the owner. The `/2` is wrong for a command reviewer, whose allowance can be 4; a stored board of this checkout shows `4/2`.

## Owner decision
Session of 2026-12-05. The owner told the coordinator to card the recommendations Codex gave for issues 542 and 564: remove the four members, and print the count alone.

## Budget
Added plus deleted lines of the lane outside this card file. By the owner's ruling of 2026-12-05, the `## PR summary` and `## Attempt evidence` sections the lane adds to this file do not count.

| Part | Lines |
|---|---|
| `src/loop/release-runner.ts`: two members, two blank lines, two import edits | 12 |
| `src/loop/controller.ts`: one method with its comment, one static, blank lines, one import line | 8 |
| `src/cli/main.ts` and `src/state/board.ts`: one line each | 4 |
| `tests/scenarios/review-r3-areas.test.ts` (5 lines) and `tests/infra/board.test.ts` (2 lines) | 14 |
| `tests/infra/board.test.ts`: one new test with nonzero counters | 7 |
| `tests/surface/removed-surface.test.ts`: one new test | 9 |
| `changelog.d/T0-SMALL-ISSUES-542-564.md` | 1 |
| Total | 55 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/removed-surface.test.ts tests/scenarios/review-r3-areas.test.ts tests/infra/board.test.ts tests/surface/changelog-fragments.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/release.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 4 and 4a fail on main and pass after; items 3, 5 and 6 pass after with no line of their tests changed.

## PR summary

### What
`ReleaseRunner` and `GoalController` lose four public members that nothing calls. The R3 line and the board print the decision count with no `/2`. Before: `decisions 1/2, blocks 1` and `| 0/2 blocks=0 nv=0 |`. After: `decisions 1, blocks 1` and `| decisions=0 blocks=0 nv=0 |`.

### Why / Intent
Issue 542: earlier sweeps left `opsConfigured`, `nextState`, `cardDeadline` and `addMs` for the owner. Issue 564: the allowance is 4 for a command reviewer, so `/2` was wrong. The option not taken: print a denominator from a constant; no single constant is correct.

### How / Behaviour
Read in this order: `src/loop/release-runner.ts`, `src/loop/controller.ts`, `src/cli/main.ts`, `src/state/board.ts`. The two classes lose the members and the imports that only those members used. The R3 line and the board cell change one template string each.

### System impact
Library callers of the four members fail at compile time. The classes and the free function `addMs` stay exported.
CLI/API/state compatibility: The human R3 line and the board Reviews cell change text. The JSON of `aidlc review r3` keeps `decisions` and `blocks`. No option, exit code, key or record changes.
Performance and resource lifetime: Not applicable: no process, file or loop changes.
Concurrency and locking: Not applicable: no lock changes.

### Security
No trust boundary changes. The change removes members and changes two display strings.
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: the output shows the same counters as before.
Dependency changes: Not applicable: no package changes.

### Tests and review
One new test in `tests/surface/removed-surface.test.ts` checks the four removed members and the three exports. One new board test renders nonzero counters. Five R3 line pins and two board pins change their expected text only.
Failure cases: A restored member fails acceptance 1. A fixed or missing counter fails acceptance 4a. A restored `/2` fails the line and cell pins.
Evidence and verification limits: The DoD passed on Windows 11 and Node 22 (Attempt evidence). CI runs the full suite and the build.

### Risk
Low: the change removes uncalled members and changes two display strings.
Failure and detection: A missed caller fails `npm run typecheck`. A script that parsed `/2` from the human line no longer matches.
Rollback and state recovery: Revert the commit. The change writes no state.

### Ownership
Card T0-SMALL-ISSUES-542-564, goal g-20261206014824-2c3e78, issues 542 and 564.

### Docs
Not applicable: no doc or README shows the removed members or the `/2` text. `changelog.d/T0-SMALL-ISSUES-542-564.md` holds the entry.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22, base origin/main 8602c082. Effort: medium, as the directive gave. RED commit 569abf6a holds the test changes alone.

| Item | Proof | Result |
|---|---|---|
| 1 | test "T0-SMALL-ISSUES-542-564 acceptance 1: ReleaseRunner and GoalController lose opsConfigured, nextState, cardDeadline and addMs; the library still exports both classes and addMs [R1] [R2] [R3]"; RED test 24 fails on `ReleaseRunner.prototype.opsConfigured` | pass |
| 2 | suites "T0-REVIEW-R3-AREAS: review r3 reports a decided review by area [R1] [R2]" (tests 2 to 5) and "T0-REVIEW-R3-AREAS: other outcomes print as on main [R3]" (test 1); all five fail in RED on the `/2` line | pass |
| 3 | `mainMembers` JSON assertions in `tests/scenarios/review-r3-areas.test.ts`; diff changes only lines 123, 133, 144, 152 and 165 | pass |
| 4 | tests "renders one row per card with the six-state checkbox mapping" and "T0-BOARD-OWNER-WAIT acceptance 4: a run stopped for ownership with an owner lease renders as the wait on that owner [R1]"; both fail in RED | pass |
| 4a | test "T0-SMALL-ISSUES-542-564 acceptance 4a: the Reviews cell prints the stored decision, block and no-verdict counts with no denominator [R5]"; fails in RED | pass |
| 5 | `tests/surface/changelog-fragments.test.ts`; the fragment names the four members and both displays | pass |
| 6 | `tests/scenarios/extend-running-card.test.ts` and `tests/scenarios/release.test.ts`, no line changed | pass |
| 7 | `npm run typecheck` with `check:tree`: tests 193, pass 193, fail 0; `existsSync` and `ReleaseState` leave `release-runner.ts`, `addMs` leaves the `controller.ts` import | pass |

Budget: added plus deleted lines against 8602c082 outside this file: `src/loop/release-runner.ts` 12, `src/loop/controller.ts` 8, `src/cli/main.ts` 2, `src/state/board.ts` 2, `tests/scenarios/review-r3-areas.test.ts` 10, `tests/infra/board.test.ts` 11, `tests/surface/removed-surface.test.ts` 9, fragment 1. Total 55 against the card's 55.

DoD summary lines (`npm run typecheck && node --test tests/surface/removed-surface.test.ts tests/scenarios/review-r3-areas.test.ts tests/infra/board.test.ts tests/surface/changelog-fragments.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/release.test.ts`, exit 0):

```text
# tests 193
# pass 193
# fail 0
# skipped 0
# tests 68
# pass 68
# fail 0
# skipped 0
```

### Guard sweep

This card adds no guard. It removes four members and two imports, and it changes two template strings. It adds no bound, comparison, filter or early return. The new tests compare against literals: the 4a test uses the nonzero counts 4, 1 and 1, so a cell with a fixed value or a swapped counter fails it.

### RED

Commit 569abf6a. TEMP and TMP set to `D:\wt\tmp-542`. Command, with stdout and stderr captured whole (`# tests 39`, `# pass 30`, `# fail 9`, exit 1):

```text
node --test tests/surface/removed-surface.test.ts tests/scenarios/review-r3-areas.test.ts tests/infra/board.test.ts
```

```text
TAP version 13
# Subtest: state/board (regenerated view, never the store of record)
    # Subtest: outcomeOf maps card status and run state to arc outcomes
    ok 1 - outcomeOf maps card status and run state to arc outcomes
      ---
      duration_ms: 3.2184
      type: 'test'
      ...
    # Subtest: renders the goal header lines
    ok 2 - renders the goal header lines
      ---
      duration_ms: 1.3078
      type: 'test'
      ...
    # Subtest: renders one row per card with the six-state checkbox mapping
    not ok 3 - renders one row per card with the six-state checkbox mapping
      ---
      duration_ms: 1.0538
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SMALL-ISSUES-542-564\\tests\\infra\\board.test.ts:51:3'
      failureType: 'testCodeFailure'
      error: |-
        The input did not match the regular expression /\| decisions=0 blocks=0 nv=0 \| 0\/1 \|/. Input:
        
        '| [-] | T1-A | BUILD | - |  | C:\\wt\\T1-A |  | 0/2 blocks=0 nv=0 | 0/1 |  | 2026-09-11T13:00:00.000Z |  |'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual: '| [-] | T1-A | BUILD | - |  | C:\\wt\\T1-A |  | 0/2 blocks=0 nv=0 | 0/1 |  | 2026-09-11T13:00:00.000Z |  |'
      operator: 'match'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SMALL-ISSUES-542-564/tests/infra/board.test.ts:64:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: T0-SMALL-ISSUES-542-564 acceptance 4a: the Reviews cell prints the stored decision, block and no-verdict counts with no denominator [R5]
    not ok 4 - T0-SMALL-ISSUES-542-564 acceptance 4a: the Reviews cell prints the stored decision, block and no-verdict counts with no denominator [R5]
      ---
      duration_ms: 0.6723
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SMALL-ISSUES-542-564\\tests\\infra\\board.test.ts:68:3'
      failureType: 'testCodeFailure'
      error: '| [-] | T1-R | BUILD | - |  |  |  | 4/2 blocks=1 nv=1 | 0/1 |  | 2026-09-11T13:00:00.000Z |  |'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SMALL-ISSUES-542-564/tests/infra/board.test.ts:72:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: renders the STOP line for a stopped goal and arc notes when the arc has reasons
    ok 5 - renders the STOP line for a stopped goal and arc notes when the arc has reasons
      ---
      duration_ms: 0.4029
      type: 'test'
      ...
    # Subtest: reports the arc of a projection whose prerequisite merged elsewhere, not a stop of its own
    ok 6 - reports the arc of a projection whose prerequisite merged elsewhere, not a stop of its own
      ---
      duration_ms: 0.9367
      type: 'test'
      ...
    # Subtest: omits arc notes and STOP when there is nothing to say
    ok 7 - omits arc notes and STOP when there is nothing to say
      ---
      duration_ms: 0.444
      type: 'test'
      ...
    1..7
not ok 1 - state/board (regenerated view, never the store of record)
  ---
  duration_ms: 9.4877
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SMALL-ISSUES-542-564\\tests\\infra\\board.test.ts:9:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: aidlc board --watch screen (T1-BOARD-WATCH)
    # Subtest: renders the six line groups of the Output contract: the stop reason only, live leases only, a card outside the registry marked [R1]
    ok 1 - renders the six line groups of the Output contract: the stop reason only, live leases only, a card outside the registry marked [R1]
      ---
      duration_ms: 1.584
      type: 'test'
      ...
    # Subtest: says (none) for no cards and no live lease, marks a terminal goal, and has no Stop line without a stop [R1]
    ok 2 - says (none) for no cards and no live lease, marks a terminal goal, and has no Stop line without a stop [R1]
      ---
      duration_ms: 1.0965
      type: 'test'
      ...
    # Subtest: never prints stop detail, next action, blocker or request text, and escapes a lease owner and host that are not plain [R3]
    ok 3 - never prints stop detail, next action, blocker or request text, and escapes a lease owner and host that are not plain [R3]
      ---
      duration_ms: 1.5224
      type: 'test'
      ...
    # Subtest: keeps a registry card title holding a newline, ESC [2J, U+009B, U+202E and DEL off the screen: watchRegistry, the projection the CLI uses, keeps only the id [R3]
    ok 4 - keeps a registry card title holding a newline, ESC [2J, U+009B, U+202E and DEL off the screen: watchRegistry, the projection the CLI uses, keeps only the id [R3]
      ---
      duration_ms: 1.3017
      type: 'test'
      ...
    # Subtest: prints a code on the row of a record that cannot be read and renders it again on the next good read [R4]
    ok 5 - prints a code on the row of a record that cannot be read and renders it again on the next good read [R4]
      ---
      duration_ms: 0.693
      type: 'test'
      ...
    1..5
ok 2 - aidlc board --watch screen (T1-BOARD-WATCH)
  ---
  duration_ms: 6.651
  type: 'suite'
  ...
# Subtest: board owner wait (T0-BOARD-OWNER-WAIT)
    # Subtest: T0-BOARD-OWNER-WAIT acceptance 4: a run stopped for ownership with an owner lease renders as the wait on that owner [R1]
    not ok 1 - T0-BOARD-OWNER-WAIT acceptance 4: a run stopped for ownership with an owner lease renders as the wait on that owner [R1]
      ---
      duration_ms: 0.8921
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SMALL-ISSUES-542-564\\tests\\infra\\board.test.ts:252:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        + actual - expected
        
        + '| [-] | T1-O | STOP (lease live) | - |  |  |  | 0/2 blocks=0 nv=0 | 0/1 |  | 2026-09-11T13:00:00.000Z | ownership: lease held by win-B; the goal waits on owner win-B until 2026-09-11T12:30:00.000Z |'
        - '| [-] | T1-O | STOP (lease live) | - |  |  |  | decisions=0 blocks=0 nv=0 | 0/1 |  | 2026-09-11T13:00:00.000Z | ownership: lease held by win-B; the goal waits on owner win-B until 2026-09-11T12:30:00.000Z |'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: '| [-] | T1-O | STOP (lease live) | - |  |  |  | decisions=0 blocks=0 nv=0 | 0/1 |  | 2026-09-11T13:00:00.000Z | ownership: lease held by win-B; the goal waits on owner win-B until 2026-09-11T12:30:00.000Z |'
      actual: '| [-] | T1-O | STOP (lease live) | - |  |  |  | 0/2 blocks=0 nv=0 | 0/1 |  | 2026-09-11T13:00:00.000Z | ownership: lease held by win-B; the goal waits on owner win-B until 2026-09-11T12:30:00.000Z |'
      operator: 'strictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SMALL-ISSUES-542-564/tests/infra/board.test.ts:255:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    # Subtest: T0-BOARD-OWNER-WAIT acceptance 4: without owners a run stopped for ownership renders the stop as before [R3]
    ok 2 - T0-BOARD-OWNER-WAIT acceptance 4: without owners a run stopped for ownership renders the stop as before [R3]
      ---
      duration_ms: 0.1837
      type: 'test'
      ...
    1..2
not ok 3 - board owner wait (T0-BOARD-OWNER-WAIT)
  ---
  duration_ms: 1.1666
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SMALL-ISSUES-542-564\\tests\\infra\\board.test.ts:244:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T0-REVIEW-R3-AREAS: review r3 reports a decided review by area [R1] [R2]
    # Subtest: acceptance 2: a block on dimensions 6, 6 and 14 gives areas with 2 under testing, 1 under PR hygiene, 0 elsewhere [R1]
    ok 1 - acceptance 2: a block on dimensions 6, 6 and 14 gives areas with 2 under testing, 1 under PR hygiene, 0 elsewhere [R1]
      ---
      duration_ms: 6710.8914
      type: 'test'
      ...
    # Subtest: acceptance 3: the line form of that block lists the seven areas with their reasons and no unclassified entry [R2]
    not ok 2 - acceptance 3: the line form of that block lists the seven areas with their reasons and no unclassified entry [R2]
      ---
      duration_ms: 7437.3461
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SMALL-ISSUES-542-564\\tests\\scenarios\\review-r3-areas.test.ts:122:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        + actual - expected
        
        + 'formal review r3: block-defect (success, 175 ms); decisions 1/2, blocks 1'
        - 'formal review r3: block-defect (success, 175 ms); decisions 1, blocks 1'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 'formal review r3: block-defect (success, 175 ms); decisions 1, blocks 1'
      actual: 'formal review r3: block-defect (success, 175 ms); decisions 1/2, blocks 1'
      operator: 'strictEqual'
      stack: |-
        lineForm (file:///D:/wt/AIDLC/T0-SMALL-ISSUES-542-564/tests/scenarios/review-r3-areas.test.ts:98:10)
        process.processTicksAndRejections (node:internal/process/task_queues:103:5)
        async TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SMALL-ISSUES-542-564/tests/scenarios/review-r3-areas.test.ts:123:20)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 3: a pass prints seven No findings reported entries and its JSON counts 0 in each area [R1] [R2]
    not ok 3 - acceptance 3: a pass prints seven No findings reported entries and its JSON counts 0 in each area [R1] [R2]
      ---
      duration_ms: 6631.4237
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SMALL-ISSUES-542-564\\tests\\scenarios\\review-r3-areas.test.ts:132:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        + actual - expected
        
        + 'formal review r3: pass (success, 182 ms); decisions 1/2, blocks 0'
        - 'formal review r3: pass (success, 182 ms); decisions 1, blocks 0'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 'formal review r3: pass (success, 182 ms); decisions 1, blocks 0'
      actual: 'formal review r3: pass (success, 182 ms); decisions 1/2, blocks 0'
      operator: 'strictEqual'
      stack: |-
        lineForm (file:///D:/wt/AIDLC/T0-SMALL-ISSUES-542-564/tests/scenarios/review-r3-areas.test.ts:98:10)
        process.processTicksAndRejections (node:internal/process/task_queues:103:5)
        async TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SMALL-ISSUES-542-564/tests/scenarios/review-r3-areas.test.ts:133:27)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 2 and 3: an advisory block counts its reason with no dimension under unclassified, which the line form then lists [R1] [R2]
    not ok 4 - acceptance 2 and 3: an advisory block counts its reason with no dimension under unclassified, which the line form then lists [R1] [R2]
      ---
      duration_ms: 15355.1576
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SMALL-ISSUES-542-564\\tests\\scenarios\\review-r3-areas.test.ts:139:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        + actual - expected
        
        + 'formal review r3: block-advisory (success, 200 ms); decisions 1/2, blocks 0'
        - 'formal review r3: block-advisory (success, 200 ms); decisions 1, blocks 0'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 'formal review r3: block-advisory (success, 200 ms); decisions 1, blocks 0'
      actual: 'formal review r3: block-advisory (success, 200 ms); decisions 1/2, blocks 0'
      operator: 'strictEqual'
      stack: |-
        lineForm (file:///D:/wt/AIDLC/T0-SMALL-ISSUES-542-564/tests/scenarios/review-r3-areas.test.ts:98:10)
        process.processTicksAndRejections (node:internal/process/task_queues:103:5)
        async TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SMALL-ISSUES-542-564/tests/scenarios/review-r3-areas.test.ts:144:27)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4: an uncited reason stays in advisory as written and is in no area count or area entry [R1] [R2]
    not ok 5 - acceptance 4: an uncited reason stays in advisory as written and is in no area count or area entry [R1] [R2]
      ---
      duration_ms: 14691.7277
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SMALL-ISSUES-542-564\\tests\\scenarios\\review-r3-areas.test.ts:147:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        + actual - expected
        
        + 'formal review r3: block-defect (success, 168 ms); decisions 1/2, blocks 1'
        - 'formal review r3: block-defect (success, 168 ms); decisions 1, blocks 1'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 'formal review r3: block-defect (success, 168 ms); decisions 1, blocks 1'
      actual: 'formal review r3: block-defect (success, 168 ms); decisions 1/2, blocks 1'
      operator: 'strictEqual'
      stack: |-
        lineForm (file:///D:/wt/AIDLC/T0-SMALL-ISSUES-542-564/tests/scenarios/review-r3-areas.test.ts:98:10)
        process.processTicksAndRejections (node:internal/process/task_queues:103:5)
        async TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SMALL-ISSUES-542-564/tests/scenarios/review-r3-areas.test.ts:152:24)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..5
not ok 4 - T0-REVIEW-R3-AREAS: review r3 reports a decided review by area [R1] [R2]
  ---
  duration_ms: 50830.5233
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SMALL-ISSUES-542-564\\tests\\scenarios\\review-r3-areas.test.ts:115:1'
  failureType: 'subtestsFailed'
  error: '4 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T0-REVIEW-R3-AREAS: other outcomes print as on main [R3]
    # Subtest: acceptance 5: a review with no verdict prints its reason list and the JSON of main, with no areas member and no area entry [R3]
    not ok 1 - acceptance 5: a review with no verdict prints its reason list and the JSON of main, with no areas member and no area entry [R3]
      ---
      duration_ms: 13045.3072
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SMALL-ISSUES-542-564\\tests\\scenarios\\review-r3-areas.test.ts:160:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        + actual - expected
        
        + 'formal review r3: no-verdict (malformed, 92 ms); decisions 0/2, blocks 0'
        - 'formal review r3: no-verdict (malformed, 92 ms); decisions 0, blocks 0'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 'formal review r3: no-verdict (malformed, 92 ms); decisions 0, blocks 0'
      actual: 'formal review r3: no-verdict (malformed, 92 ms); decisions 0/2, blocks 0'
      operator: 'strictEqual'
      stack: |-
        lineForm (file:///D:/wt/AIDLC/T0-SMALL-ISSUES-542-564/tests/scenarios/review-r3-areas.test.ts:98:10)
        process.processTicksAndRejections (node:internal/process/task_queues:103:5)
        async TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SMALL-ISSUES-542-564/tests/scenarios/review-r3-areas.test.ts:165:20)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..1
not ok 5 - T0-REVIEW-R3-AREAS: other outcomes print as on main [R3]
  ---
  duration_ms: 13045.9959
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SMALL-ISSUES-542-564\\tests\\scenarios\\review-r3-areas.test.ts:159:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 1: the library exports neither MAX_LIFECYCLE_REPAIR_CYCLES nor resetRepoIdentityCache [R1] [R4]
ok 6 - T1-SWEEP-DEAD-CODE acceptance 1: the library exports neither MAX_LIFECYCLE_REPAIR_CYCLES nor resetRepoIdentityCache [R1] [R4]
  ---
  duration_ms: 1.0005
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 3: the README Limits table states the lifecycle repair bound as unenforced [R1] [T0-README-PLAIN R4]
ok 7 - T1-SWEEP-DEAD-CODE acceptance 3: the README Limits table states the lifecycle repair bound as unenforced [R1] [T0-README-PLAIN R4]
  ---
  duration_ms: 1.3816
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 4: a config that still carries cardPolicy parses and drops it [R2]
ok 8 - T1-SWEEP-DEAD-CODE acceptance 4: a config that still carries cardPolicy parses and drops it [R2]
  ---
  duration_ms: 5.5944
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 5: targetSelection config is refused; arg, env and none parse [R3]
ok 9 - T1-SWEEP-DEAD-CODE acceptance 5: targetSelection config is refused; arg, env and none parse [R3]
  ---
  duration_ms: 2.2357
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 6: the obsolete script and the two duplicate plan copies are deleted; the transfer manifest stays [R5]
ok 10 - T1-SWEEP-DEAD-CODE acceptance 6: the obsolete script and the two duplicate plan copies are deleted; the transfer manifest stays [R5]
  ---
  duration_ms: 0.3472
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 7: the CHANGELOG names the card, the removed exports, the dropped field and the refused value [R6]
ok 11 - T1-SWEEP-DEAD-CODE acceptance 7: the CHANGELOG names the card, the removed exports, the dropped field and the refused value [R6]
  ---
  duration_ms: 1.1948
  type: 'test'
  ...
# Subtest: T1-SWEEP2-DUPLICATES acceptance 1: the library exports none of the seven copies and keeps the production rules; CardRunner has no classify or newId [R1] [R2]
ok 12 - T1-SWEEP2-DUPLICATES acceptance 1: the library exports none of the seven copies and keeps the production rules; CardRunner has no classify or newId [R1] [R2]
  ---
  duration_ms: 0.1633
  type: 'test'
  ...
# Subtest: T1-SWEEP2-DUPLICATES acceptance 6: the traceability rows cite the production code and the new tests; the CHANGELOG names the card and the nine removed names [R5]
ok 13 - T1-SWEEP2-DUPLICATES acceptance 6: the traceability rows cite the production code and the new tests; the CHANGELOG names the card and the nine removed names [R5]
  ---
  duration_ms: 1.1335
  type: 'test'
  ...
# Subtest: T1-SWEEP2-TEST-ONLY acceptance 1: the library exports none of the eight test-only names and keeps the production entry points; the Claude API provider always omits thinking [R1]
ok 14 - T1-SWEEP2-TEST-ONLY acceptance 1: the library exports none of the eight test-only names and keeps the production entry points; the Claude API provider always omits thinking [R1]
  ---
  duration_ms: 0.4906
  type: 'test'
  ...
# Subtest: T1-SWEEP2-TEST-ONLY acceptance 4: row R25-R27 says the loop calls findingMarker; ship.ts names classifyCiFailure as the decoder; the CHANGELOG names the card [R4] [R5]
ok 15 - T1-SWEEP2-TEST-ONLY acceptance 4: row R25-R27 says the loop calls findingMarker; ship.ts names classifyCiFailure as the decoder; the CHANGELOG names the card [R4] [R5]
  ---
  duration_ms: 1.4081
  type: 'test'
  ...
# Subtest: T0-STALE-DOCS-REMOVE acceptance 1: the dated project snapshot and the v3 plan archive are gone, and nothing live names them [R1] [R2]
ok 16 - T0-STALE-DOCS-REMOVE acceptance 1: the dated project snapshot and the v3 plan archive are gone, and nothing live names them [R1] [R2]
  ---
  duration_ms: 1.2055
  type: 'test'
  ...
# Subtest: T0-SWEEP3-METHODS acceptance 1: GitProbe, GhProbe and LeaseStore lose the four test-only methods and keep the others [R1] [R2]
ok 17 - T0-SWEEP3-METHODS acceptance 1: GitProbe, GhProbe and LeaseStore lose the four test-only methods and keep the others [R1] [R2]
  ---
  duration_ms: 0.2726
  type: 'test'
  ...
# Subtest: T0-SWEEP3-METHODS acceptance 2: the changelog fragment names the four removed methods [R5]
ok 18 - T0-SWEEP3-METHODS acceptance 2: the changelog fragment names the four removed methods [R5]
  ---
  duration_ms: 0.5583
  type: 'test'
  ...
# Subtest: T0-SWEEP3-AMEND-ROUTE acceptance 1: the library drops routeAmendment and keeps mapRevision and droppedCards; amendments.ts names no route [R1] [R2]
ok 19 - T0-SWEEP3-AMEND-ROUTE acceptance 1: the library drops routeAmendment and keeps mapRevision and droppedCards; amendments.ts names no route [R1] [R2]
  ---
  duration_ms: 0.2521
  type: 'test'
  ...
# Subtest: T0-SWEEP3-AMEND-ROUTE acceptance 2: row Q5 says no command selects among the five routes; the legend defines partial with implementation; the fragment names the card [R4] [R5] [R7]
ok 20 - T0-SWEEP3-AMEND-ROUTE acceptance 2: row Q5 says no command selects among the five routes; the legend defines partial with implementation; the fragment names the card [R4] [R5] [R7]
  ---
  duration_ms: 0.5453
  type: 'test'
  ...
# Subtest: T0-SWEEP3-PURE-CHECKS acceptance 1: the library drops the three pure checks and keeps their neighbours [R1] [R2]
ok 21 - T0-SWEEP3-PURE-CHECKS acceptance 1: the library drops the three pure checks and keeps their neighbours [R1] [R2]
  ---
  duration_ms: 0.1092
  type: 'test'
  ...
# Subtest: T0-SWEEP3-PURE-CHECKS acceptance 2: rows MA3, LC4 and LC9 say what no code checks; no row calls a check uncalled [R3]
ok 22 - T0-SWEEP3-PURE-CHECKS acceptance 2: rows MA3, LC4 and LC9 say what no code checks; no row calls a check uncalled [R3]
  ---
  duration_ms: 0.2965
  type: 'test'
  ...
# Subtest: T0-SWEEP3-PURE-CHECKS acceptance 3: the changelog fragment names the three removed checks [R4]
ok 23 - T0-SWEEP3-PURE-CHECKS acceptance 3: the changelog fragment names the three removed checks [R4]
  ---
  duration_ms: 0.4763
  type: 'test'
  ...
# Subtest: T0-SMALL-ISSUES-542-564 acceptance 1: ReleaseRunner and GoalController lose opsConfigured, nextState, cardDeadline and addMs; the library still exports both classes and addMs [R1] [R2] [R3]
not ok 24 - T0-SMALL-ISSUES-542-564 acceptance 1: ReleaseRunner and GoalController lose opsConfigured, nextState, cardDeadline and addMs; the library still exports both classes and addMs [R1] [R2] [R3]
  ---
  duration_ms: 1.1296
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SMALL-ISSUES-542-564\\tests\\surface\\removed-surface.test.ts:198:1'
  failureType: 'testCodeFailure'
  error: |-
    ReleaseRunner.prototype.opsConfigured
    
    true !== false
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: false
  actual: true
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SMALL-ISSUES-542-564/tests/surface/removed-surface.test.ts:199:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..24
# tests 39
# suites 5
# pass 30
# fail 9
# cancelled 0
# skipped 0
# todo 0
# duration_ms 64596.3598
```
