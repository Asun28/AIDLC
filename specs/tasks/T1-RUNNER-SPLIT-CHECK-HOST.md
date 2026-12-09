---
id: T1-RUNNER-SPLIT-CHECK-HOST
title: "The move check accepts a moved public method only with its one-statement delegate, a constructor change only as the host assignment, and a forwarding callback only as the member it names"
status: merged
branch: T1-RUNNER-SPLIT-CHECK-HOST
worktree: D:\wt\AIDLC\T1-RUNNER-SPLIT-CHECK-HOST
plan_ref: plans/card-runner-split.md#order-of-work
allow_paths:
  - scripts/move-check.ts
  - tests/infra/move-check.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T1-RUNNER-SPLIT-CHECK-HOST.md
  - specs/tasks/T1-RUNNER-SPLIT-CHECK-HOST.md
dod_command: npm run typecheck && node --test tests/infra/move-check.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a moved member is not `private` on the base, `checkMove` shall require a head member of its name with the base modifiers but `async`, the base parameters and return type, and the one statement `return <name>(this.<host>, <parameter names>);`.
  - R2. IF a function that has such a delegate is called under its own name or an alias anywhere but in its delegate, THEN `checkMove` shall return a failure that names the calling unit.
  - R3. The canonical form shall read a member call `deps.<m>(args)` as `this.<m>(args)`, so a call of a public method from a moved function compares equal to the base call.
  - R4. WHERE `options.callAlias` maps `<key>` to `<member>`, the canonical form shall read the call `deps.<key>(` as `this.<member>(`, and no other use of `deps.<key>`.
  - R5. `checkMove` shall compare the constructor by this rule and not by the canonical form: the base statements are unchanged and in order, followed by at most one statement, which assigns an object literal to `this.<host>`.
  - R6. IF the base constructor assigns `this.<host>`, THEN `checkMove` shall require each base entry of the literal unchanged and in the base order, with a new entry accepted at any place.
  - R7. IF `options.host` is not given, THEN `checkMove` shall treat a call with first argument `this.<field>` as a changed call and a constructor difference as a changed unit.
  - R8. The command shall take `--call-alias <key>=<member>,<key>=<member>` and print each delegate it accepted.
  - R9. `docs/OPERATIONS.md`, Move check, shall state (a) the delegate rule, (b) the constructor rule and (c) the option `--call-alias`.
  - R10. `changelog.d/T1-RUNNER-SPLIT-CHECK-HOST.md` shall state the deliverable of this card in one line.
acceptance:
  - 1. `tests/infra/move-check.test.ts`, new test `CHECK-HOST acceptance 1: a public method moves with its delegate`. On the fixture of card T1-RUNNER-SPLIT-CHECK, the head that moves the public async method `run` and keeps `run(a, b) { return run(this.host, a, b); }` returns no failure and lists `run` as a delegate. With that head as the base and an equal head, the function returns no failure: a later move starts from a class that holds delegates. RED on the base. [R1] [R8] [dod arm 2]
  - 2. Same file, new test `CHECK-HOST acceptance 2: each delegate failure`, one case for each row D1 to D7 of section Failures. [R1] [R2] [dod arm 2]
  - 3. Same file, new test `CHECK-HOST acceptance 3: member calls and call aliases`. `deps.run(a)` in a moved function equals the base `this.run(a)`. With `callAlias` `{ callRate: 'rate' }`, `deps.callRate(x)` equals the base `this.rate(x)`; `deps.callRate` passed as a value, and `deps.callRate(x)` with no alias given, each return a failure. [R3] [R4] [dod arm 2]
  - 4. Same file, new test `CHECK-HOST acceptance 4: the constructor`, one case for each row K1 to K6 of section Failures. [R5] [R6] [R7] [dod arm 2]
  - 5. RED receipt: the complete raw TAP on the base with the candidate's test file. The four new tests fail; the tests of card T1-RUNNER-SPLIT-CHECK pass. [R1]
  - 6. The tests of card T1-RUNNER-SPLIT-CHECK pass with no line of them changed. [R7] [dod arm 2]
  - 7. The `docs/OPERATIONS.md` text states R9 (a), (b) and (c) (reviewer-verified against the diff). [R9]
  - 8. The changelog fragment states R10 (reviewer-verified against the diff). [R10]
