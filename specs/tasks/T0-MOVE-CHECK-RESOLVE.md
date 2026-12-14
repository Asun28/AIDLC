---
id: T0-MOVE-CHECK-RESOLVE
title: "The move check resolves the rare name, export and loader forms of issue 975 that let a change pass or refuse a valid move"
status: merged
branch: T0-MOVE-CHECK-RESOLVE
worktree: D:\wt\AIDLC\T0-MOVE-CHECK-RESOLVE
allow_paths:
  - scripts/move-check.ts
  - tests/infra/move-check.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-MOVE-CHECK-RESOLVE.md
  - specs/tasks/T0-MOVE-CHECK-RESOLVE.md
dod_command: npm run typecheck && node --test tests/infra/move-check.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a default export wraps a name in parentheses, a non-null assertion, a type assertion or `satisfies`, `checkMove` shall resolve the export to that name.
  - R2. When a file holds `export *` and `export type *` of one module, in either order, `checkMove` shall read the names of that module through the file as values.
  - R3. When an `export *` name has a value path and a type-only path to one target, the path outside the family included, `checkMove` shall read the name as a value.
  - R4. When `import X = A.B` holds spaces or comments in its entity name, `checkMove` shall resolve `A` and the member `B` as for `import X = A.B`.
  - R5. When a class member names a type parameter of its class, `checkMove` shall read the name as that parameter, not as an import or a declaration of the file.
  - R6. `checkMove` shall bind a name in a value position, the parameter of a type predicate included, only to a parameter, variable, catch variable, function, class or enum.
  - R7. `checkMove` shall bind a name in a type position only to a type parameter, `infer`, type alias, interface, class or enum.
  - R8. When a class `extends` clause holds a value expression, `checkMove` shall read the uses of that expression, as in a body.
  - R9. When a unit reads a free `require` as a value other than the callee of a call, `checkMove` shall count a use of every family function.
  - R10. When a module reaches a declaration only through a type-only export or an `export type *`, `checkMove` shall count no run-time use of that declaration.
  - R11. When a module reaches a family module through `export *`, `checkMove` shall count no use of the `default` export of that family module.
  - R12. When a family file declares a top-level `require`, `checkMove` shall read a call of it as a call of that function, not as a module loader.
  - R13. `docs/OPERATIONS.md`, Move check, shall state that (a) a type-only export and a `default` behind `export *` are no use and (b) a class `extends` expression is a use.
  - R14. The Move check paragraph shall state that (c) `require` read as a value uses every family function, (d) a name binds only in its namespace and (e) a member sees its class type parameters.
  - R15. `changelog.d/T0-MOVE-CHECK-RESOLVE.md` shall hold one line that states the deliverable.
  - R16. The change shall keep the typecheck green and the result of each case that `tests/infra/move-check.test.ts` holds on main.
acceptance:
  - 1. Seven new tests named `RESOLVE F4`, `F5a`, `F18`, `F21`, `H4a`, `H4b` and `H4c` hold the forms that let a change pass on main. Each asserts the failure the change must cause. RED on main 9f663fc3: each fails, `no failure starts with <unit>` (`red.txt`, `cases.txt`). [R1] [R2] [R4] [R5] [R6] [R7] [R8] [R9] [dod arm 2]
  - 2. Four new tests named `RESOLVE F5b`, `H6`, `H11` and `H12` hold valid moves that main refuses. Each asserts `passes`. RED on main 9f663fc3: F5b reports `exports X as a value at the head and as a type only at the base`; H6, H11 and H12 report `probe: uses run directly` (`red.txt`). [R3] [R10] [R11] [R12] [dod arm 2]
  - 3. Two assertions pass on main and guard the other side of a rule: a type predicate parameter binds its value (`H4b`), and `export * as inner` still carries `default` (`H11`). The F5a assertion of the issue's reversed order fails on main and passes after this card. [R6] [R11] [R2] [dod arm 2]
  - 4. Every test of `tests/infra/move-check.test.ts` that main holds passes with no line changed. [R16] [dod arm 2]
  - 5. Reviewer-verified against the diff: the Move check paragraph of `docs/OPERATIONS.md` makes statements (a) to (e), and the fragment is one line that `tests/surface/changelog-fragments.test.ts` passes. [R13] [R14] [R15] [dod arm 2]
  - 6. The typecheck and `npm run check:tree` pass. [R16] [dod arm 1]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "The check models TypeScript names in one namespace and reads some forms from text. `declares` (`:135`) binds a type alias, type parameter or interface for a value and a parameter for a type. `boundInside` stops at the unit root (`:168`), before the class type parameters. The default export unwraps only parentheses (`:218`). A second `export *` of a module overwrites the first (`:208`). `follow` takes the first star path (`:251-253`). `import X = A.B` keeps its source text (`:200`). `usesOf` skips `ExpressionWithTypeArguments` as a type node (`:357`). `reach` ignores type-only exports and carries `default` through `export *` (`:330-331`). The loader test reads only a direct `require(` callee and ignores a top-level `require` (`:363`)."
  same_class: "Each form has one place in the script. `boundInside` serves `usesOf`, `tokens` and the loader test, so R5 to R7 apply to all three. `reach` serves both the delegate rule and the namespace re-export of `follow`. The comment and call forms of the canonical form (F17, F22, F23, F24, H10, H13) are card T0-MOVE-CHECK-CANON-TREE."
