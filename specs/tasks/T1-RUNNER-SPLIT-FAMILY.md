---
id: T1-RUNNER-SPLIT-FAMILY
title: "A family test pins the files of the card runner, their imports, the host object and the 2000-line limit, and two scenario tests record how the runner calls its injected functions and its own public methods"
status: merged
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
  - R1. `tests/infra/card-family.ts` shall export the pure function `familyProblems(files, expected)`, which takes a map from path to source text and the expected lists, and returns at least one problem text for each construct that rule A0 refuses and for each broken rule A1 to A8 of section Rules, within the limit that section Rules states for a file with an A0 problem.
  - R2. `tests/surface/card-runner-family.test.ts` shall hold the expected lists of section Lists as constants and assert that `familyProblems` returns no problem for the files of `src/loop/`.
  - R3. The family test shall assert, for each row of section Counterexamples, that `familyProblems` returns a problem that names the file and the member, key or construct.
  - R4. `check:tree` in `package.json` and the list of `tests/surface/check-tree.test.ts` shall name `tests/surface/card-runner-family.test.ts`.
  - R5. `tests/scenarios/card-runner-host.test.ts` shall record, for each call the runner makes of an injected `runner` and `asyncRunner` in the flows of section Flows, whether the receiver is the runner, and pass on the base.
  - R6. The same file shall drive `card next` at SHIP on a subclass that overrides `shipBindings`, `applyShipResult` and `worktreePath`, assert that each override runs, and pass on the base.
  - R7. `docs/ARCHITECTURE.md` shall state (a) that the files `src/loop/card-*.ts` are the card runner, (b) that `tests/surface/card-runner-family.test.ts` pins their list and rules, and (c) the 2000-line limit for a file directly under `src/loop/`.
  - R8. `changelog.d/T1-RUNNER-SPLIT-FAMILY.md` shall state the deliverable of this card in one line.
  - R9. IF a family file holds a construct outside section Supported syntax, THEN `familyProblems` shall return an `A0` problem that names the file, the line and the construct.
acceptance:
  - 1. `tests/surface/card-runner-family.test.ts`, new test `acceptance 1: the card runner family holds its rules`: no problem on the repository, with the lists of section Lists. RED on the base. [R1] [R2] [dod arm 1]
  - 2. Same file, new test `acceptance 2: each rule names its counterexample`, one case for each form of each row of section Counterexamples, on inline sources. [R1] [R3] [R9] [dod arm 1]
  - 3. `tests/surface/check-tree.test.ts` passes with the new file in both lists. [R4] [dod arm 1]
  - 4. `tests/scenarios/card-runner-host.test.ts`, new test `acceptance 4: the receiver of each injected call`. Passes on the base with no line of `src/` changed. [R5] [dod arm 2]
  - 5. Same file, new test `acceptance 5: a subclass override of a public method runs`. Passes on the base with no line of `src/` changed. [R6] [dod arm 2]
  - 6. RED receipt: the complete raw TAP on the base with the candidate's test files. Items 1 and 2 fail; items 4 and 5 pass. [R1] [R5] [R6]
  - 7. Guard sweep G1 to G5 of this card: the pull request states, for each row, the test that failed. [R5] [R6]
  - 8. The `docs/ARCHITECTURE.md` text states R7 (a), (b) and (c) (reviewer-verified against the diff). [R7]
  - 9. The changelog fragment states R8 (reviewer-verified against the diff). [R8]
depends_on: [T1-RUNNER-SPLIT-PINS]
budget: 1200
tdd: true
sweep: "Main c05c15a9. `tests/surface/check-tree.test.ts:11-47` lists 35 files and `package.json:35` runs the same 35. `src/loop/` holds 7 files; the longest but `card-runner.ts` (4258 lines) is `controller.ts` (1375). `src/loop/card-runner.ts:323-329` sets `runner`, `asyncRunner`, `git`, `gh` and `shipPath`. The runner calls `this.runner(` at `:344`, `:401` and `:609` and `this.asyncRunner(` at `:2726`; it passes `this.runner` on at `:554`, `:614` and `:3341` and `this.asyncRunner` at `:3247`. `tests/scenarios/_harness.ts` `makeFixture` gives `fx.deps` for `new CardRunner({ ...fx.deps, runner, asyncRunner })`."
forbid: [network, credentials]
non_goals:
  - "an edit under `src/`"
  - "the form of a delegate and the comparison with the base: `scripts/move-check.ts`"
  - "a byte limit: the plan reports bytes and gates lines"
  - "the stale count in the title of `tests/surface/check-tree.test.ts` acceptance 1"
  - "a judgement of a construct outside section Supported syntax: rule A0 refuses it, valid TypeScript or not, and a later card that needs it widens the syntax with its own counterexamples"
  - "a source text that does not parse: `npm run typecheck` refuses it before the family test runs"
  - "a member added to `CardRunner` at run time, through its prototype or a property definition: rule A3 reads the class declaration"
hygiene: "Lessons checked 2026-12-09: assert on the returned problem list, not on its length. Parse with the `typescript` package the repository has, as `tests/surface/harness-deps.test.ts` does. The scenario test injects `function` expressions, not arrows, so that `this` is the call's receiver; it uses fixed ISO timestamps and the fixture clock. Estimate (added plus deleted), from the amendment prototype of 2026-12-10: `familyProblems` with rule A0 498 (the candidate 90c201ec has 493); the family test 302, for its lists and about 160 inline cases; the scenario test 189; the two lists, docs and changelog 6; total 995."
doc_sync: "docs/ARCHITECTURE.md (Module map, the loop paragraph)"
---

# T1-RUNNER-SPLIT-FAMILY

Plan `plans/card-runner-split.md`, preparation card 4 of 4. Spec `specs/card-runner-split.md`, section The family test, requirements R1 to R3 and R10 to R13.

## Deliverable
`tests/surface/card-runner-family.test.ts` runs in every card's typecheck and holds the structure of the card runner's files. `tests/scenarios/card-runner-host.test.ts` records two behaviours that a move could change without a type error.

On this card's base the family is `src/loop/card-runner.ts` alone, so most rules have nothing to check yet. Acceptance 2 proves each rule on inline sources. Each move card then adds its file and its names to the lists.

The rules read a stated supported syntax. Rules S1 to S8 restrict the module links of a family file and the places where the names that the rules read appear. `familyProblems` refuses each construct that breaks S1 to S8 (rule A0). Other syntax is not restricted. So a form that the rules do not read fails the test; it does not pass unchecked.

## Rules
| Rule | Holds when |
|---|---|
| A0 | each family file holds no construct that rules S1 to S8 of section Supported syntax refuse; each refused construct gives at least one problem that names the file, the line and the construct |
| A1 | the files `src/loop/card-*.ts` equal `FAMILY` |
| A2 | `src/loop/card-runner.ts` exports exactly `EXPORTS`, type exports and re-exports included |
| A3 | each name of `MOVED[file]` is a top-level function of `file`, and the class declares no member of that name, unless `DELEGATES` names it |
| A4 | while `src/loop/card-host.ts` is absent, the class declares no member `host` and the last statement of its constructor does not assign `this.host`; when it exists, the class declares one member `host`, the field `private readonly host: CardHost` with no initializer, and the last statement of the constructor is `this.host = { ... }`, an object literal (S6 refuses every other write of `this.host`); each entry is `k: this.k` for a key of `BY_REFERENCE`, or an arrow with no `async` `k: (p...) => this.m(p...)` that passes its own parameters in order, with `m` equal to `k` or given by `CALL_ALIAS`; `card-host.ts` declares `CardHost` once, as an interface with no heritage clause and no type parameter, whose members are property or method signatures, none of them named in `FORBIDDEN` |
| A5 | `src/loop/card-host.ts`, when it exists, holds only `import type` statements, interfaces and type aliases, and every import or re-export of it is an `import type` or `export type` statement |
| A6 | each family file declares at most one `Deps` type, a type alias with no type parameter that is `Pick<CardHost, K>` with exactly two type arguments, alone or intersected with the `Deps` types of other family files; `K` is `never`, a string literal type or a union of string literal types, and its strings equal the members the file reads, the names `k` of the expressions `deps.<k>` in the file; the intersected types equal the `Deps` types of the functions of other files that the file calls with `deps`; each function that takes `deps` types it with the `Deps` type of its own file; a function of `MOVED` takes `deps` exactly when it reads a member as `deps.<k>`, or reaches through calls of family functions one that does; no family file declares an interface with a `Deps` name |
| A7 | no family file but `card-runner.ts` imports a value from `card-runner.ts`, and the value imports between family files form no cycle; a value import is each import or `export ... from` declaration that is not an `import type` or `export type` statement, `import { type X }` included, because `verbatimModuleSyntax` keeps it at run time |
| A8 | each `.ts` file directly under `src/loop/` has at most 2000 lines, unless `OVER_LIMIT` names it; a file that `OVER_LIMIT` names has more than 2000 |

A line count is the number of line feeds, plus one when a file that is not empty does not end in a line feed. Rule A8 makes the card that brings `card-runner.ts` to 2000 lines or fewer remove it from `OVER_LIMIT`: the test fails until it does.

Rules A1 and A8 hold on every file. Rules A2 to A7 are defined on the supported syntax. A file with an A0 problem fails the test, and the problems of rules A2 to A7 that `familyProblems` returns for that file are not part of this contract.

