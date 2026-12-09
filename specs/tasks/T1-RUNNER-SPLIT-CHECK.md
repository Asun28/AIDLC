---
id: T1-RUNNER-SPLIT-CHECK
title: "`scripts/move-check.ts` compares the class members and top-level declarations of a file family at two commits and fails on any change that is not a declared move"
status: merged
branch: T1-RUNNER-SPLIT-CHECK
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-CHECK
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - scripts/move-check.ts
  - tests/infra/move-check.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T1-RUNNER-SPLIT-CHECK.md
  - specs/tasks/T1-RUNNER-SPLIT-CHECK.md
dod_command: npm run typecheck && node --test tests/infra/move-check.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `scripts/move-check.ts` shall export the pure function `checkMove(base, head, options)`, which takes two maps from file path to source text and returns the moved, changed and new unit names and the failures.
  - R2. The function shall take as units the members and the header of the class `options.className` names and each other top-level declaration but an import or an export declaration, and key a method apart from a top-level function of its name.
  - R3. The function shall compare each unit, moved or not, in the canonical form of section Canonical form.
  - R4. IF a base unit has no head unit, or one side declares a top-level name twice, THEN the function shall return a failure that names the unit and its file.
  - R5. IF a unit that `options.changed` does not name differs from its base unit in leading comment, parameters, defaults, return type, `async`, kept modifiers or body, THEN the function shall return a failure with the first differing tokens of both sides.
  - R6. IF the units whose file or level changed differ from `options.move` and `options.moveTop`, or the new units differ from `options.new`, or `options.changed` names a unit that did not change, THEN the function shall return one failure for each such name.
  - R7. IF a file of both sides changes its exported names, the declaration one resolves to, or whether one is a type only, THEN the function shall return one failure for each name that section Exports does not allow.
  - R8. The command `node scripts/move-check.ts --base-ref <ref> --prefix <path prefix> --class <name>` shall compare the files under the prefix at the merge base of `HEAD` and `<ref>` with the working tree, and take `--host <field>` and each `--move <file>:<member>,<member>`, `--move-top <file>:<name>,<name>`, `--new <name>,<name>` and `--changed <name>,<name>`.
  - R9. The command shall print the moved, changed and new unit names and each failure, and exit 0 with no failure, 1 with a failure, and 2 on an unknown option, a missing value or a failed git command.
  - R10. `docs/OPERATIONS.md` shall state (a) what the move check compares and which changes it accepts, (b) the command, its options and its exit codes, and (c) that a card that moves code runs it in its `dod_command`.
  - R11. `changelog.d/T1-RUNNER-SPLIT-CHECK.md` shall state the deliverable of this card in one line.
acceptance:
  - 1. `tests/infra/move-check.test.ts`, new test `acceptance 1: equal sides and a declared move pass`. On the fixture of section Fixture, equal maps return no failure and no moved unit. The head that moves `total` and `label` to a second file, with every call site rewritten and the manifest given, returns no failure and those two moved names. The two-step move of section Exports returns no failure at each step. RED on the base. [R1] [R2] [R3] [R6] [R7] [dod arm 2]
  - 2. Same file, new test `acceptance 2: each rule of the canonical form`, one case for each row of section Canonical form: the two spellings compare equal, and the row's counterexample returns a failure that names the unit. [R3] [R5] [dod arm 2]
  - 3. Same file, new test `acceptance 3: each failure`, one case for each row of section Failures and one for each of the five differences of row F12, each with the unit name in the failure text. [R4] [R5] [R6] [R7] [dod arm 2]
  - 4. Same file, new test `acceptance 4: the command`. In a temporary git repository with a base commit and a changed working tree, the command exits 0 for a declared move and prints the moved names, exits 1 for an undeclared move, and exits 2 for an unknown option, for `--move` with no value and for a `--base-ref` that does not resolve. [R8] [R9] [dod arm 2]
  - 5. RED receipt: the complete raw TAP on the base with the candidate's test file. Every test fails, since the script does not exist. [R1]
  - 6. `npm run typecheck` passes, `tests/surface/layers.test.ts` and `tests/surface/export-importers.test.ts` among its `check:tree` files. [R1] [dod arm 1]
  - 7. The `docs/OPERATIONS.md` text states R10 (a), (b) and (c) (reviewer-verified against the diff). [R10]
  - 8. The changelog fragment states R11 (reviewer-verified against the diff). [R11]