sweep: "Lines at main 9f663fc3, `grep -n` on scripts/move-check.ts; the issue cites them at the T1-RUNNER-SPLIT-CHECK and -CHECK-HOST candidates, 2 to 30 lines earlier. Between 9f663fc3 and origin/main f7a1db77, the checker, its test and the Move check paragraph are unchanged; `src/loop/card-closure.ts` changed, with none of these forms. `src/loop/card-*.ts` (12 files) holds no `export default`, `export *`, `import =`, `require`, generic class or `extends` call. Its 15 type aliases share no name with a value. No open card lists scripts/move-check.ts or its test."
forbid: [network, credentials]
non_goals:
  - "the comment and call forms of the canonical form: card T0-MOVE-CHECK-CANON-TREE"
  - "`require.resolve` and other non-call reads of `require`: they count a use of every family function, which fails closed"
  - "a loader reached as a property, such as `globalThis.require` or `module.require`: the check does not see it as a loader, and no family file holds one"
  - "a TypeScript form that issue 975 does not name and no family file holds: an R3 finding on such a form becomes a follow-up issue, not a repair round of this card (owner, 2026-12-14, session 462b5ede)"
  - "`docs/ARCHITECTURE.md`: it names the move check without its rules"
hygiene: "Issue 975: R3 decision 4 of T1-RUNNER-SPLIT-CHECK (body, F<n>) and of T1-RUNNER-SPLIT-CHECK-HOST (comment, relabelled H<n>), deferred by the owner on 2026-12-09. Prototype on a scratch worktree detached at 9f663fc3, `git diff --numstat` with `git add -N`: move-check.ts 38 added 29 deleted, test 67, OPERATIONS 1 and 1, fragment 1: 137 lines against budget 150. Mutants M1 to M16, one guard each, each fail their own test (`mutants-1.txt`). Lesson 2026-12-09 T1-RUNNER-SPLIT-CHECK-HOST: uses and bindings come from the syntax tree. Lesson 2026-12-13 T0-CLEANUP-LEFTOVER-FINDINGS: a rule set that re-implements a tool meets new edge cases at each R3 decision, so plan for more than one R3 round."
doc_sync: "docs/OPERATIONS.md, Move check (R13, R14)."
---

# T0-MOVE-CHECK-RESOLVE

Issue: 975

## Deliverable
`scripts/move-check.ts` resolves each name, export and loader form of issue 975 as TypeScript does, and fails closed on a `require` read as a value. Seven forms no longer let a change pass, and four no longer refuse a valid move.

## Context
The move check gates each card of the card-runner split, and card T1-RUNNER-SPLIT-ACT runs it next. R3 found these forms in two cards; the owner deferred them because the family held none. The family still holds none, so this card changes no result of a real move. It closes the gap before a later move meets one.

## Findings
Lines are those of main 9f663fc3. The issue's own line follows in brackets.

| Finding | Form | Kind | Line | Test |
|---|---|---|---|---|
| F4 | `export default f!` to `g!` passes | pass | 218 [198] | RESOLVE F4 |
| F5a | `export *` then `export type *` of one module reads as type only | refuse, and a change to type only passes | 208 [188] | RESOLVE F5a |
| F5b | type-only family star and value outside star read as type only | refuse | 251-253 [231] | RESOLVE F5b |
| F18 | `import X = A . B` does not resolve `A` | pass | 200 [240] | RESOLVE F18 |
| F21 | a member reads its class type parameter as the import | pass and refuse | 168 [148] | RESOLVE F21 |
| H4a | `class Sample extends run(...)` is no use | pass | 357 [357] | RESOLVE H4a |
| H4b | `type run` or `<run>` hides a call of `run` | pass | 135-160 [358] | RESOLVE H4b |
| H4c | `(require)(...)` or `require` passed as a value is no loader | pass | 363 [363] | RESOLVE H4c |
| H6 | a type-only barrel uses the delegated function | refuse | 330-331 [331] | RESOLVE H6 |
| H11 | `export *` carries `default` | refuse | 330-331 [330] | RESOLVE H11 |
| H12 | a top-level `function require` is a loader | refuse | 363 [363] | RESOLVE H12 |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/move-check.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the eleven `RESOLVE` tests and every test main holds pass.

