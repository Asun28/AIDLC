---
slug: card-runner-split
title: src/loop/card-runner.ts is split along its method groups into nine files of at most 2000 lines, with no behaviour change
intent: intent/card-runner-split.md
status: accepted
created: 2026-12-09T10:45:00Z
skills_applied: []
---

# Spec: src/loop/card-runner.ts is split along its method groups into nine files of at most 2000 lines, with no behaviour change
From intent: intent/card-runner-split.md. Status: accepted. Skills applied: (none).
Revision 1: agreed by Claude Fable 5.2 and Codex gpt-6-astra on 2026-12-10, in consensus round 4. Measurements are from main 72ffe41c.

## Terms
- Family: every file `src/loop/card-*.ts`.
- Unit: a member of the class `CardRunner`, the header of that class, or another top-level declaration of a family file.
- Move card: a card of this plan that moves units out of `src/loop/card-runner.ts`.
- Base: the merge base of a card's branch with `origin/main`.
- Host: the object the class passes to a moved function as `deps`.
- Manifest: the unit names and destination files in a move card's `dod_command`.

## Requirements (EARS)
- R1. The repository shall hold no `.ts` file directly under `src/loop/` that is longer than 2000 lines.
- R2. The family shall be exactly the nine files of section Design.
- R3. The module `src/loop/card-runner.ts` shall export the eleven names of section Interfaces and contracts, and no other name.
- R4. The class `CardRunner` shall keep each public method of main 72ffe41c with its parameters and its return type.
- R5. The card runner shall write the same files, append the same journal events and return the same directives as on the base, for the same stored state, clock, configuration, injected functions and reviewer answers.
- R6. The candidate of a move card shall change a moved unit only by the rules F1 to F7 of section Design.
- R7. The candidate of a move card shall move exactly the units its manifest names, each to the file the manifest names.
- R8. The candidate of a move card shall leave each unit that its manifest does not name equal to the base in canonical form.
- R9. The move check (`scripts/move-check.ts`) shall exit with a non-zero code and name the unit when a check C1 to C9 of section Design fails.
- R10. The class `CardRunner` shall assign the host once, as the last statement of its constructor, with each entry in a form of rule F6.
- R11. The host shall hold no entry for `stateOwed`, `storedState` or `dodTimeoutMs`.
- R12. The file `src/loop/card-host.ts` shall hold only type declarations and be imported only by `import type` statements.
- R13. The family files other than `src/loop/card-runner.ts` shall import no value from `src/loop/card-runner.ts` and no value from each other in a cycle.
- R14. The tests that read the source text of the card runner shall read every family file and keep the meaning of each assertion they hold on main 72ffe41c.
- R15. The fault-point test (`tests/scenarios/fault-points.test.ts`) shall pass on the candidate of each move card with no line changed.
- R16. The Module map of `docs/ARCHITECTURE.md` shall name every family file.
- R17. WHEN a card adds a file under `src/`, the card shall run `npm run build` and `npm run bench -- --check` in its DoD and state each changed count of each journey in its pull request.
- R18. The move cards shall merge one at a time, in the order M1 to M10 of section Design.
- R19. WHEN the first move card starts, the file `bench/baseline.json` shall hold a `modules` ceiling for journey `cli.start` that is at least the count on main.
- R20. The rows of `docs/REQUIREMENTS-TRACEABILITY.md` that name a moved method shall each name the file that holds the function after the move.
- R21. The coverage record of the verify skill `verify-card-run-writes` shall name each covered function on the line of the file that holds it, and keep each covered public delegate as `CardRunner.<name>`.

## Design

### Files
The class keeps the constructor, the run store and owed-event delivery, `assess`, `next`, `dispatch`, `act`, `takeover`, `prepare`, `build`, the attempts and the findings, disputes and amendments. It keeps the per-dispatch state `stateOwed` and `storedState` (decision D2 of the intent).