depends_on: []
budget: 1150
tdd: true
sweep: "Main c05c15a9. `scripts/` holds `build.ts` and `install-smoke.ts`; `tsconfig.test.json` includes `scripts/**/*.ts`, so strict `tsc` checks the script. `scripts/build.ts:12` imports `typescript`, a devDependency (`package.json`). `tests/infra/build-atomic.test.ts` is the model of a script test. `git grep -n move-check` gives no line outside this plan's files."
forbid: [network, credentials]
non_goals:
  - "the checks of a delegate, of a public member call, of the constructor and of the host: card T1-RUNNER-SPLIT-CHECK-HOST"
  - "a type-aware comparison: the script parses each file alone and builds no program; `tsc` checks the types of the head"
  - "a comparison of import declarations themselves: the canonical form resolves each name a unit uses, and an unused import fails `tsc`"
  - "a rename of a unit: a unit is matched by its name"
  - "a new package: the script imports Node built-ins and `typescript` only"
hygiene: "Lessons checked 2026-12-09: read back regex literals (T0-REVIEW-EVIDENCE-IDS); assert on matched lists, not on counts alone (T0-TEMP-CHECKOUT-BENCH); own TEMP and TMP in a test that makes a repository (T0-BUDGET-COUNT-RULE). The tests give each fixture as inline source text; only acceptance 4 runs git. A planner's untracked prototype of the same rules may be read where it exists: `<main checkout>/_local/card-runner-split-consensus/tools/move-check-v4.mjs`. It is not the contract: this card is. Estimate (added plus deleted): the script 470, counted on that prototype without its host rules; the test file 560, for about 40 cases on inline sources and one git case; docs and changelog 10; total 1040."
doc_sync: "docs/OPERATIONS.md (a paragraph Move check, after Budget count)"
---

# T1-RUNNER-SPLIT-CHECK

Plan `plans/card-runner-split.md`, preparation card 1 of 4. Spec `specs/card-runner-split.md`, section The move check, checks C1 to C4, C8 and C9.

## Deliverable
`scripts/move-check.ts` tells a pure move from any other change: it reads each class member and top-level declaration at two commits in one canonical form and fails when a unit differs, is missing, is new or moved without being declared.

The ten move cards of the plan move 79 methods and about 2,600 lines out of `src/loop/card-runner.ts`. A reviewer cannot compare that many lines by eye, and `tsc` does not see a changed literal or a swapped argument of one type. This script does.

## Canonical form
A unit's tokens are its leaf tokens in order. JSDoc and other comments stay: each comment is one token, with each of its lines trimmed, so a change of indentation does not show.

| Rule | Reads as | Counterexample that fails |
|---|---|---|
| a free identifier that an import of the file binds | `import:<module>#<export>`, the module path resolved against the file for a relative specifier | the same local name imported from another module |
| a free identifier that a top-level declaration of a family file binds, directly or through an import, an alias or a re-export | `fam:<name>` | an alias that points at another family function |
| an identifier bound inside the unit by a parameter, a variable, a function, a class, a catch clause or a type parameter of an enclosing scope | itself, not resolved | a local `const total = total(deps)` in a unit that called `this.total()` |
| `deps.<x>`, in a function whose first parameter is `deps` | `this.<x>` | `deps.other` where the base read `this.<x>` |
| a call of a family function: `f(a)`, `f(deps, a)` or `f(this.<field>, a)`, where `--host` names the field | `this.f(a)` | `f(deps, b, a)` where the base called `this.f(a, b)` |
| the first parameter `deps` of a function | left out of the parameter list | a second new parameter |
| `export` on a top-level declaration, and the modifiers `private`, `public` and `protected` of a method that became a function | left out | `async` removed from a moved method |

## Exports
The export set of a file present on both sides, type exports and re-exports included, may differ from the base in two ways.
- A unit that `options.move` or `options.moveTop` moves into the file, or that `options.new` names, may be exported.
- A name that the head file still declares may lose `export` when no other head file under the prefix imports it.

Every other difference is row F12 of section Failures. So a file keeps each exported name that another family file imports, keeps each re-export, and gains no export but a unit of the manifest.

A name that a file exports on both sides is compared too. The check follows each import, alias and re-export to a declaration of a family file, or to a module and an export name outside the family. Both sides resolve to the same declaration; at the head it may be in another family file, where the manifest moves it. The name is a type only on both sides or on neither. An `export type`, an `import type` on the way, and a declaration that is an interface or a type alias each make it a type only.