depends_on: [T1-RUNNER-SPLIT-CHECK]
budget: 420
tdd: true
sweep: "Main c05c15a9, `src/loop/card-runner.ts`. The class has 19 public methods; the plan moves 7 of them (`preReview`, `formalReview`, `ciReconcile`, `adoptMerge`, `markClosure`, `applyShipResult`, `shipBindings`). `ship` calls `this.shipBindings(` and `this.applyShipResult(`: the only calls of a moved public method from moved code. `this.runner(` is called at `:401` and `:609`, `this.asyncRunner(` at `:2726`, in methods that move. The constructor is `:315-331`."
forbid: [network, credentials]
non_goals:
  - "a check of the form of a host entry: `tests/surface/card-runner-family.test.ts` (card T1-RUNNER-SPLIT-FAMILY) holds it"
  - "a check that a delegate's function reads the same members as the base method: the canonical form of the function compares them"
  - "more than one class or more than one host field in a run"
hygiene: "Lessons checked 2026-12-09: a test for each refusal names its counterexample (T0-R3-FILES-READ). Keep the fixtures inline. The planner's untracked prototype holds these rules as C4, C6 and C7: `<main checkout>/_local/card-runner-split-consensus/tools/move-check-v4.mjs`. It is not the contract. Estimate (added plus deleted): the script 130, counted on that prototype; the test file 220, for 19 cases; docs and changelog 6; total 356."
doc_sync: "docs/OPERATIONS.md (the paragraph Move check)"
---

# T1-RUNNER-SPLIT-CHECK-HOST

Plan `plans/card-runner-split.md`, preparation card 2 of 4. Spec `specs/card-runner-split.md`, section The move check, checks C5 to C7, and rules F3, F6 and F7.

## Deliverable
The move check accepts the three shapes a move out of a class needs beyond a plain move: a delegate for a public method, the host assignment in the constructor, and a forwarding callback for a function field.

Why each shape exists:
- A public method stays on the class, so its callers and a subclass that overrides it see no change. The delegate is not `async`: it returns the function's promise, so a call takes no extra promise turn.
- Moved code calls a public method as `deps.<m>(...)`, which the host forwards to `this.<m>(...)`. A direct call of the function would skip a subclass override.
- `this.runner(args)` calls the injected function with the runner as receiver. The host entry `callRunner: (...args) => this.runner(...args)` keeps that receiver. The value `this.runner`, passed on to another function, stays the same function through `runner: this.runner`.

## Failures
| Row | Head differs from an accepted move by | Failure names |
|---|---|---|
| D1 | the delegate is `async` | the member |
| D2 | the delegate passes its parameters in another order | the member |
| D3 | the delegate holds a second statement | the member |
| D4 | the delegate has another return type, or leaves out a parameter default | the member |
| D5 | the delegate is missing: the public method is gone from the class | the member |
| D6 | a moved private method keeps a member of its name beside its function | the member |
| D7 | a moved function calls `run(deps, a)` where the base called `this.run(a)` and `run` has a delegate | the calling unit |
| K1 | a base constructor statement changed | `constructor` |
| K2 | the host assignment is not the last statement | `constructor` |
| K3 | a second new statement | `constructor` |
| K4 | against a base with a host, an entry removed or changed | `constructor` and the entry key |
| K5 | against a base with a host, entries added, one of them before the first base entry | no failure |
| K6 | no `--host` given and a constructor difference | `constructor` |

