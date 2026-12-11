---
id: T0-PROSE-PIN-ROWS-3
title: "The test audit gives each candidate prose pin of range 3, from the test file after `tests/scenarios/t0-flow.test.ts` to `tests/surface/lessons.test.ts`, a `prose-pin` row or a one-line reason, by fixed row rules (issue 516, rows 3 of 5)"
status: merged
branch: T0-PROSE-PIN-ROWS-3
worktree: D:\wt\AIDLC\T0-PROSE-PIN-ROWS-3
allow_paths:
  - docs/reliability/test-audit.json
  - docs/reliability/test-audit.md
  - changelog.d/T0-PROSE-PIN-ROWS-3.md
  - specs/tasks/T0-PROSE-PIN-ROWS-3.md
dod_command: npm run typecheck && node --test tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For each line that `node scripts/prose-pins.ts` prints at the card's base commit for a file of range 3, the card shall add one row to `docs/reliability/test-audit.json` or name the candidate in one reason line, not both.
  - R2. Each new row shall have the file and the literal name of its test, the class `prose-pin` and `coveredBy` `none`.
  - R3. Each new row's `evidence` shall have the form of field rule E, with the arm lines of the arm rules.
  - R4. A new row shall propose `remove` when its evidence names no other arm and, for a finder candidate, the finder kind is `pin`; it shall propose `update` otherwise.
  - R5. A test shall get a reason line, not a row, when a reason rule applies, and its code shall be the first that applies in the order of the reason rules.
  - R6. Under Candidates with no row, after the block of range 2, `docs/reliability/test-audit.md` shall gain a block for range 3 that names the range by its boundaries, the card, the finder commit, the counts of candidates, kinds, rows and reasons, and the count of tests the supplemental search adds, then one reason line per file, code and source.
  - R7. The card shall run supplemental search steps S1 to S5 over range 3, and give a row or a reason to each test they find that the finder does not list and that reads a prose file of the repository.
  - R8. Rows by class shall give the count of each class in the JSON file, and the table between the two markers shall stay the rendering of the JSON file.
  - R9. The rows and `commit` of main shall stay unchanged; the new rows shall follow them, first the finder candidates in the finder's order, then the tests the supplemental search adds, by file and call line.
  - R10. `changelog.d/T0-PROSE-PIN-ROWS-3.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/test-audit.test.ts` passes unchanged: each new row names an existing test by its literal name, the schema and the remove rule accept each row, and the table is the rendering of the JSON file. [R2] [R8] [dod arm 2]
  - 2. Reviewer check C1, mechanical: each finder line of range 3 at the base commit matches one new row or one reason line, none matches both, the tests the supplemental search adds match the rest, and the block counts equal the matches. [R1] [R6] [R9]
  - 3. Reviewer check C2 for each new row: the fields follow the field rules, and the arm lines follow the arm rules. [R2] [R3] [R4]
  - 4. Reviewer check C3 for each reason line: each test it names meets the rule of its code and no earlier rule. [R5]
  - 5. Reviewer-verified against the diff: the block of range 3 follows the block of range 2 and makes the statements of R6, and Rows by class, the rows of main and `commit` are as R8 and R9 state. [R6] [R8] [R9]
  - 6. Attempt evidence records, for each of S1 to S5, the command, its hit count and each test it adds with its row or reason. [R7]
  - 7. The fragment is one line that states the deliverable, and `tests/surface/changelog-fragments.test.ts` passes. [R10] [dod arm 2]
  - 8. The typecheck and `npm run check:tree` pass; `check:tree` runs `tests/surface/test-audit.test.ts`. [dod arm 1]
depends_on: [T0-PROSE-PIN-FINDER, T0-PROSE-PIN-ROWS-2]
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
  - "a test outside range 3, or a test added to range 3 after the card's base commit: a follow-up issue"
  - "a change to the rows or reason lines of another range, or a new search of a range whose card has merged"
  - "a change to the finder, to its output, or to the line it prints for a file that holds U+2028 or U+2029: a follow-up"
  - "a change to the rules of Prose pins, Candidate search or Candidates with no row, or a reason code beyond the four there"
  - "a test that checks that the rows cover the finder list: no test changes"
  - "the top-level `commit` of `docs/reliability/test-audit.json`: it records the search of T1-TEST-AUDIT-LIST (T0-PROSE-PIN-CLASS non_goals)"
