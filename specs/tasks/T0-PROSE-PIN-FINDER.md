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
  - R0. The finder shall be a candidate list for the row cards of issue 516. It claims completeness and precision only for the forms that R2, R4 and R5 name. A form outside those lists that the finder misses or over-reaches is not a defect of this card; R11 (e) names it as a miss, and each row card searches its range for it.
  - R1. `proseCandidates(paths, read)` in `scripts/prose-pins.ts` shall list each `it` or `test` call with two or more arguments in a tracked `tests/**/*.test.ts` file, also one inside another test, that reaches a prose file or prose pattern, with file, line, name, prose paths, other paths and code reached. The reach of a call is the reach of its arguments after the name.
  - R2. The reach shall follow exactly these forms. The TypeScript checker resolves each identifier on a program of the tracked `.ts` files under `tests/`, with no library and each file its own module. (a) The declarations of the resolved symbol: variable, destructured variable, function, class, parameter (its default value), and every declaration of a redeclared `var`; a `for...of` variable gives its iterated expression. (b) The assignments to that symbol in its declaring file: `=`, `??=`, array destructuring, shorthand object destructuring, a `for...of` target, and a target under `as`, `<T>`, `satisfies` or `!`. (c) Named, default and namespace imports, and named, `export * as` and `export *` re-exports, into tracked `.ts` files under `tests/`, at any chain length. (d) A member access or literal element access, alone or in a chain, on a namespace import reaches the selected export only; a namespace used as a value reaches every export, a value reached through `export type * from` a test helper included. (e) A dynamic `import()` with a literal specifier of a tracked `.ts` file under `tests/` walks that file's statements, skipping its import and export declarations. (f) The walk skips type nodes, interfaces, `implements` clauses, aliases under `import type` or `export type`, `export type * from` a file outside `tests/`, identifier property names, declared names and labels; it walks a class `extends` expression. (g) A callback passed by reference and options before the callback are arguments like any other.
  - R3. The finder shall count a path found in an imported test helper, and print it with that helper's path in parentheses.
  - R4. The finder shall read path text from exactly these forms: a string literal, also as a property key; a template, each substitution as `*`; the outermost `+` concatenation, each operand without path text as `*` (an operand directly under `+` is not read alone); and a run of two or more adjacent arguments of one call or elements of one array that have path text, joined with `/`.
  - R5. In a `join` or `resolve` call, once an argument gives path text, each later argument shall add its path text, or `*` when it gives none, and the parts of that run count only as the whole path. Wildcard rule: the finder normalises the text (`\` to `/`, POSIX normalisation, no trailing `/`), then tries two readings in order. Reading 1 drops every leading `../`, `/` and `*`. Reading 2 applies only when the text, after dropping leading `../` and `/`, starts with a `*/` segment and a later segment has no `*` and a character other than `.`; it keeps that leading `*`. A reading made only of `*`, `.` and `/` names nothing. The first reading that equals a tracked file, matches a tracked file (`*` matches any text without `/`), or names a directory that holds a tracked file is kept; no other `*` is dropped. The kept text is prose when it falls under R6's prose paths, or when it matches at least one tracked file and every match is prose; else it is other. So with `README.md` and `REVIEW.md` tracked, `R*.md` is other; and with no tracked `ME.md` and no tracked top-level file matching `g*.md`, `${x}ME.md` and `${x}/g${x}.md` name nothing.
  - R6. The finder shall treat `README.md`, `CHANGELOG.md` and the paths under `changelog.d/`, `docs/`, `specs/`, `intent/` and `plans/` as prose, and every other kept path, `CLAUDE.md` and `REVIEW.md` included, as other. A prose directory that matches no file is neither.
  - R7. The finder shall mark a candidate `pin` when it reaches no other path and no code, and `mixed` otherwise. Code is a relative import of a `.ts` file outside `tests/`, printed as `<imported name> (<file>)`: a named import (`Base` also for a member of it), a member chain of a namespace import (the first member name), and a dynamic `import()` (`*`); and each `export *` from such a file in a helper module that a namespace value or a missing member reaches, through the star exports of further helpers, printed with `*` or the member name.
  - R8. `node scripts/prose-pins.ts` shall print one tab-separated line per candidate for the git checkout of its working directory, and with `--summary` the pin and mixed counts of each group and the total. The group of a tracked test file is `tests/<first directory>`, or `tests` for a file directly under `tests/`.
  - R9. When it gets an argument other than one `--summary`, or a git command fails, the CLI shall print the reason on standard error and exit 2.
  - R10. The script shall write only to standard output and standard error.
  - R11. `docs/reliability/test-audit.md` shall gain, under Prose pins, the subsection Candidate search, which states (a) the command and `--summary`, (b) what a candidate is and when it is `pin` or `mixed`, and that the list is complete and precise only for the forms the script names, (c) that a prose directory alone makes no candidate, (d) that the list also holds tests that write a prose path into a temporary checkout or name one in a message, (e) the forms the script misses: a path built in steps through variables, a directory listing read file by file, a path passed to a function that defines the test, a path read from a file or the environment, a test call not named `it` or `test`, and any other form the script does not name, (f) that a test name that is not a literal gets a reason and no row, (g) that each row card gives every candidate of its group a row or a reason, (h) that each row card records a search of its group's test files for the forms of (e) and gives each test it finds a row or a reason, since the candidate list alone does not show a group complete, (i) the commit and the counts per group of `--summary` at it, and (j) the wildcard rule of R5 in one sentence.
  - R12. `docs/reliability/test-audit.json` and every line of `docs/reliability/test-audit.md` outside the new subsection shall stay as on main.
  - R13. `changelog.d/T0-PROSE-PIN-FINDER.md` shall hold one line that states the deliverable.
  - R14. The line of a candidate shall be 1 plus the number of U+000A characters before the start of its call. U+2028, U+2029 and a lone U+000D are not line breaks.
acceptance:
  - 1. New test "T0-PROSE-PIN-FINDER acceptance 1" runs `proseCandidates` on an in-memory checkout and asserts kind, prose, other and code for each listed test, that no other test is listed, and the line order. Rows by form. R2 (a): own literal, callback by reference, options first, loop variable, describe helper and hook, later helper, hoisted var, module hoisted var, var redeclared, module var redeclared, destructured declaration, parameter default, static block, outer binding; caught error, for counter and named function, each of which hides the module-level name; not listed: shadowed name, parameter, switch scope, class expression name, nested function var, block let. R2 (b): assigned in a hook, module and block assignment scope, loop var assignment, destructuring, logical and shorthand assignment, for target, function reassigned, assertion target (`as`, `<T>`, `satisfies`), non-null target. R2 (c) and (d): helper literal, helper code path, re-export, namespace member, namespace re-export, namespace value, namespace cycle, default import, named default, long chain (66 helper files), namespace chain, element access; not listed: missing member; untracked helper is listed with its own `README.md` only. R2 (e): script file import, import outside the checkout. R2 (f): type only, heritage, interface heritage, implements, type-only re-export, type-only external star (no code); not listed: interface property, binding property name, label and getter, property through a type. R1: outer test and inner test, a computed name; not listed: a helper's test call (`tests/surface/_define.ts`), a script file's global (`own global`). R4 and R5: template literal, literal key, join parts, resolve parts (`docs/*`), call parts, computed file name (`docs/*`), array parts, concatenation (`docs/*.md`), leading wildcard (`*/guide.md`), spaced name, other directory; mixed pattern (`docs/guide.md` prose and `R*.md` other, F23); placeholders only is listed with its own `README.md` only; not listed: concatenated suffix, join suffix, star patterns (`${x}ME.md`, `${x}/g${x}.md`, `R${x}`), untracked path, prose directory only. R6: instruction file and doc, templates and claude; not listed: instruction files only. R7: src call, member of a named import, dynamic src import, script import, cli run, external star, external star member, external star two members (both members as code), external namespace chain. R14: a string literal holding U+2028 and U+2029 before the row `after separator`, whose line equals the count of U+000A. RED on main: the script does not exist. [R0] [R1] [R2] [R3] [R4] [R5] [R6] [R7] [R14] [dod arm 2]
  - 2. New test "T0-PROSE-PIN-FINDER acceptance 2" runs the CLI in a temporary git checkout: from a subdirectory the list has one line per candidate and leaves out a test of an untracked file; `--summary` prints the counts per group, a group of test files with no candidate as 0 and 0, `tests/deep` for `tests/deep/x/d.test.ts`, no line for a directory of helpers only, and the total; `--bogus`, `--summary` twice and a directory outside any checkout exit 2, the first and the last with the reason on standard error. [R8] [R9] [dod arm 2]
  - 3. Reviewer-verified against the diff: the script opens no file for writing; `docs/reliability/test-audit.md` makes statements (a) to (j) of R11; its counts equal the output of the candidate's `scripts/prose-pins.ts --summary`, run by absolute path with the working directory in a checkout of the named commit, where the card's new files are not tracked; the JSON file and the rest of the doc have no diff. [R10] [R11] [R12]
  - 4. The fragment is one line that states the deliverable, and `tests/surface/changelog-fragments.test.ts` passes. [R13] [dod arm 2]
  - 5. The typecheck and `npm run check:tree` pass; `check:tree` runs `tests/surface/test-audit.test.ts` and `tests/surface/prose.test.ts`. [dod arm 1]
depends_on: []
budget: 720
tdd: true
sweep: "Prototype base af047a92; main then moved to f57363d7, which changes none of this card's files and gives the same counts. `git grep -n 'prose-pins\\|Candidate search\\|PROSE-PIN-FINDER'` outside specs/tasks finds nothing, so no doc names the script yet. No doc lists the files of `scripts/` (`docs/OPERATIONS.md` names `scripts/move-check.ts` in its own paragraph), so the audit doc is the one place to state the command. The fixture test holds no whole-tree `readdirSync` call form, so `tests/surface/check-tree.test.ts` acceptance 4 needs no `check:tree` change. `typescript` is a devDependency that `scripts/move-check.ts` and `tests/surface/test-audit.test.ts` already import. Amendment of 2026-12-11: `git grep -lP '[\\x{2028}\\x{2029}]' -- 'tests/*.test.ts'` at fb7e3336 finds 4 files (`tests/infra/github-ship.test.ts`, `tests/infra/web-devtools-checks.test.ts`, `tests/scenarios/dod-receipt-required.test.ts`, `tests/surface/text-inventory.test.ts`); R14 corrects the lines of their later candidates and no count."
forbid: [network, credentials, a change to src/, a change to a test file other than tests/surface/prose-pins.test.ts, a row in docs/reliability/test-audit.json, a change to src/loop/card-runner.ts, src/loop/card-*.ts, tests/infra/card-family.ts or scripts/move-check.ts]
non_goals:
  - "the rows (issue 516, item 3): five later cards, each a range of test files; the last one closes the issue"
  - "removing or changing any test: each needs an owner-approved row first"
  - "a judgement of each candidate against the class (doc check, text that `src/` reads, mixed-test arms): the row cards make it"
  - "a filter for fixture paths that a test writes into a temporary checkout: no syntax tells such a write from a repository read, so the list keeps them and the row cards give each a reason"
  - "the forms of R11 (e): a path built in steps through variables, a directory listing read file by file, a path passed to a function that defines the test, a path read from a file or the environment, a test call not named `it` or `test`; the script does not see them, and the row cards search for them; a subtest `t.test` counts as part of its outer test"
  - "forms that R2, R4 and R5 do not name (R0), among them those R3 decision 3 raised outside the named forms: the re-exports of a dynamically imported file; a named import that resolves only through an `export *` of a file outside `tests/`; a parenthesised, asserted or non-null namespace receiver, which reaches the whole module (over-reach); a parenthesised `+` operand, which is read alone (over-reach); a wildcard pattern that the R5 rule reads as naming nothing, such as `${x}ME.md`"
  - "a tab or line break in a test name: the list prints it as a space"
  - "an `npm` script entry or a place in `check:tree`: the script runs by hand, and the fixture test reads no part of the tree"
  - "a check that refuses new prose pins: the issue does not ask for one"
hygiene: "Issue 516, owner decision of 2026-11-27; the class is merged (T0-PROSE-PIN-CLASS, PR 1021). Prototype on a scratch worktree detached at af047a92; `git diff --numstat` with the fragment: script 311, test 176, md 20, fragment 1, all added: 508 lines; budget 640 adds 26%. Guard sweep: 39 mutants of the script, each killed (`_local/issue-cards-2026-12-11d/516-finder/mutants.txt`). The prototype finder of the 2026-12-11c draft, run on this card's fixture, misses 14 listed tests, gives 3 the wrong kind and lists 4 that the class excludes (`prototype-on-fixture.txt`). Its three faults that Codex named are fixed: helper literals count (R3), `CLAUDE.md` and `REVIEW.md` are other (R6), and fixture rows cover the missed forms (acceptance 1). Codex round 1 on this card: NOT YET, three required changes, all taken: each identifier resolves at its own scope (R2, outer-binding row; the round-1 script failed it), the `join`/`resolve` star rule is R5 with its row, and the missed forms and the row cards' supplemental search are in R11 (e) and (h); array elements and `+` concatenation were added, which finds both doc paths of `tests/surface/verifier.test.ts:482`. Codex round 2: NOT YET, four required changes, all taken: an assignment counts only when it binds to the walked declaration (module and `describe` rows; the round-2 script failed them), a `var` resolves by function and module (two rows), R5 states the path-text rule that `path.join(root, 'docs', 'guide.md')` follows, and the follow-up ranges cover every test file. Amendment, owner decision in session 2026-12-11: R3 decisions 1 to 3 blocked 14, 8 and 10 findings, each a reach or path form the contract did not bound. R0 makes the finder a candidate list; R2, R4 and R5 name its forms, each with a fixture row; R5 fixes the wildcard rule that candidate 7081ffb4 follows; R14 adds the line rule. The repair on 7081ffb4 (634 lines): R14 with its row, the external-star member key (decision 3 finding 6), `export type * from` an external file skipped (finding 7), R11 (b), (e) and (j) in the doc, and the rows `after separator`, `mixed pattern`, `literal key`, `resolve parts`, `type-only external star`, `external star two members` and the `tests/deep` group; estimate 35 lines, so budget 720 keeps about 50 lines for one more repair. Codex round 1 on the amendment: NOT YET, four changes, all taken: unrowed sub-forms removed from R2 and R7 and rows added for `resolve` and F23, the R5 examples name their tracked files, R2 (d) and (f) state the helper type-star reach and the literal property key, and R8 defines the group. Codex round 2: three changes confirmed, no new contradiction; its remaining point is a repair step: the repair records its measured budget-counted diff, within 720, in Attempt evidence before the last R3 decision."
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
The script parses each tracked test file with the TypeScript compiler API. It follows names into declarations and into the helpers under `tests/`. It keeps the paths that git tracks and sorts them into prose and other. `--summary` counts `pin` and `mixed` per directory under `tests/`.

### System impact
No `src/` code changes. No test changes. The audit rows and their table stay as on main.
CLI/API/state compatibility: Not applicable: the script is new and no command, option or stored record changes.
Performance and resource lifetime: The script reads the tracked test files once; at af047a92 it runs in about 8 seconds.
Concurrency and locking: Not applicable: the script takes no lock and writes no file.

### Security
Permissions and trust boundaries: Not applicable: the script reads repository files only.
Untrusted input: Not applicable: the input is the repository's own test files.
Secrets and personal data: Not applicable: the files hold test code and doc text only.
Dependency changes: Not applicable: `typescript` is already a devDependency.

### Tests and review
New tests "T0-PROSE-PIN-FINDER acceptance 1" and "acceptance 2" failed on main and pass with the change. The reviewer checks the doc text and the counts against the diff.
Failure cases: 39 mutants of the script each fail a test (Attempt evidence, Guard sweep).
Evidence and verification limits: The DoD passed on Windows. CI runs the full suite and the build.

### Risk
Low. A new script and its test, and one doc subsection.
Failure and detection: A wrong reach rule fails the fixture test, or shows in the counts.
Rollback and state recovery: Revert the commit. No stored state changes.

### Ownership
Card T0-PROSE-PIN-FINDER, issue 516.

### Docs
`docs/reliability/test-audit.md` gains the subsection Candidate search. The fragment `changelog.d/T0-PROSE-PIN-FINDER.md` records the change.