| Move | File | What moves |
|---|---|---|
| M1 | `src/loop/card-review-common.ts` (new) | the 15 review helpers that read no member and that pre-review reaches; `quotedList` |
| M2 | `src/loop/card-host.ts` (new, types only), `src/loop/card-review-common.ts` | `CardHost`; `CardDirective`; the other 12 review helpers that pre-review reaches; `CommitReviewInput`, `CommitReviewStatus`, `discardedDecision` |
| M3 | `src/loop/card-pre-review.ts` (new) | the pre-review selection: `preReviewerNow`, `preReviewAdmission` |
| M4 | `src/loop/card-pre-review.ts` | the pre-review gate and run: `preReviewGate`, `preReview`; `DispatchWriter` to `src/loop/card-host.ts` |
| M5 | `src/loop/card-review-common.ts` | the 12 helpers that the formal review, the ship path and the class share; `pinFailure` |
| M6 | `src/loop/card-formal-gate.ts` (new) | formal reviewer selection, admission and the gate: 9 methods; `FormalReviewer` |
| M7 | `src/loop/card-formal-review.ts` (new) | the formal review run and its commit: 9 methods; `ReviewPoolWaitError`, `FormalResult`, `RetainedFormalResult` |
| M8 | `src/loop/card-closure.ts` (new) | CI reconcile, close, adopt merge and the closure records: 11 methods; `FOLLOWUP_LABEL` |
| M9 | `src/loop/card-ship-result.ts` (new) | `applyShipResult`, `shipChangedLines`; `hasConflictDiagnostic`, `reopenEpisode` |
| M10 | `src/loop/card-ship.ts` (new) | `ship`, `settleThrownShip`, `shipBindings`, `shipDrift`, `movedHead` |

The plan lists each method by name. M1 plus M2 is exactly what `preReviewerNow`, `preReviewAdmission`, `preReviewGate` and `preReview` reach and the class does not keep (decision D3). No move calls a function of a later move.

### Rules of a move
- F1. Function form. A moved method `m` becomes a top-level function `m` in its destination file, with its JSDoc, parameters, defaults, `async` and return type. Its first parameter is `deps: <File>Deps`, unless it reads no member and calls only functions without `deps`. A function is exported only when another file uses it.
- F2. Rewrite. In the whole declaration, parameter defaults included, `this.<member>` becomes `deps.<member>` for a member the class keeps. A call `this.<f>(args)` of a moved private method becomes `<f>(deps, args)`, or `<f>(args)` when `f` takes no `deps`. No other token changes: no rename, no reordering, no comment change.
- F3. Public methods. A moved public method keeps a delegate in the class: the base modifiers without `async`, the base parameters and return type, and the one statement `return <m>(this.host, <parameter names>);`. Every call of a public method stays a member call: `this.<m>(args)` in the class and `deps.<m>(args)` in a moved function.
- F4. Class call sites. In the class, a call of a moved private method becomes `<f>(this.host, args)` or `<f>(args)`.
- F5. Aliases. Where a function binds a local name equal to a moved function it calls, its file imports that function as `<name>Of`, and each call of it in that file uses the alias. The cases on main 72ffe41c are `inFlight`, `reviewPolicy` and `mutantEvidence`. A file keeps an alias it has, while a call of that function remains in it.
- F6. Host. The class declares `private readonly host: CardHost`. A move card adds an entry only for a member its moved functions read. Entry forms: (a) a field that is not a function, `k: this.k`; (b) a method, an arrow that passes its parameters through, `k: (a, b) => this.k(a, b)`, a rest parameter spread; (c) a function field that moved code calls, `clock: () => this.clock()`, `callRunner: (...args) => this.runner(...args)`, `callAsyncRunner: (...args) => this.asyncRunner(...args)`; (d) a function field that moved code passes on, `runner: this.runner`, `asyncRunner: this.asyncRunner`.
- F7. Function fields. In moved code a call `this.runner(args)` becomes `deps.callRunner(args)` and a call `this.asyncRunner(args)` becomes `deps.callAsyncRunner(args)`. The values `this.runner` and `this.asyncRunner` become `deps.runner` and `deps.asyncRunner`. So the injected function keeps its identity where it is passed on and its receiver where it is called.
- F8. Deps types. Each new file with a function that takes `deps` declares `export type <File>Deps = Pick<CardHost, K>`. `K` is exactly the members its functions read as `deps.<k>`. The type is intersected with exactly the deps types of the other files whose functions it calls with `deps`.
- F9. Top-level declarations move as the table says. A name that `card-runner.ts` exports on the base is re-exported there.
- F10. Imports. A file imports a type with `import type`. A new file imports no value from `card-runner.ts`.
- F11. State. Moved code writes the run store only through `updateRun`, `save`, `owe`, `owedWith`, `deliverOwed` and `waitOn`.

