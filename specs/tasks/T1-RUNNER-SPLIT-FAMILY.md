---
id: T1-RUNNER-SPLIT-FAMILY
title: "A family test pins the files of the card runner, their imports, the host object and the 2000-line limit, and two scenario tests record how the runner calls its injected functions and its own public methods"
status: todo
branch: T1-RUNNER-SPLIT-FAMILY
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-FAMILY
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - tests/infra/card-family.ts
  - tests/surface/card-runner-family.test.ts
  - tests/scenarios/card-runner-host.test.ts
  - tests/surface/check-tree.test.ts
  - package.json
  - docs/ARCHITECTURE.md
  - changelog.d/T1-RUNNER-SPLIT-FAMILY.md
  - specs/tasks/T1-RUNNER-SPLIT-FAMILY.md
dod_command: npm run typecheck && node --test tests/scenarios/card-runner-host.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `tests/infra/card-family.ts` shall export the pure function `familyProblems(files, expected)`, which takes a map from path to source text and the expected lists, and returns one problem text for each broken rule A1 to A8 of section Rules.
  - R2. `tests/surface/card-runner-family.test.ts` shall hold the expected lists of section Lists as constants and assert that `familyProblems` returns no problem for the files of `src/loop/`.
  - R3. The family test shall assert, for each row of section Counterexamples, that `familyProblems` returns a problem that names the file and the member or key.
  - R4. `check:tree` in `package.json` and the list of `tests/surface/check-tree.test.ts` shall name `tests/surface/card-runner-family.test.ts`.
  - R5. `tests/scenarios/card-runner-host.test.ts` shall record, for each call the runner makes of an injected `runner` and `asyncRunner` in the flows of section Flows, whether the receiver is the runner, and pass on the base.
  - R6. The same file shall drive `card next` at SHIP on a subclass that overrides `shipBindings`, `applyShipResult` and `worktreePath`, assert that each override runs, and pass on the base.
  - R7. `docs/ARCHITECTURE.md` shall state (a) that the files `src/loop/card-*.ts` are the card runner, (b) that `tests/surface/card-runner-family.test.ts` pins their list and rules, and (c) the 2000-line limit for a file directly under `src/loop/`.
  - R8. `changelog.d/T1-RUNNER-SPLIT-FAMILY.md` shall state the deliverable of this card in one line.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, new test `acceptance 1: the card runner family holds its rules`: no problem on the repository, with the lists of section Lists. RED on the base. [R1] [R2] [dod arm 1]
  - 2. Same file, new test `acceptance 2: each rule names its counterexample`, one case for each row of section Counterexamples, on inline sources. [R1] [R3] [dod arm 1]
  - 3. `tests/surface/check-tree.test.ts` passes with the new file in both lists. [R4] [dod arm 1]
  - 4. `tests/scenarios/card-runner-host.test.ts`, new test `acceptance 4: the receiver of each injected call`. Passes on the base with no line of `src/` changed. [R5] [dod arm 2]
  - 5. Same file, new test `acceptance 5: a subclass override of a public method runs`. Passes on the base with no line of `src/` changed. [R6] [dod arm 2]
  - 6. RED receipt: the complete raw TAP on the base with the candidate's test files. Items 1 and 2 fail; items 4 and 5 pass. [R1] [R5] [R6]
  - 7. Guard sweep G1 to G5 of this card: the pull request states, for each row, the test that failed. [R5] [R6]
  - 8. The `docs/ARCHITECTURE.md` text states R7 (a), (b) and (c) (reviewer-verified against the diff). [R7]
  - 9. The changelog fragment states R8 (reviewer-verified against the diff). [R8]
depends_on: [T1-RUNNER-SPLIT-PINS]
budget: 1000
tdd: true
sweep: "Main c05c15a9. `tests/surface/check-tree.test.ts:11-47` lists 35 files and `package.json:35` runs the same 35. `src/loop/` holds 7 files; the longest but `card-runner.ts` (4258 lines) is `controller.ts` (1375). `src/loop/card-runner.ts:323-329` sets `runner`, `asyncRunner`, `git`, `gh` and `shipPath`. The runner calls `this.runner(` at `:344`, `:401` and `:609` and `this.asyncRunner(` at `:2726`; it passes `this.runner` on at `:554`, `:614` and `:3341` and `this.asyncRunner` at `:3247`. `tests/scenarios/_harness.ts` `makeFixture` gives `fx.deps` for `new CardRunner({ ...fx.deps, runner, asyncRunner })`."
forbid: [network, credentials]
non_goals:
  - "an edit under `src/`"
  - "the form of a delegate and the comparison with the base: `scripts/move-check.ts`"
  - "a byte limit: the plan reports bytes and gates lines"
  - "the stale count in the title of `tests/surface/check-tree.test.ts` acceptance 1"
