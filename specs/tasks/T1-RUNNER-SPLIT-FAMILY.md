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
