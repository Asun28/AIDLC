---
id: T0-MOVE-CHECK-CREATE-REQUIRE
title: "The move check reads a top-level name made by `createRequire` of `node:module` as a module loader, so a use of a moved method through it counts (issue 1090)"
status: todo
branch: T0-MOVE-CHECK-CREATE-REQUIRE
worktree: D:\wt\AIDLC\T0-MOVE-CHECK-CREATE-REQUIRE
allow_paths:
  - scripts/move-check.ts
  - tests/infra/move-check.test.ts
  - changelog.d/T0-MOVE-CHECK-CREATE-REQUIRE.md
  - specs/tasks/T0-MOVE-CHECK-CREATE-REQUIRE.md
dod_command: npm run typecheck && node --test tests/infra/move-check.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE a top-level variable of a family file has a call of `createRequire` of `node:module` or `module` as its value, `scripts/move-check.ts` shall read a call of that name as it reads a call of `require`.
  - R2. WHERE such a name is read as a value, or called in parentheses as `(load)(...)`, the check shall count a use of every family function, as for `require`.
  - R3. The check shall find `createRequire` under its import name, under another name given in the import, and as the member `.createRequire` or `['createRequire']` of a namespace import or a default import of the module. Neither parentheses or type assertions around the call, the function or the module, nor a type of the file with the name of the import, hide it.
  - R4. A name whose value is another call, or `createRequire` with no call, shall load nothing, as before.
  - R5. `changelog.d/T0-MOVE-CHECK-CREATE-REQUIRE.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/infra/move-check.test.ts :: `T0-MOVE-CHECK-CREATE-REQUIRE acceptance 1` (four ways to name `createRequire`, three of them on the second variable of a statement; the call in parentheses, with `as`, with `!` and `satisfies`, by `['createRequire']`, and with a type that has the name of the import; a member call, a call in parentheses and a read as a value refused; a family module without the method and a module outside the family accepted; `typeof` of the loader accepted; five values that make no loader) [R1] [R2] [R3] [R4] [dod arm 2]"
  - "2. The other tests of the file pass with no line changed; `RESOLVE H4c` and `RESOLVE H12` hold the rules of `require` itself. [R4] [dod arm 2]"
  - "3. Attempt evidence: each mutant alone fails a test of the file: `createRequire` of any module, by import name or as a member; any function of `node:module`, by import name or as a member; no namespace import; no default import; only `node:module`; only the name `require`; only the first variable of a statement; a read as a value uses nothing; a call loads nothing; `require` itself no loader; each wrapper of R3 and the constant member name not read; a type that hides the import. [R1] [R2] [R3] [R4]"
  - "4. Attempt evidence: `node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner` exits 0 on the candidate. [R4]"
  - "5. reviewer-verified against the diff: the text of R5. [R5]"
depends_on: []
parallelizable_with: []
budget: 66
tdd: true
sweep: "`git grep -n createRequire -- src scripts` on 43b0ac82: `src/hooks/lazy.ts` only, so no family file `src/loop/card-*.ts` changes its result."
forbid:
  - network
non_goals:
  - "each other way to make a loader, which is outside this rule: inside a function; by an assignment after the declaration; from a `createRequire` that is copied, destructured, called at once with the module, read through `M.default` or the export `Module`, or named by a key in another form than R3 gives; from `process.getBuiltinModule`; as part of a larger expression; or in another family file that exports it. No family file holds one, and a finding on such a form is a follow-up issue"
  - "a loader whose root is another file: the check reads its relative paths from the file that holds it, as for `require`"
  - "a sentence in `docs/OPERATIONS.md`: its rule that a use through `require()` of a family file fails the check stays true"
diagnosis:
  root_cause: "The check took each top-level value named `require` for a plain constant, so it did not look at what its call loads."
  same_class: "A loader with another name, which R1 covers."
doc_sync: none
---

# T0-MOVE-CHECK-CREATE-REQUIRE

Issue: 1090

## Deliverable
The move check refuses a unit that uses a moved method through a loader made by `createRequire`. Before, `require('./sample-b.ts').run(...)` counted no use of `run` when the file made `require` itself.

## Why now
The issue waits for a planned move card. `src/loop/card-ship-result.ts` has 51,049 bytes on 43b0ac82 and its limit is 53,000, so the next card that adds 2 KB there needs a move. On 2026-12-24 the owner agreed to make this fix before that card is planned.

## RED
On the base, acceptance 1 fails at its first form: the check lists no failure.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/infra/move-check.test.ts`, test `T0-MOVE-CHECK-CREATE-REQUIRE acceptance 1` | RED at ab048d24: 1 of 25 fails, `no failure starts with "probe:" and holds ["uses run"]: []`. Green on the candidate. |
| 2 | the same command | 25 of 25 pass; the diff changes no line of another test. |
| 3 | each mutant below applied alone to a copy, the whole test file run | the control passes; each mutant fails a test. |
| 4 | `node scripts/move-check.ts --base-ref origin/main --prefix src/loop/card- --class CardRunner` | exit 0, `move check passed`, 13 files. |
| 5 | `changelog.d/T0-MOVE-CHECK-CREATE-REQUIRE.md`, form checked by `tests/surface/changelog-fragments.test.ts` | one line; the text is for the reviewer. |

