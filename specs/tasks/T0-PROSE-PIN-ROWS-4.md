---
id: T0-PROSE-PIN-ROWS-4
title: "The test audit gives each candidate prose pin of range 4, from the test file after `tests/surface/lessons.test.ts` to `tests/surface/readme.test.ts`, a `prose-pin` row or a one-line reason, by fixed row rules (issue 516, rows 4 of 5)"
status: merged
branch: T0-PROSE-PIN-ROWS-4
worktree: D:\wt\AIDLC\T0-PROSE-PIN-ROWS-4
allow_paths:
  - docs/reliability/test-audit.json
  - docs/reliability/test-audit.md
  - changelog.d/T0-PROSE-PIN-ROWS-4.md
  - specs/tasks/T0-PROSE-PIN-ROWS-4.md
dod_command: npm run typecheck && node --test tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For each line that `node scripts/prose-pins.ts` prints at the card's base commit for a file of range 4, the card shall add one row to `docs/reliability/test-audit.json` or name the candidate in one reason line, not both.
  - R2. Each new row shall have the file and the literal name of its test, the class `prose-pin` and `coveredBy` `none`.
  - R3. Each new row's `evidence` shall have the form of field rule E, with the arm lines of the arm rules.
  - R4. A new row shall propose `remove` when its evidence names no other arm and, for a finder candidate, the finder kind is `pin`; it shall propose `update` otherwise.
  - R5. A test shall get a reason line, not a row, when a reason rule applies, and its code shall be the first that applies in the order of the reason rules.
  - R6. Under Candidates with no row, after the block of range 3, `docs/reliability/test-audit.md` shall gain a block for range 4 that names the range by its boundaries, the card, the finder commit, the counts of candidates, kinds, rows and reasons, and the count of tests the supplemental search adds, then one reason line per file, code and source.
  - R7. The card shall run supplemental search steps S1 to S5 over range 4, and give a row or a reason to each test they find that the finder does not list and that reads a prose file of the repository.
  - R8. Rows by class shall give the count of each class in the JSON file, and the table between the two markers shall stay the rendering of the JSON file.
  - R9. The rows and `commit` of main shall stay unchanged; the new rows shall follow them, first the finder candidates in the finder's order, then the tests the supplemental search adds, by file and call line.
  - R10. `changelog.d/T0-PROSE-PIN-ROWS-4.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/test-audit.test.ts` passes unchanged: each new row names an existing test by its literal name, the schema and the remove rule accept each row, and the table is the rendering of the JSON file. [R2] [R8] [dod arm 2]
  - 2. Reviewer check C1, mechanical: each finder line of range 4 at the base commit matches one new row or one reason line, none matches both, the tests the supplemental search adds match the rest, and the block counts equal the matches. [R1] [R6] [R9]
  - 3. Reviewer check C2 for each new row: the fields follow the field rules, and the arm lines follow the arm rules. [R2] [R3] [R4]
  - 4. Reviewer check C3 for each reason line: each test it names meets the rule of its code and no earlier rule. [R5]
  - 5. Reviewer-verified against the diff: the block of range 4 follows the block of range 3 and makes the statements of R6, and Rows by class, the rows of main and `commit` are as R8 and R9 state. [R6] [R8] [R9]
  - 6. Attempt evidence records, for each of S1 to S5, the command, its hit count and each test it adds with its row or reason. [R7]
  - 7. The fragment is one line that states the deliverable, and `tests/surface/changelog-fragments.test.ts` passes. [R10] [dod arm 2]
  - 8. The typecheck and `npm run check:tree` pass; `check:tree` runs `tests/surface/test-audit.test.ts`. [dod arm 1]