hygiene: "Issue 516, owner decision of 2026-11-27; the class is T0-PROSE-PIN-CLASS (PR 1021), the finder T0-PROSE-PIN-FINDER, and the reason codes come from T0-PROSE-PIN-ROWS-1. Owner approval of the five row-card budgets: \"1 appeove\", in session on 2026-12-11. Budget 590: the T0-PROSE-PIN-ROWS-1 figure of 12.3 lines per row (budget 580 for 47 prototype rows, its 459-line diff plus 26%) times the 48 rows expected here (85% of 42 `pin` and 20% of 62 `mixed` candidates at 43223b35); at or below the 640 lines the owner approved. Registration gate: prototype this range as T0-PROSE-PIN-ROWS-1 did, read each row against its test (docs/LESSONS.md, T1-BUG-PROPERTY-INDEX), and replace the expected counts in Draft evidence with the measured rows, reasons, supplemental results and diff. A measured diff plus 20% above 640 lines, or more than 60 rows, goes to the owner (a budget, or a split by file range). Codex gpt-6-astra round 1 on the five drafts: NOT YET; its required changes A to E are taken in the rules this card shares with T0-PROSE-PIN-ROWS-1. Round 2: NOT YET only for one reason line per file, code and source; taken. Round 3: AGREE on all five and on convergence."
---

# T0-PROSE-PIN-ROWS-3

Issue: 516 (rows 3 of 5)

## Deliverable
Each candidate prose pin of range 3 has a `prose-pin` row in `docs/reliability/test-audit.json` or a one-line reason in `docs/reliability/test-audit.md`.

## Context
T0-PROSE-PIN-CLASS defined the class `prose-pin` and the mixed-test rule. T0-PROSE-PIN-FINDER added `scripts/prose-pins.ts`, which lists the candidates, and the subsection Candidate search. T0-PROSE-PIN-ROWS-1 added the subsection Candidates with no row, with the four reason codes. Five row cards cover the tracked `tests/**/*.test.ts` files in the order the script sorts them (code-unit order). Range 3 is every such file after `tests/scenarios/t0-flow.test.ts`, up to and including `tests/surface/lessons.test.ts`. A file added later falls in the range its path sorts into. All five cards edit the same two files, so each depends on the one before.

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
Run each step over the test files of range 3. An import line is not a hit. A hit finds a test when it shows the test, or code it calls, reading a prose file of the repository; the Attempt evidence counts the other hits. Completing S1 to S5 meets R7.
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
- C1. Run `node scripts/prose-pins.ts` at the base commit and keep the lines whose file is in range 3. Each kept line matches one new row by file and name, or one reason line of the range-3 block by file and call line. The finder line can exceed the call line by the count of U+2028 and U+2029 characters above the call. No candidate matches both. The rows with `Supplemental search.` and the reason lines marked `(supplemental)` match the tests that the Attempt evidence lists for S1 to S5. The block counts equal the matches.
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
| Finder prototype at 43223b35 | range 3: 100 files, 104 candidates, 42 `pin`, 62 `mixed` |
| Expected rows and reasons (issue 516 follow-ups) | 48 rows, 56 reasons; estimates until the range prototype |
| Budget | 590 = 12.3 x 48, rounded to 10; approved 640 |
| Range prototype, S1 to S5 and measured diff | registration gate (hygiene) |

## Attempt evidence
Base `55d76afe` (origin/main at PREPARE). Between the draft prototype base `43223b35` and `55d76afe`, the finder lists the same 104 range-3 candidates, kinds and counts as the draft prototype. Main then moved to `cb84c5e4` (T0-SUCCESS-NO-CANDIDATE); that change touches no range-3 test file, so the finder lines of range 3 are the same at both commits.

