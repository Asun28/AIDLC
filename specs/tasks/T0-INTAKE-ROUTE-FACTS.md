---
id: T0-INTAKE-ROUTE-FACTS
title: "`routeRequest` of `src/core/router.ts` returns the routing with the routed card reference and the several-cards fact, and `createGoal` reads both from it, not from the routing reasons"
status: merged
branch: T0-INTAKE-ROUTE-FACTS
worktree: D:\wt\AIDLC\T0-INTAKE-ROUTE-FACTS
allow_paths:
  - src/core/router.ts
  - src/loop/controller.ts
  - src/index.ts
  - tests/core/router.test.ts
  - tests/scenarios/goal-card-count.test.ts
  - tests/surface/route-reasons-once.test.ts
  - tests/surface/check-tree.test.ts
  - package.json
  - docs/ARCHITECTURE.md
  - changelog.d/T0-INTAKE-ROUTE-FACTS.md
  - specs/tasks/T0-INTAKE-ROUTE-FACTS.md
dod_command: npm run typecheck && node --test tests/core/router.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/goal-card-reason.test.ts tests/scenarios/intake-target.test.ts tests/scenarios/web-route.test.ts tests/scenarios/goal-merged-card.test.ts tests/scenarios/ask-reclassify.test.ts tests/scenarios/amendment.test.ts tests/core/goal-machine.test.ts tests/scenarios/directive-base.test.ts tests/surface/config.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/incident.test.ts tests/surface/removed-surface.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/command-lines.test.ts tests/surface/templates.test.ts tests/surface/install-smoke.test.ts tests/surface/hooks.test.ts tests/surface/stop-journal.test.ts tests/surface/enum-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the same input, `classifyRequest` of `src/core/router.ts` shall return a result deep-equal to its base result, `reasons` included.
  - R2. `routeRequest(input)` of `src/core/router.ts` shall return `{ routing, ref, namesSeveral }`, with `routing` deep-equal to `classifyRequest(input)`.
  - R3. `routeRequest` shall return as `ref` the reference of the `ref=<ref>` reason of its `routing.reasons`, and `undefined` when no reason starts with `ref=`.
  - R4. `routeRequest` shall return `namesSeveral` true exactly when its `routing.reasons` hold a reason that starts with `named cards: `.
  - R5. For the same request, options, registry and clock, `createGoal` shall give the goal its base cards and deadlines.
  - R6. Of the `.ts` files under `src/`, only `src/core/router.ts` shall hold the texts `ref=` and `named cards: `.
  - R7. No `.ts` file under `src/` shall hold the text `routing.reasons`.
  - R8. The runtime export names of `src/index.ts` shall equal the base names.
  - R9. The second sentence of `docs/ARCHITECTURE.md:52` shall state that (a) `createGoal` takes the goal's card from the `ref` of `routeRequest`, and (b) `createGoal` reads no routing reason.
  - R10. `changelog.d/T0-INTAKE-ROUTE-FACTS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/router.test.ts`, new test `T0-INTAKE-ROUTE-FACTS acceptance 1`, through a namespace import of `src/core/router.ts`, on the Round-trip rows. Each row gives `routing` deep-equal to `classifyRequest` of the same input, the row's `ref` and `namesSeveral` literals, and the same two values decoded from `routing.reasons`. [R2] [R3] [R4] [dod arm 2]
  - 2. `tests/scenarios/goal-card-count.test.ts`, new test `T0-INTAKE-ROUTE-FACTS acceptance 2`, on the Intake rows in one `withCards()` fixture. Each goal has the row's `cards` and `goalDeadline`. Passes on the base. [R5] [dod arm 2]
  - 3. `tests/surface/route-reasons-once.test.ts`, new. Over every `.ts` file under `src/`, read with `readdirSync(path.join(root, 'src'), { recursive: true })`, the files holding `ref=` and those holding `named cards: ` each deep-equal `['src/core/router.ts']`, and those holding `routing.reasons` deep-equal `[]`. [R6] [R7] [dod arm 1]
  - 4. `package.json` `check:tree` and the `FILES` list of `tests/surface/check-tree.test.ts` name the item 3 file; `check-tree.test.ts` passes in the typecheck. [R6] [R7] [dod arm 1]
  - 5. The base tests of the DoD files pass with no line changed: the `reasons` arrays of `router.test.ts` and `goal-card-reason.test.ts`, and the deadlines of `goal-card-count.test.ts`. [R1] [R5] [dod arm 2]
  - 6. `npm run typecheck` exits 0, with `public-surface.test.ts` (the list does not change), `export-importers.test.ts` and `layers.test.ts`. `src/index.ts` re-exports `classifyRequest`, `formatRouting` and the type `RouterInput` by name. [R8] [dod arm 1]
  - 7. RED receipt: the complete raw TAP of items 1 and 3 on the base. Item 1 fails with `is not a function`; item 3 fails on `src/loop/controller.ts`. [R2] [R6] [R7]
  - 8. Guard sweep in the attempt evidence. Each row is one edit, run alone against the named file, then restored by copy. G1: `createGoal` ignores `ref`; fails item 2. G2: `createGoal` takes `namesSeveral` as false; fails T0-GOAL-CARD-COUNT-3 acceptance 3 (`goal-card-count.test.ts:85`). G3: `ref` from the first card id of the text; fails `goal-card-reason.test.ts` acceptance 6. G4: `namesSeveral` true for one named card; fails item 1. [R3] [R4] [R5] [dod arm 2]
  - 9. Reviewer-verified against the diff. `classifyRequest` returns `routeRequest(input).routing`. The `ref=` reason and `ref` come from one variable; the `named cards: ` reason and `namesSeveral` from one condition. The R9 sentence states (a) and (b); the first sentence of line 52 is unchanged. [R1] [R3] [R4] [R9]
  - 10. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R10] [dod arm 2]