## Supported syntax
Rules S1 to S8 restrict module links and the places of the names that rules A2 to A7 read: family function names, `deps`, `this` and `this.host` in `CardRunner`, `Pick`, `CardHost` and the `Deps` types. Other syntax is not restricted. A family function is a top-level function declaration with a body in a family file. A file binds it by its declaration or by a named import. A `Deps` type is a type named `<Name>Deps` other than `CardRunnerDeps`, in rules A6 and S8 alike.
- S1. Module links. A family file links to another module only by an `import` declaration or an `export ... from` declaration with a string specifier. A specifier is `node:<name>`, or a relative path that ends in `.ts` and holds no `?`, `#`, `\`, `:` or `//`. A relative specifier that resolves directly under `src/loop/` names a file of the map given to `familyProblems`, letter case included. Refused: another specifier, such as a URL, a package name or a path alias, and `import()`, an `import('...')` type, `import.meta`, `require`, `import ... =`, `export =`, `export default` and the `default` modifier, `export *`, and a `namespace`, `module` or `global` declaration.
- S2. Family imports. An import of a family file is `import { ... }` or `import type { ... }` with at least one element. Each element of it, and of an `export { ... } from` a family file, names a top-level declaration that the target file exports with the `export` modifier. Refused: a default or namespace import, an import with no element, and a name that the target exports only by an export list or a re-export.
- S3. Bindings. No declaration below the top level of a family file binds a name that the file binds to a family function. This covers variables, parameters, functions, classes, catch and loop variables, type parameters, type aliases and interfaces.
- S4. Function uses. A name that the file binds to a family function appears only as the name of its declaration, in an import or export element, as the callee of a call without `?.`, or after `typeof` in a type. Refused: each other use, such as a function passed as a value, a callee in parentheses, `.call`, `.bind` or `new`, and a top-level function declaration without a body, such as an overload signature or `declare function`.
- S5. `deps`. The identifier `deps`, other than as a member or key name, appears only as the first parameter of a top-level function or of the constructor of `CardRunner`, as a read `deps.<name>` without `?.`, or as the first argument of a call, by its name, of a family function whose first parameter is `deps`. Refused: each other use, such as a write of `deps.<name>` by an assignment, a destructuring, `++`, `--` or `delete`, also through `!`, `as`, `satisfies`, a type assertion or parentheses, `deps[...]`, a destructuring of `deps`, a spread, `typeof deps`, a later argument, a call of another function, or a parameter `deps` of a nested function.
- S6. `this` in `CardRunner`. `card-runner.ts` holds one top-level declaration of `CardRunner`, a class declaration with no heritage clause. The class holds no function expression, function declaration, class, static block, parameter property, or method or accessor of an object literal. In it, `this` appears only as `this.<name>` without `?.`. `this.host` appears only as the left operand of `=` in the last statement of the constructor, or as the first argument of a call, by its name, of a family function whose first parameter is `deps`.
- S7. Names. A family file holds no computed property name.
- S8. Host types. `Pick` appears only as `Pick<CardHost, K>`, the body or a member of the intersection of a top-level type alias `<Name>Deps`. `CardHost` appears only as the name of the interface of `card-host.ts`, as an element with no `as` of an import whose specifier resolves to `src/loop/card-host.ts`, as the first type argument of such a `Pick`, or as the type of the field `host` of `CardRunner`. A name `<Name>Deps` other than `CardRunnerDeps` appears only as the name of a top-level type alias, as an import or export element with no `as`, as a member of the intersection of a `Deps` type alias, or as the type of a parameter `deps`.

Measured on 2026-12-10 with a prototype of these rules on the candidate's `familyProblems`: the files of `src/loop/` on main 8f66b534 and each of the eleven states of the planner's trial (bundle `trial-m10`: main 72ffe41c, then M1 to M10) give no A0 problem and no other problem, with the lists of each step.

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
| X0 | S1: `import.meta`; `require`; an `import()` and an `import('./card-host.ts')` type of the host file; `export =`; `export default`; `export *`; a `declare module './card-host.ts'` that adds a member to `CardHost`; a `file:` URL specifier; a package specifier; a family specifier in another letter case. S2: a namespace import; a default import; `import {}`; an import with no clause; an import of a name that the target only re-exports. S3: a local variable, parameter, loop variable, catch variable, function expression name, case-clause declaration and `var` in a nested block, each with the name of a family function. S4: a family function passed as a value, called in parentheses, called with `?.` and called through `.call`; an overload signature. S5: `deps.k = 1`; `({ k: deps.k } = ...)`; `deps.k! = 1`; `(deps.k as unknown) = 1`; `delete (deps.k as unknown)`; `deps['k']`; a destructuring of `deps`; `typeof deps`; `deps?.k`; `deps` as a later argument; `deps` passed to a function outside the family; a parameter `deps` of a nested function. S6: `this['host'] =`; `(this).host =`; `({ host: this.host } = ...)`; `this.host ??=`; a read of `this.host` that is not a call argument; a bare `this`; a function expression in the class; a heritage clause; a second declaration of `CardRunner`; `CardRunner` as a class expression; a parameter property; a static block; an object literal method. S7: a computed name of a class member and of a `CardHost` member. S8: a declared `Pick`; an imported `Pick`; `CardHost` imported with `as`; a `Deps` type imported with `as`; a type parameter with the name of a `Deps` type; a parameter of a `Deps` type that is not `deps` | the file, the line and the construct |
| X1 | a file `src/loop/card-extra.ts` that `FAMILY` does not name; a `FAMILY` name with no file | the file |
| X2 | `card-runner.ts` exports one more name; one fewer | the name |
| X3 | a `MOVED` name that the class still declares; a `MOVED` name with no function in its file | the name |
| X4 | a host entry `save: this.save`; an entry `save: (run) => this.store.saveCardRun(run)`; an entry `save: (a, b) => this.save(b, a)`; an entry `save: async (run) => this.save(run)`; two host assignments; a statement after the assignment; `storedState` in `CardHost`; a family with `card-host.ts` whose constructor assigns no host; a field `host` without `private readonly`; a getter `host` beside the field; a `CardHost` declared twice; a `CardHost` that is a type alias, extends an interface, has a type parameter or has an index signature | the key, `host`, `constructor` or `CardHost` |
| X5 | `card-host.ts` with a `const`; a file that imports it with `import { type CardHost }`; a file that re-exports a host type with `export { ... } from` | the file |
| X6 | a `Pick` key the file never reads; a member the file reads that the `Pick` lacks; a missing intersection; an intersection with `CardHost` itself; an intersection with a `Deps` type whose functions the file does not call; an intersection of a type with itself; a function of `MOVED` that takes `deps` and reaches no read of `deps.<k>`; a function without `deps` that calls a function taking `deps`; two `Deps` types in one file; a `Deps` type with a type parameter; a `deps` parameter typed with the `Deps` type of another file; a `Pick` with one type argument; a `Pick` key given by a type alias | the type and the key or type, or the function |
| X7 | `card-ship.ts` importing the value `quotedList` from `./card-runner.ts`; two family files importing a value from each other; two family files whose cycle closes through an `import { type X }` | the files |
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

## PR summary

### What
A new family test pins the files of the card runner and their rules in `check:tree`. A new scenario test records how the runner calls its injected functions and its public methods.

### Why / Intent
Plan `plans/card-runner-split.md` splits `src/loop/card-runner.ts` over several `card-*.ts` files. Each move card needs a test that fails when a move breaks the host object, the `Deps` types or the imports. A checker that resolves every TypeScript form was the option not taken: three reviews found new forms each time. The amended card states a supported syntax, and the checker refuses every other construct.

### How / Behaviour
Read `tests/infra/card-family.ts`, then `tests/surface/card-runner-family.test.ts`, then `tests/scenarios/card-runner-host.test.ts`. `familyProblems` parses each file with the `typescript` package and returns one text for each broken rule. Rule A0 refuses each construct outside S1 to S8 and names the file, the line and the construct.

### System impact
Only tests, docs and the `check:tree` list change; no file under `src/` changes.
CLI/API/state compatibility: Not applicable: no command, option, configuration key or stored record changes.
Performance and resource lifetime: The family test reads the files of `src/loop/` once and parses them in memory; it starts no process.
Concurrency and locking: Not applicable: the tests take no lock; the scenario test uses its own temporary state directory.

### Security
Permissions and trust boundaries: Unchanged: the tests read repository files with the rights of the caller.
Untrusted input: The checker reads only source text of the repository and inline test sources.
Secrets and personal data: Problem texts hold file paths, line numbers and source fragments only.
Dependency changes: Not applicable: the `typescript` package is already a dependency.

### Tests and review
Acceptance 1 asserts no problem on `src/loop/`. Acceptance 2 holds 188 inline rows, one for each counterexample form. Acceptances 4 and 5 pass on the base with no `src/` change.
Failure cases: Each row of section Counterexamples, X0 to X8, and 180 loosened guards of the guard sweep; none survives.
Evidence and verification limits: DoD `npm run typecheck && node --test tests/scenarios/card-runner-host.test.ts` exits 0 on Windows, Node 22.23.1. CI runs the full suite and the build.

### Risk
Low: the change adds tests and changes no product code.
Failure and detection: A false refusal fails `check:tree` with an `A0` line that names the file, the line and the construct. A later card widens the syntax with its own rows.
Rollback and state recovery: Revert the commit; the tests leave no state.

### Ownership
Card T1-RUNNER-SPLIT-FAMILY, goal g-20261209182800-a3dec6, orchestrator item T1-RUNNER-SPLIT-FAMILY. Issue: Not applicable: the card has no issue.