depends_on: [T0-PROSE-PIN-FINDER, T0-PROSE-PIN-ROWS-3]
budget: 590
tdd: false
sweep: "Main 43223b35. `git grep -n test-audit` outside specs and changelogs: `tests/surface/test-audit.test.ts` reads the JSON file and the table; `eval/text-ablation/files.csv:51` records the md size, and `tests/surface/text-inventory.test.ts` checks the form of its rows, not the sizes; `scripts/prose-pins.ts` names the doc in a comment. No other file names a row of `docs/reliability/test-audit.json`."
forbid: [network, credentials, a change to src/, a change to any file under tests/, a change to scripts/prose-pins.ts, a change to src/loop/card-runner.ts, src/loop/card-*.ts, tests/infra/card-family.ts or scripts/move-check.ts]
non_goals:
  - "removing or changing any test: each row is a proposal that waits for the owner's approval (owner decision of 2026-11-19)"
  - "a judgment whether a pinned text still matters, or an action other than the one field rule A gives: the owner judges each row when approving it"
  - "evidence beyond the form of field rule E, such as a quote of each pinned sentence, the function each other arm calls, or the lines of an assertion inside a helper"
  - "a reason detail beyond one clause, or one line per test in place of one line per file, code and source"
  - "a row for a test the audit test cannot name, or a reason line for a hit of S1 to S5 that reads no prose file of the repository: the Attempt evidence counts those hits"
  - "a search beyond S1 to S5, or a test that the finder and S1 to S5 all miss: a follow-up issue"
  - "a test outside range 4, or a test added to range 4 after the card's base commit: a follow-up issue"
  - "a change to the rows or reason lines of another range, or a new search of a range whose card has merged"
  - "a change to the finder, to its output, or to the line it prints for a file that holds U+2028 or U+2029: a follow-up"
  - "a change to the rules of Prose pins, Candidate search or Candidates with no row, or a reason code beyond the four there"
  - "a test that checks that the rows cover the finder list: no test changes"
  - "the top-level `commit` of `docs/reliability/test-audit.json`: it records the search of T1-TEST-AUDIT-LIST (T0-PROSE-PIN-CLASS non_goals)"
hygiene: "Issue 516, owner decision of 2026-11-27; the class is T0-PROSE-PIN-CLASS (PR 1021), the finder T0-PROSE-PIN-FINDER, and the reason codes come from T0-PROSE-PIN-ROWS-1. Owner approval of the five row-card budgets: \"1 appeove\", in session on 2026-12-11. Budget 590: the T0-PROSE-PIN-ROWS-1 figure of 12.3 lines per row (budget 580 for 47 prototype rows, its 459-line diff plus 26%) times the 48 rows expected here (85% of 41 `pin` and 20% of 65 `mixed` candidates at 43223b35); at or below the 640 lines the owner approved. Registration gate: prototype this range as T0-PROSE-PIN-ROWS-1 did, read each row against its test (docs/LESSONS.md, T1-BUG-PROPERTY-INDEX), and replace the expected counts in Draft evidence with the measured rows, reasons, supplemental results and diff. A measured diff plus 20% above 640 lines, or more than 60 rows, goes to the owner (a budget, or a split by file range). Codex gpt-6-astra round 1 on the five drafts: NOT YET; its required changes A to E are taken in the rules this card shares with T0-PROSE-PIN-ROWS-1. Round 2: NOT YET only for one reason line per file, code and source; taken. Round 3: AGREE on all five and on convergence."
---

# T0-PROSE-PIN-ROWS-4

Issue: 516 (rows 4 of 5)

## Deliverable
Each candidate prose pin of range 4 has a `prose-pin` row in `docs/reliability/test-audit.json` or a one-line reason in `docs/reliability/test-audit.md`.

## Context
T0-PROSE-PIN-CLASS defined the class `prose-pin` and the mixed-test rule. T0-PROSE-PIN-FINDER added `scripts/prose-pins.ts`, which lists the candidates, and the subsection Candidate search. T0-PROSE-PIN-ROWS-1 added the subsection Candidates with no row, with the four reason codes. Five row cards cover the tracked `tests/**/*.test.ts` files in the order the script sorts them (code-unit order). Range 4 is every such file after `tests/surface/lessons.test.ts`, up to and including `tests/surface/readme.test.ts`. A file added later falls in the range its path sorts into. All five cards edit the same two files, so each depends on the one before.

An inventory card of many rows draws single-row R3 findings at each decision (docs/LESSONS.md, T1-BUG-PROPERTY-INDEX). So this card fixes a rule for each field of a row, for each reason and for the search. A finding that shows a row or a reason line breaking one of these rules is fixed in that row or line. A finding that asks for another rule, wording, search or judgment is out of scope under non_goals.

The rows are proposals. No test changes until the owner approves a row (`docs/reliability/test-audit.md`, opening paragraph and Prose pins).