depends_on: []
budget: 115
tdd: true
sweep: "Main 5882b793, `git grep -n -E \"ref=|named cards|routing\\.reasons\" -- src docs`. Writers: `router.ts:218` (`named cards: `) and `:259` (`ref=<ref>`). Readers: `controller.ts:187` and `:195` only. Kept: `classifyRequest` at `controller.ts:1071` and `src/hooks/index.ts:865`. `docs/ARCHITECTURE.md:52`: the first sentence is pinned by `goal-card-count.test.ts:117`. `docs/OPERATIONS.md:137` describes reason texts that do not change. Text readers outside check:tree, found by grep for the touched file names and for `src` and `src/loop` directory reads: `controller.ts` by `goal-machine.test.ts:133`, `directive-base.test.ts:13`, `enum-once.test.ts` and `effort-ladder-once.test.ts:52`; `index.ts` by `incident.test.ts` and `removed-surface.test.ts`; `ARCHITECTURE.md` by `goal-card-count.test.ts:117`, the one reader of line 52, and by `config.test.ts:215`, `loop-evidence-docs.test.ts:62`, `command-lines.test.ts:111` and `templates.test.ts:105`, which read other sentences; `package.json` by `install-smoke.test.ts:145`. Other readers of these files pin other text; the full suite runs them in CI. Issue 535 cited fc3b8684 lines."
forbid: [network, credentials]
non_goals:
  - "a change to `RoutingResult`, to any reason text, to the stored routing or to the `GOAL_ROUTED` event"
  - "a change to the other `classifyRequest` callers"
  - "a public `routeRequest`: `src/index.ts` names the base exports, so `tests/surface/public-surface.txt` (busy) does not change"
  - "the busy-card guard of issue 663: cards T0-INTAKE-BUSY-CARD-SETUPS, -HELD and -MERGED"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-TEMP-CHECKOUT-EVALS to T0-CONFIG-DEFAULTS-ONE. Item 1 uses a namespace import. Item 3 asserts on file lists. Item 8 sweeps the checks `createGoal` keeps (T0-JOURNAL-PAYLOAD-AUDIT). Wait for the DoD exit; edit no test while a run reads it; cite the loop-run DoD time and check `loopDod.timedOut`. Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. No new `src/` module, so bench `startFsCalls` does not move. No verify-card-run-writes file changes. Overlap: `controller.ts` and `goal-card-count.test.ts` with T0-INTAKE-BUSY-CARD-SETUPS, -HELD and -MERGED (todo); item 2 gives each goal its own card, so their guard admits it. `controller.ts` with T0-CLI-PROTOCOLS-TAKEOVER and -REVIEW (todo, other methods); `package.json` and `check-tree.test.ts` with any card that registers a check:tree file. Issue 535, audit index 532."
---

# T0-INTAKE-ROUTE-FACTS

From issue 535 (audit index 532). One card.

## Deliverable
`createGoal` reads the routed card and the several-cards fact as values that the router returns, and every goal and reason stays as on the base.

## Round-trip rows
`routeRequest` with `knownCardIds: ['T3-API', 'T0-GATE', 'T0-GATE-2', 'T1-A', 'T1-B']`, unless the row says otherwise.