### Docs
`docs/ARCHITECTURE.md`, the `src/loop/run-driver.ts` paragraph, states the family, its test, rule A0 and the 2000-line limit. `changelog.d/T1-RUNNER-SPLIT-FAMILY.md` is new.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/card-runner-family.test.ts` acceptance 1 | RED at an assertion in run B below (complete raw TAP), with a stub `familyProblems` that reports one problem; on the base the file does not load (run C); GREEN: passes in the DoD, no problem on the 7 files of `src/loop/` |
| 2 | same file, acceptance 2: 188 rows, one subtest each | RED: 131 of the 188 rows fail at their assertions on the `familyProblems` of the previous candidate 90c201ec (run D); the 57 that pass are 48 rows kept from before and 9 new rows of supported forms or already-checked A6 forms. Runs A and B: all 106 rows of the first candidate fail on stubs; GREEN: each row returns exactly its problems |
| 3 | `tests/surface/check-tree.test.ts` | passes in the DoD with `tests/surface/card-runner-family.test.ts` in `FILES` and in `check:tree` |
| 4 | `tests/scenarios/card-runner-host.test.ts` acceptance 4 | asserts the command and the receiver of every call of the injected functions in each flow, in order; passes on the base (run C) and in the DoD, no `src/` line changed |
| 5 | same file, acceptance 5 | passes on the base (run C) and in the DoD, no `src/` line changed |
| 6 | run B below, complete raw TAP; runs A and C | B: items 1 and 2 fail at their assertions, items 4 and 5 pass; A: item 2 fails at its assertions; C (the base file): items 4 and 5 pass, the family test file does not load |
| 7 | guard sweep G1 to G5 and the 180-row sweep of `familyProblems` below | each row fails its named test; none survives |
| 8 | `docs/ARCHITECTURE.md`, Module map, the `src/loop/run-driver.ts` paragraph | states R7 (a), (b) and (c); reviewer check |
| 9 | `changelog.d/T1-RUNNER-SPLIT-FAMILY.md` | one line; reviewer check |
| DoD | the dod_command at the candidate | exit 0; typecheck and check:tree pass 459, fail 0; the host test passes 2, fail 0 |

Size: 1029 lines outside the card file (1027 added, 2 deleted, against the merge base with main), of the budget of 1200. The merges of main bring lines that are not this card's and are not counted.

Acceptance 5 notes: `worktreePath` runs at SHIP only when the stored run has no worktree path. A ship path whose `ship` clears that path in the store, as another writer would, makes the build directive of the failed ship (`dod-failed`) ask `worktreePath`.

### Repair of R3 decision 1
Each finding and the rows that hold it; each row fails on the first candidate's `familyProblems` (65b5d358):
- RED evidence: runs A and B below, at assertions.
- every injected call: acceptance 4 lists each call of each flow with its receiver, both R3 reviewer calls and the candidate diff reads included.
- destructured exports: row "X2 destructured exports".
- computed member names: rows "X3 a MOVED name the class declares under a computed name" and "X4 storedState in CardHost under a computed name".
- a host field initializer: row "X4 a field host with an initializer".
- a composed CardHost: rows "X4 a CardHost composed of two types" and "X4 a CardHost that extends another interface"; such a type is refused, since its keys cannot be read.
- `import()` of the host file: row "X5 an import() of the host file".
- namespace calls and shadowing: rows "X6 a function without deps that calls a deps reader through a namespace", "X6 a local function that hides a family function", "X6 a parameter that hides a family function", "X6 a nested function that hides a family function", "X6 a parameter that hides a namespace import".
- type identity: row "X6 a Deps type imported under another name".
- a parameter or intersection that is not a Deps type: rows "X6 a deps parameter of a type that is not a Deps type", "X6 a deps parameter of type CardHost", "X6 an intersection with CardHost itself", "X6 an intersection with a type that is not a Deps type of the family", "X6 an intersection with a Deps type of a file outside the family", "X6 an intersection with a Deps name its file does not declare", "X6 an intersection with a family type whose name does not end in Deps".
- Deps interfaces: rows "X6 a Deps interface" and "X6 an interface CardRunnerDeps outside card-runner.ts"; `CardRunnerDeps` of `card-runner.ts` is the one exemption.
- `Pick<CardHost, never>`: row "X6 a file that reads no member picks never".

### Repair of R3 decision 2
Each finding and the rows that hold it; each row fails on the `familyProblems` of a5701401:
- RED evidence: run B below holds the complete raw TAP with items 1 and 2 failing at assertions and items 4 and 5 passing.
- computed names: a key of a top-level `const` reads as its text ("X3 a MOVED name the class declares under a constant key"); a key of no known text is refused ("X3 a class member whose computed name has no known text", "X3 a class member under a let key has no known text", "X4 a CardHost member whose computed name has no known text").
- host assignments: `this['host']` and every assignment operator count ("X4 an assignment of this['host'] before the host assignment", "X4 an assignment this.host ??= before the host assignment"); an assignment to a key of no known text is refused ("X4 an assignment of a member of this whose key has no known text").
- a type `import('./card-host.ts')`: row "X5 a type import() of the host file".
- `import {} from` and `export {} from` are value imports: rows "X7 an import {} that closes a cycle" and "X7 an export {} from that closes a cycle".
- local scopes: rows for a loop variable, a catch variable, a function expression name and a case clause declaration.
- `ns['f']` calls: row "X6 a call ns['f'] of a deps reader from a function without deps".
- default imports: row "X6 a default import of a deps reader".
- re-exports of functions and types: rows "X6 a function and a Deps type imported through re-exports", "X6 a call through export * and a namespace from a function without deps", "X6 a function exported under another name by an export list", "X6 a name of a module that exports * from itself".
- a declared Pick: row "X6 a Pick the file declares".
- other uses of deps, which no rule can name, are refused: rows "X6 a destructuring of deps", "X6 a key of deps with no known text"; `deps['k']` reads as `deps.k` ("X6 a read deps['clock'] counts as a read").

### Repair of R3 decision 3, under the amended card (rule A0)
The amendment of e3a65167 adds rule A0 and section Supported syntax. `familyProblems` now refuses each construct outside S1 to S8 with an `A0` problem that names the file, the line and the construct. The scope, re-export and computed-key resolution of decisions 1 and 2 is gone. Rows of decisions 1 and 2 whose form S1 to S8 now refuse expect the `A0` problems; rows whose meaning changed carry the rule in their name.
Renamed rows of the repairs above: "X6 a <local function, parameter, nested function, loop variable, catch variable, function expression name, case clause declaration> that hides a family function" are now "S3 ..."; "X6 a parameter that hides a namespace import" is "S2 a namespace import hidden by a parameter"; "X6 a Deps type imported under another name" is "S8 ..."; "X6 a default import of a deps reader", "X6 a function and a Deps type imported through re-exports" and "X6 a function exported under another name by an export list" are "S2 ..."; "X6 a read deps['clock'] counts as a read" is "S5 deps['k']"; "X7 an import of type elements is no value import" is "X7 an import of type elements in a cycle is a value import".
Each finding of decision 3 and the rows that hold it:
- a local `const` that shadows a key: S6 and S7 refuse every computed name and `this[...]` ("X3 a MOVED name the class declares under a constant key", "X4 an assignment of this['host'] before the host assignment").
- `(this.host) =`: row "S6 (this.host) =".
- `({ host: this.host } = ...)`: row "S6 a destructuring write of this.host".
- a nested `var`: row "S3 a var in a nested block with the name of a family function".
- a relay with a private local name: S2 refuses a name the target only re-exports ("S2 a function and a Deps type imported through re-exports", "S2 a function exported under another name by an export list").
- `(record)(...)`: row "S4 a family function called in parentheses".
- a qualified `Common.CommonDeps` in a parameter or an intersection: S2 refuses the namespace import, S8 the qualified name ("S8 a Deps type qualified by a namespace").
- an imported `Pick`: row "S8 an imported Pick".
- `typeof deps`: row "S5 typeof deps".
Changes to the prototype of the amendment (`_local/family-amend-consensus/proto/`), each with a row:
- `new.target` is not refused; S1 names `import.meta` only ("S1 new.target is supported").
- S6 applies to the class `CardRunner` of `card-runner.ts` only ("S6 a class CardRunner in another family file is not restricted").
- S8: `Pick` has exactly two type arguments, the first the type `CardHost` ("X6 a Pick with one type argument", "X6 a Deps type that is not a Pick of CardHost").
- an enum member name is a member name ("S4 an enum member with the name of a family function is supported").
- problem texts name rule S8, not the planner's labels F6 and F8.
Trial check: `node run-check.ts tests/infra/card-family.ts <clone> main=8f66b534 M1=e219b53a ... M10=cb3c7728` with bundle `trial-m10` gives 0 problems and 0 refusals on main and on each of M1 to M10.

### RED runs
Windows, Node 22.23.1, test files of commit f1670f16, no `src/` change against base 659be3d1, `node --test --test-reporter=tap tests/surface/card-runner-family.test.ts tests/scenarios/card-runner-host.test.ts`.
- Run A: `tests/infra/card-family.ts` replaced by the base file plus a stub `familyProblems` that returns `[]`. Exit 1; pass 26, fail 84: acceptance 2 and 83 of its rows fail; acceptance 1, the 23 rows that expect no problem and items 4 and 5 pass. TAP sha256 e6ef4173154a7ab509d4a24403e053225afd66d8d0594cfb2ee4262c964b117f.
- Run C: the base `tests/infra/card-family.ts`. Exit 1; items 4 and 5 pass; the family test file does not load, since `familyProblems` is not exported.
- Run D, subtest lines of the TAP below: the test files of this candidate with the `tests/infra/card-family.ts` of the previous candidate 90c201ec. Exit 1; pass 60, fail 132: acceptance 2 and 131 of its 188 rows fail at their assertions; acceptance 1 and items 4 and 5 pass. TAP sha256 adfa69f845dee5b50d48bbb68f0d109c4dff9276c0b0cf6fd79f5b6088443cb6

```
ok 1 - the inline family
ok 2 - X1 a family file FAMILY does not name
ok 3 - X1 a FAMILY name with no file
ok 4 - X2 one more export
ok 5 - X2 one more type export
ok 6 - X2 one more re-export
ok 7 - X2 one fewer export
ok 8 - X3 a MOVED name the class still declares
ok 9 - X3 a MOVED name with no function
ok 10 - X4 an entry save: this.save
ok 11 - X4 an entry that calls another member
ok 12 - X4 an entry that reorders its parameters
ok 13 - X4 an alias entry that does not spread its rest parameter
ok 14 - X4 an alias entry that calls the key
not ok 15 - X4 two host assignments
not ok 16 - X4 a statement after the assignment
ok 17 - X4 storedState in CardHost
not ok 18 - X4 a host file and a constructor that assigns no host
not ok 19 - X4 a field host without private readonly
not ok 20 - X4 a field host of another type
not ok 21 - X4 no host file and a field host
ok 22 - X4 no host file and an assignment of this.host
ok 23 - X5 a host file with a const
not ok 24 - X5 an import { type CardHost }
ok 25 - X6 a Pick key the file never reads
ok 26 - X6 a member the file reads that the Pick lacks
ok 27 - X6 a missing intersection
not ok 28 - X6 an intersection with CardHost itself
not ok 29 - X6 an intersection with a type that is not a Deps type of the family
ok 30 - X6 an intersection with a Deps type the file does not call
ok 31 - X6 an intersection of a type with itself
not ok 32 - X6 a Deps type that is not a Pick of CardHost
ok 33 - X6 a MOVED function that takes deps and reaches no read
ok 34 - X6 a function without deps that calls a function taking deps
ok 35 - X7 a value import of card-runner.ts
ok 36 - X7 two family files that import a value from each other
ok 37 - X8 a file of 2001 lines
ok 38 - X8 a file of 2001 lines with no final line feed
ok 39 - X8 a file of 2000 lines that OVER_LIMIT names
ok 40 - X8 a file of 2000 lines with no final line feed that OVER_LIMIT names
ok 41 - X8 a file of 2000 lines
ok 42 - X8 a file of 2001 lines that OVER_LIMIT names
ok 43 - a file in a subdirectory and a .tsx file are neither family files nor checked for lines
ok 44 - X8 an empty file that OVER_LIMIT names
ok 45 - X4 an entry that forwards to another member
not ok 46 - X4 a host that is no object literal
not ok 47 - X2 an export *
not ok 48 - X2 an export default
ok 49 - X4 a BY_REFERENCE entry that reads another member
ok 50 - X4 an entry that passes an extra argument
ok 51 - X4 an entry with a parameter default
not ok 52 - X4 a field host without readonly
ok 53 - X4 another type of the host file with a FORBIDDEN name
ok 54 - X5 a host file with a value import
ok 55 - X6 a Pick key that is not a string literal
ok 56 - X6 a call that does not pass deps adds no intersection
not ok 57 - X7 an import of type elements in a cycle is a value import
not ok 58 - X7 a namespace import that closes a cycle
ok 59 - X2 destructured exports
not ok 60 - X3 a MOVED name the class declares under a computed name
not ok 61 - X4 storedState in CardHost under a computed name
not ok 62 - X4 a field host with an initializer
not ok 63 - X4 a CardHost composed of two types
not ok 64 - X4 a CardHost that extends another interface
not ok 65 - X5 an import() of the host file
not ok 66 - X6 a function without deps that calls a deps reader through a namespace
not ok 67 - S3 a local function that hides a family function
not ok 68 - S3 a parameter that hides a family function
not ok 69 - S3 a nested function that hides a family function
not ok 70 - S2 a namespace import hidden by a parameter
not ok 71 - X6 an intersection with a Deps type of a file outside the family
not ok 72 - X6 an intersection with a Deps name its file does not declare
not ok 73 - X6 a deps parameter of type CardHost
not ok 74 - X6 an intersection with a family type whose name does not end in Deps
ok 75 - X6 an interface CardRunnerDeps outside card-runner.ts
not ok 76 - S8 a Deps type imported under another name
not ok 77 - X6 a deps parameter of a type that is not a Deps type
not ok 78 - X6 a Deps interface
ok 79 - X6 a file that reads no member picks never
not ok 80 - X3 a MOVED name the class declares under a constant key
not ok 81 - X3 a class member whose computed name has no known text
not ok 82 - X4 a CardHost member whose computed name has no known text
not ok 83 - X4 an assignment of this['host'] before the host assignment
not ok 84 - X4 an assignment this.host ??= before the host assignment
not ok 85 - X4 an assignment of a member of this whose key has no known text
not ok 86 - X5 a type import() of the host file
not ok 87 - X6 a Pick the file declares
not ok 88 - X6 a destructuring of deps
not ok 89 - X6 a key of deps with no known text
not ok 90 - S5 deps['k']
not ok 91 - X6 a call ns['f'] of a deps reader from a function without deps
not ok 92 - S2 a default import of a deps reader
not ok 93 - S2 a function and a Deps type imported through re-exports
not ok 94 - X6 a call through export * and a namespace from a function without deps
not ok 95 - S3 a loop variable that hides a family function
not ok 96 - S3 a catch variable that hides a family function
not ok 97 - S3 a function expression name that hides a family function
not ok 98 - S3 a case clause declaration that hides a family function
not ok 99 - X3 a class member under a let key has no known text
not ok 100 - X6 an intersection with a Deps interface
not ok 101 - S2 a function exported under another name by an export list
not ok 102 - X6 a name of a module that exports * from itself
ok 103 - X6 a key named deps is not the parameter
ok 104 - X7 an export {} from that closes a cycle
not ok 105 - X7 an import {} that closes a cycle
ok 106 - X7 a re-export that closes a cycle
not ok 107 - S1 import.meta
not ok 108 - S1 require
not ok 109 - S1 a module declaration that augments CardHost
not ok 110 - S1 export =
not ok 111 - S2 a side-effect import of a family file
not ok 112 - S8 an imported Pick
not ok 113 - S8 CardHost imported under another name
not ok 114 - S8 a type parameter named as a Deps type
not ok 115 - S4 a family function passed as a value
not ok 116 - S4 a family function called in parentheses
not ok 117 - S4 an optional call of a family function
not ok 118 - S4 a family function called through call
not ok 119 - S5 deps?.k
not ok 120 - S5 deps as a later argument
not ok 121 - S5 deps passed to a function outside the family
not ok 122 - S5 a parameter deps of a nested function
not ok 123 - S5 typeof deps
not ok 124 - S6 a destructuring write of this.host
not ok 125 - S6 (this).host
not ok 126 - S6 a read of this.host that is not a call argument
not ok 127 - S6 a function expression in CardRunner
not ok 128 - S6 a heritage clause of CardRunner
not ok 129 - S6 a second declaration of CardRunner
not ok 130 - X4 CardHost declared twice
not ok 131 - X4 a CardHost with an index signature
not ok 132 - X4 a CardHost with a type parameter
not ok 133 - X4 an async arrow entry
not ok 134 - X4 a getter host beside the field
not ok 135 - X6 a deps parameter typed with the Deps type of another file
not ok 136 - X6 a generic Deps type
not ok 137 - X7 an import of type elements is a value import
not ok 138 - S6 a parameter property with a MOVED name
not ok 139 - S6 CardRunner as a class expression
not ok 140 - S1 an import of card-runner.ts by a file URL
not ok 141 - S1 a bare package specifier
not ok 142 - S1 a family specifier in another case
ok 143 - S8 a double-quoted import of the host file is supported
not ok 144 - X6 a Pick with one type argument
not ok 145 - S6 an object literal method in CardRunner
not ok 146 - S6 a static block in CardRunner
not ok 147 - S4 an overload signature of a family function
not ok 148 - S5 a write of deps.<k>
not ok 149 - S5 a destructuring write of deps.<k>
ok 150 - X6 a Pick key given by a type alias
ok 151 - A5 an export type of a host type is supported
not ok 152 - X5 a value re-export of a host type
not ok 153 - S5 a write of deps.<k> through !
not ok 154 - S5 a write of deps.<k> through as
not ok 155 - S5 a write of deps.<k> through a type assertion
not ok 156 - S5 a delete of deps.<k> through as
not ok 157 - S5 a destructuring write of deps.<k> through !
ok 158 - S5 a read of deps.<k> through ! and as is supported
not ok 159 - S3 a var in a nested block with the name of a family function
not ok 160 - S6 a bare this in CardRunner
not ok 161 - S8 a parameter of a Deps type that is not deps
not ok 162 - X6 two Deps types in one file
ok 163 - S1 new.target is supported
ok 164 - S4 an enum member with the name of a family function is supported
ok 165 - S6 a class CardRunner in another family file is not restricted
not ok 166 - S6 (this.host) =
not ok 167 - S8 a Deps type qualified by a namespace
not ok 168 - S1 import = and export as namespace
not ok 169 - S1 export * as a namespace
not ok 170 - S1 specifiers with ?, \#, \\, :, // and a node: path
ok 171 - S1 a member named require is supported
not ok 172 - S3 a nested class, type parameter, type alias, interface, enum and destructured name of a family function
not ok 173 - S8 a Pick outside a Deps type
not ok 174 - S8 a field of type CardHost other than host
not ok 175 - S8 CardHost imported from a file other than the host file
not ok 176 - S5 deps as a second parameter
not ok 177 - S5 deps as a parameter of a constructor outside CardRunner
not ok 178 - S5 deps passed to a family function that takes no deps
not ok 179 - S5 writes of deps.<k> through satisfies, arrays, spreads, ++, --, for-of and for-in
not ok 180 - S6 a function declaration, a class expression and an object literal accessor in CardRunner
not ok 181 - S6 this?.store
not ok 182 - S6 this.host as a later argument
not ok 183 - S6 this.host ??= as the last statement
not ok 184 - S8 a Deps type that is another Deps type alone
not ok 185 - X4 an entry with an optional call
not ok 186 - X6 a deps parameter of a Deps type with a type argument
ok 187 - X6 two Picks in one Deps type
not ok 188 - X6 a Deps type that intersects itself
```
- Run B, complete raw TAP below: the base file plus a stub that returns `['familyProblems is not implemented']`. Exit 1; pass 2, fail 108: acceptance 1 and all 106 rows of acceptance 2 fail at their assertions; items 4 and 5 pass.

```
TAP version 13
# Subtest: acceptance 4: the receiver of each injected call [R5]
ok 1 - acceptance 4: the receiver of each injected call [R5]
  ---
  duration_ms: 5524.7264
  type: 'test'
  ...