## Row rules
Field rules for each new row:
- File: the test's file.
- Test: the test's literal name, as the finder prints it, or as the source holds it for a test only the supplemental search finds.
- Class: `prose-pin`.
- Covered by: `none`.
- E (evidence): `<source> Prose arms: line(s) <lines> (<prose texts>). Other arms: none.`, or the same ending `Other arms: <group>, kept.`. `<source>` is `Finder: <kind>.` with the finder kind, or `Supplemental search.` for a test the finder does not list. `<group>` is one or more `line(s) <lines> (<what they read or call>)` joined by `and`. `<lines>` lists file lines as `git grep -n` counts them, in ranges separated by `, ` with `and` before the last; a range may hold lines that only declare or read what its assertions check. `<prose texts>` names each prose file the prose arms read, as `CHANGELOG.md Unreleased` where they read only that section.
- A (action): `remove` when E names no other arm and, for a finder candidate, the kind is `pin`; `update` otherwise.

Arm rules, for each assertion of the test. An assertion is one `assert` call, or one such call in a loop. An assertion of a subtest `t.test` counts for its test. An assertion inside a helper under `tests/` counts at the line of the test that calls the helper; when one call reaches assertions of both arms, that call is one assertion that checks both.
1. An assertion whose subject is read from a prose file of the repository is a prose arm when it checks that a fixed text is present, absent, or at a stated place. A section, such as `## Unreleased`, is a stated place. The expected text may be a value the test holds.
2. An assertion is an other arm when it reads a file that is not a prose file, calls `src/` code, runs the CLI, or is a check that Prose pins excludes. An assertion whose only subject is the `## Unreleased` heading line is the second exclusion. Rule 2 overrides rule 1.
3. An assertion that reads no file, and whose subject is a value the test holds, such as the length of a sentence list or a removal case of a prose check, is part of the prose arm when only prose arms use that value. Otherwise it is an other arm.
4. The ranges of E cover every assertion of the test, each in a range of its own arm. A line that only declares a value or reads a file is not an arm.

Reason rules, in order; the first that applies gives the code:
1. `unnamed`: the audit test cannot name the test. The finder prints `(computed)` for its name, or its call is not a bare `it` or `test` call with a literal name, such as `test.skip(...)`, an alias or a factory.
2. `data`: neither the test nor code it calls reads a prose file of the repository. The prose path is a value, a message, or a file of a temporary checkout.
3. `shared`: one assertion combines a prose arm with an other arm, as one assertion in a loop over a prose file and a file that is not a prose file does. An expected value the test holds, or several prose files in one assertion, does not make an assertion shared.
4. `excluded`: no assertion is a prose arm, because each assertion that reads a prose file is a doc check, checks a text that `src/` code reads exactly, or reads the file through `src/` code or the CLI.

A reason line names one file, one code and one source: `` - `<file>:<line>`, `:<line>`: `<code>`; <one clause why>. `` Each `<line>` is the line of a test's call, as `git grep -n` counts it. Finder candidates and tests that only the supplemental search finds take separate lines; only a line of the second kind puts ` (supplemental)` after the code.

## Supplemental search
Run each step over the test files of range 4. An import line is not a hit. A hit finds a test when it shows the test, or code it calls, reading a prose file of the repository; the Attempt evidence counts the other hits. Completing S1 to S5 meets R7.
```bash
# S1 directory listings: a hit that lists a prose directory of the repository finds the tests that use it
git grep -n -E 'readdirSync|opendirSync|globSync|\.readdir\(' -- <files>
# S2 prose names: a hit outside a finder candidate's call finds the tests that read through it
git grep -n -E 'README\.md|CHANGELOG|changelog\.d|OPERATIONS|ARCHITECTURE|LESSONS|DELIVERY-OPS|THIRD-PARTY|(^|[^A-Za-z])(docs|specs|intent|plans)([^A-Za-z]|$)' -- <files>
# S3 paths from the environment or a file
git grep -n -E 'process\.env|readFileSync\((path\.)?(join|resolve)\([A-Za-z_]+\)' -- <files>
# S4 registrations not named it or test: each hit is a test the audit test cannot name, or an alias whose calls are tests
git grep -n -E '(^|[^A-Za-z_.])(it|test)\.(skip|only|todo|each)\(|[=:,(]\s*(it|test)\s*[,;)]' -- <files>
# S5 tests whose name comes from a loop or a parameter: in a file where S2 has a hit outside the finder candidates' calls, read where the values come from
git grep -n -E "(^|[^A-Za-z_.])(it|test)\(\s*[^'\"[:space:]]" -- <files>
```