## Draft evidence
| Check | Result |
|---|---|
| New tests at 9f663fc3, main script, `node --test tests/infra/move-check.test.ts` | exit 1; tests 19, pass 8, fail 11 (`red.txt`) |
| Same, with the prototype change | exit 0; tests 19, pass 19 (`green.txt`) |
| Each assertion with the main, card and card-plus-CANON-TREE scripts | main 3 of 32 hold, this card 25, both cards 32. Main passes H4b #5, H11 #2 and CANON-TREE F24 #2 (`cases.txt`) |
| Mutants M1 to M16 | each fails its own `RESOLVE` test (`mutants-1.txt`) |
| The move-check command of 13 merged move cards at their merge commits, and the T1-RUNNER-SPLIT-ACT trial patch on 9f663fc3 | exit 0, `move check passed`, with the main, card and both-card scripts (`replay.txt`). The ACT trial on f7a1db77: the same (`replay-act-head.txt`) |
| The dod_command, with this card in the scratch worktree's specs/tasks | exit 0; check:tree 466 pass; tests 23, pass 23 (`dod-1.txt`). `aidlc cards validate --worktree --card T0-MOVE-CHECK-RESOLVE`: ok, one [CARD-TIER] warn (`validate-1.txt`) |
| Files | `_local/issue-cards-2026-12-13/975/proto-card1.diff` |