# Subtest: acceptance 5: a subclass override of a public method runs [R6]
ok 2 - acceptance 5: a subclass override of a public method runs [R6]
  ---
  duration_ms: 1747.7896
  type: 'test'
  ...
# Subtest: acceptance 1: the card runner family holds its rules [R1] [R2]
not ok 3 - acceptance 1: the card runner family holds its rules [R1] [R2]
  ---
  duration_ms: 6.7862
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:21:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   'familyProblems is not implemented'
    + ]
    - []
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0: 'familyProblems is not implemented'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:28:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: acceptance 2: each rule names its counterexample [R1] [R3]
    # Subtest: the inline family
    not ok 1 - the inline family
      ---
      duration_ms: 0.4794
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
      ...
    # Subtest: X1 a family file FAMILY does not name
    not ok 2 - X1 a family file FAMILY does not name
      ---
      duration_ms: 0.3301
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A1 src/loop/card-extra.ts: a family file that FAMILY does not name'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A1 src/loop/card-extra.ts: a family file that FAMILY does not name'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X1 a FAMILY name with no file
    not ok 3 - X1 a FAMILY name with no file
      ---
      duration_ms: 0.2006
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A1 src/loop/card-gone.ts: named by FAMILY, but no such file'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A1 src/loop/card-gone.ts: named by FAMILY, but no such file'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X2 one more export
    not ok 4 - X2 one more export
      ---
      duration_ms: 0.4449
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A2 src/loop/card-runner.ts: exports EXTRA, which EXPORTS does not name'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A2 src/loop/card-runner.ts: exports EXTRA, which EXPORTS does not name'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X2 one more type export
    not ok 5 - X2 one more type export
      ---
      duration_ms: 0.2489
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A2 src/loop/card-runner.ts: exports Extra, which EXPORTS does not name'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A2 src/loop/card-runner.ts: exports Extra, which EXPORTS does not name'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X2 one more re-export
    not ok 6 - X2 one more re-export
      ---
      duration_ms: 0.2032
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A2 src/loop/card-runner.ts: exports label, which EXPORTS does not name'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A2 src/loop/card-runner.ts: exports label, which EXPORTS does not name'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X2 one fewer export
    not ok 7 - X2 one fewer export
      ---
      duration_ms: 0.2522
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A2 src/loop/card-runner.ts: does not export quotedList'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A2 src/loop/card-runner.ts: does not export quotedList'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X3 a MOVED name the class still declares
    not ok 8 - X3 a MOVED name the class still declares
      ---
      duration_ms: 0.5011
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A3 src/loop/card-runner.ts: the class still declares label, which DELEGATES does not name'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A3 src/loop/card-runner.ts: the class still declares label, which DELEGATES does not name'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X3 a MOVED name with no function
    not ok 9 - X3 a MOVED name with no function
      ---
      duration_ms: 0.3882
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A3 src/loop/card-common.ts: gone is not a top-level function of the file'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A3 src/loop/card-common.ts: gone is not a top-level function of the file'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 an entry save: this.save
    not ok 10 - X4 an entry save: this.save
      ---
      duration_ms: 0.3775
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 an entry that calls another member
    not ok 11 - X4 an entry that calls another member
      ---
      duration_ms: 0.2013
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 an entry that reorders its parameters
    not ok 12 - X4 an entry that reorders its parameters
      ---
      duration_ms: 0.1687
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 an alias entry that does not spread its rest parameter
    not ok 13 - X4 an alias entry that does not spread its rest parameter
      ---
      duration_ms: 0.1065
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host entry callRunner is neither callRunner: this.callRunner for a key of BY_REFERENCE nor an arrow that passes its parameters to this.runner'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host entry callRunner is neither callRunner: this.callRunner for a key of BY_REFERENCE nor an arrow that passes its parameters to this.runner'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 an alias entry that calls the key
    not ok 14 - X4 an alias entry that calls the key
      ---
      duration_ms: 0.1101
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 two host assignments
    not ok 15 - X4 two host assignments
      ---
      duration_ms: 0.0963
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host is assigned 2 times'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host is assigned 2 times'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 a statement after the assignment
    not ok 16 - X4 a statement after the assignment
      ---
      duration_ms: 0.1293
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: the host assignment is not the last statement of the constructor'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: the host assignment is not the last statement of the constructor'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 storedState in CardHost
    not ok 17 - X4 storedState in CardHost
      ---
      duration_ms: 0.154
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-host.ts: CardHost declares storedState, which FORBIDDEN names'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-host.ts: CardHost declares storedState, which FORBIDDEN names'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 a host file and a constructor that assigns no host
    not ok 18 - X4 a host file and a constructor that assigns no host
      ---
      duration_ms: 0.1881
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: the constructor assigns no host'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: the constructor assigns no host'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 a field host without private readonly
    not ok 19 - X4 a field host without private readonly
      ---
      duration_ms: 0.1036
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host is not declared private readonly host: CardHost'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host is not declared private readonly host: CardHost'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 a field host of another type
    not ok 20 - X4 a field host of another type
      ---
      duration_ms: 0.0959
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host is not declared private readonly host: CardHost'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host is not declared private readonly host: CardHost'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 no host file and a field host
    not ok 21 - X4 no host file and a field host
      ---
      duration_ms: 0.1136
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: the class declares a field host while src/loop/card-host.ts is absent'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: the class declares a field host while src/loop/card-host.ts is absent'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 no host file and an assignment of this.host
    not ok 22 - X4 no host file and an assignment of this.host
      ---
      duration_ms: 0.0885
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: the class assigns this.host while src/loop/card-host.ts is absent'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: the class assigns this.host while src/loop/card-host.ts is absent'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X5 a host file with a const
    not ok 23 - X5 a host file with a const
      ---
      duration_ms: 0.0949
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A5 src/loop/card-host.ts: holds a statement that is not an import type, an interface or a type alias: export const host = 1;'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A5 src/loop/card-host.ts: holds a statement that is not an import type, an interface or a type alias: export const host = 1;'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X5 an import { type CardHost }
    not ok 24 - X5 an import { type CardHost }
      ---
      duration_ms: 0.0936
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A5 src/loop/card-ship.ts: imports src/loop/card-host.ts without import type'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A5 src/loop/card-ship.ts: imports src/loop/card-host.ts without import type'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a Pick key the file never reads
    not ok 25 - X6 a Pick key the file never reads
      ---
      duration_ms: 0.0849
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-common.ts: CommonDeps picks clock, which the file never reads as deps.clock'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-common.ts: CommonDeps picks clock, which the file never reads as deps.clock'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a member the file reads that the Pick lacks
    not ok 26 - X6 a member the file reads that the Pick lacks
      ---
      duration_ms: 0.0991
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-common.ts: the file reads deps.clock, which CommonDeps does not pick'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-common.ts: the file reads deps.clock, which CommonDeps does not pick'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a missing intersection
    not ok 27 - X6 a missing intersection
      ---
      duration_ms: 0.0916
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: ShipDeps lacks the intersection with CommonDeps, the Deps type of record that the file calls with deps'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: ShipDeps lacks the intersection with CommonDeps, the Deps type of record that the file calls with deps'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 an intersection with CardHost itself
    not ok 28 - X6 an intersection with CardHost itself
      ---
      duration_ms: 0.0857
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: ShipDeps intersects CardHost, which is not a Deps type of the family'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: ShipDeps intersects CardHost, which is not a Deps type of the family'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 an intersection with a type that is not a Deps type of the family
    not ok 29 - X6 an intersection with a type that is not a Deps type of the family
      ---
      duration_ms: 0.0862
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: ShipDeps intersects ReviewDeps, which is not a Deps type of the family'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: ShipDeps intersects ReviewDeps, which is not a Deps type of the family'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 an intersection with a Deps type the file does not call
    not ok 30 - X6 an intersection with a Deps type the file does not call
      ---
      duration_ms: 0.0818
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-common.ts: CommonDeps intersects ShipDeps, the Deps type of no function the file calls with deps'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-common.ts: CommonDeps intersects ShipDeps, the Deps type of no function the file calls with deps'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 an intersection of a type with itself
    not ok 31 - X6 an intersection of a type with itself
      ---
      duration_ms: 0.0796
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: ShipDeps intersects CommonDeps twice'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: ShipDeps intersects CommonDeps twice'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a Deps type that is not a Pick of CardHost
    not ok 32 - X6 a Deps type that is not a Pick of CardHost
      ---
      duration_ms: 0.0827
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: ShipDeps is not Pick<CardHost, K>, alone or intersected with other Deps types'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: ShipDeps is not Pick<CardHost, K>, alone or intersected with other Deps types'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a MOVED function that takes deps and reaches no read
    not ok 33 - X6 a MOVED function that takes deps and reaches no read
      ---
      duration_ms: 0.0808
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-common.ts: label takes deps and reaches no read of deps.<k>'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-common.ts: label takes deps and reaches no read of deps.<k>'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a function without deps that calls a function taking deps
    not ok 34 - X6 a function without deps that calls a function taking deps
      ---
      duration_ms: 0.136
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: forward takes no deps and reads deps.<k> or calls a family function that does'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: forward takes no deps and reads deps.<k> or calls a family function that does'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X7 a value import of card-runner.ts
    not ok 35 - X7 a value import of card-runner.ts
      ---
      duration_ms: 0.0934
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A7 src/loop/card-common.ts: imports a value from src/loop/card-runner.ts'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A7 src/loop/card-common.ts: imports a value from src/loop/card-runner.ts'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X7 two family files that import a value from each other
    not ok 36 - X7 two family files that import a value from each other
      ---
      duration_ms: 0.084
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A7 src/loop/card-common.ts, src/loop/card-ship.ts: the value imports of these files form a cycle'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A7 src/loop/card-common.ts, src/loop/card-ship.ts: the value imports of these files form a cycle'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X8 a file of 2001 lines
    not ok 37 - X8 a file of 2001 lines
      ---
      duration_ms: 0.0816
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A8 src/loop/big.ts: 2001 lines, above 2000, and OVER_LIMIT does not name it'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A8 src/loop/big.ts: 2001 lines, above 2000, and OVER_LIMIT does not name it'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X8 a file of 2001 lines with no final line feed
    not ok 38 - X8 a file of 2001 lines with no final line feed
      ---
      duration_ms: 0.0803
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A8 src/loop/big.ts: 2001 lines, above 2000, and OVER_LIMIT does not name it'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A8 src/loop/big.ts: 2001 lines, above 2000, and OVER_LIMIT does not name it'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X8 a file of 2000 lines that OVER_LIMIT names
    not ok 39 - X8 a file of 2000 lines that OVER_LIMIT names
      ---
      duration_ms: 0.0856
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A8 src/loop/big.ts: named by OVER_LIMIT, but 2000 lines, not above 2000'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A8 src/loop/big.ts: named by OVER_LIMIT, but 2000 lines, not above 2000'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X8 a file of 2000 lines with no final line feed that OVER_LIMIT names
    not ok 40 - X8 a file of 2000 lines with no final line feed that OVER_LIMIT names
      ---
      duration_ms: 0.08
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A8 src/loop/big.ts: named by OVER_LIMIT, but 2000 lines, not above 2000'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A8 src/loop/big.ts: named by OVER_LIMIT, but 2000 lines, not above 2000'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X8 a file of 2000 lines
    not ok 41 - X8 a file of 2000 lines
      ---
      duration_ms: 0.0858
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X8 a file of 2001 lines that OVER_LIMIT names
    not ok 42 - X8 a file of 2001 lines that OVER_LIMIT names
      ---
      duration_ms: 0.0834
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: a file in a subdirectory and a .tsx file are neither family files nor checked for lines
    not ok 43 - a file in a subdirectory and a .tsx file are neither family files nor checked for lines
      ---
      duration_ms: 0.1623
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X8 an empty file that OVER_LIMIT names
    not ok 44 - X8 an empty file that OVER_LIMIT names
      ---
      duration_ms: 0.1005
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A8 src/loop/big.ts: named by OVER_LIMIT, but 0 lines, not above 2000'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A8 src/loop/big.ts: named by OVER_LIMIT, but 0 lines, not above 2000'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 an entry that forwards to another member
    not ok 45 - X4 an entry that forwards to another member
      ---
      duration_ms: 0.0872
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 a host that is no object literal
    not ok 46 - X4 a host that is no object literal
      ---
      duration_ms: 0.0808
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host is not assigned an object literal'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host is not assigned an object literal'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X2 an export *
    not ok 47 - X2 an export *
      ---
      duration_ms: 0.0808
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A2 src/loop/card-runner.ts: exports *, which EXPORTS does not name'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A2 src/loop/card-runner.ts: exports *, which EXPORTS does not name'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X2 an export default
    not ok 48 - X2 an export default
      ---
      duration_ms: 0.0784
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A2 src/loop/card-runner.ts: exports default, which EXPORTS does not name'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A2 src/loop/card-runner.ts: exports default, which EXPORTS does not name'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 a BY_REFERENCE entry that reads another member
    not ok 49 - X4 a BY_REFERENCE entry that reads another member
      ---
      duration_ms: 0.0898
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host entry store is neither store: this.store for a key of BY_REFERENCE nor an arrow that passes its parameters to this.store'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host entry store is neither store: this.store for a key of BY_REFERENCE nor an arrow that passes its parameters to this.store'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 an entry that passes an extra argument
    not ok 50 - X4 an entry that passes an extra argument
      ---
      duration_ms: 0.0934
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 an entry with a parameter default
    not ok 51 - X4 an entry with a parameter default
      ---
      duration_ms: 0.0847
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host entry save is neither save: this.save for a key of BY_REFERENCE nor an arrow that passes its parameters to this.save'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 a field host without readonly
    not ok 52 - X4 a field host without readonly
      ---
      duration_ms: 0.09
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host is not declared private readonly host: CardHost'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host is not declared private readonly host: CardHost'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 another type of the host file with a FORBIDDEN name
    not ok 53 - X4 another type of the host file with a FORBIDDEN name
      ---
      duration_ms: 0.0975
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X5 a host file with a value import
    not ok 54 - X5 a host file with a value import
      ---
      duration_ms: 0.1361
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   "A5 src/loop/card-host.ts: holds a statement that is not an import type, an interface or a type alias: import { now } from '../core/clock.ts';"
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: "A5 src/loop/card-host.ts: holds a statement that is not an import type, an interface or a type alias: import { now } from '../core/clock.ts';"
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a Pick key that is not a string literal
    not ok 55 - X6 a Pick key that is not a string literal
      ---
      duration_ms: 0.1114
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-common.ts: CommonDeps is not Pick<CardHost, K>, alone or intersected with other Deps types'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-common.ts: CommonDeps is not Pick<CardHost, K>, alone or intersected with other Deps types'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a call that does not pass deps adds no intersection
    not ok 56 - X6 a call that does not pass deps adds no intersection
      ---
      duration_ms: 0.0975
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X7 an import of type elements is no value import
    not ok 57 - X7 an import of type elements is no value import
      ---
      duration_ms: 0.0875
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X7 a namespace import that closes a cycle
    not ok 58 - X7 a namespace import that closes a cycle
      ---
      duration_ms: 0.0843
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A7 src/loop/card-common.ts, src/loop/card-ship.ts: the value imports of these files form a cycle'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A7 src/loop/card-common.ts, src/loop/card-ship.ts: the value imports of these files form a cycle'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X2 destructured exports
    not ok 59 - X2 destructured exports
      ---
      duration_ms: 0.0929
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A2 src/loop/card-runner.ts: exports extra, which EXPORTS does not name',
        -   'A2 src/loop/card-runner.ts: exports first, which EXPORTS does not name'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A2 src/loop/card-runner.ts: exports extra, which EXPORTS does not name'
        1: 'A2 src/loop/card-runner.ts: exports first, which EXPORTS does not name'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X3 a MOVED name the class declares under a computed name
    not ok 60 - X3 a MOVED name the class declares under a computed name
      ---
      duration_ms: 0.0922
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A3 src/loop/card-runner.ts: the class still declares label, which DELEGATES does not name'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A3 src/loop/card-runner.ts: the class still declares label, which DELEGATES does not name'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 storedState in CardHost under a computed name
    not ok 61 - X4 storedState in CardHost under a computed name
      ---
      duration_ms: 0.091
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-host.ts: CardHost declares storedState, which FORBIDDEN names'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-host.ts: CardHost declares storedState, which FORBIDDEN names'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 a field host with an initializer
    not ok 62 - X4 a field host with an initializer
      ---
      duration_ms: 0.1043
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: the field host has an initializer'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: the field host has an initializer'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 a CardHost composed of two types
    not ok 63 - X4 a CardHost composed of two types
      ---
      duration_ms: 0.1288
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-host.ts: CardHost is not an interface without heritage clauses or a type literal, so its keys cannot be checked'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-host.ts: CardHost is not an interface without heritage clauses or a type literal, so its keys cannot be checked'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 a CardHost that extends another interface
    not ok 64 - X4 a CardHost that extends another interface
      ---
      duration_ms: 0.1282
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-host.ts: CardHost is not an interface without heritage clauses or a type literal, so its keys cannot be checked'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-host.ts: CardHost is not an interface without heritage clauses or a type literal, so its keys cannot be checked'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X5 an import() of the host file
    not ok 65 - X5 an import() of the host file
      ---
      duration_ms: 0.0874
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A5 src/loop/card-ship.ts: imports src/loop/card-host.ts without import type'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A5 src/loop/card-ship.ts: imports src/loop/card-host.ts without import type'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a function without deps that calls a deps reader through a namespace
    not ok 66 - X6 a function without deps that calls a deps reader through a namespace
      ---
      duration_ms: 0.0861
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: forward takes no deps and reads deps.<k> or calls a family function that does'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: forward takes no deps and reads deps.<k> or calls a family function that does'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a local function that hides a family function
    not ok 67 - X6 a local function that hides a family function
      ---
      duration_ms: 0.0824
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a parameter that hides a family function
    not ok 68 - X6 a parameter that hides a family function
      ---
      duration_ms: 0.0973
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a nested function that hides a family function
    not ok 69 - X6 a nested function that hides a family function
      ---
      duration_ms: 0.0858
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a parameter that hides a namespace import
    not ok 70 - X6 a parameter that hides a namespace import
      ---
      duration_ms: 0.0899
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 an intersection with a Deps type of a file outside the family
    not ok 71 - X6 an intersection with a Deps type of a file outside the family
      ---
      duration_ms: 0.1356
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: ShipDeps intersects ControllerDeps, which is not a Deps type of the family'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: ShipDeps intersects ControllerDeps, which is not a Deps type of the family'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 an intersection with a Deps name its file does not declare
    not ok 72 - X6 an intersection with a Deps name its file does not declare
      ---
      duration_ms: 0.0963
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: ShipDeps intersects GhostDeps, which is not a Deps type of the family'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: ShipDeps intersects GhostDeps, which is not a Deps type of the family'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a deps parameter of type CardHost
    not ok 73 - X6 a deps parameter of type CardHost
      ---
      duration_ms: 0.0871
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-common.ts: record takes deps of type CardHost, which is not a Deps type of the family',
        -   'A6 src/loop/card-ship.ts: ShipDeps intersects CommonDeps, the Deps type of no function the file calls with deps'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-common.ts: record takes deps of type CardHost, which is not a Deps type of the family'
        1: 'A6 src/loop/card-ship.ts: ShipDeps intersects CommonDeps, the Deps type of no function the file calls with deps'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 an intersection with a family type whose name does not end in Deps
    not ok 74 - X6 an intersection with a family type whose name does not end in Deps
      ---
      duration_ms: 0.0828
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: ShipDeps intersects Unused, which is not a Deps type of the family'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: ShipDeps intersects Unused, which is not a Deps type of the family'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 an interface CardRunnerDeps outside card-runner.ts
    not ok 75 - X6 an interface CardRunnerDeps outside card-runner.ts
      ---
      duration_ms: 0.0804
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-common.ts: CardRunnerDeps is an interface, not Pick<CardHost, K>'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-common.ts: CardRunnerDeps is an interface, not Pick<CardHost, K>'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a Deps type imported under another name
    not ok 76 - X6 a Deps type imported under another name
      ---
      duration_ms: 0.0793
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a deps parameter of a type that is not a Deps type
    not ok 77 - X6 a deps parameter of a type that is not a Deps type
      ---
      duration_ms: 0.084
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-common.ts: record takes deps of type Other, which is not a Deps type of the family',
        -   'A6 src/loop/card-ship.ts: ShipDeps intersects Other, which is not a Deps type of the family'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-common.ts: record takes deps of type Other, which is not a Deps type of the family'
        1: 'A6 src/loop/card-ship.ts: ShipDeps intersects Other, which is not a Deps type of the family'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a Deps interface
    not ok 78 - X6 a Deps interface
      ---
      duration_ms: 0.0802
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-common.ts: ExtraDeps is an interface, not Pick<CardHost, K>'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-common.ts: ExtraDeps is an interface, not Pick<CardHost, K>'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a file that reads no member picks never
    not ok 79 - X6 a file that reads no member picks never
      ---
      duration_ms: 0.0808
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X3 a MOVED name the class declares under a constant key
    not ok 80 - X3 a MOVED name the class declares under a constant key
      ---
      duration_ms: 0.0814
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A3 src/loop/card-runner.ts: the class still declares label, which DELEGATES does not name'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A3 src/loop/card-runner.ts: the class still declares label, which DELEGATES does not name'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X3 a class member whose computed name has no known text
    not ok 81 - X3 a class member whose computed name has no known text
      ---
      duration_ms: 0.0824
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A3 src/loop/card-runner.ts: the class declares a member whose computed name has no known text: [keyOf()]'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A3 src/loop/card-runner.ts: the class declares a member whose computed name has no known text: [keyOf()]'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 a CardHost member whose computed name has no known text
    not ok 82 - X4 a CardHost member whose computed name has no known text
      ---
      duration_ms: 0.0807
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-host.ts: CardHost declares a member whose computed name has no known text: [KEY]'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-host.ts: CardHost declares a member whose computed name has no known text: [KEY]'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 an assignment of this['host'] before the host assignment
    not ok 83 - X4 an assignment of this['host'] before the host assignment
      ---
      duration_ms: 0.0874
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host is assigned 2 times'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host is assigned 2 times'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 an assignment this.host ??= before the host assignment
    not ok 84 - X4 an assignment this.host ??= before the host assignment
      ---
      duration_ms: 0.0834
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: host is assigned 2 times'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: host is assigned 2 times'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X4 an assignment of a member of this whose key has no known text
    not ok 85 - X4 an assignment of a member of this whose key has no known text
      ---
      duration_ms: 0.0907
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A4 src/loop/card-runner.ts: the class assigns a member of this whose key has no known text: this[keyOf()]'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A4 src/loop/card-runner.ts: the class assigns a member of this whose key has no known text: this[keyOf()]'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X5 a type import() of the host file
    not ok 86 - X5 a type import() of the host file
      ---
      duration_ms: 0.0926
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A5 src/loop/card-ship.ts: imports src/loop/card-host.ts without import type',
        -   'A6 src/loop/card-ship.ts: ShipDeps is not Pick<CardHost, K>, alone or intersected with other Deps types'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A5 src/loop/card-ship.ts: imports src/loop/card-host.ts without import type'
        1: 'A6 src/loop/card-ship.ts: ShipDeps is not Pick<CardHost, K>, alone or intersected with other Deps types'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a Pick the file declares
    not ok 87 - X6 a Pick the file declares
      ---
      duration_ms: 0.0897
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: ShipDeps is not Pick<CardHost, K>, alone or intersected with other Deps types'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: ShipDeps is not Pick<CardHost, K>, alone or intersected with other Deps types'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a destructuring of deps
    not ok 88 - X6 a destructuring of deps
      ---
      duration_ms: 0.1678
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: deps is used other than as deps.<k> or as a call argument: { store } = deps'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: deps is used other than as deps.<k> or as a call argument: { store } = deps'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a key of deps with no known text
    not ok 89 - X6 a key of deps with no known text
      ---
      duration_ms: 0.1428
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: deps is used other than as deps.<k> or as a call argument: deps[keyOf()]'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: deps is used other than as deps.<k> or as a call argument: deps[keyOf()]'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a read deps['clock'] counts as a read
    not ok 90 - X6 a read deps['clock'] counts as a read
      ---
      duration_ms: 0.1211
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a call ns['f'] of a deps reader from a function without deps
    not ok 91 - X6 a call ns['f'] of a deps reader from a function without deps
      ---
      duration_ms: 0.1234
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: forward takes no deps and reads deps.<k> or calls a family function that does'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: forward takes no deps and reads deps.<k> or calls a family function that does'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a default import of a deps reader
    not ok 92 - X6 a default import of a deps reader
      ---
      duration_ms: 0.1188
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a function and a Deps type imported through re-exports
    not ok 93 - X6 a function and a Deps type imported through re-exports
      ---
      duration_ms: 0.1275
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a call through export * and a namespace from a function without deps
    not ok 94 - X6 a call through export * and a namespace from a function without deps
      ---
      duration_ms: 0.1407
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-ship.ts: forward takes no deps and reads deps.<k> or calls a family function that does'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-ship.ts: forward takes no deps and reads deps.<k> or calls a family function that does'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a loop variable that hides a family function
    not ok 95 - X6 a loop variable that hides a family function
      ---
      duration_ms: 0.1299
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a catch variable that hides a family function
    not ok 96 - X6 a catch variable that hides a family function
      ---
      duration_ms: 0.1126
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a function expression name that hides a family function
    not ok 97 - X6 a function expression name that hides a family function
      ---
      duration_ms: 0.0983
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a case clause declaration that hides a family function
    not ok 98 - X6 a case clause declaration that hides a family function
      ---
      duration_ms: 0.0935
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X3 a class member under a let key has no known text
    not ok 99 - X3 a class member under a let key has no known text
      ---
      duration_ms: 0.1083
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A3 src/loop/card-runner.ts: the class declares a member whose computed name has no known text: [key]'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A3 src/loop/card-runner.ts: the class declares a member whose computed name has no known text: [key]'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 an intersection with a Deps interface
    not ok 100 - X6 an intersection with a Deps interface
      ---
      duration_ms: 0.0896
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A6 src/loop/card-common.ts: ExtraDeps is an interface, not Pick<CardHost, K>',
        -   'A6 src/loop/card-ship.ts: ShipDeps intersects ExtraDeps, which is not a Deps type of the family'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A6 src/loop/card-common.ts: ExtraDeps is an interface, not Pick<CardHost, K>'
        1: 'A6 src/loop/card-ship.ts: ShipDeps intersects ExtraDeps, which is not a Deps type of the family'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a function exported under another name by an export list
    not ok 101 - X6 a function exported under another name by an export list
      ---
      duration_ms: 0.0899
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a name of a module that exports * from itself
    not ok 102 - X6 a name of a module that exports * from itself
      ---
      duration_ms: 0.092
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A7 src/loop/card-relay.ts: the value imports of these files form a cycle'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A7 src/loop/card-relay.ts: the value imports of these files form a cycle'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X6 a key named deps is not the parameter
    not ok 103 - X6 a key named deps is not the parameter
      ---
      duration_ms: 0.0897
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
        + [
        +   'familyProblems is not implemented'
        + ]
        - []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X7 an export {} from that closes a cycle
    not ok 104 - X7 an export {} from that closes a cycle
      ---
      duration_ms: 0.0886
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A7 src/loop/card-common.ts, src/loop/card-ship.ts: the value imports of these files form a cycle'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A7 src/loop/card-common.ts, src/loop/card-ship.ts: the value imports of these files form a cycle'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X7 an import {} that closes a cycle
    not ok 105 - X7 an import {} that closes a cycle
      ---
      duration_ms: 0.0996
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A7 src/loop/card-common.ts, src/loop/card-ship.ts: the value imports of these files form a cycle'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A7 src/loop/card-common.ts, src/loop/card-ship.ts: the value imports of these files form a cycle'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: X7 a re-export that closes a cycle
    not ok 106 - X7 a re-export that closes a cycle
      ---
      duration_ms: 0.0928
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:238:63'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'familyProblems is not implemented'
        -   'A7 src/loop/card-common.ts, src/loop/card-ship.ts: the value imports of these files form a cycle'
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'A7 src/loop/card-common.ts, src/loop/card-ship.ts: the value imports of these files form a cycle'
      actual:
        0: 'familyProblems is not implemented'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:87)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        TestContext.test (node:internal/test_runner/test:373:20)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T1-RUNNER-SPLIT-FAMILY/tests/surface/card-runner-family.test.ts:238:63)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..106