hygiene: "Lessons checked 2026-12-09: assert on the returned problem list, not on its length. Parse with the `typescript` package the repository has, as `tests/surface/harness-deps.test.ts` does. The scenario test injects `function` expressions, not arrows, so that `this` is the call's receiver; it uses fixed ISO timestamps and the fixture clock. Estimate (added plus deleted): `familyProblems` 250; the family test 290, for its lists and about 30 inline cases; the scenario test 350, for five flows and the override case; the two lists, docs and changelog 12; total 902."
doc_sync: "docs/ARCHITECTURE.md (Module map, the loop paragraph)"
---

# T1-RUNNER-SPLIT-FAMILY

Plan `plans/card-runner-split.md`, preparation card 4 of 4. Spec `specs/card-runner-split.md`, section The family test, requirements R1 to R3 and R10 to R13.

## Deliverable
`tests/surface/card-runner-family.test.ts` runs in every card's typecheck and holds the structure of the card runner's files. `tests/scenarios/card-runner-host.test.ts` records two behaviours that a move could change without a type error.

On this card's base the family is `src/loop/card-runner.ts` alone, so most rules have nothing to check yet. Acceptance 2 proves each rule on inline sources. Each move card then adds its file and its names to the lists.

## Rules
| Rule | Holds when |
|---|---|
| A1 | the files `src/loop/card-*.ts` equal `FAMILY` |
| A2 | `src/loop/card-runner.ts` exports exactly `EXPORTS`, type exports and re-exports included |
| A3 | each name of `MOVED[file]` is a top-level function of `file`, and the class declares no member of that name, unless `DELEGATES` names it |
| A4 | while `src/loop/card-host.ts` is absent, the class declares no field `host` and no statement assigns `this.host`; when it exists, the class declares `private readonly host: CardHost` and the constructor assigns `this.host` exactly once, as its last statement; each entry is `k: this.k` for a key of `BY_REFERENCE`, or an arrow `k: (p...) => this.m(p...)` that passes its own parameters in order, with `m` equal to `k` or given by `CALL_ALIAS`; the type `CardHost` declares none of `FORBIDDEN` |
| A5 | `src/loop/card-host.ts`, when it exists, holds only `import type` statements, interfaces and type aliases, and every import of it is an `import type` statement |
| A6 | each type `<Name>Deps` of a family file is `Pick<CardHost, K>`, alone or intersected with other `Deps` types; `K` equals the members the file reads as `deps.<k>`; the intersected types equal the `Deps` types of the functions of other files that the file calls with `deps`; a function of `MOVED` takes `deps` exactly when it reads a member as `deps.<k>`, or reaches through calls of family functions one that does |
| A7 | no family file but `card-runner.ts` imports a value from `card-runner.ts`, and the value imports between family files form no cycle |
| A8 | each `.ts` file directly under `src/loop/` has at most 2000 lines, unless `OVER_LIMIT` names it; a file that `OVER_LIMIT` names has more than 2000 |

A line count is the number of line feeds, plus one when a file that is not empty does not end in a line feed. Rule A8 makes the card that brings `card-runner.ts` to 2000 lines or fewer remove it from `OVER_LIMIT`: the test fails until it does.

## Lists
On this card:
- `FAMILY`: `src/loop/card-runner.ts`.
- `EXPORTS`: `CardRunner`, `CardRunnerDeps`, `LOOP_DOD_TIMEOUT_MS`, `CardDirective`, `ReviewPoolWaitError`, `shipPathFor`, `webSkillsFor`, `quotedList`, `hasConflictDiagnostic`, `clearsPendingRepair`, `reopenEpisode`.
- `MOVED`: empty. `DELEGATES`: empty.
- `BY_REFERENCE`: `paths`, `repo`, `config`, `store`, `leases`, `queue`, `ops`, `git`, `gh`, `shipPath`, `allowShip`, `runner`, `asyncRunner`.
- `CALL_ALIAS`: `callRunner` to `runner`, `callAsyncRunner` to `asyncRunner`.
- `FORBIDDEN`: `stateOwed`, `storedState`, `dodTimeoutMs`.
- `OVER_LIMIT`: `src/loop/card-runner.ts`.