## Reviewer check
- C1. Run `node scripts/prose-pins.ts` at the base commit and keep the lines whose file is in range 4. Each kept line matches one new row by file and name, or one reason line of the range-4 block by file and call line. The finder line can exceed the call line by the count of U+2028 and U+2029 characters above the call. No candidate matches both. The rows with `Supplemental search.` and the reason lines marked `(supplemental)` match the tests that the Attempt evidence lists for S1 to S5. The block counts equal the matches.
- C2. For each new row: the fields follow the field rules, and the kind in E equals the finder kind of a finder candidate. Each named range holds assertions of its arm only, besides lines that declare or read what they check, and every assertion of the test falls in one range.
- C3. For each reason line: each test it names meets the rule of its code and no earlier rule.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 7 and 8 pass; items 2 to 6 hold on review.

## Draft evidence
| Check | Result |
|---|---|
| Finder prototype at 43223b35 | range 4: 45 files, 106 candidates, 41 `pin`, 65 `mixed` |
| Expected rows and reasons (issue 516 follow-ups) | 48 rows, 58 reasons; estimates until the range prototype |
| Budget | 590 = 12.3 x 48, rounded to 10; approved 640 |
| Range prototype, S1 to S5 and measured diff | registration gate (hygiene) |

## Attempt evidence
Base `a84c5a08` (origin/main at PREPARE). Between the draft prototype base `43223b35` and `a84c5a08`, the only change to a range-4 test file is the new `tests/surface/prose-pins.test.ts` (T0-PROSE-PIN-FINDER). It adds the file and its 2 `mixed` candidates, so range 4 has 46 files and 108 candidates where the draft counted 45 and 106.