The two-step move of acceptance 1. Step 1 moves `label` alone to `src/sample-b.ts`, exported, since `Sample.total` calls it. Step 2 has step 1 as its base: it moves `total` into the same file and exports it, and `label` loses `export`, since its one caller is now in its file. The head of step 2 also declares the exported type `SampleDeps` in that file, and `options.new` names it.

## Units
The form applies to a unit that stays as to one that moves, so a changed import that redirects a call in a kept method fails. A unit is named `<Class>.<member>` for a class member and `<name>` for a top-level declaration. The header of the class is a unit named `<Class>`: its leading comment, its modifiers but `export`, its type parameters and its heritage clauses. The class body is not a unit, since each member is one. A property name, a member name and a declaration name are not free identifiers. A method that stays a method keeps its modifiers in the comparison. `--move` names class members, which become top-level functions; `--move-top` names top-level declarations, which stay top-level in another file.

## Failures
| Row | Head differs from the base by | Failure names |
|---|---|---|
| F1 | a string literal changed in a moved body | the unit |
| F2 | a comment line changed in a unit that did not move | the unit |
| F3 | a parameter default changed | the unit |
| F4 | a return type changed | the unit |
| F5 | a unit of the base is missing | the unit and its base file |
| F6 | a top-level name declared in two family files | the name and both files |
| F7 | a move that `options.move` or `options.moveTop` does not name | the unit and its head file |
| F8 | `options.move` or `options.moveTop` names a unit that did not move, or names another file | the unit |
| F9 | a new unit that `options.new` does not name | the unit and its file |
| F10 | `options.new` names a unit the base has | the unit |
| F11 | `options.changed` names a unit that is equal | the unit |
| F12 | the exports of a file present on both sides, in one of five ways: (a) a new exported name that the manifest neither moves into the file nor names as new; (b) a name that the file still declares and another family file imports is no longer exported; (c) a name that the file no longer declares is no longer exported, a dropped re-export among them; (d) a kept name resolves to another declaration; (e) a kept name of a value becomes a type only | the file and the name |
| F13 | a changed unit that `options.changed` names | no failure: the name is in the changed list |
| F14 | the class gains a heritage clause, or its leading comment changes | the class |

## Fixture
A class `Sample` in `src/sample-a.ts` with a field `rate`, a constructor, a private method `total(items)` with a JSDoc that reads `this.rate` and calls `this.label(n)`, a private method `label(n)` with a parameter default and a string literal, and a public async method `run()` that calls `this.total(items)`. One top-level exported function and one top-level constant. The head of a declared move holds `total` and `label` as functions in `src/sample-b.ts`.

For differences (d) and (e) of row F12, `src/sample-a.ts` re-exports the function `format` of `src/sample-c.ts`. That file also exports `formatAll`, with the parameters and the return type of `format`. The head of difference (d) holds `export { formatAll as format } from './sample-c.ts'`: `tsc` accepts it, so only this check fails on it.