## Counterexamples
| Row | Inline source | Problem names |
|---|---|---|
| X1 | a file `src/loop/card-extra.ts` that `FAMILY` does not name; a `FAMILY` name with no file | the file |
| X2 | `card-runner.ts` exports one more name; one fewer | the name |
| X3 | a `MOVED` name that the class still declares; a `MOVED` name with no function in its file | the name |
| X4 | a host entry `save: this.save`; an entry `save: (run) => this.store.saveCardRun(run)`; an entry `save: (a, b) => this.save(b, a)`; two host assignments; a statement after the assignment; `storedState` in `CardHost`; a family with `card-host.ts` whose constructor assigns no host; a field `host` without `private readonly` | the key, `host` or `constructor` |
| X5 | `card-host.ts` with a `const`; a file that imports it with `import { type CardHost }` | the file |
| X6 | a `Pick` key the file never reads; a member the file reads that the `Pick` lacks; a missing intersection; an intersection with `CardHost` itself; an intersection with a `Deps` type whose functions the file does not call; an intersection of a type with itself; a function of `MOVED` that takes `deps` and reaches no read of `deps.<k>`; a function without `deps` that calls a function taking `deps` | the type and the key or type, or the function |
| X7 | `card-ship.ts` importing the value `quotedList` from `./card-runner.ts`; two family files importing a value from each other | the files |
| X8 | a file of 2001 lines that `OVER_LIMIT` does not name; a file of 2000 lines that it names; each of the two again with no line feed after its last line | the file |

## Flows
Acceptance 4 injects `runner` and `asyncRunner` as `function` expressions that record `this` and the command, then answer from a scripted table. It drives these flows on a git fixture and asserts, for each recorded call, the command and whether the receiver was the `CardRunner`:
- an R3 block whose finding cites a file and lines of the candidate: the `git cat-file blob` read of `findingIdentities` (`:401`), receiver the runner;
- a second R3 review of a later candidate: the `git rev-list --min-parents=2 --count` probe of `collectDelta` (`:609`), receiver the runner, and the diff reads of `collectCandidateDiff` (`:554`, `:614`), receiver not the runner;
- the R3 reviewer command (`:2726`), receiver the runner;
- an R2 review with `preReview.command` set: the reviewer command that `runReviewPanel` runs (`:3247`), receiver not the runner;
- `card next` at SHIP: the diff reads of `shipChangedLines` (`:3341`), receiver not the runner.

## Guard sweep
Each row alone in a scratch copy of `src/loop/card-runner.ts`.
- G1. `:609` calls `const r = this.runner; r(...)`: acceptance 4 fails.
- G2. `:2726` calls `const r = this.asyncRunner; await r(...)`: acceptance 4 fails.
- G3. `:554` passes `(...a) => this.runner(...a)` in place of `this.runner`: acceptance 4 fails.
- G4. `ship` calls `CardRunner.prototype.shipBindings.call(this, ...)`: acceptance 5 fails.
- G5. `ship` calls `CardRunner.prototype.applyShipResult.call(this, ...)`: acceptance 5 fails.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/card-runner-host.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on the base and pass after; items 4 and 5 pass on both. `npm run typecheck` runs the family test and `check-tree.test.ts` through `check:tree`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/card-runner-family.test.ts` acceptance 1 | RED: the file does not load on the base, `familyProblems` is not exported (run below); GREEN: passes in the DoD, no problem on the 7 files of `src/loop/` |
| 2 | same file, acceptance 2: 58 rows | RED with item 1; GREEN: each X1 to X8 row of section Counterexamples returns exactly its one problem; the inline family returns none |
| 3 | `tests/surface/check-tree.test.ts` | passes in the DoD with `tests/surface/card-runner-family.test.ts` in `FILES` and in `check:tree` |
| 4 | `tests/scenarios/card-runner-host.test.ts` acceptance 4 | passes on the base (run below) and in the DoD, no `src/` line changed |
| 5 | same file, acceptance 5 | passes on the base (run below) and in the DoD, no `src/` line changed |
| 6 | RED run below, raw TAP | items 4 and 5 pass; the family test file fails to load, so items 1 and 2 do not pass |
| 7 | guard sweep G1 to G5 below | each row fails its named test |
| 8 | `docs/ARCHITECTURE.md`, Module map, the `src/loop/run-driver.ts` paragraph | states R7 (a), (b) and (c); reviewer check |
| 9 | `changelog.d/T1-RUNNER-SPLIT-FAMILY.md` | one line; reviewer check |
| DoD | the dod_command at the candidate | exit 0; typecheck and check:tree pass 271, fail 0; the host test passes 2, fail 0 |

Size: 334 lines in existing files plus 367 in new files, 701 of the budget of 1000.

Acceptance 5 notes: `worktreePath` runs at SHIP only when the stored run has no worktree path. A ship path whose `ship` clears that path in the store, as another writer would, makes the build directive of the failed ship (`dod-failed`) ask `worktreePath`.

### RED receipt
Commit fc2dafc6 holds the test files. The run uses a scratch checkout of base 659be3d1 with the three test files of fc2dafc6 copied in, Windows, Node 22.23.1, `node --test --test-reporter=tap tests/surface/card-runner-family.test.ts tests/scenarios/card-runner-host.test.ts`, exit 1. The scratch checkout path is replaced by `<scratch base checkout>`.

```
TAP version 13
# Subtest: acceptance 4: the receiver of each injected call [R5]
ok 1 - acceptance 4: the receiver of each injected call [R5]
  ---
  duration_ms: 6298.9588
  type: 'test'
  ...