## Guard sweep
- G1. The delegate check accepts an `async` delegate: row D1 fails.
- G2. The direct-call check is off: row D7 fails.
- G3. A call alias also matches a value use: the second case of acceptance 3 fails.
- G4. The constructor rule accepts any appended statement: row K3 fails.
- G5. Base host entries are not compared: row K4 fails.
- G6. A base delegate is read as a member that moves again: the second case of acceptance 1 fails. The planner's prototype had this defect in its version 2.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/move-check.test.ts
```
- Expected exit code: 0
- Assertion: the four new tests fail on the base and pass after; the tests of card T1-RUNNER-SPLIT-CHECK pass on both.

## PR summary

### What
The move check `scripts/move-check.ts` now accepts the three shapes that a move out of a class needs. These are a delegate for a public method, the host assignment in the constructor, and a forwarding callback.

### Why / Intent
Plan `plans/card-runner-split.md` moves seven public methods of `CardRunner` and adds a host object. Card T1-RUNNER-SPLIT-CHECK refused those shapes as changes. This card accepts them only in their exact form, so a move card can run the check with a host.

### How / Behaviour
`checkMove` reads a moved member that is not `private` as a move plus a delegate, and checks the delegate token by token. With `--host`, `constructorRule` compares the constructor statement by statement before the canonical form, and the host entries in base order. `--call-alias` maps a call `deps.<key>(` to `this.<member>(`. Any use of a function that has a delegate fails in any unit but the delegate.

### System impact
The script and its docs change; no file under `src/` changes.
CLI/API/state compatibility: New option `--call-alias` and a new output line `delegates:`. Without `--host`, the earlier behaviour holds, and the tests of card T1-RUNNER-SPLIT-CHECK pass unchanged.
Performance and resource lifetime: No new process or file; the extra token lists grow with the size of the family.
Concurrency and locking: Not applicable: the script takes no lock and writes nothing.

### Security
Permissions and trust boundaries: Unchanged: the script reads files and git objects with the rights of the caller.
Untrusted input: `--call-alias` takes only `<key>=<member>` pairs, and the map has no prototype; any other value exits 2.
Secrets and personal data: Output holds unit names, file paths and source tokens only.
Dependency changes: Not applicable: no dependency changes.

### Tests and review
Four new tests: a public method moves with its delegate, each delegate failure D1 to D7, member calls and call aliases, and the constructor rows K1 to K6. A guard sweep loosened each new rule alone; the card's Attempt evidence lists the test that failed for each.
Failure cases: Each row of the card's Failures table, malformed `--call-alias` values, and host statements of another form.
Evidence and verification limits: DoD `npm run typecheck && node --test tests/infra/move-check.test.ts` exits 0 on Windows, Node 22. CI runs the full suite. The check has not run on a real move yet.

### Risk
Low: no current command runs the script.
Failure and detection: A false pass lets a move card change a line; `tsc`, the suite and R3 still see it. A false failure prints a `FAIL` line and exits 1.
Rollback and state recovery: Revert the commit; the script leaves no state.

### Ownership
Card T1-RUNNER-SPLIT-CHECK-HOST, goal g-20261209172807-cf77a5, orchestrator item T1-RUNNER-SPLIT-CHECK-HOST. Issue: Not applicable: the card has no issue.

### Docs
`docs/OPERATIONS.md`, paragraph Move check, states the delegate rule, the constructor rule and `--call-alias`. `changelog.d/T1-RUNNER-SPLIT-CHECK-HOST.md` is new.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/infra/move-check.test.ts` test `CHECK-HOST acceptance 1: a public method moves with its delegate`; rest parameters and overloads; a new function that `new` names is no move; the command prints `delegates: Sample.run` and exits 2 on five malformed `--call-alias` values | pass |
| 2 | same file, test `CHECK-HOST acceptance 2: each delegate failure`: D1 to D7, other modifiers, an overloaded caller, fifteen other uses of `run` in a unit that `changed` lets differ, three through a renamed export or an `export *` barrel, two type queries that are no use, a default rewritten as a moved call, and changed overload signatures | pass |
| 3 | same file, test `CHECK-HOST acceptance 3: member calls and call aliases` | pass |
| 4 | same file, test `CHECK-HOST acceptance 4: the constructor`: K1 to K6, four statements that are not the host assignment, a call and an entry rewritten as a moved call, a base host assignment before the last statement, and the same cases on an overloaded constructor | pass |
| 5 | RED: the candidate test file with `scripts/move-check.ts` of origin/main a67b0cd6, `node --test --test-reporter=tap tests/infra/move-check.test.ts`: 8 tests, 4 pass (the CHECK tests), 4 fail (the CHECK-HOST tests, `ERR_ASSERTION`). First RED commit 327fcb74 | fail as required |
| 6 | `git diff origin/main -- tests/infra/move-check.test.ts`: 0 lines deleted; the four CHECK tests pass | pass |
| 7 | `docs/OPERATIONS.md`, paragraph Move check: (a) delegate rule, (b) constructor rule, (c) `--call-alias` in the command line and its meaning | reviewer |
| 8 | `changelog.d/T1-RUNNER-SPLIT-CHECK-HOST.md`, one line | reviewer |

R3 decision 1 (candidate b2e01249) blocked on five findings. Each has a test that fails with the script of b2e01249: constructor statements and host entries now compare before the canonical form; only a last statement is the host assignment; any use of a function with a delegate fails outside the delegate; a function that `new` names is no move.

Input forms the repair handles, each with its test:
- Uses of a function with a delegate (acceptance 2): its name in parentheses, an optional call, a value in an array, a namespace member by `.`, `?.`, `['run']`, `?.['run']` or a computed key, a namespace passed whole, `import('./sample-b.ts')` and `require('./sample-b.ts')`. Not a use: a namespace of a module outside the family, another member of a family namespace in each of the four member forms, bare `require` and `import.meta`.
- Constructor (acceptance 4): a changed statement, a statement or entry rewritten as a moved call, a base host assignment that is not the last statement (equal sides pass, a dropped one fails), a leading comment, parameters.
- Move detection (acceptance 1): a new function that `new` names beside the unchanged member of its name.

R3 decision 3 (candidate f67e2c1d) blocked on eight findings. The repair reads uses from the syntax tree, not from tokens, and each finding has a test that fails with the script of f67e2c1d:
- Calls through comments, `!`, parenthesized or commented module strings, and `export * as` namespaces count as uses (acceptance 2).
- Type positions use nothing: `typeof run['length']`, `typeof NS['run']`, `typeof import(...)` and `typeof import(...).run` (acceptance 2).
- A loaded module uses only what its exports reach, and a local `require` parameter loads nothing (acceptance 2).
- A call alias with a comment before `(`, type arguments or `?.(` reads as the member call (acceptance 3).

R3 decision 2 (candidate 5dfb7fad) blocked on four findings, each repaired with a test that fails with the script of 5dfb7fad:
- Constructor overloads keep the rule (acceptance 4): the implementation's statements and entries, and every signature.
- Uses resolve through exports (acceptance 2): a namespace member through a renamed export, and `import()` or `require()` through an `export *` barrel. A loaded module whose member does not resolve, such as `.then`, uses every family function.
- Type queries (acceptance 2): `typeof run` and `typeof NS.run` are no use; `typeof` of a call, an optional call or an element access is a use; an import type `import('./sample-b.ts').SampleDeps` uses only that type.
- Delegate signature (acceptance 2): modifiers, parameters and return type compare before the canonical form, overload signatures included.

Guard sweep: each mutant applied alone to `scripts/move-check.ts`, the test file run alone, the script restored from a copy outside the worktree.

| Guard | Loosened form | Failing test |
|---|---|---|
| G1 async delegate refused | `async` ignored in both modifier checks | CHECK-HOST 2 |
| G2 direct-use check | off | CHECK-HOST 2 |
| G3 alias only on a call | also on a value use | CHECK-HOST 3 |
| G4 appended statement refused | any count accepted | CHECK-HOST 4 |
| G5 base host entries compared | not compared | CHECK-HOST 4 |
| G6 a base delegate is no new move | `!b.units.has(asFunction)` dropped | CHECK-HOST 1 to 4 |
| a function that `new` names is no move | dropped | CHECK-HOST 1 |
| a move with a kept member is a move | only without a head member | CHECK-HOST 1, 2, 4 |
| a private method keeps no member | private read as public | CHECK 1, 2, 4; CHECK-HOST 1 to 3 |
| a delegate needs `--host` | check off | CHECK 2; CHECK-HOST 4 |
| a public method needs its delegate | check off (D5) | CHECK-HOST 2 |
| delegate modifiers, parameters, return type, body | each check off | CHECK-HOST 2 each |
| rest parameter spread | name taken whole | CHECK-HOST 1 |
| overloads: implementation names, body, uses | first signature's names; body not merged; uses not merged | CHECK-HOST 1, 2; 1, 2; 2 |
| uses: family names; `import(...)`; `require(...)`; a family file only; a namespace passed whole uses all | each off | CHECK-HOST 2 each |
| uses: namespace member by `?.`; by `?.[`; quoted key only | each off | CHECK-HOST 2 each |
| uses: a string after `import` or `require` | any token | CHECK-HOST 2 |
| uses: a member resolved through exports; a loaded member after the call; an unresolved namespace member uses nothing; otherwise every family function; an import type qualifier read resolved | each off | CHECK-HOST 2 each |
| type query: of a name; of a namespace; comments skipped; member chain; not a call, an optional call or an element | each off | CHECK-HOST 2 each |
| delegate signature before the canonical form; overload signatures and modifiers merged | canonical form; each not merged | CHECK-HOST 2 each |
| constructor overloads merged; their signatures kept; a constructor without body read | each off | CHECK-HOST 4 each |
| uses from the syntax tree (decision 3): type positions skipped; free names only; a member chain past parentheses, `!` and `await`; a string element key; a module used whole reaches its exports; a member resolving to a family declaration; a member resolving elsewhere uses nothing; nested namespace chains; `import X = require()` | each off | CHECK-HOST 2 each |
| module exports (decision 3): `export *`; a namespace re-export; the cycle guard | each off | CHECK-HOST 2 each |
| loaders (decision 3): `import()`; `require`; a local `require` is no loader; a parenthesized module string; a computed module uses every family function; an `import()` without `await` reaches its exports; with `await` it follows the member chain; parentheses before `await` | each off | CHECK-HOST 2 each |
| header unit reads only its modifiers, type parameters and heritage | the whole class | CHECK-HOST 1 to 4 |
| call alias (decision 3): the call past comments and type arguments; an optional call; `?.` without a call is no call | each off | CHECK-HOST 3 each |
| the delegate may use its function | no exclusion | CHECK-HOST 1 to 4 |
| a kept delegate is matched; listed only without a failure | not matched; listed always; listed for any move | CHECK-HOST 1; 2; 1 |
| constructor doc; modifiers and parameters | each off | CHECK-HOST 4 each |
| host assigned more often than at the base; not last | each off | CHECK-HOST 4 each |
| only a last statement is the host assignment | any host statement left out | CHECK-HOST 4 |
| base statements, braces compared | each off | CHECK-HOST 4 each |
| host gone; entry order; order cursor; entry tokens | each off | CHECK-HOST 4 each |
| statements and entries before the canonical form | canonical form | CHECK-HOST 4 each |
| rule only with `--host` | rule always; rule never | CHECK-HOST 4; CHECK-HOST 1, 4 |
| alias key is own | inherited key read | CHECK-HOST 3 |
| host statement: `=`, `this`, the field, an object literal | each off | CHECK-HOST 4 each |
| `--call-alias`: a pair list, non-empty key, non-empty member, one `=` | each off | CHECK-HOST 1 each |