| Input | `ref` | `namesSeveral` |
|---|---|---|
| text `implement T3-API` | `T3-API` | false |
| text `Build the gate, successor of T0-GATE`, `ref` `T0-GATE-2` | `T0-GATE-2` | false |
| text `T1-A then T1-B` | `T1-A` | true |
| text `T1-A then T1-B`, no `knownCardIds` | `T1-A` | true |
| text `implement T9-NEW` | `T9-NEW` | false |
| text `fix issue #42`, `knownIssueNumbers: [42]` | `issue #42` | false |
| text `say hello`, `ref` `T3-API` | `T3-API` | false |
| text `say hello` | `undefined` | false |

## Intake rows
`createGoal` with `source: 'natural-language'` and `affectedSurfaces: []` unless the row says otherwise, and no `cards` option. The clock is `T0`.

| Request | `cards` | `goalDeadline` |
|---|---|---|
| text `implement T1-STORE-CAS`, `source: 'card'`, `ref` `T1-PARSE-GUARD` | `['T1-PARSE-GUARD']` | `T0` + 3 h |
| the issue #73 text (`ISSUE_73`) | `[]` | `T0` + 12 h |
| text `implement T9-UNKNOWN` | `['T9-UNKNOWN']` | `T0` + 3 h |
| text `implement T1-STORE-CAS`, `explicitSize: 'T1'` | `[]` | `T0` + 12 h |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/router.test.ts tests/scenarios/goal-card-count.test.ts tests/scenarios/goal-card-reason.test.ts tests/scenarios/intake-target.test.ts tests/scenarios/web-route.test.ts tests/scenarios/goal-merged-card.test.ts tests/scenarios/ask-reclassify.test.ts tests/scenarios/amendment.test.ts tests/core/goal-machine.test.ts tests/scenarios/directive-base.test.ts tests/surface/config.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/incident.test.ts tests/surface/removed-surface.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/command-lines.test.ts tests/surface/templates.test.ts tests/surface/install-smoke.test.ts tests/surface/hooks.test.ts tests/surface/stop-journal.test.ts tests/surface/enum-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 3 fail on the base and pass after; item 2 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/router.ts` | 14 |
| `src/loop/controller.ts` | 10 |
| `src/index.ts` | 3 |
| `tests/core/router.test.ts` | 26 |
| `tests/scenarios/goal-card-count.test.ts` | 16 |
| `tests/surface/route-reasons-once.test.ts` | 18 |
| `package.json`, `check-tree.test.ts` | 3 |
| `docs/ARCHITECTURE.md` | 2 |
| Changelog fragment | 1 |
| Margin | 22 |

## PR summary

### What
`createGoal` now reads the routed card and the several-cards fact as values from the router. It no longer parses the routing reason texts. Every goal, reason and deadline stays as before.

### Why / Intent
Issue 535, audit index 532. Intake decoded `ref=` and `named cards: ` from reason strings, so a change to a reason text could change a goal silently. A public `routeRequest` was not chosen, because the public surface list must not change.

### How / Behaviour
Read `src/core/router.ts`, then `src/loop/controller.ts`. `routeRequest` returns `{ routing, ref, namesSeveral }`, and `classifyRequest` returns its `routing`. One variable gives both the `ref=` reason and `ref`. One condition gives both the `named cards: ` reason and `namesSeveral`. `src/index.ts` names the three base exports in place of `export *`.

### System impact
CLI/API/state compatibility: no change. The stored routing, the reasons and the runtime export names are the same as on the base.
Performance and resource lifetime: Not applicable: the router runs the same steps once.
Concurrency and locking: Not applicable: no lock or shared state changes.

### Security
Permissions and trust boundaries: Not applicable: no new path, command or input.
Untrusted input: Not applicable: the request text is parsed as before.
Secrets and personal data: Not applicable: none handled.
Dependency changes: Not applicable: none.

### Tests and review
`router.test.ts` acceptance 1 checks eight round-trip rows. `goal-card-count.test.ts` acceptance 2 checks four intake rows. The new `route-reasons-once.test.ts` runs in `check:tree`.
Failure cases: the guard sweep broke each of four guards; a test failed each time.
Evidence and verification limits: the DoD passed on Windows at the candidate. CI runs the full suite and the build.

### Risk
Low: a refactor with every base test unchanged.
Failure and detection: a wrong `ref` or `namesSeveral` gives a goal the wrong card or deadline; the intake tests fail.
Rollback and state recovery: revert the commit. No state changes.

### Ownership
Card T0-INTAKE-ROUTE-FACTS, issue 535.

### Docs
`docs/ARCHITECTURE.md` line 52, second sentence. `changelog.d/T0-INTAKE-ROUTE-FACTS.md`.

## Attempt evidence
Build attempt 1 on base `248b316b`. RED commit `f30451e7`, test files only. On the base, item 1 failed with `router.routeRequest is not a function`, and item 3 failed on `src/loop/controller.ts`. Item 2 passed on the base, as expected. Test runs used TEMP and TMP in the lane scratch directory.

| Item | Proof | Result |
|---|---|---|
| 1 | `router.test.ts` `T0-INTAKE-ROUTE-FACTS acceptance 1` | pass (failed at RED) |
| 2 | `goal-card-count.test.ts` `T0-INTAKE-ROUTE-FACTS acceptance 2` | pass on base and candidate |
| 3 | `route-reasons-once.test.ts` | pass (failed at RED) |
| 4 | `check-tree.test.ts` in the typecheck | pass: check:tree 261 of 261 |
| 5 | the base tests of the DoD files, no line changed | pass: session DoD exit 0, 950 tests, 943 pass, 0 fail, 7 skipped, 487 s wall on a host shared with other lanes |
| 6 | `npm run typecheck` with `public-surface.test.ts`, `export-importers.test.ts`, `layers.test.ts` | pass |
| 7 | raw TAP of items 1 and 3 on the base | below |
| 8 | guard sweep below | four of four caught |
| 9 | the diff and line 52 | reviewer-verified |
| 10 | `changelog-fragments.test.ts` | pass in DoD |

Repair 1, R3 decision 1, F1 (`incomplete-red-receipt`): the RED TAP below is now the complete raw output of a run of items 1 and 3 alone. The repair changes only this card text, so it handles no new input form or failure path. The card holds no other RED excerpt.

Guard sweep. Each mutant was applied alone to the named file, the named test file ran, and the file was restored by copy.

| Row | Mutant | Test that failed |
|---|---|---|
| G1 | `controller.ts`: `createGoal` ignores `ref` | item 2; T0-GOAL-CARD-COUNT acceptance 2 (one named card) |
| G2 | `controller.ts`: `namesSeveral` taken as false | T0-GOAL-CARD-COUNT-3 acceptance 3 |
| G3 | `router.ts`: returned `ref` is the first card id of the text | `goal-card-reason.test.ts` T0-GOAL-CARD-REASON acceptance 6 |
| G4 | `router.ts`: `namesSeveral` true for one named card | item 1, and base router tests |

The RED TAP below is the complete raw output of `node --test --test-name-pattern "T0-INTAKE-ROUTE-FACTS acceptance (1|3)" tests/core/router.test.ts tests/surface/route-reasons-once.test.ts`, run with the three `src/` files of base `248b316b` written over the candidate files and then restored with `git checkout HEAD --`. The two test files are those of RED commit `f30451e7`, unchanged since.

<details><summary>RED TAP, items 1 and 3 on base 248b316b sources</summary>

```text
TAP version 13
# Subtest: T0-INTAKE-ROUTE-FACTS acceptance 1: routeRequest returns the routing of classifyRequest, the ref of its ref= reason and whether it names several cards [R2] [R3] [R4]
not ok 1 - T0-INTAKE-ROUTE-FACTS acceptance 1: routeRequest returns the routing of classifyRequest, the ref of its ref= reason and whether it names several cards [R2] [R3] [R4]
  ---
  duration_ms: 1.5232
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-INTAKE-ROUTE-FACTS\\tests\\core\\router.test.ts:297:1'
  failureType: 'testCodeFailure'
  error: 'router.routeRequest is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-ROUTE-FACTS/tests/core/router.test.ts:300:51)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: T0-INTAKE-ROUTE-FACTS acceptance 3: only src/core/router.ts holds ref= and named cards:, and no src file holds routing.reasons [R6] [R7]
not ok 2 - T0-INTAKE-ROUTE-FACTS acceptance 3: only src/core/router.ts holds ref= and named cards:, and no src file holds routing.reasons [R6] [R7]
  ---
  duration_ms: 35.1119
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-INTAKE-ROUTE-FACTS\\tests\\surface\\route-reasons-once.test.ts:9:1'
  failureType: 'testCodeFailure'
  error: |-
    ref=
    + actual - expected
    
      [
        'src/core/router.ts',
    +   'src/loop/controller.ts'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'src/core/router.ts'
  actual:
    0: 'src/core/router.ts'
    1: 'src/loop/controller.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-INTAKE-ROUTE-FACTS/tests/surface/route-reasons-once.test.ts:15:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..2
# tests 2
# suites 0
# pass 0
# fail 2
# cancelled 0
# skipped 0
# todo 0
# duration_ms 973.5221
```

</details>