# Subtest: acceptance 5: a subclass override of a public method runs [R6]
ok 2 - acceptance 5: a subclass override of a public method runs [R6]
  ---
  duration_ms: 1907.7027
  type: 'test'
  ...
# file:///<scratch base checkout>/tests/surface/card-runner-family.test.ts:8
# import { familyProblems,                  } from '../infra/card-family.ts';
#          ^^^^^^^^^^^^^^
# SyntaxError: The requested module '../infra/card-family.ts' does not provide an export named 'familyProblems'
#     at ModuleJob._instantiate (node:internal/modules/esm/module_job:226:21)
#     at async ModuleJob.run (node:internal/modules/esm/module_job:335:5)
#     at async onImport.tracePromise.__proto__ (node:internal/modules/esm/loader:681:26)
#     at async asyncRunEntryPointWithESMLoader (node:internal/modules/run_main:117:5)
# Node.js v22.23.1
# Subtest: tests\\surface\\card-runner-family.test.ts
not ok 2 - tests\\surface\\card-runner-family.test.ts
  ---
  duration_ms: 127.1306
  type: 'test'
  location: '<scratch base checkout>\\tests\\surface\\card-runner-family.test.ts:1:1'
  failureType: 'testCodeFailure'
  exitCode: 1
  signal: ~
  error: 'test failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..3