## Guard sweep
Each row alone in a scratch copy, `tests/infra/move-check.test.ts` run alone.
- G1. The canonical form keeps a comment's indentation: acceptance 1 fails on the declared move.
- G2. An import resolves to its local name only: the first counterexample of acceptance 2 passes where it must fail.
- G3. Local bindings are not looked up: the third counterexample of acceptance 2 passes where it must fail.
- G4. The manifest is not compared: rows F7 and F8 of acceptance 3 fail.
- G5. The export sets are not compared: row F12 of acceptance 3 fails. A dropped `export` is always a failure: the two-step move of acceptance 1 fails. The `export` of a new unit is always a failure: the same step fails.
- G6. A kept export is compared by its name alone: differences (d) and (e) of row F12 return no failure. The planner's prototype had this gap up to its version 3.
- G7. The header of the class is not a unit: row F14 returns no failure.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/move-check.test.ts
```
- Expected exit code: 0
- Assertion: every test of `tests/infra/move-check.test.ts` fails on the base and passes after.

## PR summary

### What
New script `scripts/move-check.ts` tells a pure move of code from any other change. It compares the units of a file family at the merge base with the working tree. It fails on any unit that differs, is missing, is new or moved without a declaration.

### Why / Intent
Plan `plans/card-runner-split.md` moves 79 methods out of `src/loop/card-runner.ts` in ten cards. A reviewer cannot compare that many lines by eye, and `tsc` does not see a changed literal. Each move card runs this check in its DoD.

### How / Behaviour
`checkMove(base, head, options)` parses each file alone with the TypeScript parser and reads each unit as a canonical token list. Free names resolve to an import or a family declaration; `deps.<x>` and family calls read as `this.` forms. It then compares each unit, the manifest and the export sets. Read `scripts/move-check.ts`, then `tests/infra/move-check.test.ts`.

### System impact
The change adds one script and a docs paragraph; no file under `src/` changes.
CLI/API/state compatibility: New command only; exit 0 passes, 1 fails, 2 is a usage or git error. No stored state.
Performance and resource lifetime: It starts `git` once for each base file, reads the working tree once, and holds the sources in memory.
Concurrency and locking: Not applicable: the script takes no lock and writes nothing.

### Security
Permissions and trust boundaries: It runs locally with the rights of the caller and only reads files and git objects.
Untrusted input: Options are parsed strictly; git runs as an argv array with no shell.
Secrets and personal data: Output holds unit names, file paths and source tokens only.
Dependency changes: Not applicable: it imports Node built-ins and the existing devDependency `typescript`.

### Tests and review
Four tests: equal sides and declared moves pass, each canonical-form rule with its counterexample, each failure row F1 to F14, and the command in a temporary git repository. The R3 decision 1 to 3 cases add overloads, comments, scopes, generic calls, import-equals, default and star exports.
Failure cases: Each failure row, the five export differences of F12, an unknown option, missing values and a ref that does not resolve.
Evidence and verification limits: DoD `npm run typecheck && node --test tests/infra/move-check.test.ts` exits 0 on Windows, Node 22. CI runs the full suite.

### Risk
Low: a new script that no current command runs.
Failure and detection: A defect that accepts a changed line shows only in review; the guard sweep tested each rule against a loosened form.
Rollback and state recovery: Revert the commit; the script leaves no state.

### Ownership
Card T1-RUNNER-SPLIT-CHECK, orchestrator item T1-RUNNER-SPLIT-CHECK.

### Docs
`docs/OPERATIONS.md` gains the paragraph Move check after Budget count; `changelog.d/T1-RUNNER-SPLIT-CHECK.md` is new.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/infra/move-check.test.ts` test `acceptance 1: equal sides and a declared move pass` | pass |
| 2 | same file, test `acceptance 2: each rule of the canonical form` | pass |
| 3 | same file, test `acceptance 3: each failure` | pass |
| 4 | same file, test `acceptance 4: the command` | pass |
| 5 | RED: `node --test --test-reporter=tap tests/infra/move-check.test.ts` on commit 419ae258 (test file only): 4 tests, 4 fail (three `ERR_MODULE_NOT_FOUND`, the command test `ERR_ASSERTION` on exit 1). R3 decision 1 to 3 cases: each loosened form of the guard sweep below fails the test named there | fail as required |
| 6 | `npm run typecheck`: tsc clean, `check:tree` 269 pass, 0 fail (layers and export-importers among them) | pass |
| 7 | `docs/OPERATIONS.md`, paragraph Move check: (a) what it compares and accepts, (b) command, options, exit codes, (c) DoD of a move card | reviewer |
| 8 | `changelog.d/T1-RUNNER-SPLIT-CHECK.md`, one line | reviewer |

Guard sweep: each mutant applied alone to `scripts/move-check.ts`, the test file run alone, restored from a copy outside the worktree.