## Attempt evidence
Base: main f320a3ce. Between 9f663fc3 and f320a3ce, `scripts/move-check.ts` and its test are unchanged, and the Move check paragraph is unchanged. The prototype `proto-card1.diff` applied with no conflict. RED commit bb96a7cf holds the test change alone. Scratch evidence: `_local/lanes/T0-MOVE-CHECK-RESOLVE/`.

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/infra/move-check.test.ts` at RED commit bb96a7cf, main script (`red.txt`) | F4, F5a, F18, F21, H4a, H4b and H4c fail with `no failure starts with <unit>` |
| 2 | Same run (`red.txt`) | F5b fails with `exports X as a value at the head and as a type only at the base`; H6, H11 and H12 fail with `probe: uses run directly` |
| 3 | Main script with the earlier assertions of the three tests removed in a scratch copy (`tools/isolate.mjs`, `acceptance3-main.txt`) | The H4b predicate assertion passes (H4b then fails at the later scoped units) and H11 passes; F5a fails with `exports x as a value at the head and as a type only at the base`. All pass on the card |
| 4 | `node --test tests/infra/move-check.test.ts` on the card (`green.txt`, DoD) | tests 19, pass 19; the 8 tests of main pass with no line changed |
| 5 | Diff of `docs/OPERATIONS.md`, Move check, and `changelog.d/T0-MOVE-CHECK-RESOLVE.md` | Statements (a) to (e) are in the paragraph; `changelog-fragments.test.ts` passes in the DoD |
| 6 | `npm run typecheck` (runs `check:tree`) in the DoD | exit 0 |

Guard sweep (`tools/mutants.mjs`, `mut4.txt`): each mutant loosens one guard in a scratch copy and runs the whole test file. All 37 fail at least one test.

| Guard | Loosened form | Failing test |
|---|---|---|
| G1 to G3 | the default export does not unwrap `!`, `as`/`<T>` or `satisfies` | RESOLVE F4 |
| G4, G5 | a later star export overwrites the earlier one; a first `export type *` reads as a value | RESOLVE F5a (G5 also F5b, H6, acceptance 3) |
| G6 | `import X = A.B` read from the source text | RESOLVE F18 |
| G7 | a member root does not see its class type parameters | RESOLVE F21 |
| G8, G9, G15, G20 | a type parameter or type alias binds a value; a parameter binds a type; a type predicate reads as a type | RESOLVE H4b |
| G10 to G14, G16, G17 | a function expression name, a body `var`, an enum member, a block `const`, a block function, a `for` or a catch variable binds a type | RESOLVE H4b (scoped units, added for the sweep) |
| G18, G19 | a mapped key or an `infer` binds a value | RESOLVE H4b (scoped units) |
| G21 | a class `extends` expression is not visited | RESOLVE H4a |
| G22 | an `implements` clause is visited as an expression | RESOLVE H4a (`implements run` passes; added for the sweep) |
| G23, G24 | `require` read as a value uses nothing; a `require(...)` callee also counts every function | RESOLVE H4c; CHECK-HOST acceptance 2 |
| G25, G26 | the first path's type-only status stands; a value path to another target makes the name a value | RESOLVE F5b (G26 by the added `export const X` assertion) |
| G27, G28 | a type-only re-export or `export type *` reaches its declaration | RESOLVE H6 |
| G29, G30 | `export *` carries `default`; one visit of a module by star or not | RESOLVE H11 |
| G31 | a family `function require` is a loader | RESOLVE H12 |
| G32, G33, G37, G34 | a top-level `type require`, `interface require` or `declare function require`, or `import type { require }`, binds a value | RESOLVE H12 (repair F1) |
| G35, G36 | a free read of a family `require` uses every function; the free read is skipped after a family name | RESOLVE H12 (repair F1) |

Replay (`replay-act.txt`): the T1-RUNNER-SPLIT-ACT trial patch `step-N4.patch`, applied on main f320a3ce with the draft's ACT arguments. The main script, the card script and the repaired card script each exit 0 with `move check passed` and the same `moved:` line.

Repair of R3 decision 2, finding F1 (`.review/T0-MOVE-CHECK-RESOLVE.r3.2.72438424.json`): the loader test read a top-level `type require` as a run-time binding. `usesOf` now computes `freeRequire` once per unit: `require` is the loader unless the file declares it as a value or imports it as a value. Both sites of the class use it: the loader call and the free read. Input forms the repair hunks handle, each in RESOLVE H12: no `require` binding (H4c, CHECK-HOST tests), a top-level function (passes, call and free read), a type alias, an interface, an ambient `declare function`, and a type-only import (each fails `uses run`, call and free read). RED of the repair assertions against the pre-repair script aed9e46b: H12 fails `no failure starts with "probe:"` (`red-repair-1.txt`). Not handled: a non-instantiated `namespace require {}` reads as a value binding; issue 975 does not name it and no family file holds one. Budget after the repair: 150 lines.

## PR summary

### What
`scripts/move-check.ts` now resolves eleven rare TypeScript forms of issue 975 as TypeScript does. Seven forms no longer let a changed move pass. Four forms no longer refuse a valid move.

### Why / Intent
R3 of T1-RUNNER-SPLIT-CHECK and T1-RUNNER-SPLIT-CHECK-HOST found these forms, and the owner deferred them to issue 975. The card-runner split depends on this check. The fix closes the gaps before a later move meets one.

### How / Behaviour
`declares` and `boundInside` bind a name only in its namespace, value or type, and a member sees its class type parameters. The parser unwraps assertions in a default export, merges repeated `export *` and reads `import X = A.B` from the syntax tree. `follow` makes a name a value when any path to its target is a value. `reach` skips type-only exports and `default` behind `export *`. `usesOf` visits a class `extends` expression and counts `require` read as a value as a use of every family function. A type-only or ambient declaration of `require` leaves it the loader.

### System impact
CLI/API/state compatibility: Not applicable: the script options, output and exit codes do not change; it writes no state.
Performance and resource lifetime: Not applicable: the check reads the same files and starts no new process.
Concurrency and locking: Not applicable: the script takes no lock.

### Security
Permissions and trust boundaries: Not applicable: the script reads files of the repository only.
Untrusted input: Not applicable: no new input; source text is parsed by the TypeScript parser as before.
Secrets and personal data: Not applicable: no secret or personal data is read or printed.
Dependency changes: Not applicable: no package changes.

### Tests and review
Eleven `RESOLVE` tests in `tests/infra/move-check.test.ts` hold the forms. Each fails on main and passes on this change.
Failure cases: each of 37 loosened guards fails a test; the card's Attempt evidence lists them. The R3 decision 2 finding F1 has a regression assertion in RESOLVE H12.
Evidence and verification limits: the DoD passed on Windows; CI runs the full suite and the build.

### Risk
Low: the change touches one script that gates move cards, and no family file holds these forms.
Failure and detection: a wrong rule shows as a move check that fails or passes against its card; the replay of the ACT trial move is unchanged.
Rollback and state recovery: revert the commit; the change leaves no state.

### Ownership
Card T0-MOVE-CHECK-RESOLVE, goal g-20261214023853-550355, issue 975.

### Docs
`docs/OPERATIONS.md`, Move check, states the new rules; `changelog.d/T0-MOVE-CHECK-RESOLVE.md` records the change.