# tests 3
# suites 0
# pass 2
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 8799.6775
```

### Guard sweep G1 to G5
Each row alone in the same scratch checkout of base 659be3d1, with the test file of fc2dafc6, restored after each row.

| Row | Change in `src/loop/card-runner.ts` | Result |
|---|---|---|
| G1 | `:609` `const r = this.runner; const probe = r(...)` | acceptance 4 fails: `mergeProbe` receiver `[false]`, expected `[true]` |
| G2 | `:2726` `const r = this.asyncRunner; const receipt = await r(...)` | acceptance 4 fails: `reviewer` receiver `[false]`, expected `[true]` |
| G3 | `:554` passes `(...a) => this.runner(...a)` | acceptance 4 fails: `candidateDiff` receiver `[true]`, expected `[false]` |
| G4 | `ship` calls `CardRunner.prototype.shipBindings.call(this, run)` | acceptance 5 fails: `shipBindings` missing from the overrides that ran |
| G5 | `ship` calls `CardRunner.prototype.applyShipResult.call(this, ...)` | acceptance 5 fails: `applyShipResult` missing from the overrides that ran |

### Guard sweep of familyProblems
Each row loosens one guard of `tests/infra/card-family.ts` alone, runs `tests/surface/card-runner-family.test.ts`, then restores the file. All 61 rows fail a test; none survives.

| Row | Loosened guard | Failed test | First failing row |
|---|---|---|---|
| F1 | family file: any depth under src/loop | acceptance 2 | a file in a subdirectory and a .tsx file are neither family files nor checked for lines |
| F2 | family file: no end anchor | acceptance 2 | a file in a subdirectory and a .tsx file are neither family files nor checked for lines |
| F3 | loop file: any depth | acceptance 2 | a file in a subdirectory and a .tsx file are neither family files nor checked for lines |
| F4 | loop file: no end anchor | acceptance 2 | a file in a subdirectory and a .tsx file are neither family files nor checked for lines |
| L1 | line count: always plus one | acceptance 2 | X8 a file of 2001 lines |
| L2 | line count: never plus one | acceptance 2 | X8 a file of 2001 lines with no final line feed |
| L3 | line count: plus one for an empty file | acceptance 2 | X8 an empty file that OVER_LIMIT names |
| A1a | no extra-file check | acceptance 2 | X1 a family file FAMILY does not name |
| A1b | no missing-file check | acceptance 2 | X1 a FAMILY name with no file |
| A2a | export lists ignored | acceptance 2 | X2 one more re-export |
| A2b | export * ignored | acceptance 2 | X2 an export * |
| A2c | export default read as its name | acceptance 2 | X2 an export default |
| A2d | no extra-export check | acceptance 2 | X2 one more export |
| A2e | no missing-export check | acceptance 2 | X2 one fewer export |
| A3a | no function check | acceptance 2 | X3 a MOVED name with no function |
| A3b | no delegate exemption | acceptance 2 | the inline family |
| A3c | no class member check | acceptance 2 | X3 a MOVED name the class still declares |
| A4a | by reference: any member | acceptance 2 | X4 a BY_REFERENCE entry that reads another member |
| A4b | by reference: any key | acceptance 2 | X4 an entry save: this.save |
| A4c | forward: no alias | acceptance 2 | the inline family |
| A4d | forward: any member | acceptance 2 | X4 an entry that forwards to another member |
| A4e | forward: any argument count | acceptance 2 | X4 an entry that passes an extra argument |
| A4f | forward: defaults allowed | acceptance 2 | X4 an entry with a parameter default |
| A4g | forward: spread optional | acceptance 2 | X4 an alias entry that does not spread its rest parameter |
| A4h | forward: any argument order | acceptance 2 | X4 an entry that reorders its parameters |
| A4i | host absent: no field check | acceptance 2 | X4 no host file and a field host |
| A4j | host absent: no assignment check | acceptance 2 | X4 no host file and an assignment of this.host |
| A4k | field: private optional | acceptance 2 | X4 a field host without private readonly |
| A4l | field: readonly optional | acceptance 2 | X4 a field host without readonly |
| A4m | field: any type | acceptance 2 | X4 a field host of another type |
| A4n | no-assignment check | acceptance 2 | X4 a host file and a constructor that assigns no host |
| A4o | two assignments allowed | acceptance 2 | X4 two host assignments |
| A4p | last statement: any expression statement | acceptance 2 | X4 a statement after the assignment |
| A4q | forbidden: any type of the host file | acceptance 2 | X4 another type of the host file with a FORBIDDEN name |
| A4r | forbidden: not checked | acceptance 2 | X4 storedState in CardHost |
| A5a | host file: any import | acceptance 2 | X5 a host file with a value import |
| A5b | host file: any statement | acceptance 2 | X5 a host file with a const |
| A5c | importers: any import | acceptance 2 | X5 an import { type CardHost } |
| A6a | needs: transitive reach ignored | acceptance 2 | the inline family |
| A6b | takes deps with no read allowed | acceptance 2 | X6 a MOVED function that takes deps and reaches no read |
| A6c | needs deps without it allowed | acceptance 2 | X6 a function without deps that calls a function taking deps |
| A6d | calls of the same file add an intersection | acceptance 2 | the inline family |
| A6e | calls without deps add an intersection | acceptance 2 | X6 a call that does not pass deps adds no intersection |
| A6f | any type alias is a Deps type | acceptance 1, acceptance 2 | the repository files and the inline family |
| A6g | Pick of any type | acceptance 2 | X6 a Deps type that is not a Pick of CardHost |
| A6h | Pick keys of any form | acceptance 2 | X6 a Pick key that is not a string literal |
| A6i | unread Pick key allowed | acceptance 2 | X6 a Pick key the file never reads |
| A6j | unpicked read allowed | acceptance 2 | X6 a member the file reads that the Pick lacks |
| A6k | duplicate intersection allowed | acceptance 2 | X6 an intersection of a type with itself |
| A6l | extra intersection allowed | acceptance 2 | X6 an intersection with CardHost itself |
| A6m | missing intersection allowed | acceptance 2 | X6 a missing intersection |
| A7a | type imports are value edges | acceptance 2 | the inline family |
| A7b | namespace import is no value | acceptance 2 | X7 a namespace import that closes a cycle |
| A7c | type elements are values | acceptance 2 | X7 an import of type elements is no value import |
| A7d | re-exports are no edge | acceptance 2 | X7 a re-export that closes a cycle |
| A7e | no runner-import check | acceptance 2 | X7 a value import of card-runner.ts |
| A7f | no cycle check | acceptance 2 | X7 two family files that import a value from each other |
| A8a | limit inclusive | acceptance 2 | X8 a file of 2000 lines |
| A8b | named limit exclusive | acceptance 2 | X8 a file of 2000 lines that OVER_LIMIT names |
| A4s | host of any form | acceptance 2 | X4 a host that is no object literal |
| A8c | no unnamed check | acceptance 2 | X8 a file of 2001 lines |