### The move check
`scripts/move-check.ts` compares the units of the family at the base and in the working tree. The class gives one unit for each member and one for its header: its leading comment, its modifiers but `export`, its type parameters and its heritage clauses. The check reads each unit in canonical form: a comment is one token with each line trimmed; `deps.<x>` reads as `this.<x>`; `deps.callRunner(` and `deps.callAsyncRunner(` read as `this.runner(` and `this.asyncRunner(`; a call of a family function, under its name or an alias, with or without `deps` or `this.host` as first argument, reads as `this.<f>(`; each free identifier is replaced by what it resolves to.
- C1. Each base unit exists exactly once at the head. A moved public method exists as the function and as its delegate.
- C2. Each unit equals its base unit in canonical form: leading comment, parameters, defaults, return type, `async` and body. A unit that does not move keeps its modifiers, but for a change of `export` that C8 permits.
- C3. Each free identifier resolves at the head to what it resolved to at the base: the same module and export, the same family declaration, or a global. Resolution follows lexical scope, so a local binding that captures a call fails.
- C4. The moved units and their destinations equal the manifest. The new units equal the names `--new` gives. No unit differs but the ones `--changed` names: the type `CardHost` and a `Deps` type, when a card adds a member to them.
- C5. A delegate has the form of F3.
- C6. A function that has a delegate is called directly only by the delegate.
- C7. The constructor holds the base statements unchanged, then at most one statement, the host assignment. Against a base that has a host, each base entry is unchanged and in the base order, and entries are only added, at any place. The family test checks the form of each entry.
- C8. Each file that exists at the base keeps its exported names, types included. Two changes pass: a unit that the manifest moves into the file or names as new may be exported, and a name that the file still declares and no other family file imports may lose `export`, as rule F1 requires. A name that a file exports on both sides resolves to the same declaration, through imports, aliases and re-exports, and stays a value or stays a type only. The manifest may move that declaration to another family file.
- C9. No top-level name is declared twice across the family files. A class member is named `<Class>.<member>`, apart from a top-level declaration of its name.

### The family test
`tests/surface/card-runner-family.test.ts` runs in `check:tree`, so the typecheck of every card runs it. Its rules:
- A0. Each family file holds only the supported syntax that card T1-RUNNER-SPLIT-FAMILY states. The test refuses each other construct with a problem that names the file, the line and the construct. Rules A2 to A7 are defined on that syntax. A family function is a top-level function declaration with a body in a family file. A `Deps` type is a type named `<Name>Deps` other than `CardRunnerDeps`.
- A1. The files `src/loop/card-*.ts` equal its list.
- A2. `src/loop/card-runner.ts` exports exactly the eleven names of R3.
- A3. Each moved name is a top-level function of its file, and the class declares no member of that name but a listed delegate.
- A4. While `card-host.ts` is absent, the class declares no host field and assigns none. When it exists, the class declares `private readonly host: CardHost` once, with no initializer, and the constructor assigns it exactly once, as its last statement. `card-host.ts` declares `CardHost` once, as an interface with no heritage clause and no type parameter. Each entry has a form of F6; `CardHost` declares none of `stateOwed`, `storedState` and `dodTimeoutMs`.
- A5. `card-host.ts` holds only types, and every import or re-export of it is an `import type` or `export type` statement.
- A6. Each file declares at most one `Deps` type, with no type parameter, and each function that takes `deps` types it with that type. Each `Deps` type has exactly the `Pick` keys and the intersections of F8. A moved function takes `deps` exactly when it reads a member as `deps.<k>`, or reaches through calls of family functions one that does. A call of a function of the same file adds no intersection.
- A7. The imports hold R13. A value import is each import or re-export that is not an `import type` or `export type` statement, because `verbatimModuleSyntax` keeps `import { type X }` at run time.
- A8. Each `.ts` file directly under `src/loop/` has at most 2000 lines, but a file its exception list names, which has more.

The exception list of A8 holds `src/loop/card-runner.ts` from the first day. The move card that brings the file to 2000 lines or fewer removes it: the test fails until it does. Each move card adds its file and its names to the lists of A1 and A3, which is the test that fails on its base.

### What the proof does not cover
The fault-point test fails one write at a time on six commands. It does not cover interleavings of two sessions, or the commands that `.claude/skills/verify-card-run-writes/references/not-covered.md` lists. For those paths a move card names the scenario test that covers the moved method.

