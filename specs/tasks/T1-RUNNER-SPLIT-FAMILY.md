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

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/card-runner-family.test.ts` acceptance 1 | RED at an assertion in run B below (complete raw TAP), with a stub `familyProblems` that reports one problem; on the base the file does not load (run C); GREEN: passes in the DoD, no problem on the 7 files of `src/loop/` |
| 2 | same file, acceptance 2: 106 rows, one subtest each | RED at an assertion in run B (all 106 rows fail) and in run A, with a stub that reports nothing (83 rows fail, the 23 rows that expect no problem pass); GREEN: each row returns exactly its problems |
| 3 | `tests/surface/check-tree.test.ts` | passes in the DoD with `tests/surface/card-runner-family.test.ts` in `FILES` and in `check:tree` |
| 4 | `tests/scenarios/card-runner-host.test.ts` acceptance 4 | asserts the command and the receiver of every call of the injected functions in each flow, in order; passes on the base (run C) and in the DoD, no `src/` line changed |
| 5 | same file, acceptance 5 | passes on the base (run C) and in the DoD, no `src/` line changed |
| 6 | run B below, complete raw TAP; runs A and C | B: items 1 and 2 fail at their assertions, items 4 and 5 pass; A: item 2 fails at its assertions; C (the base file): items 4 and 5 pass, the family test file does not load |
| 7 | guard sweep G1 to G5 below | each row fails its named test |
| 8 | `docs/ARCHITECTURE.md`, Module map, the `src/loop/run-driver.ts` paragraph | states R7 (a), (b) and (c); reviewer check |
| 9 | `changelog.d/T1-RUNNER-SPLIT-FAMILY.md` | one line; reviewer check |
| DoD | the dod_command at the candidate | exit 0; typecheck and check:tree pass 377, fail 0; the host test passes 2, fail 0 |

Size: 996 lines outside the card file, of the budget of 1000. The merges of main bring lines that are not this card's and are not counted.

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

### RED runs
Windows, Node 22.23.1, test files of commit f1670f16, no `src/` change against base 659be3d1, `node --test --test-reporter=tap tests/surface/card-runner-family.test.ts tests/scenarios/card-runner-host.test.ts`.
- Run A: `tests/infra/card-family.ts` replaced by the base file plus a stub `familyProblems` that returns `[]`. Exit 1; pass 26, fail 84: acceptance 2 and 83 of its rows fail; acceptance 1, the 23 rows that expect no problem and items 4 and 5 pass. TAP sha256 e6ef4173154a7ab509d4a24403e053225afd66d8d0594cfb2ee4262c964b117f.
- Run C: the base `tests/infra/card-family.ts`. Exit 1; items 4 and 5 pass; the family test file does not load, since `familyProblems` is not exported.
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
Each row loosens one guard of `tests/infra/card-family.ts` at f1670f16 alone, runs `tests/surface/card-runner-family.test.ts`, then restores the file. All 114 rows fail a test; none survives.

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
| A6f | any type alias is a Deps type | acceptance 1, acceptance 2 | the inline family |
| A6h | Pick keys of any form | acceptance 2 | X6 a Pick key that is not a string literal |
| A6i | unread Pick key allowed | acceptance 2 | X6 a Pick key the file never reads |
| A6j | unpicked read allowed | acceptance 2 | X6 a member the file reads that the Pick lacks |
| A6k | duplicate intersection allowed | acceptance 2 | X6 an intersection of a type with itself |
| A6l | extra intersection allowed | acceptance 2 | X6 an intersection with a Deps type the file does not call |
| A6m | missing intersection allowed | acceptance 2 | X6 a missing intersection |
| A7a | type imports are value edges | acceptance 2 | the inline family |
| A7c | type elements are values | acceptance 2 | X7 an import of type elements is no value import |
| A7d | re-exports are no edge | acceptance 2 | X6 a name of a module that exports * from itself |
| A7e | no runner-import check | acceptance 2 | X7 a value import of card-runner.ts |
| A7f | no cycle check | acceptance 2 | X7 two family files that import a value from each other |
| A8a | limit inclusive | acceptance 2 | X8 a file of 2000 lines |
| A8b | named limit exclusive | acceptance 2 | X8 a file of 2000 lines that OVER_LIMIT names |
| A4s | host of any form | acceptance 2 | X4 a host that is no object literal |
| N2 | binding patterns ignored | acceptance 2 | X2 destructured exports |
| N3 | field initializer allowed | acceptance 2 | X4 a field host with an initializer |
| N4 | CardHost of any form | acceptance 2 | X4 a CardHost composed of two types |
| N5 | heritage allowed | acceptance 2 | X4 a CardHost that extends another interface |
| N6 | composed type allowed | acceptance 2 | X4 a CardHost composed of two types |
| N7 | import() ignored | acceptance 2 | X5 an import() of the host file |
| N9 | namespace shadow ignored | acceptance 2 | X6 a parameter that hides a namespace import |
| N10 | identifier shadow ignored | acceptance 2 | X6 a local function that hides a family function |
| N11 | parameter shadow ignored | acceptance 2 | X6 a parameter that hides a family function |
| N12 | block variable shadow ignored | acceptance 2 | X6 a local function that hides a family function |
| N13 | nested function shadow ignored | acceptance 2 | the inline family |
| N15 | Deps type of any file | acceptance 2 | X6 an intersection with a Deps type of a file outside the family |
| N16 | Deps type of any name | acceptance 2 | X6 an intersection with a family type whose name does not end in Deps |
| N17 | Deps type not declared | acceptance 2 | X6 an intersection with a Deps interface |
| N18 | deps of any type | acceptance 2 | X6 a deps parameter of type CardHost |
| N19 | called with any parameter type | acceptance 2 | X6 a deps parameter of type CardHost |
| N20 | intersection of any type | acceptance 2 | X6 an intersection with CardHost itself |
| N21 | Deps interfaces allowed | acceptance 2 | X6 an interface CardRunnerDeps outside card-runner.ts |
| N22 | CardRunnerDeps exempt in any file | acceptance 2 | X6 an interface CardRunnerDeps outside card-runner.ts |
| N23 | any interface is a Deps interface | acceptance 1, acceptance 2 | the inline family |
| N24 | never is a key | acceptance 2 | X6 a file that reads no member picks never |
| N25 | intersections compare by spelling | acceptance 2 | the inline family |
| A6g | Pick of any type | acceptance 2 | X6 a Deps type that is not a Pick of CardHost |
| N1 | computed names ignored | acceptance 2 | X3 a MOVED name the class declares under a computed name |
| N8 | namespace calls ignored | acceptance 2 | X6 a function without deps that calls a deps reader through a namespace |
| N14 | imported names unresolved | acceptance 2 | the inline family |
| D1 | const keys unread | acceptance 2 | X3 a MOVED name the class declares under a constant key |
| D2 | as const not unwrapped | acceptance 2 | X3 a MOVED name the class declares under a constant key |
| D3 | let keys read | acceptance 2 | X3 a class member under a let key has no known text |
| D4 | this[key] not a member | acceptance 2 | X4 an assignment of this['host'] before the host assignment |
| D5 | unread class names allowed | acceptance 2 | X3 a class member whose computed name has no known text |
| D6 | unread CardHost names allowed | acceptance 2 | X4 a CardHost member whose computed name has no known text |
| D7 | only = counts | acceptance 2 | X4 an assignment this.host ??= before the host assignment |
| D8 | unknown this keys allowed | acceptance 2 | X4 an assignment of a member of this whose key has no known text |
| D9 | type import() ignored | acceptance 2 | X5 a type import() of the host file |
| D10 | import {} is no value | acceptance 2 | X7 a namespace import that closes a cycle |
| D11 | export {} from is no value | acceptance 2 | X7 an export {} from that closes a cycle |
| D12 | default import unbound | acceptance 2 | X6 a default import of a deps reader |
| D13 | default export unresolved | acceptance 2 | X6 a default import of a deps reader |
| D14 | export list unresolved | acceptance 2 | X6 a function exported under another name by an export list |
| D15 | named re-export unresolved | acceptance 2 | X6 a function and a Deps type imported through re-exports |
| D16 | export * unresolved | acceptance 2 | X6 a call through export * and a namespace from a function without deps |
| D17 | no cycle guard in re-exports | acceptance 2 | X6 a name of a module that exports * from itself |
| D18 | a declared Pick accepted | acceptance 2 | X6 a Pick the file declares |
| D19 | CardHost by spelling | acceptance 2 | X5 a type import() of the host file |
| D20 | other deps uses allowed | acceptance 2 | X6 a destructuring of deps |
| D21 | unknown deps keys allowed | acceptance 2 | X6 a key of deps with no known text |
| D22 | deps as an argument refused | acceptance 2 | the inline family |
| D23 | a key named deps is a use | acceptance 2 | X6 a key named deps is not the parameter |
| D24 | deps[key] not a read | acceptance 2 | X6 a read deps['clock'] counts as a read |
| D25 | function expression names do not hide | acceptance 2 | X6 a function expression name that hides a family function |
| D26 | case clauses do not hide | acceptance 2 | X6 a case clause declaration that hides a family function |
| D27 | loop variables do not hide | acceptance 2 | X6 a loop variable that hides a family function |
| D28 | catch variables do not hide | acceptance 2 | X6 a catch variable that hides a family function |
| D29 | namespace member by element key ignored | acceptance 2 | X6 a call ns['f'] of a deps reader from a function without deps |
| A8c | no unnamed check | acceptance 2 | X8 a file of 2001 lines |
