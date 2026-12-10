---
id: T0-PROSE-PIN-FINDER
title: "`node scripts/prose-pins.ts` lists the candidate prose pins of the test audit, each test with the prose paths, other paths and code it reaches, and counts them per test group (issue 516, part 2)"
status: todo
branch: T0-PROSE-PIN-FINDER
worktree: D:\wt\AIDLC\T0-PROSE-PIN-FINDER
allow_paths:
  - scripts/prose-pins.ts
  - tests/surface/prose-pins.test.ts
  - docs/reliability/test-audit.md
  - changelog.d/T0-PROSE-PIN-FINDER.md
  - specs/tasks/T0-PROSE-PIN-FINDER.md
dod_command: npm run typecheck && node --test tests/surface/prose-pins.test.ts tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `proseCandidates(paths, read)` in `scripts/prose-pins.ts` shall list each `it` or `test` call of a tracked `tests/**/*.test.ts` file that reaches a prose file or prose pattern, with file, line, name, prose paths, other paths and code reached.
  - R2. The reach of a call shall follow each identifier, outside type nodes, to the declaration its own scope sees (a `var` by function), the assignments that bind to that declaration, a loop variable's iterated expression, and relative imports and re-exports into `.ts` files under `tests/`.
  - R3. The finder shall count a path found in an imported test helper, and print it with that helper's path in parentheses.
  - R4. The finder shall read a path from a string literal, a template or `+` concatenation with each other part as `*`, or the arguments of one call or elements of one array that give path text, joined with `/`, and keep it only when it names a tracked file or directory or matches a tracked file.
  - R5. In a `join` or `resolve` call, once an argument gives path text under R4, each later argument shall add its path text, or `*` when it gives none; `*` shall match any text within one path segment.
  - R6. The finder shall treat `README.md`, `CHANGELOG.md` and the paths under `changelog.d/`, `docs/`, `specs/`, `intent/` and `plans/` as prose, and every other kept path, `CLAUDE.md` and `REVIEW.md` included, as other.
  - R7. The finder shall mark a candidate `pin` when it reaches no other path and imports no `.ts` or `.js` file outside `tests/`, and `mixed` otherwise.
  - R8. `node scripts/prose-pins.ts` shall print one tab-separated line per candidate for the git checkout of its working directory, and with `--summary` the pin and mixed counts of each directory under `tests/` and the total.
  - R9. When it gets an argument other than one `--summary`, or a git command fails, the CLI shall print the reason on standard error and exit 2.
  - R10. The script shall write only to standard output and standard error.
  - R11. `docs/reliability/test-audit.md` shall gain, under Prose pins, the subsection Candidate search, which states (a) the command and `--summary`, (b) what a candidate is and when it is `pin` or `mixed`, (c) that a prose directory alone makes no candidate, (d) that the list also holds tests that write a prose path into a temporary checkout or name one in a message, (e) the forms the script misses: a path built in steps through variables, a directory listing read file by file, a path passed to a function that defines the test, a path read from a file or the environment, and a test call not named `it` or `test`, (f) that a test name that is not a literal gets a reason and no row, (g) that each row card gives every candidate of its group a row or a reason, (h) that each row card records a search of its group's test files for the forms of (e) and gives each test it finds a row or a reason, since the candidate list alone does not show a group complete, and (i) the commit and the counts per group of `--summary` at it.
  - R12. `docs/reliability/test-audit.json` and every line of `docs/reliability/test-audit.md` outside the new subsection shall stay as on main.
  - R13. `changelog.d/T0-PROSE-PIN-FINDER.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New test "T0-PROSE-PIN-FINDER acceptance 1" runs `proseCandidates` on an in-memory checkout and asserts kind, prose, other and code for each listed test, that no other test is listed, and the line order. Listed rows include the forms the prototype of 2026-12-11 missed: a path in an imported helper, a re-export, a namespace member, a template, a loop variable, a describe-level helper and hook, a callback passed by reference, options before the callback, and a computed name. Further rows: `path.join(root, 'docs', f)` gives `docs/*`; array elements and a `+` concatenation give a path; an outer name stays reached beside a nested parameter of that name; a caught error, a `for` counter and a named function expression hide the module-level name; an assignment to a nested declaration of the same name, in a function or in a `describe` block, does not count for the outer one; a `var` in a nested block of a `describe` callback and of the module is reached. Not listed: `CLAUDE.md` and `REVIEW.md` alone, an untracked path, a prose directory alone, a shadowed name, a parameter. RED on main: the script does not exist. [R1] [R2] [R3] [R4] [R5] [R6] [R7] [dod arm 2]
  - 2. New test "T0-PROSE-PIN-FINDER acceptance 2" runs the CLI in a temporary git checkout: from a subdirectory the list has one line per candidate and leaves out a test of an untracked file; `--summary` prints the counts per group and the total; `--bogus`, `--summary` twice and a directory outside any checkout exit 2, the first and the last with the reason on standard error. [R8] [R9] [dod arm 2]
  - 3. Reviewer-verified against the diff: the script opens no file for writing; `docs/reliability/test-audit.md` makes statements (a) to (i) of R11; its counts equal the output of the candidate's `scripts/prose-pins.ts --summary`, run by absolute path with the working directory in a checkout of the named commit, where the card's new files are not tracked; the JSON file and the rest of the doc have no diff. [R10] [R11] [R12]
  - 4. The fragment is one line that states the deliverable, and `tests/surface/changelog-fragments.test.ts` passes. [R13] [dod arm 2]
  - 5. The typecheck and `npm run check:tree` pass; `check:tree` runs `tests/surface/test-audit.test.ts` and `tests/surface/prose.test.ts`. [dod arm 1]
depends_on: []
budget: 640
tdd: true
sweep: "Prototype base af047a92; main then moved to f57363d7, which changes none of this card's files and gives the same counts. `git grep -n 'prose-pins\\|Candidate search\\|PROSE-PIN-FINDER'` outside specs/tasks finds nothing, so no doc names the script yet. No doc lists the files of `scripts/` (`docs/OPERATIONS.md` names `scripts/move-check.ts` in its own paragraph), so the audit doc is the one place to state the command. The fixture test holds no whole-tree `readdirSync` call form, so `tests/surface/check-tree.test.ts` acceptance 4 needs no `check:tree` change. `typescript` is a devDependency that `scripts/move-check.ts` and `tests/surface/test-audit.test.ts` already import."
forbid: [network, credentials, a change to src/, a change to a test file other than tests/surface/prose-pins.test.ts, a row in docs/reliability/test-audit.json, a change to src/loop/card-runner.ts, src/loop/card-*.ts, tests/infra/card-family.ts or scripts/move-check.ts]
non_goals:
  - "the rows (issue 516, item 3): five later cards, each a range of test files; the last one closes the issue"
  - "removing or changing any test: each needs an owner-approved row first"
  - "a judgement of each candidate against the class (doc check, text that `src/` reads, mixed-test arms): the row cards make it"
  - "a filter for fixture paths that a test writes into a temporary checkout: no syntax tells such a write from a repository read, so the list keeps them and the row cards give each a reason"
  - "the forms of R11 (e): a path built in steps through variables, a directory listing read file by file, a path passed to a function that defines the test, a path read from a file or the environment, a test call not named `it` or `test`; the script does not see them, and the row cards search for them; a subtest `t.test` counts as part of its outer test"
  - "a tab or line break in a test name: the list prints it as a space"
  - "an `npm` script entry or a place in `check:tree`: the script runs by hand, and the fixture test reads no part of the tree"
  - "a check that refuses new prose pins: the issue does not ask for one"
hygiene: "Issue 516, owner decision of 2026-11-27; the class is merged (T0-PROSE-PIN-CLASS, PR 1021). Prototype on a scratch worktree detached at af047a92; `git diff --numstat` with the fragment: script 311, test 176, md 20, fragment 1, all added: 508 lines; budget 640 adds 26%. Guard sweep: 39 mutants of the script, each killed (`_local/issue-cards-2026-12-11d/516-finder/mutants.txt`). The prototype finder of the 2026-12-11c draft, run on this card's fixture, misses 14 listed tests, gives 3 the wrong kind and lists 4 that the class excludes (`prototype-on-fixture.txt`). Its three faults that Codex named are fixed: helper literals count (R3), `CLAUDE.md` and `REVIEW.md` are other (R6), and fixture rows cover the missed forms (acceptance 1). Codex round 1 on this card: NOT YET, three required changes, all taken: each identifier resolves at its own scope (R2, outer-binding row; the round-1 script failed it), the `join`/`resolve` star rule is R5 with its row, and the missed forms and the row cards' supplemental search are in R11 (e) and (h); array elements and `+` concatenation were added, which finds both doc paths of `tests/surface/verifier.test.ts:482`. Codex round 2: NOT YET, four required changes, all taken: an assignment counts only when it binds to the walked declaration (module and `describe` rows; the round-2 script failed them), a `var` resolves by function and module (two rows), R5 states the path-text rule that `path.join(root, 'docs', 'guide.md')` follows, and the follow-up ranges cover every test file."
---

# T0-PROSE-PIN-FINDER

Issue: 516 (part 2; the rows come in five later cards)

## Deliverable
`node scripts/prose-pins.ts` lists the candidate prose pins of the test audit, with what each test reaches, and `--summary` counts them per test group.

## Context
Part 1 (T0-PROSE-PIN-CLASS) defined the class `prose-pin` in `docs/reliability/test-audit.md`. Issue 516 item 2 asks to list every such test. About 3000 `it`/`test` calls are too many to read by hand, so a script lists the candidates first. The row cards then judge each candidate against the class.

The script walks the syntax tree of each test. It follows names into the helpers under `tests/` and keeps only paths that git tracks. A prose directory alone, such as `specs/tasks` in a temporary checkout, makes no candidate. A test that reaches a prose file and also other paths or code outside `tests/` is `mixed`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/prose-pins.test.ts tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 4 and 5 pass; item 3 holds on review.

## Draft evidence
| Check | Result |
|---|---|
| RED: fixture test on the prototype base af047a92 without the script, `node --test --test-reporter=tap tests/surface/prose-pins.test.ts` | exit 1; tests 2, pass 0, fail 2; acceptance 1 `ERR_MODULE_NOT_FOUND`; acceptance 2 `ERR_ASSERTION`, the CLI exit status is not 0 (`red-finder.txt`) |
| GREEN: the DoD command with the prototype and this card in place | exit 0; check:tree tests 460, pass 460; DoD tests 10, pass 10 (`dod-finder.txt`) |
| Guard sweep, 39 mutants (helper literals ignored, `CLAUDE.md` as prose, no enclosing scopes, a nested declaration shadowing the whole callback, assignments to another binding counted, nested `var` ignored, array runs off, concatenation off, re-exports ignored, prose directory counted, git failure exit 0, and 28 more) | 39 killed (`mutants.txt`) |
| `cards validate --worktree --card T0-PROSE-PIN-FINDER` on the prototype worktree | exit 0; `"ok": true`, no blocking finding; one warn `[CARD-TIER] tier=S` (`validate-finder.txt`) |
| `node scripts/prose-pins.ts --summary` at af047a92, and by absolute path at f57363d7 | both: core pin 10 mixed 9; infra 20, 41; scenarios 59, 70; surface 111, 228; total 200, 348 (`finder-summary.txt`, list `finder-list.tsv`). Once tracked, this card's own test adds 2 surface `mixed` candidates. |
| The same commit against the 2026-12-11c prototype list | 441 tests in both; 107 only here (43 pin, 64 mixed: helper fragments, describe-level helpers, loops); 371 only in the prototype (11 `CLAUDE.md` pins, untracked fixture paths, prose directories alone) |
| Prototype diff | 508 lines (`proto-finder.diff`) |
| Round-1 fixture rows against the script before the round-1 fixes | acceptance 1 fails at `outer binding` |
| Round-2 fixture rows against the script before the round-2 fixes | acceptance 1 fails at `module assignment scope` |

## PR summary
### What
`scripts/prose-pins.ts` lists the candidate prose pins of the test audit. `docs/reliability/test-audit.md` gains the subsection Candidate search with the counts per test group.

### Why / Intent
Part of #516 (part 2; five later cards add the rows). The class needs a list of candidates that a script can reproduce at any commit.

### How / Behaviour
The script builds a TypeScript program of the tracked files under `tests/`. The checker resolves each name to its declaration, also through imports and re-exports. It keeps the paths that git tracks and sorts them into prose and other. `--summary` counts `pin` and `mixed` per directory under `tests/`.

### System impact
No `src/` code changes. No test changes. The audit rows and their table stay as on main.
CLI/API/state compatibility: Not applicable: the script is new and no command, option or stored record changes.
Performance and resource lifetime: The script reads the tracked test files once. At fb7e3336 it ran in about 16 seconds on Windows.
Concurrency and locking: Not applicable: the script takes no lock and writes no file.

### Security
Permissions and trust boundaries: Not applicable: the script reads repository files only.
Untrusted input: Not applicable: the input is the repository's own test files.
Secrets and personal data: Not applicable: the files hold test code and doc text only.
Dependency changes: Not applicable: `typescript` is already a devDependency.

### Tests and review
New tests "T0-PROSE-PIN-FINDER acceptance 1" and "acceptance 2" failed on main and pass with the change. The reviewer checks the doc text and the counts against the diff.
Failure cases: each guard of the repaired script was loosened in turn. Each loosened form fails a test or is shown equivalent (Attempt evidence).
Evidence and verification limits: The DoD passed on Windows. CI runs the full suite and the build.

### Risk
Low. A new script and its test, and one doc subsection.
Failure and detection: A wrong reach rule fails the fixture test, or shows in the counts.
Rollback and state recovery: Revert the commit. No stored state changes.

### Ownership
Card T0-PROSE-PIN-FINDER, issue 516.

### Docs
`docs/reliability/test-audit.md` gains the subsection Candidate search. The fragment `changelog.d/T0-PROSE-PIN-FINDER.md` records the change.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/prose-pins.test.ts`, "T0-PROSE-PIN-FINDER acceptance 1" | pass (DoD run below) |
| 2 | `node --test tests/surface/prose-pins.test.ts`, "T0-PROSE-PIN-FINDER acceptance 2" | pass (DoD run below) |
| 3 | Reviewer against the diff. `grep` finds no write call in `scripts/prose-pins.ts`. `node <worktree>/scripts/prose-pins.ts --summary` with the working directory in the main checkout at `fb7e3336` | core pin 10 mixed 9; infra 20, 41; scenarios 59, 70; surface 111, 228; total 200, 348; equal to the doc table. The list of 548 lines is the same, line for line, as the attempt 1 list at `32abe845` |
| 4 | `node --test tests/surface/changelog-fragments.test.ts` | pass (DoD run below) |
| 5 | `npm run typecheck` and `tests/surface/test-audit.test.ts` in the DoD | pass (DoD run below) |
| RED | Commit `fdb324cd`: the fixture test without the script | exit 1; tests 2, fail 2; acceptance 1 `ERR_MODULE_NOT_FOUND`; acceptance 2 CLI status 1, expected 0 |
| RED 2 | Commit `91feb226`: rows for the attempt 1 guard sweep against the prototype script | exit 1; `spaced name` is not listed, since the path character guard drops `docs/a b.md`; the guard was then removed |
| RED 3 | Commit `223e9a8c`: rows for R3 decision 1, F1 to F14, against the attempt 1 script `aaf64f68` | exit 1; tests 2, fail 2; first failure `default import` |
| Per finding | A scratch harness runs one small checkout per finding through `proseCandidates` and `renderSummary` | attempt 1 script: 21 of 21 cases wrong; repaired script: 21 of 21 right |
| RED 4 | Commit `d8cffff3`: `Base.of(...)` of a named import | exit 1; the code was `of (src/x.ts)`, expected `Base (src/x.ts)` |
| RED 5 | Commit `0b248c52`: rows for the repair guard sweep | exit 1; `parameter default` is not listed by the script before the repair |
| RED 6 | Commit `a1c2569b`: rows for R3 decision 2, F15 to F22 and the re-raised F2, F3, F9, F12, against `f8e0f643` | exit 1; tests 2, fail 2; first failure `type-only re-export` |
| DoD | The `dod_command` on the repaired candidate | see the attempt record |

Repair of R3 decision 1. The script now builds a TypeScript program of the tracked `.ts` files under `tests/`, with no library and a module resolver that admits only those files. The checker resolves each identifier to its symbol. This replaces the hand-written scope walk, so the scope findings F4 to F11 have one cause and one fix. Input forms the repair hunks handle, each with its row in acceptance 1 or 2:

| Form | Row |
|---|---|
| default export, anonymous and named (F1) | `default import`, `named default` |
| `export * as` re-export (F2) | `namespace re-export` |
| namespace passed as a value; re-export only module (F3) | `namespace value` |
| namespace re-export cycle | `namespace cycle` |
| member missing from a module | `missing member` (not listed) |
| member of a named import | `member of a named import` |
| `switch` case scope (F4) | `switch scope` (not listed) |
| class expression name; static block `var` (F5) | `class expression name` (not listed), `static block` |
| `for (var ...)` with a later assignment (F6) | `loop var assignment` |
| redeclared `var`, in `describe` and at module level (F7, F8) | `var redeclared`, `module var redeclared` |
| array destructuring, `??=` and `for (p of ...)` assignments (F9) | `destructuring assignment`, `logical assignment`, `for target` |
| shorthand destructuring assignment | `shorthand assignment` |
| assignment to a function declaration (F10) | `function reassigned` |
| binding property name, label, getter name (F11) | `binding property name`, `label and getter` (not listed) |
| property reached only through a type | `property through a type` (not listed) |
| interface `extends`, class `implements`, interface property name (F12) | `interface heritage`, `implements`, `interface property` (not listed) |
| test inside a test (F13) | `outer test`, `inner test` |
| a test group with no candidate; a directory of helpers only (F14) | acceptance 2: `tests/infra pin 0 mixed 0`, no `tests/helpers` line |
| destructured declaration; parameter default; shorthand property; dynamic import of a file with no import or export | `destructured declaration`, `parameter default`, `shorthand property`, `script file import` |

Guard sweep of the repaired script: each guard loosened in turn, then `node --test tests/surface/prose-pins.test.ts`. The attempt 1 sweep (39 prototype mutants and 19 build mutants) covered the path text and CLI guards, which the repair keeps unchanged.

| Guard | Loosened form | Result |
|---|---|---|
| `valueOf`: climb a binding element | no climb | killed, 1 and 2 |
| `valueOf`: loop variable to its iterated expression | the declaration | killed, 1 and 2 |
| `typeOnly`: interfaces | walked | killed, 1 and 2 |
| `typeOnly`: `implements` clauses | walked | killed, 1 and 2 |
| `typeOnly`: class `extends` walked | skipped | killed, 1 and 2 |
| `typeOnly`: type nodes | walked | killed, 1 and 2 |
| `isReference`: shorthand property | not a reference | killed, 1 and 2 |
| `isReference`: the name of the parent | a reference | killed, 1 and 2 (`property through a type`) |
| `unalias`: a named import keeps its name | the member name | killed, 1 |
| `unalias`: each specifier on the chain | not checked | killed, 1 and 2 |
| `unalias`: hop bound 64 | no bound | equivalent: the checker resolves a circular alias to the unknown symbol, which is no alias, so the loop ends first |
| host: resolve only tracked `tests/` files | resolve any relative file | equivalent: `getSourceFile` gives no file outside that set, so the program has the same files |
| assignments: shorthand target | property symbol | killed, 1 and 2 |
| assignments: destructuring targets | ignored | killed, 1 and 2 |
| assignments: every assignment operator | `=` only | killed, 1 and 2 |
| assignments: `for` with an expression target | ignored | killed, 1 and 2 |
| `reach`: module exports | not walked | killed, 1 and 2 |
| `reach`: declarations | not walked | killed, 1 and 2 |
| `reach`: assignments | dropped | killed, 1 and 2 |
| `reach`: symbols seen once | no check | killed, 1 and 2 (`namespace cycle`) |
| member of a module: that export alone | the whole module | killed, 1 and 2 |
| member of a module: branch | off | killed, 1 and 2 |
| member missing from a module | falls through to the whole module | killed, 1 and 2 |
| `reachFile`: a file that is no module | not walked | killed, 1 and 2 |
| test discovery inside a test | not visited | killed, 1 and 2 |
| summary: groups of tracked test files | not seeded | killed, 2 |
| summary: test files only | every file under `tests/` | killed, 2 |
| CLI: paths passed to the summary | not passed | killed, 2 |

Repair of R3 decision 2. Each finding has a row in acceptance 1 or 2; the attempt 2 script fails each of them (RED 6).

| Finding | Change | Row |
|---|---|---|
| type-only re-export (F12 again) | an alias under `import type` or `export type` ends the chain | `type-only re-export` |
| target under `as`, `<T>`, `satisfies` or `!` (F9 again) | the assignment index unwraps them | `assertion target`, `non-null target` |
| `var` merged across script files (F15, F19) | `moduleDetection: force`, and the host passes the compiler's source file options | `own global` of `tests/surface/g2.test.ts` (not listed) |
| `export * from` a file outside `tests/` (F3 again) | the star exports of a module and of its helpers record code, for a namespace and for a missing member | `external star`, `external star member` |
| leading wildcard segment (F16, F20) | a leading `*` segment before a literal segment is tried as one segment after the root reading | `leading wildcard`; `star patterns` (not listed) |
| parts of a `+` or of a `join` run (F17, F21) | an operand of `+` is not classified alone; a `join` or `resolve` run counts only as a whole | `concatenated suffix`, `join suffix` (not listed) |
| alias chain over 64 hops (F18, F22) | a visited set replaces the bound | `long chain` (66 helper files) |
| namespace member chain and literal element access (F2 again) | `moduleOf` resolves the chain to the selected export | `namespace chain`, `element access`, `external namespace chain` |
| a dynamically imported file | walked whole, its import and export declarations skipped | `script file import` |

A pattern is prose by its text, or when each tracked file it matches is prose. At `fb7e3336` the counts stay 200 pin and 348 mixed; 8 rows lose an other path that only a part of a failed `join` run gave.

Guard sweep of the decision 2 repair: 24 of 25 loosened forms fail a test. One is equivalent: the alias loop without the visited set, since the checker resolves a circular alias to the unknown symbol, which is no alias. Loosened forms: each unwrapped target kind; one global scope; source options not passed; import and export declarations walked; star exports not recorded, not followed into helpers, named ones counted, seen twice; a missing member records no star; member chains off; element access off; a member that leaves the program walked on; the leading segment retry off, for any star, without a literal segment; prose by text only, or when any match is prose; failed `join` parts classified; a failed run of any call consumed; `+` operands classified.