| Guard | Loosened form | Failing test |
|---|---|---|
| G1 comment lines trimmed | `trimLines` returns the text | acceptance 1, 4 |
| G2 import resolved | an import reads as its local name | acceptance 1, 2, 4 |
| G3 local bindings looked up | `boundInside` never finds a binding | acceptance 2 |
| G4 manifest compared | moved units not checked against the manifest; manifest entries not checked | acceptance 3, 4; acceptance 3 |
| G5 export sets compared | new names not checked; dropped names not checked; a dropped export always fails; a new unit's export always fails | acceptance 3; 3; 1; 1 |
| G6 kept export resolved | kept exports compared by name only | acceptance 3 |
| G7 class header a unit | no header unit | acceptance 3 |
| access modifiers dropped on level change only | always dropped; never dropped | acceptance 2; acceptance 1, 2, 4 |
| `deps.` rule | off; also after a `.` | acceptance 1, 2, 4; acceptance 2 |
| first-argument skip | off; skip without a following `,` or `)` | acceptance 1, 2, 4; acceptance 2 |
| `deps` parameter of a function only | also of a method | acceptance 2 |
| first `deps` parameter left out | kept | acceptance 1, 2, 4 |
| option value may not start with `--` | accepted | acceptance 4 |
| R3 decision 1: each overload kept | implementation body dropped | acceptance 2 |
| R3 decision 1: generator star and decorators kept | words before `(` read from modifiers only | acceptance 2 |
| R3 decision 1: every comment kept once | trailing comments dropped; comments before a parameter cut | acceptance 2; acceptance 2 |
| R3 decision 1: `export default` is the name `default` | recorded under the declaration name | acceptance 3 |
| R3 decision 1: `export *` of a family file expanded | kept as one entry | acceptance 3 |
| R3 decision 1: a namespace import uses every name | only a named import counts | acceptance 3 |
| R3 decision 1: a new export is the manifest's declaration | spelling only | acceptance 3 |
| R3 decision 1: bound names of a variable; one unit for each declaration | names as text; one unit for each statement | acceptance 2; acceptance 3 |
| R3 decision 1: a duplicate name across files is no overload | any bodyless function counts as an overload | equivalent: two such declarations share a unit key, so `put` reports them; a destructured name is no function, so the overload exception never applies |
| R3 decision 1: shorthand property keeps its key | key dropped | acceptance 2 |
| R3 decision 1: `var` binds in its function, `let` in its block | `var` not hoisted; `let` hoisted too | acceptance 2; acceptance 2 |
| R3 decision 1: `infer` binds in the true branch only | binds in both branches | acceptance 2 |
| R3 decision 2: comments beside a function keyword or name kept | name and keyword nodes dropped with their comments | acceptance 2 |
| R3 decision 2: comments of a variable keyword and statement end kept | keyword as text only; end comments dropped | acceptance 2; acceptance 2 |
| R3 decision 2: comments of the class keyword and name kept | those nodes dropped | acceptance 2 |
| R3 decision 2: a computed member name kept and resolved | the whole name text dropped | equivalent: no token of a computed name equals its whole text, which starts with `[`, so the condition was removed |
| R3 decision 2: `export default <name>` resolves to the name; `export =` apart | its own declaration | acceptance 3 |
| R3 decision 2: each destructured name a unit | one unit `x,y` | acceptance 3 |
| R3 decision 2: overload access modifiers normalised | kept in the parameters | acceptance 3 |
| R3 decision 2: body `var` not in scope of parameter defaults | in scope | acceptance 2 |
| R3 decision 2: nested `infer` stays in its conditional type | visible in the outer one | acceptance 2 |
| R3 decision 2: mapped binding not in its constraint | in scope | acceptance 2 |
| R3 decision 2: enum members bind in the enum | not bound | acceptance 2 |
| R3 decision 2: a name without an export entry comes from `export *` | private declaration found | acceptance 3 |
| R3 decision 2: a cycle is a dead branch | cycle returned as a target | acceptance 3 |
| R3 decision 2: a visited set for each branch | one set for all branches | acceptance 3 |
| R3 decision 2: `f<T>(` reads as `this.f<T>(` | type arguments not skipped | acceptance 2 |
| R3 decision 2: `import X = require()` resolves and is no unit | not resolved | acceptance 2 |
| R3 decision 3: comments after `export` kept | the keyword dropped with its comments | acceptance 2 |
| R3 decision 3: `export default (g)` resolves to g | parentheses not unwrapped | acceptance 3 |
| R3 decision 3: `import X = A.B` resolves through `A` | alias kept as text | acceptance 2 |
| R3 decision 3: an exported `import X = require()` is an export | not recorded | acceptance 3 |
| R3 decision 3: comments around type arguments do not end the call | before `<`; before `(`; type arguments not skipped | acceptance 2; acceptance 2; acceptance 2 |
| R3 decision 3: a value path through any `export *` wins | first path wins | acceptance 3 |
| R3 decision 3: a string member name is its text | text with quotes | acceptance 2 |
| R3 decision 3: manifests have no prototype | plain object | acceptance 4 |

Real-code check: on a scratch clone of 72ffe41c with the planner's trial patches S0 and S1, the M1 command found every moved method equal and failed only on `classRepairNote` and `withContest`, which that older trial step moved and the current M1 manifest does not name. After the R3 decision 1 to 3 repairs, the same step with those two names added to `--move` passes.