| Check | Result |
|---|---|
| Finder at `55d76afe`, `node scripts/prose-pins.ts` | exit 0; 550 lines; range 3 (100 files, `tests/scenarios/t1-arc.test.ts` to `tests/surface/lessons.test.ts`): 104 candidates, 42 `pin`, 62 `mixed`. No range-3 file holds U+2028 or U+2029 (`git grep -P` finds none), so each finder line is the `git grep -n` call line. |
| C1, candidate to row or reason (script over the finder list and the written JSON and md files) | 104 candidates: 56 rows, 48 reason entries in 24 lines; 0 match both, 0 match neither, 0 rows left unmatched; rows in finder order; the kind in each row's E equals the finder kind; block counts equal the matches. The 3 supplemental reason entries match the S2 tests below. Table below. |
| C2, arm ranges (TypeScript AST over each row's test) | every `assert` call and every call to a same-file helper holding an `assert` (`docsLists` of `tests/surface/layers.test.ts`, `fixture` of `tests/surface/card-phase-doc.test.ts`) lies inside one named range; no line is in both arms; no range lies outside its test; each range holds an assertion of its arm. E form and A checked by pattern on all 56 rows: 0 errors. The same script over the 88 rows of ranges 1 and 2 also gives 0 errors. |
| Changelog source of each row | 28 rows name `CHANGELOG.md`. 25 read `changelogSince010` of `tests/infra/changelog.ts` (from `## Unreleased` down to the 0.1.0 heading), directly or through `docsHold`. `tests/scenarios/t1-plan.test.ts:142` and `tests/scenarios/takeover-foreign-line.test.ts:142` read the whole file. `tests/surface/bench-drafts-ignore.test.ts:83` slices from `## Unreleased` to the 0.1.0 heading itself. No row slices the Unreleased section alone, so no row names `CHANGELOG.md Unreleased`. |
| Rows | 56: 41 `remove` (all `pin`, `Other arms: none`), 15 `update` (13 `mixed` with other arms; `tests/surface/layers.test.ts:226` and `:231` are `mixed` with `Other arms: none`, so rule A gives `update`). |
| Reasons | 48 finder candidates in 24 lines: 36 `data`, 8 `shared`, 2 `unnamed`, 2 `excluded`. 3 supplemental tests in 2 lines, all `excluded`. |
| S1 `git grep -n -E 'readdirSync\|opendirSync\|globSync\|\.readdir\(' -- <100 files>` | 130 hits, 31 import lines, 99 others. Two list a prose or test directory inside a finder candidate's call: `tests/surface/changelog-fragments.test.ts:18` (`changelog.d`, candidate `:15`) and `tests/scenarios/worktree-reclaim.test.ts:786` (`tests/scenarios`, candidate `:778`). The others list a state, temporary, fixture, `src/`, `tests/`, `bench/` or workflow directory, or replace `fs.readdirSync` in a stub. Adds 0 tests. |
| S2 `git grep -n -E 'README\.md\|CHANGELOG\|changelog\.d\|OPERATIONS\|ARCHITECTURE\|LESSONS\|DELIVERY-OPS\|THIRD-PARTY\|(^\|[^A-Za-z])(docs\|specs\|intent\|plans)([^A-Za-z]\|$)' -- <100 files>` | 687 hits: 3 import lines, 254 inside a candidate's call, 308 inside 115 other tests, 122 outside every test call. Three hits find a test that reads prose files of this repository through `src/` code: `tests/surface/card.test.ts:367` (test `:365`) and `:429` (test `:428`), and `tests/surface/card-replaces-link.test.ts:119` (test `:118`); each passes `specs/tasks` of the checkout to `loadCardRegistry`. They get `excluded (supplemental)`. The other hits are helpers and constants that only listed candidates read (`rawIndex`, `eligibleCards`, `operations`, `docsLists`, `docsHold`), operation-intent words, card, plan and intent paths written into temporary repositories, path values of hook events and CLI calls, scripted git output and comments. Issue 1031 form, a bracketed string key: `git grep -n -E "[A-Za-z_]\[['\"\`](readFileSync\|readFile\|readdirSync\|openSync\|createReadStream)['\"\`]\]"` has 4 hits (`tests/surface/card-find.test.ts:69`, `:71`, `:72`, `:77`); each saves or replaces an `fs` function to record the reads of a temporary registry and reads no prose file. Adds 3 tests, each with a reason. |
| S3 `git grep -n -E 'process\.env\|readFileSync\((path\.)?(join\|resolve)\([A-Za-z_]+\)' -- <100 files>` | 141 hits: 140 `process.env`, and `tests/scenarios/worktree-reclaim.test.ts:779` (`readFileSync(path.resolve(file))` inside candidate `:778`). Each `process.env` hit passes, filters, saves or restores the environment, or is source text a test checks; none reads a prose file. Adds 0 tests. |
| S4 `git grep -n -E '(^\|[^A-Za-z_.])(it\|test)\.(skip\|only\|todo\|each)\(\|[=:,(]\s*(it\|test)\s*[,;)]' -- <100 files>` | 1 hit: the `import` line `tests/surface/lessons.test.ts:1`. Adds 0 tests. |
| S5 `git grep -n -E "(^\|[^A-Za-z_.])(it\|test)\(\s*[^'\"[:space:]]" -- <100 files>` | 67 hits; 2 are finder candidates (`tests/surface/budget-doc.test.ts:19` and `tests/surface/card-phase-doc.test.ts:153`, `unnamed`). In the files where S2 has a hit outside the candidates' calls (`tests/scenarios/web-route.test.ts`, `tests/scenarios/worktree-reclaim.test.ts`, `tests/surface/ambition-assessment.test.ts`, `budget-doc.test.ts`, `card-find.test.ts`, `card-phase-doc.test.ts`, `cards-impact.test.ts`, `init-base-ci.test.ts`), the loop values are request texts, case names, ship paths, configurations, HEAD texts and branch names; `TEMPLATES` of `budget-doc.test.ts` feeds only candidate `:19`. Adds 0 tests. |
| DoD `npm run typecheck && node --test tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts` | exit 0; typecheck clean; `check:tree` in the typecheck: tests 466, pass 466; DoD tests 8, pass 8. `tests/surface/prose-pins.test.ts`, which names the md file in a comment: tests 2, pass 2. |
| `git diff --numstat` outside the card file | JSON 448 added; md 88 added, 1 deleted; fragment 1 added: 538 of 590 |

Acceptance items:

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/test-audit.test.ts` (in the DoD) | pass |
| 2 | C1 script over the finder list and the written files (table below) | 104 matched: 56 rows, 48 reasons; 0 both, 0 neither; S1 to S5 add 3 tests, each with a reason; block counts equal |
| 3 | C2 script (arm ranges), the E pattern and the changelog source check over all 56 rows | 0 errors; A is `remove` only for `pin` with `Other arms: none` |
| 4 | Each reason line read against its tests; the first rule that applies gives the code (`budget-doc.test.ts:19` and `card-phase-doc.test.ts:153` have template names, so `unnamed` comes first) | 26 lines checked |
| 5 | Diff of `docs/reliability/test-audit.md` and the JSON file | range-3 block right after the range-2 block; Rows by class `prose-pin` 144; the 4 main rows, 88 range-1 and range-2 rows and `commit` unchanged and first |
| 6 | S1 to S5 rows above | commands, hit counts, 3 tests added with `excluded (supplemental)` |
| 7 | `node --test tests/surface/changelog-fragments.test.ts` (in the DoD) | pass |
| 8 | `npm run typecheck`, which runs `npm run check:tree` | exit 0; check:tree 466 of 466 |

C1 table (finder order; `#` is the line of the range-3 finder list):

| # | kind | finder line | match |
|---|---|---|---|
| 1 | pin | `tests/scenarios/t1-plan.test.ts:142` | row, remove |
| 2 | pin | `tests/scenarios/takeover-foreign-line.test.ts:142` | row, remove |
| 3 | pin | `tests/scenarios/two-windows.test.ts:1686` | row, remove |
| 4 | mixed | `tests/scenarios/worktree-reclaim.test.ts:778` | row, update |
| 5 | pin | `tests/surface/agent-text-audit.test.ts:53` | row, remove |
| 6 | pin | `tests/surface/approver.test.ts:141` | row, remove |
| 7 | pin | `tests/surface/base-sync-jsdoc.test.ts:65` | row, remove |
| 8 | pin | `tests/surface/bench-drafts-ignore.test.ts:83` | row, remove |
| 9 | mixed | `tests/surface/bench.test.ts:292` | reason `shared` |
| 10 | mixed | `tests/surface/budget-doc.test.ts:19` | reason `unnamed` |
| 11 | pin | `tests/surface/budget-doc.test.ts:26` | row, remove |
| 12 | pin | `tests/surface/budget-doc.test.ts:44` | row, remove |
| 13 | pin | `tests/surface/budget-doc.test.ts:72` | row, remove |
| 14 | mixed | `tests/surface/bug-properties.test.ts:115` | row, update |
| 15 | mixed | `tests/surface/bug-properties.test.ts:185` | reason `excluded` |
| 16 | mixed | `tests/surface/bug-properties.test.ts:196` | row, update |
| 17 | mixed | `tests/surface/card-find.test.ts:83` | reason `data` |
| 18 | mixed | `tests/surface/card-impact.test.ts:75` | reason `data` |
| 19 | mixed | `tests/surface/card-impact.test.ts:82` | reason `data` |
| 20 | mixed | `tests/surface/card-phase-doc.test.ts:100` | reason `shared` |
| 21 | mixed | `tests/surface/card-phase-doc.test.ts:136` | row, update |
| 22 | mixed | `tests/surface/card-phase-doc.test.ts:153` | reason `unnamed` |
| 23 | mixed | `tests/surface/card-plan-ref.test.ts:57` | reason `data` |
| 24 | mixed | `tests/surface/card.test.ts:156` | reason `data` |
| 25 | mixed | `tests/surface/card.test.ts:167` | reason `data` |
| 26 | pin | `tests/surface/card.test.ts:374` | row, remove |
| 27 | mixed | `tests/surface/card.test.ts:437` | reason `shared` |
| 28 | mixed | `tests/surface/changelog-fragments.test.ts:15` | reason `excluded` |
| 29 | pin | `tests/surface/changelog-fragments.test.ts:80` | row, remove |
| 30 | mixed | `tests/surface/check-tree.test.ts:67` | row, update |
| 31 | mixed | `tests/surface/ci-shard.test.ts:73` | reason `data` |
| 32 | pin | `tests/surface/claude-md-size.test.ts:49` | row, remove |
| 33 | mixed | `tests/surface/command-lines.test.ts:63` | reason `shared` |
| 34 | pin | `tests/surface/command-lines.test.ts:72` | row, remove |
| 35 | mixed | `tests/surface/command-lines.test.ts:96` | row, update |
| 36 | mixed | `tests/surface/command-lines.test.ts:110` | reason `shared` |
| 37 | mixed | `tests/surface/command-lines.test.ts:129` | row, update |
| 38 | mixed | `tests/surface/command-lines.test.ts:184` | row, update |
| 39 | mixed | `tests/surface/command-lines.test.ts:196` | reason `shared` |
| 40 | mixed | `tests/surface/config.test.ts:126` | row, update |
| 41 | pin | `tests/surface/config.test.ts:201` | row, remove |
| 42 | pin | `tests/surface/config.test.ts:209` | row, remove |
| 43 | pin | `tests/surface/config.test.ts:215` | row, remove |
| 44 | pin | `tests/surface/config.test.ts:219` | row, remove |
| 45 | pin | `tests/surface/config.test.ts:330` | row, remove |
| 46 | pin | `tests/surface/config.test.ts:422` | row, remove |
| 47 | mixed | `tests/surface/config.test.ts:464` | row, update |
| 48 | pin | `tests/surface/config.test.ts:489` | row, remove |
| 49 | pin | `tests/surface/config.test.ts:511` | row, remove |
| 50 | pin | `tests/surface/convention-checks.test.ts:161` | row, remove |
| 51 | pin | `tests/surface/coordinator-effort.test.ts:49` | row, remove |
| 52 | pin | `tests/surface/doc-claims.test.ts:8` | row, remove |
| 53 | mixed | `tests/surface/doc-claims.test.ts:30` | row, update |
| 54 | mixed | `tests/surface/edge-scope.test.ts:58` | reason `shared` |
| 55 | pin | `tests/surface/edge-scope.test.ts:72` | row, remove |
| 56 | mixed | `tests/surface/fix-task-clear.test.ts:64` | row, update |
| 57 | pin | `tests/surface/frontmatter.test.ts:110` | row, remove |
| 58 | pin | `tests/surface/gitleaks-ignore.test.ts:30` | reason `data` |
| 59 | pin | `tests/surface/guard-sweep.test.ts:82` | row, remove |
| 60 | pin | `tests/surface/hook-git-prefetch.test.ts:424` | row, remove |
| 61 | pin | `tests/surface/hook-lazy.test.ts:268` | row, remove |
| 62 | mixed | `tests/surface/hook-name.test.ts:82` | reason `data` |
| 63 | pin | `tests/surface/hook-name.test.ts:91` | row, remove |
| 64 | mixed | `tests/surface/hooks.test.ts:415` | reason `data` |
| 65 | mixed | `tests/surface/hooks.test.ts:484` | reason `data` |
| 66 | mixed | `tests/surface/hooks.test.ts:716` | reason `data` |
| 67 | pin | `tests/surface/hooks.test.ts:877` | row, remove |
| 68 | pin | `tests/surface/hooks.test.ts:947` | row, remove |
| 69 | pin | `tests/surface/hooks.test.ts:1113` | row, remove |
| 70 | pin | `tests/surface/hooks.test.ts:1467` | row, remove |
| 71 | mixed | `tests/surface/hooks.test.ts:1543` | reason `data` |
| 72 | pin | `tests/surface/init-base-ci.test.ts:404` | row, remove |
| 73 | pin | `tests/surface/init-no-package.test.ts:540` | row, remove |
| 74 | pin | `tests/surface/lane-fresh-agent.test.ts:58` | row, remove |
| 75 | pin | `tests/surface/layers.test.ts:221` | row, remove |
| 76 | mixed | `tests/surface/layers.test.ts:226` | row, update |
| 77 | mixed | `tests/surface/layers.test.ts:231` | row, update |
| 78 | pin | `tests/surface/layers.test.ts:239` | row, remove |
| 79 | mixed | `tests/surface/lease-heartbeat.test.ts:214` | reason `data` |
| 80 | mixed | `tests/surface/lesson-match.test.ts:117` | reason `data` |
| 81 | mixed | `tests/surface/lesson-retire-data.test.ts:12` | row, update |
| 82 | mixed | `tests/surface/lesson-retire.test.ts:83` | reason `data` |
| 83 | mixed | `tests/surface/lesson-retire.test.ts:124` | reason `data` |
| 84 | mixed | `tests/surface/lesson-retire.test.ts:129` | reason `data` |
| 85 | mixed | `tests/surface/lesson-retire.test.ts:135` | reason `data` |
| 86 | mixed | `tests/surface/lesson-retire.test.ts:139` | reason `data` |
| 87 | mixed | `tests/surface/lesson-retire.test.ts:147` | reason `data` |
| 88 | mixed | `tests/surface/lesson-retire.test.ts:209` | reason `data` |
| 89 | mixed | `tests/surface/lesson-retire.test.ts:218` | reason `data` |
| 90 | mixed | `tests/surface/lesson-retired-validator.test.ts:54` | reason `data` |
| 91 | mixed | `tests/surface/lesson-retired.test.ts:35` | reason `data` |
| 92 | mixed | `tests/surface/lesson-retired.test.ts:41` | reason `data` |
| 93 | mixed | `tests/surface/lesson-retired.test.ts:47` | reason `data` |
| 94 | mixed | `tests/surface/lesson-retired.test.ts:53` | reason `data` |
| 95 | mixed | `tests/surface/lesson-retired.test.ts:69` | reason `data` |
| 96 | mixed | `tests/surface/lesson-retired.test.ts:87` | reason `data` |
| 97 | mixed | `tests/surface/lessons.test.ts:46` | reason `data` |
| 98 | mixed | `tests/surface/lessons.test.ts:62` | reason `shared` |
| 99 | mixed | `tests/surface/lessons.test.ts:88` | reason `data` |
| 100 | mixed | `tests/surface/lessons.test.ts:138` | reason `data` |
| 101 | mixed | `tests/surface/lessons.test.ts:210` | reason `data` |
| 102 | mixed | `tests/surface/lessons.test.ts:229` | reason `data` |
| 103 | mixed | `tests/surface/lessons.test.ts:245` | reason `data` |
| 104 | pin | `tests/surface/lessons.test.ts:252` | row, remove |

## PR summary
### What
The test audit lists the prose pins of range 3, from the test file after `tests/scenarios/t0-flow.test.ts` to `tests/surface/lessons.test.ts`. Each finder candidate there has a `prose-pin` row or a one-line reason.

### Why / Intent
Part of #516 (rows 3 of 5). The class needs owner-approvable rows before any prose pin is removed.

### How / Behaviour
New rows join `docs/reliability/test-audit.json`, and the table renders them. `docs/reliability/test-audit.md` gains the block of range 3 under Candidates with no row.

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
Card T0-PROSE-PIN-ROWS-3, issue 516.

### Docs
`docs/reliability/test-audit.md` gains the block of range 3. The fragment `changelog.d/T0-PROSE-PIN-ROWS-3.md` records the change.