## Interfaces and contracts
- Exports of `src/loop/card-runner.ts`, unchanged: `CardRunner`, `CardRunnerDeps`, `LOOP_DOD_TIMEOUT_MS`, `CardDirective`, `ReviewPoolWaitError`, `shipPathFor`, `webSkillsFor`, `quotedList`, `hasConflictDiagnostic`, `clearsPendingRepair`, `reopenEpisode`. `tests/surface/public-surface.txt` does not change.
- `CardHost` (new, internal, not exported from `src/index.ts`): the fields `paths`, `repo`, `config`, `store`, `leases`, `queue`, `ops`, `git`, `gh`, `runner`, `asyncRunner`, `shipPath`, `allowShip`; the function fields `clock`, `callRunner`, `callAsyncRunner`; the class methods `journal`, `worktreePath`, `lessonsFile`, `buildSkills`, `updateRun`, `save`, `storedReason`, `waitOn`, `owe`, `owedWith`, `deliverOwed`; the public methods `shipBindings` and `applyShipResult`, which `ship` calls.
- `scripts/move-check.ts`: `node scripts/move-check.ts --base-ref <ref> --prefix <path prefix> --class <name> [--host <field>] [--call-alias <key>=<member>,...] [--move <file>:<member>,...] [--move-top <file>:<name>,...] [--new <name>,...] [--changed <name>,...]`. `--move` names class members that become functions of the file; `--move-top` names top-level declarations. Exit code 0 on a pass, 1 on a failed check, 2 on a usage error.

## Data model and migration impact
none. No persisted record, schema, journal event or configuration key changes.

## Flagged concerns (route to policy owners)
- Review policy: a blocking finding on a moved line is not advisory under `REVIEW.md` (pre-existing findings), though the line is old. Owner: asun28. A finding of that kind needs an owner ruling on that finding, or a separate card that changes the behaviour first.
- Card size: each move card is over the budget of 150 lines, since a moved line counts twice. Decision D1 of the intent asks for an approval per card. Owner: asun28.
- Bench ceiling: the split adds seven modules to the CLI start. Journey `cli.start` counts 264 modules on main c05c15a9 and 271 in the trial; the limit is 266. Card T1-RUNNER-SPLIT-BENCH sets the ceiling to the count on main, which gives a limit of 277. A ceiling raise needs the owner's approval. Owner: asun28.

## Non-goals
- A second stage that splits the class remainder (about 1470 lines, about 115000 bytes). The owner decides it after stage 1.
- A fix, a rename or a simplification of moved code.
- A change to `REVIEW.md`, to the review code or to the card size rule.
- A move of the run store, of owed-event delivery or of the per-dispatch state.
- A byte limit in a test. Bytes are reported in the plan.
- A judgement by the family test of a construct outside its supported syntax. The test refuses it; a later card that needs it widens the syntax.
- A member added to `CardRunner` at run time, through its prototype or a property definition. The family test reads the class declaration.

## Acceptance
- 1. `tests/surface/card-runner-family.test.ts` passes on main after the last card, with nine family files and an empty exception list for the 2000-line limit. [R1] [R2]
- 2. `tests/surface/public-surface.test.ts` passes with `tests/surface/public-surface.txt` unchanged, and the family test asserts the eleven exports. [R3] [R4]
- 3. On each move card the DoD runs the move check with the card's manifest against the base, and it passes. [R6] [R7] [R8] [R9]
- 4. `tests/infra/move-check.test.ts` shows each check C1 to C9 failing on its counterexample. [R9]
- 5. The family test asserts the host forms, the forbidden keys, the type-only host file and the import rules. [R10] [R11] [R12] [R13]
- 6. Each test listed in the plan under "Tests that read the source" passes on main after the preparation card and after each move card, and the guard sweep of the preparation card shows each one failing on its counterexample. [R14]
- 7. On each move card the behavioural tests of the DoD pass with no line changed, `tests/scenarios/fault-points.test.ts` among them, and CI passes the full suite. [R5] [R15]
- 8. `tests/surface/module-map.test.ts` and `tests/surface/templates.test.ts` pass on each move card, and the reviewer verifies the traceability rows and the coverage record against the diff. [R16] [R20] [R21]
- 9. The pull request of each card that adds a file states the bench counts, and the `bench` job passes. [R17]
- 10. The merge order on main is M1 to M10. [R18]
- 11. The diff of card T1-RUNNER-SPLIT-BENCH changes the one `modules` ceiling of journey `cli.start`, and the `bench` job passes on each move card. [R19]