Mutants, by guard. "Acceptance 1" is the new test.

| Guard | Loosened forms | Failing test |
|---|---|---|
| the module and function by import name | any module; any function of `node:module`; only `node:module` | acceptance 1 |
| the module and function as a member | any module; any member; only `node:module`; no namespace import; no default import | acceptance 1 |
| the value is a call | an uncalled `createRequire` makes a loader | acceptance 1 |
| the variable of the name | only the name `require`; only the first variable of a statement | acceptance 1 |
| `require` itself | never a loader; a loader when the file binds it; a loader whatever its value | `RESOLVE H4c`, `RESOLVE H12`; `RESOLVE H12`; acceptance 1 |
| wrappers | parentheses, `!`, `as` and `satisfies` around the call; parentheses around the function; around the module; the constant member name | acceptance 1 |
| a type with the name of the import | hides a named import; hides a namespace import | acceptance 1 |
| use of a loader | a read as a value uses nothing; a call loads nothing; a call counts as a read as a value; a parameter with the name is the loader | acceptance 1 |

`equivalent:` the anchors `^` and `$` of the two patterns. A resolved target starts with `import:` or another prefix, and `node:module` exports no longer name that starts with `createRequire` or `default`.

Repair of R3 decision 1, F1: `bare` removes the wrappers with a loop, and the export branch of `parseSide` uses it in place of its own copy of that loop. The four wrapper mutants ran again on the repair and each fails acceptance 1. No test tells the loop from the recursion: the parser and the check walk nested expressions by recursion too.

Repair of R3 decision 2. F2: a value import named `require` binds it, also beside a type of that name. F3: a relative path that reads as a Node built-in module, such as `../module` from `src/`, keeps `./` before it, so it makes no loader. Acceptance 1 has a case for each, RED on the candidate of decision 2. Mutants on the repair, the control green:

| Guard | Loosened forms | Failing test |
|---|---|---|
| the import binds `require` | a value import does not; a type-only import does | acceptance 1; `RESOLVE H12` |
| the declaration binds `require` | none does | `RESOLVE H12`, acceptance 1 |
| the mark `./` | no relative path gets it; each relative path gets it | acceptance 1; acceptance 1 to 4 of T1-RUNNER-SPLIT-CHECK |

Repair of R3 decision 3, F2 again: a type hid a value import in `side.follow` too. The same fault was in `resolve`, so the repair covers each site of the class: a value reads the import and a type reads the type. `resolve` replaces the helper `imported`. The behaviour also covers names that are no loaders (issue 1533). Acceptance 1 has a case for each site, RED before its fix. Mutants, the control green, each failing acceptance 1:

| Guard | Loosened forms |
|---|---|
| `follow`: the import before the type | the type hides the import; a type-only import hides a value |
| `resolve`: the import before the type | the type hides the import; a type-only import hides a value; a type reads the import |
| the reads of `resolve` | as a type: a use, the function, the module, the head of an import alias, an exported import alias, a value token; as a value: a type token |

The mutants of the first table that still apply ran again on the final code and each fails a test. After decision 3 the diff had 109 changed lines, the card file not counted.

Repair of R3 decision 4, F4: the repair of decision 3 let the value import hide the type at other sites. An export or an import carries the type of a name too, so the type is read by itself. Each site was compared with `origin/main`. Acceptance 1 has a case for each site, and each case fails on 21bfebd3:

| Site | Result on 21bfebd3 |
|---|---|
| another type in `export type { }`, in `export { }` and through an import alias that is exported | the change passed |
| another type imported from a family module that also exports the value | the change passed |
| `export type Make` and `export default interface Make` beside a value import `Make` | a valid change was refused |
| the head of `import T = Make.T` beside a type `Make` | the change passed; on `origin/main` too |

Mutants, the control green, each failing acceptance 1:

| Guard | Loosened forms |
|---|---|
| `follow`: the declaration before the import | not on a type-only path; not for an exported declaration; not for a default declaration; always |
| `follow`: an exported import alias | always a value; always a type |
| `resolve`: the head of an import alias | `A.B` reads a type; `A` alone reads a value |
| `resolve`: the import | a type follows the value; a value follows the type |
| the exports | the type is not compared; the type is reported also when the value differs |

The mutants of the first table ran again on this repair and each fails a test.

Two forms stay undetected, as on `origin/main`: another value behind `export type { Make }` while the type `Make` stays, and another type import beside a constant of its name.

Size: 124 changed lines, the card file not counted; the budget is 66. On 2026-12-24 the owner agreed in the session to about 118 changed lines in place of 66, and to two more review decisions.