not ok 4 - acceptance 2: each rule names its counterexample [R1] [R3]
  ---
  duration_ms: 20.7447
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T1-RUNNER-SPLIT-FAMILY\\tests\\surface\\card-runner-family.test.ts:237:1'
  failureType: 'subtestsFailed'
  error: '106 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..4
# tests 110
# suites 0
# pass 2
# fail 108
# cancelled 0
# skipped 0
# todo 0
# duration_ms 7811.1722
```

### Guard sweep G1 to G5
Each row alone in `src/loop/card-runner.ts` of the worktree at a5701401 (the host test is unchanged since), restored after each row (`git status` clean under `src/` after the sweep).

| Row | Change in `src/loop/card-runner.ts` | Result |
|---|---|---|
| G1 | `:609` `const r = this.runner; const probe = r(...)` | acceptance 4 fails: `other git rev-list --min-parents=2 --count <c1>..<c2>`, expected `runner ...` |
| G2 | `:2726` `const r = this.asyncRunner; const receipt = await r(...)` | acceptance 4 fails: `other fake-r3` in both R3 flows, expected `runner fake-r3` |
| G3 | `:554` passes `(...a) => this.runner(...a)` | acceptance 4 fails: `runner git diff ... main...<c1>`, expected `other ...` |
| G4 | `ship` calls `CardRunner.prototype.shipBindings.call(this, run)` | acceptance 5 fails: `shipBindings` missing from the overrides that ran |
| G5 | `ship` calls `CardRunner.prototype.applyShipResult.call(this, ...)` | acceptance 5 fails: `applyShipResult` missing from the overrides that ran |

### Guard sweep of familyProblems
Each row loosens one guard of `tests/infra/card-family.ts` of this candidate alone, runs `tests/surface/card-runner-family.test.ts`, then restores the file. Rows S1 to S8 loosen a refusal of rule A0; rows F, L and A1 to A8 loosen a rule. All 180 rows fail a test; none survives. Six rows survived a first pass (S6o, S8k, A4j, A6c, A6j, A6r); the last six rows of acceptance 2 were added for them.

| Row | Loosened guard | Failed test | First failing row |
|---|---|---|---|
| F1 | family file: any depth | acceptance 2 | a file in a subdirectory and a .tsx file are neither family files nor checked for lines |
| F2 | family file: no end anchor | acceptance 2 | a file in a subdirectory and a .tsx file are neither family files nor checked for lines |
| F3 | loop file: any depth | acceptance 2 | a file in a subdirectory and a .tsx file are neither family files nor checked for lines |
| F4 | loop file: no end anchor | acceptance 2 | a file in a subdirectory and a .tsx file are neither family files nor checked for lines |
| L1 | line count: always plus one | acceptance 2 | X8 a file of 2001 lines |
| L2 | line count: never plus one | acceptance 2 | X8 a file of 2001 lines with no final line feed |
| L3 | line count: plus one for an empty file | acceptance 2 | X8 an empty file that OVER_LIMIT names |
| S1a | import = allowed | acceptance 2 | S1 import = and export as namespace |
| S1b | export = allowed | acceptance 2 | S1 export = |
| S1c | module declaration allowed | acceptance 2 | S1 a module declaration that augments CardHost |
| S1d | export as namespace allowed | acceptance 2 | S1 import = and export as namespace |
| S1e | default modifier allowed | acceptance 2 | X2 an export default |
| S1f | export * allowed | acceptance 2 | X2 an export * |
| S1g | export * as ns allowed | acceptance 2 | S1 export * as a namespace |
| S1h | specifier: any character | acceptance 2 | S1 specifiers with ?, \#, \\, :, // and a node: path |
| S1i | specifier: ? allowed | acceptance 2 | S1 specifiers with ?, \#, \\, :, // and a node: path |
| S1j | specifier: # allowed | acceptance 2 | S1 specifiers with ?, \#, \\, :, // and a node: path |
| S1k | specifier:  allowed | acceptance 2 | S1 specifiers with ?, \#, \\, :, // and a node: path |
| S1l | specifier: : allowed | acceptance 2 | S1 specifiers with ?, \#, \\, :, // and a node: path |
| S1m | specifier: // allowed | acceptance 2 | S1 specifiers with ?, \#, \\, :, // and a node: path |
| S1n | specifier: no .ts end | acceptance 2 | S1 specifiers with ?, \#, \\, :, // and a node: path |
| S1o | specifier: any node: text | acceptance 2 | S1 specifiers with ?, \#, \\, :, // and a node: path |
| S1p | specifier: any package | acceptance 2 | S1 an import of card-runner.ts by a file URL |
| S1q | specifier: a loop file outside the map | acceptance 2 | S1 a family specifier in another case |
| S1r | import() allowed | acceptance 2 | X5 an import() of the host file |
| S1s | import type node allowed | acceptance 2 | X5 a type import() of the host file |
| S1t | import.meta allowed | acceptance 2 | S1 import.meta |
| S1u | new.target refused | acceptance 2 | S1 new.target is supported |
| S1v | require allowed | acceptance 2 | S1 require |
| S1w | a member named require refused | acceptance 2 | S1 a member named require is supported |
| S2a | side-effect import allowed | acceptance 2 | S2 a side-effect import of a family file |
| S2b | default import allowed | acceptance 2 | S2 a default import of a deps reader |
| S2c | namespace import allowed | acceptance 2 | X7 a namespace import that closes a cycle |
| S2d | import {} allowed | acceptance 2 | X7 an import {} that closes a cycle |
| S2e | a name the target only re-exports | acceptance 2 | X6 an intersection with a Deps name its file does not declare |
| S3a | nested declarations allowed | acceptance 2 | S3 a local function that hides a family function |
| S3b | nested variables allowed | acceptance 2 | S3 a local function that hides a family function |
| S3c | parameters allowed | acceptance 2 | S3 a parameter that hides a family function |
| S3d | binding elements allowed | acceptance 2 | S3 a nested class, type parameter, type alias, interface, enum and destructured name of a family function |
| S3e | nested functions allowed | acceptance 2 | S3 a nested function that hides a family function |
| S3f | function expressions allowed | acceptance 2 | S3 a function expression name that hides a family function |
| S3g | classes allowed | acceptance 2 | S3 a nested class, type parameter, type alias, interface, enum and destructured name of a family function |
| S3h | type parameters allowed | acceptance 2 | S3 a nested class, type parameter, type alias, interface, enum and destructured name of a family function |
| S3i | type aliases allowed | acceptance 2 | S3 a nested class, type parameter, type alias, interface, enum and destructured name of a family function |
| S3j | interfaces allowed | acceptance 2 | S3 a nested class, type parameter, type alias, interface, enum and destructured name of a family function |
| S3k | enums allowed | acceptance 2 | S3 a nested class, type parameter, type alias, interface, enum and destructured name of a family function |
| S4a | any use of a family function | acceptance 2 | S1 export = |
| S4b | optional call allowed | acceptance 2 | S4 an optional call of a family function |
| S4c | a function as an argument | acceptance 2 | S4 a family function passed as a value |
| S4d | overload allowed | acceptance 2 | S4 an overload signature of a family function |
| S4e | every name a member name | acceptance 2 | X6 a destructuring of deps |
| S4f | enum member names refused | acceptance 2 | S4 an enum member with the name of a family function is supported |
| S5a | any use of deps | acceptance 2 | X6 a destructuring of deps |
| S5b | deps as any parameter | acceptance 2 | S5 deps as a second parameter |
| S5c | deps of a nested function | acceptance 2 | S5 a parameter deps of a nested function |
| S5d | deps of any constructor | acceptance 2 | S5 deps as a parameter of a constructor outside CardRunner |
| S5e | deps?.k allowed | acceptance 2 | S5 deps?.k |
| S5f | writes allowed | acceptance 2 | S5 a write of deps.<k> |
| S5g | deps as any argument | acceptance 2 | S5 deps as a later argument |
| S5h | deps to any call | acceptance 2 | S2 a default import of a deps reader |
| S5i | deps to a family function without deps | acceptance 2 | S5 deps passed to a family function that takes no deps |
| S5j | writes: parentheses | acceptance 2 | S5 a write of deps.<k> through as |
| S5k | writes: ! | acceptance 2 | S5 a write of deps.<k> through ! |
| S5l | writes: as | acceptance 2 | S5 a write of deps.<k> through as |
| S5m | writes: type assertion | acceptance 2 | S5 a write of deps.<k> through a type assertion |
| S5n | writes: satisfies | acceptance 2 | S5 writes of deps.<k> through satisfies, arrays, spreads, ++, --, for-of and for-in |
| S5o | writes: array pattern | acceptance 2 | S5 writes of deps.<k> through satisfies, arrays, spreads, ++, --, for-of and for-in |
| S5p | writes: object pattern | acceptance 2 | S5 a destructuring write of deps.<k> |
| S5q | writes: spread element | acceptance 2 | S5 writes of deps.<k> through satisfies, arrays, spreads, ++, --, for-of and for-in |
| S5r | writes: spread assignment | acceptance 2 | S5 writes of deps.<k> through satisfies, arrays, spreads, ++, --, for-of and for-in |
| S5s | writes: property value | acceptance 2 | S5 a destructuring write of deps.<k> |
| S5t | writes: compound assignment | acceptance 2 | S5 a write of deps.<k> |
| S5u | writes: no assignment | acceptance 2 | S5 a write of deps.<k> |
| S5v | writes: ++ | acceptance 2 | S5 writes of deps.<k> through satisfies, arrays, spreads, ++, --, for-of and for-in |
| S5w | writes: -- | acceptance 2 | S5 writes of deps.<k> through satisfies, arrays, spreads, ++, --, for-of and for-in |
| S5x | writes: delete | acceptance 2 | S5 a delete of deps.<k> through as |
| S5y | writes: for-of | acceptance 2 | S5 writes of deps.<k> through satisfies, arrays, spreads, ++, --, for-of and for-in |
| S5z | writes: for-in | acceptance 2 | S5 writes of deps.<k> through satisfies, arrays, spreads, ++, --, for-of and for-in |
| S6a | no class declaration allowed | acceptance 2 | S6 CardRunner as a class expression |
| S6b | heritage allowed | acceptance 2 | S6 a heritage clause of CardRunner |
| S6c | a second declaration allowed | acceptance 2 | S6 a second declaration of CardRunner |
| S6d | CardRunner restricted in every file | acceptance 2 | S6 a class CardRunner in another family file is not restricted |
| S6e | function expressions allowed | acceptance 2 | S6 a function expression in CardRunner |
| S6f | function declarations allowed | acceptance 2 | S6 a function declaration, a class expression and an object literal accessor in CardRunner |
| S6g | classes allowed | acceptance 2 | S6 a function declaration, a class expression and an object literal accessor in CardRunner |
| S6h | static blocks allowed | acceptance 2 | S6 a static block in CardRunner |
| S6i | object literal methods allowed | acceptance 2 | S6 an object literal method in CardRunner |
| S6j | object literal accessors allowed | acceptance 2 | S6 a function declaration, a class expression and an object literal accessor in CardRunner |
| S6k | parameter properties allowed | acceptance 2 | S6 a parameter property with a MOVED name |
| S6l | bare this allowed | acceptance 2 | X4 a host that is no object literal |
| S6m | this?.k allowed | acceptance 2 | S6 this?.store |
| S6n | any write of this.host | acceptance 2 | X4 two host assignments |
| S6o | compound host assignment | acceptance 2 | S6 this.host ??= as the last statement |
| S6p | host assigned anywhere | acceptance 2 | X4 two host assignments |
| S6q | this.host as any argument | acceptance 2 | S6 this.host as a later argument |
| S6r | this.host anywhere in a call | acceptance 2 | S6 this.host as a later argument |
| S7 | computed names allowed | acceptance 2 | X3 a MOVED name the class declares under a computed name |
| S8a | any use of the host types | acceptance 2 | X6 an intersection with CardHost itself |
| S8b | Pick anywhere | acceptance 2 | S8 a Pick outside a Deps type |
| S8c | Pick with any type argument count | acceptance 2 | X6 a Pick with one type argument |
| S8d | Pick of any type | acceptance 2 | X6 a Deps type that is not a Pick of CardHost |
| S8e | CardHost as any type argument | acceptance 2 | S8 a Pick outside a Deps type |
| S8f | CardHost as any field type | acceptance 2 | S6 CardRunner as a class expression |
| S8g | CardHost imported from anywhere | acceptance 2 | S8 CardHost imported from a file other than the host file |
| S8h | host types imported with as | acceptance 2 | S8 a Deps type imported under another name |
| S8i | CardHost declared in any file | acceptance 2 | S1 a module declaration that augments CardHost |
| S8j | Deps names: any declaration | acceptance 2 | S8 a Deps type imported under another name |
| S8k | Deps names: any reference in a Deps type | acceptance 2 | S8 a Deps type that is another Deps type alone |
| S8l | Deps names: any parameter | acceptance 2 | S8 a parameter of a Deps type that is not deps |
| S8m | Deps names: any reference | acceptance 2 | S8 a parameter of a Deps type that is not deps |
| A1a | no extra-file check | acceptance 2 | X1 a family file FAMILY does not name |
| A1b | no missing-file check | acceptance 2 | X1 a FAMILY name with no file |
| A2a | export lists ignored | acceptance 2 | X2 one more re-export |
| A2b | default read as a name | acceptance 2 | X2 an export default |
| A2c | no extra-export check | acceptance 2 | X2 one more export |
| A2d | no missing-export check | acceptance 2 | X2 one fewer export |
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
| A4i | forward: async allowed | acceptance 2 | X4 an async arrow entry |
| A4j | forward: optional call allowed | acceptance 2 | X4 an entry with an optional call |
| A4k | host absent: no member check | acceptance 2 | X4 no host file and a field host |
| A4l | host absent: no assignment check | acceptance 2 | X4 no host file and an assignment of this.host |
| A4m | field: more than one member | acceptance 2 | X4 a getter host beside the field |
| A4n | field: private optional | acceptance 2 | X4 a field host without private readonly |
| A4o | field: readonly optional | acceptance 2 | X4 a field host without readonly |
| A4p | field: any type | acceptance 2 | X4 a field host of another type |
| A4q | field: initializer allowed | acceptance 2 | X4 a field host with an initializer |
| A4r | no last-statement check | acceptance 2 | X4 a statement after the assignment |
| A4s | any assigned value | acceptance 2 | X4 a host that is no object literal |
| A4t | no entry check | acceptance 2 | X4 an entry save: this.save |
| A4u | CardHost any count | acceptance 2 | X4 CardHost declared twice |
| A4v | CardHost heritage allowed | acceptance 2 | X4 a CardHost that extends another interface |
| A4w | CardHost type parameters allowed | acceptance 2 | X4 a CardHost with a type parameter |
| A4x | CardHost type alias allowed | acceptance 2 | X4 a CardHost composed of two types |
| A4y | CardHost member kinds | acceptance 2 | X4 storedState in CardHost under a computed name |
| A4z | no forbidden check | acceptance 2 | X4 storedState in CardHost |
| A5a | host file: any statement | acceptance 2 | X5 a host file with a const |
| A5b | host file: value import allowed | acceptance 2 | X5 a host file with a value import |
| A5c | import of the host file: any form | acceptance 2 | X5 an import { type CardHost } |
| A5d | element type imports are type-only | acceptance 2 | X5 an import { type CardHost } |
| A5e | export from: never a value | acceptance 2 | X6 a name of a module that exports * from itself |
| A6a | several Deps types allowed | acceptance 2 | X6 two Deps types in one file |
| A6b | deps of any type | acceptance 2 | X6 a deps parameter of type CardHost |
| A6c | deps of a type with arguments | acceptance 2 | X6 a deps parameter of a Deps type with a type argument |
| A6d | no needs check | acceptance 2 | X6 a MOVED function that takes deps and reaches no read |
| A6e | no reach check | acceptance 2 | X6 a function without deps that calls a function taking deps |
| A6f | needs: no fixpoint | acceptance 2 | the inline family |
| A6g | Deps interfaces allowed | acceptance 2 | X6 an interface CardRunnerDeps outside card-runner.ts |
| A6h | CardRunnerDeps anywhere | acceptance 2 | X6 an interface CardRunnerDeps outside card-runner.ts |
| A6i | Deps type with type parameters | acceptance 2 | X6 a generic Deps type |
| A6j | any number of Picks | acceptance 2 | X6 two Picks in one Deps type |
| A6k | any key type | acceptance 2 | X6 a Pick key that is not a string literal |
| A6l | never is a key | acceptance 2 | X6 a file that reads no member picks never |
| A6m | Pick: any argument count | acceptance 2 | X6 a Pick with one type argument |
| A6n | Pick: any first argument | acceptance 2 | X6 a Deps type that is not a Pick of CardHost |
| A6o | no unread key check | acceptance 2 | X6 a Pick key the file never reads |
| A6p | no unpicked read check | acceptance 2 | X6 a member the file reads that the Pick lacks |
| A6q | any intersection | acceptance 2 | X6 an intersection with CardHost itself |
| A6r | self intersection | acceptance 2 | X6 a Deps type that intersects itself |
| A6s | twice allowed | acceptance 2 | X6 an intersection of a type with itself |
| A6t | uncalled allowed | acceptance 2 | X6 an intersection with a Deps type the file does not call |
| A6u | lacking allowed | acceptance 2 | X6 a missing intersection |
| A6v | called with any argument | acceptance 2 | X6 a call that does not pass deps adds no intersection |
| A6w | Deps type of a file outside the family | acceptance 2 | X6 an intersection with a Deps type of a file outside the family |
| A7a | any value import of the runner | acceptance 2 | X7 a value import of card-runner.ts |
| A7b | no cycle check | acceptance 2 | X7 two family files that import a value from each other |
| A7c | type imports in the graph | acceptance 2 | the inline family |
| A8a | no over-limit check | acceptance 2 | X8 a file of 2001 lines |
| A8b | limit 2001 | acceptance 2 | X8 a file of 2001 lines |
| A8c | limit 1999 | acceptance 2 | X8 a file of 2001 lines |
| A8d | no stale over-limit check | acceptance 2 | X8 a file of 2000 lines that OVER_LIMIT names |