| Check | Result |
|---|---|
| Finder at `a84c5a08`, `node scripts/prose-pins.ts` | exit 0; 550 lines; range 4 (46 files, `tests/surface/loop-evidence-docs.test.ts` to `tests/surface/readme.test.ts`): 108 candidates, 41 `pin`, 67 `mixed`. No range-4 file holds U+2028 or U+2029 (`git grep -n -P '[\x{2028}\x{2029}]'` finds none), so each finder line is the `git grep -n` call line. |
| C1, candidate to row or reason (script over the finder list and the written JSON and md files) | 108 candidates: 48 rows, 60 reason entries in 16 lines; 0 match both, 0 match neither, 0 rows left unmatched; rows in finder order; block counts equal the matches. No supplemental test. Table below. |
| C2, arm ranges (TypeScript AST over each row's test) | every `assert` call and every call to a same-file helper holding an `assert` (`docLines` of `tests/surface/outcome-baseline.test.ts`) lies inside one named range; no line is in both arms; no range lies outside its test; each range holds an assertion. E form, the finder kind in E and A checked on all 48 rows: 0 errors. |
| R3 decision 1 repair (block, 3 findings of one class: an existence assertion counted as a prose arm) | The existence assertions of `docs/reliability/baseline.md` (in `docLines`, called at `tests/surface/outcome-baseline.test.ts:126` and `:133`) and of `docs/reliability/panel.md` (`tests/surface/outcome-panel.test.ts:401`) move to Other arms in the rows of `:125`, `:132` and `outcome-panel.test.ts:400`. No other range-4 row holds an `existsSync` assertion in a prose range (`grep -n existsSync` over the 16 row files). C1 and C2 rerun: 0 errors, the C1 table unchanged. |
| R3 decision 2 repair (block, 4 findings of one class: a `shared` reason with no prose arm) | `tests/surface/mirror.test.ts:153`, `tests/surface/module-map.test.ts:55` and `tests/surface/readme.test.ts:152` change from `shared` to `excluded`: each assertion is a consistency or coverage check with no fixed text. `tests/surface/readme.test.ts:275` gets a row: line 280 is its prose arm, and the command count and the CLI help checks are other arms. The other 3 `shared` lines name the fixed text that their assertion combines with another check. C1 and C2 rerun: 0 errors. |
| Changelog source of each row | 20 rows name `CHANGELOG.md`. 18 read `changelogSince010` of `tests/infra/changelog.ts` (from `## Unreleased` down to the 0.1.0 heading); `tests/surface/loop-evidence-docs.test.ts:43` also counts its entry in the whole file. `tests/surface/outcome-baseline.test.ts:156` reads the whole file and slices from `## Unreleased` to the next heading itself, and `tests/surface/prose.test.ts:436` reads the whole file. Each of those two also checks the whole file, so no row slices the Unreleased section alone, and no row names `CHANGELOG.md Unreleased`. |
| Rows | 48: 37 `remove` (all `pin`, `Other arms: none`), 11 `update`. 7 are `mixed` with other arms, and `tests/surface/module-map.test.ts:61` is `mixed` with `Other arms: none`. `tests/surface/outcome-baseline.test.ts:125` and `:156` and `tests/surface/prose.test.ts:347` are `pin` with other arms: a doc check, the `## Unreleased` heading count, and two size checks. |
| Reasons | 60 finder candidates in 16 lines: 43 `data`, 9 `unnamed`, 3 `shared`, 5 `excluded`. 0 supplemental tests. |
| S1 `git grep -n -E 'readdirSync\|opendirSync\|globSync\|\.readdir\(' -- <46 files>` | 40 hits, 14 import lines, 26 others. One lists prose directories: `tests/surface/prose.test.ts:29` (`markdownFiles`), which builds `SCOPE`, read only by candidate `:59`. The others list a temporary, state, fixture, `src/`, `templates/claude`, `.claude` or `evals/` directory. Adds 0 tests. |
| S2 `git grep -n -E 'README\.md\|CHANGELOG\|changelog\.d\|OPERATIONS\|ARCHITECTURE\|LESSONS\|DELIVERY-OPS\|THIRD-PARTY\|(^\|[^A-Za-z])(docs\|specs\|intent\|plans)([^A-Za-z]\|$)' -- <46 files>` | 454 hits: 2 import lines, 156 inside a candidate's call, 43 inside 27 other tests, 253 outside every test call. The hits inside other tests are path values passed to `src/` or `bench/` code (`pathAllowed`, `selectReviewEffort`, `changedSourceLines`, `promptFor`, `runLabels`), fixture files of temporary directories (`mirror.test.ts:125`, `:130`), scripted git output, card ids and a test name (`readme.test.ts:291`, which reads only the CLI help). The hits outside every test call are comments, the fixture source text of `tests/surface/prose-pins.test.ts` (lines 15-182), and helpers and constants that only listed candidates read (`doc` of `module-map.test.ts`, `operations` and `readmeLines` of `notebook-edit-guards.test.ts`, `DOC` and `docLines` of `outcome-baseline.test.ts`, `DOC` of `outcome-arms.test.ts` and `outcome-panel.test.ts`, `docProblems` of `outcome-panel.test.ts`, `SCOPE` and `sessions` of `prose.test.ts`, `initSection` and `setupSection` of `readme.test.ts`, `MIRROR_EXCEPTIONS` of `mirror.test.ts`). Issue 1031 form, a bracketed string key: `git grep -n -E "[A-Za-z_]\[['\"\`](readFileSync\|readFile\|readdirSync\|openSync\|createReadStream)['\"\`]\]"` has 0 hits. Adds 0 tests. |
| S3 `git grep -n -E 'process\.env\|readFileSync\((path\.)?(join\|resolve)\([A-Za-z_]+\)' -- <46 files>` | 49 hits, all `process.env`. Each passes, filters, saves or restores the environment, or reads `DUCKDB_BIN`; none reads a prose file. Adds 0 tests. |
| S4 `git grep -n -E '(^\|[^A-Za-z_.])(it\|test)\.(skip\|only\|todo\|each)\(\|[=:,(]\s*(it\|test)\s*[,;)]' -- <46 files>` | 1 hit: `tests/surface/prose-pins.test.ts:21`, an `import` line inside the fixture text `TESTS`. Adds 0 tests. |
| S5 `git grep -n -E "(^\|[^A-Za-z_.])(it\|test)\(\s*[^'\"[:space:]]" -- <46 files>` | 17 hits; 9 are finder candidates (`tests/surface/orch-cli.test.ts:88`, `:133`, `:162`, `:220`, `:331`, `:351`, `:381`, `:404` and `tests/surface/readme.test.ts:105`, all `unnamed`). Of the other 8, `prose-pins.test.ts:62` lies in the fixture text and `prose.test.ts:100` is a type member, not a call. In the files where S2 has a hit outside the candidates' calls (`ops-intent.test.ts`, `pre-review.test.ts`, `prose-pins.test.ts`, `prose.test.ts`), the loop values are timeout values and rename paths. The tests of `outcome-cohort.test.ts:91`, `outcome-history.test.ts:368`, `ps-guard-read.test.ts:87` and `ps-guard-wire.test.ts:98` read no prose file. Adds 0 tests. |
| DoD `npm run typecheck && node --test tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts` | exit 0; typecheck clean; `check:tree` in the typecheck: tests 466, pass 466; DoD tests 8, pass 8. `tests/surface/prose-pins.test.ts`, which names the md file in a comment: tests 2, pass 2. |
| `git diff --numstat` outside the card file | JSON 384 added; md 70 added, 1 deleted; fragment 1 added: 456 of 590 |

Acceptance items:

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/test-audit.test.ts` (in the DoD) | pass |
| 2 | C1 script over the finder list and the written files (table below) | 108 matched: 48 rows, 60 reasons; 0 both, 0 neither; S1 to S5 add 0 tests; block counts equal |
| 3 | C2 script (arm ranges), the E pattern and the changelog source check over all 48 rows | 0 errors; A is `remove` only for `pin` with `Other arms: none` |
| 4 | Each reason line read against its tests; the first rule that applies gives the code (the computed names of `orch-cli.test.ts` and `readme.test.ts:105` are `unnamed` first) | 16 lines checked |
| 5 | Diff of `docs/reliability/test-audit.md` and the JSON file | range-4 block right after the range-3 block; Rows by class `prose-pin` 191; the 4 main rows, the 144 rows of ranges 1 to 3 and `commit` unchanged and first |
| 6 | S1 to S5 rows above | commands, hit counts, 0 tests added |
| 7 | `node --test tests/surface/changelog-fragments.test.ts` (in the DoD) | pass |
| 8 | `npm run typecheck`, which runs `npm run check:tree` | exit 0; check:tree 466 of 466 |

C1 table (finder order; `#` is the line of the range-4 finder list):

| # | kind | finder line | match |
|---|---|---|---|
| 1 | pin | `tests/surface/loop-evidence-docs.test.ts:43` | row, remove |
| 2 | pin | `tests/surface/loop-evidence-docs.test.ts:57` | row, remove |
| 3 | pin | `tests/surface/loop-evidence-docs.test.ts:64` | row, remove |
| 4 | mixed | `tests/surface/mirror.test.ts:153` | reason `excluded` |
| 5 | mixed | `tests/surface/mirror.test.ts:158` | reason `data` |
| 6 | mixed | `tests/surface/module-map.test.ts:55` | reason `excluded` |
| 7 | mixed | `tests/surface/module-map.test.ts:61` | row, update |
| 8 | pin | `tests/surface/mutant-gen.test.ts:1017` | row, remove |
| 9 | pin | `tests/surface/mutants.test.ts:1038` | row, remove |
| 10 | pin | `tests/surface/notebook-edit-guards.test.ts:398` | row, remove |
| 11 | pin | `tests/surface/notebook-edit-guards.test.ts:402` | row, remove |
| 12 | pin | `tests/surface/notebook-edit-guards.test.ts:406` | row, remove |
| 13 | pin | `tests/surface/notebook-edit-guards.test.ts:410` | row, remove |
| 14 | pin | `tests/surface/notebook-edit-guards.test.ts:414` | row, remove |
| 15 | pin | `tests/surface/notebook-edit-guards.test.ts:418` | row, remove |
| 16 | pin | `tests/surface/notebook-edit-guards.test.ts:428` | row, remove |
| 17 | pin | `tests/surface/notebook-edit-guards.test.ts:432` | row, remove |
| 18 | pin | `tests/surface/notebook-edit-guards.test.ts:436` | row, remove |
| 19 | pin | `tests/surface/notebook-edit-guards.test.ts:440` | row, remove |
| 20 | mixed | `tests/surface/orch-cli.test.ts:70` | reason `data` |
| 21 | mixed | `tests/surface/orch-cli.test.ts:88` | reason `unnamed` |
| 22 | mixed | `tests/surface/orch-cli.test.ts:125` | reason `data` |
| 23 | mixed | `tests/surface/orch-cli.test.ts:133` | reason `unnamed` |
| 24 | mixed | `tests/surface/orch-cli.test.ts:135` | reason `data` |
| 25 | mixed | `tests/surface/orch-cli.test.ts:140` | reason `data` |
| 26 | mixed | `tests/surface/orch-cli.test.ts:141` | reason `data` |
| 27 | mixed | `tests/surface/orch-cli.test.ts:152` | reason `data` |
| 28 | mixed | `tests/surface/orch-cli.test.ts:162` | reason `unnamed` |
| 29 | mixed | `tests/surface/orch-cli.test.ts:168` | reason `data` |
| 30 | mixed | `tests/surface/orch-cli.test.ts:178` | reason `data` |
| 31 | mixed | `tests/surface/orch-cli.test.ts:185` | reason `data` |
| 32 | mixed | `tests/surface/orch-cli.test.ts:186` | reason `data` |
| 33 | mixed | `tests/surface/orch-cli.test.ts:198` | reason `data` |
| 34 | mixed | `tests/surface/orch-cli.test.ts:208` | reason `data` |
| 35 | mixed | `tests/surface/orch-cli.test.ts:220` | reason `unnamed` |
| 36 | mixed | `tests/surface/orch-cli.test.ts:221` | reason `data` |
| 37 | mixed | `tests/surface/orch-cli.test.ts:229` | reason `data` |
| 38 | mixed | `tests/surface/orch-cli.test.ts:267` | reason `data` |
| 39 | mixed | `tests/surface/orch-cli.test.ts:289` | reason `data` |
| 40 | mixed | `tests/surface/orch-cli.test.ts:293` | reason `data` |
| 41 | mixed | `tests/surface/orch-cli.test.ts:297` | reason `data` |
| 42 | mixed | `tests/surface/orch-cli.test.ts:301` | reason `data` |
| 43 | mixed | `tests/surface/orch-cli.test.ts:313` | reason `data` |
| 44 | mixed | `tests/surface/orch-cli.test.ts:331` | reason `unnamed` |
| 45 | mixed | `tests/surface/orch-cli.test.ts:340` | reason `data` |
| 46 | mixed | `tests/surface/orch-cli.test.ts:351` | reason `unnamed` |
| 47 | mixed | `tests/surface/orch-cli.test.ts:362` | reason `data` |
| 48 | mixed | `tests/surface/orch-cli.test.ts:381` | reason `unnamed` |
| 49 | mixed | `tests/surface/orch-cli.test.ts:388` | reason `data` |
| 50 | mixed | `tests/surface/orch-cli.test.ts:393` | reason `data` |
| 51 | mixed | `tests/surface/orch-cli.test.ts:404` | reason `unnamed` |
| 52 | mixed | `tests/surface/orch-cli.test.ts:425` | reason `data` |
| 53 | mixed | `tests/surface/orch-cli.test.ts:429` | reason `data` |
| 54 | mixed | `tests/surface/orch-cli.test.ts:434` | reason `data` |
| 55 | mixed | `tests/surface/outcome-arms.test.ts:96` | reason `data` |
| 56 | mixed | `tests/surface/outcome-arms.test.ts:107` | reason `data` |
| 57 | mixed | `tests/surface/outcome-arms.test.ts:185` | reason `data` |
| 58 | mixed | `tests/surface/outcome-arms.test.ts:232` | reason `data` |
| 59 | mixed | `tests/surface/outcome-arms.test.ts:316` | reason `data` |
| 60 | mixed | `tests/surface/outcome-arms.test.ts:360` | row, update |
| 61 | pin | `tests/surface/outcome-baseline.test.ts:125` | row, update |
| 62 | mixed | `tests/surface/outcome-baseline.test.ts:132` | row, update |
| 63 | mixed | `tests/surface/outcome-baseline.test.ts:139` | reason `shared` |
| 64 | pin | `tests/surface/outcome-baseline.test.ts:156` | row, update |
| 65 | mixed | `tests/surface/outcome-clean.test.ts:23` | reason `data` |
| 66 | mixed | `tests/surface/outcome-clean.test.ts:61` | reason `data` |
| 67 | mixed | `tests/surface/outcome-clean.test.ts:69` | reason `excluded` |
| 68 | mixed | `tests/surface/outcome-clean.test.ts:95` | reason `data` |
| 69 | mixed | `tests/surface/outcome-clean.test.ts:115` | reason `data` |
| 70 | mixed | `tests/surface/outcome-panel.test.ts:102` | reason `data` |
| 71 | mixed | `tests/surface/outcome-panel.test.ts:199` | reason `data` |
| 72 | mixed | `tests/surface/outcome-panel.test.ts:214` | reason `data` |
| 73 | mixed | `tests/surface/outcome-panel.test.ts:267` | reason `data` |
| 74 | mixed | `tests/surface/outcome-panel.test.ts:400` | row, update |
| 75 | pin | `tests/surface/pre-review-limit-reset.test.ts:36` | row, remove |
| 76 | pin | `tests/surface/pre-review-limit-reset.test.ts:47` | row, remove |
| 77 | mixed | `tests/surface/pre-review.test.ts:479` | row, update |
| 78 | pin | `tests/surface/pre-review.test.ts:1233` | row, remove |
| 79 | pin | `tests/surface/pre-review.test.ts:1253` | row, remove |
| 80 | pin | `tests/surface/pre-review.test.ts:1273` | row, remove |
| 81 | pin | `tests/surface/pre-review.test.ts:1297` | row, remove |
| 82 | pin | `tests/surface/pre-review.test.ts:1388` | row, remove |
| 83 | pin | `tests/surface/pre-review.test.ts:1413` | row, remove |
| 84 | mixed | `tests/surface/prompt-transport.test.ts:60` | row, update |
| 85 | mixed | `tests/surface/prompt-transport.test.ts:65` | row, update |
| 86 | mixed | `tests/surface/prose-pins.test.ts:272` | reason `data` |
| 87 | mixed | `tests/surface/prose-pins.test.ts:284` | reason `data` |
| 88 | mixed | `tests/surface/prose.test.ts:59` | reason `excluded` |
| 89 | pin | `tests/surface/prose.test.ts:288` | row, remove |
| 90 | pin | `tests/surface/prose.test.ts:311` | row, remove |
| 91 | pin | `tests/surface/prose.test.ts:347` | row, update |
| 92 | pin | `tests/surface/prose.test.ts:365` | row, remove |
| 93 | pin | `tests/surface/prose.test.ts:372` | row, remove |
| 94 | pin | `tests/surface/prose.test.ts:399` | row, remove |
| 95 | pin | `tests/surface/prose.test.ts:429` | row, remove |
| 96 | pin | `tests/surface/prose.test.ts:436` | row, remove |
| 97 | pin | `tests/surface/ps-guard-read.test.ts:141` | row, remove |
| 98 | pin | `tests/surface/ps-guard-wire.test.ts:139` | row, remove |
| 99 | pin | `tests/surface/r2-pass-notes.test.ts:89` | row, remove |
| 100 | pin | `tests/surface/r2-pass-notes.test.ts:138` | row, remove |
| 101 | pin | `tests/surface/readme.test.ts:21` | row, remove |
| 102 | pin | `tests/surface/readme.test.ts:26` | row, remove |
| 103 | mixed | `tests/surface/readme.test.ts:68` | reason `shared` |
| 104 | pin | `tests/surface/readme.test.ts:105` | reason `unnamed` |
| 105 | mixed | `tests/surface/readme.test.ts:152` | reason `excluded` |
| 106 | mixed | `tests/surface/readme.test.ts:163` | reason `shared` |
| 107 | pin | `tests/surface/readme.test.ts:171` | row, remove |
| 108 | mixed | `tests/surface/readme.test.ts:275` | row, update |

## PR summary
### What
The test audit lists the prose pins of range 4, from the test file after `tests/surface/lessons.test.ts` to `tests/surface/readme.test.ts`. Each finder candidate there has a `prose-pin` row or a one-line reason.

### Why / Intent
Part of #516 (rows 4 of 5). The class needs owner-approvable rows before any prose pin is removed.

### How / Behaviour
New rows join `docs/reliability/test-audit.json`, and the table renders them. `docs/reliability/test-audit.md` gains the block of range 4 under Candidates with no row.

### System impact
No code or test changes. The rows of main and the top-level `commit` stay.
CLI/API/state compatibility: Not applicable: no command, option or stored record changes.
Performance and resource lifetime: Not applicable: data and doc only.
Concurrency and locking: Not applicable: no lock changes.

### Security
Permissions and trust boundaries: Not applicable: no code changes.
Untrusted input: Not applicable: the audit test reads repository files only.
Secrets and personal data: Not applicable: the files hold test names and doc text.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/test-audit.test.ts` validates each row and the table. The reviewer checks C1 to C3 against the finder output and the supplemental search.
Failure cases: A row naming no test, a bad field, or a table edit fails the audit test.
Evidence and verification limits: The DoD runs on Windows. CI runs the full suite and the build.

### Risk
Low. Data and doc only.
Failure and detection: A wrong row shows in the reviewer checks; no test changes until the owner approves rows.
Rollback and state recovery: Revert the commit. No stored state changes.

### Ownership
Card T0-PROSE-PIN-ROWS-4, issue 516.

### Docs
`docs/reliability/test-audit.md` gains the block of range 4. The fragment `changelog.d/T0-PROSE-PIN-ROWS-4.md` records the change.
