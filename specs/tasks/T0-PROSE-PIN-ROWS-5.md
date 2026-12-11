---
id: T0-PROSE-PIN-ROWS-5
title: "The test audit gives each candidate prose pin of range 5, from the test file after `tests/surface/readme.test.ts` to the last test file, a `prose-pin` row or a one-line reason, by fixed row rules (issue 516, rows 5 of 5)"
status: merged
branch: T0-PROSE-PIN-ROWS-5
worktree: D:\wt\AIDLC\T0-PROSE-PIN-ROWS-5
allow_paths:
  - docs/reliability/test-audit.json
  - docs/reliability/test-audit.md
  - changelog.d/T0-PROSE-PIN-ROWS-5.md
  - specs/tasks/T0-PROSE-PIN-ROWS-5.md
dod_command: npm run typecheck && node --test tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For each line that `node scripts/prose-pins.ts` prints at the card's base commit for a file of range 5, the card shall add one row to `docs/reliability/test-audit.json` or name the candidate in one reason line, not both.
  - R2. Each new row shall have the file and the literal name of its test, the class `prose-pin` and `coveredBy` `none`.
  - R3. Each new row's `evidence` shall have the form of field rule E, with the arm lines of the arm rules.
  - R4. A new row shall propose `remove` when its evidence names no other arm and, for a finder candidate, the finder kind is `pin`; it shall propose `update` otherwise.
  - R5. A test shall get a reason line, not a row, when a reason rule applies, and its code shall be the first that applies in the order of the reason rules.
  - R6. Under Candidates with no row, after the block of range 4, `docs/reliability/test-audit.md` shall gain a block for range 5 that names the range by its boundaries, the card, the finder commit, the counts of candidates, kinds, rows and reasons, and the count of tests the supplemental search adds, then one reason line per file, code and source.
  - R7. The card shall run supplemental search steps S1 to S5 over range 5, and give a row or a reason to each test they find that the finder does not list and that reads a prose file of the repository.
  - R8. Rows by class shall give the count of each class in the JSON file, and the table between the two markers shall stay the rendering of the JSON file.
  - R9. The rows and `commit` of main shall stay unchanged; the new rows shall follow them, first the finder candidates in the finder's order, then the tests the supplemental search adds, by file and call line.
  - R10. `changelog.d/T0-PROSE-PIN-ROWS-5.md` shall hold one line that states the deliverable.
  - R11. The card's PR summary shall hold the GitHub line that closes issue 516: the keyword `Closes`, a space, a hash sign and 516 (docs/LESSONS.md, T0-AMBITION-NONE-REASON).
acceptance:
  - 1. `tests/surface/test-audit.test.ts` passes unchanged: each new row names an existing test by its literal name, the schema and the remove rule accept each row, and the table is the rendering of the JSON file. [R2] [R8] [dod arm 2]
  - 2. Reviewer check C1, mechanical: each finder line of range 5 at the base commit matches one new row or one reason line, none matches both, the tests the supplemental search adds match the rest, and the block counts equal the matches. [R1] [R6] [R9]
  - 3. Reviewer check C2 for each new row: the fields follow the field rules, and the arm lines follow the arm rules. [R2] [R3] [R4]
  - 4. Reviewer check C3 for each reason line: each test it names meets the rule of its code and no earlier rule. [R5]
  - 5. Reviewer-verified against the diff: the block of range 5 follows the block of range 4 and makes the statements of R6, and Rows by class, the rows of main and `commit` are as R8 and R9 state. [R6] [R8] [R9]
  - 6. Attempt evidence records, for each of S1 to S5, the command, its hit count and each test it adds with its row or reason. [R7]
  - 7. The fragment is one line that states the deliverable, and `tests/surface/changelog-fragments.test.ts` passes. [R10] [dod arm 2]
  - 8. The typecheck and `npm run check:tree` pass; `check:tree` runs `tests/surface/test-audit.test.ts`. [dod arm 1]
  - 9. Reviewer-verified: the PR summary of this card holds the closing line of R11 under Why / Intent. [R11]
depends_on: [T0-PROSE-PIN-FINDER, T0-PROSE-PIN-ROWS-4]
budget: 580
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
  - "a test outside range 5, or a test added to range 5 after the card's base commit: a follow-up issue"
  - "a change to the rows or reason lines of another range, or a new search of a range whose card has merged"
  - "a change to the finder, to its output, or to the line it prints for a file that holds U+2028 or U+2029: a follow-up"
  - "a change to the rules of Prose pins, Candidate search or Candidates with no row, or a reason code beyond the four there"
  - "a test that checks that the rows cover the finder list: no test changes"
  - "the top-level `commit` of `docs/reliability/test-audit.json`: it records the search of T1-TEST-AUDIT-LIST (T0-PROSE-PIN-CLASS non_goals)"
hygiene: "Issue 516, owner decision of 2026-11-27; the class is T0-PROSE-PIN-CLASS (PR 1021), the finder T0-PROSE-PIN-FINDER, and the reason codes come from T0-PROSE-PIN-ROWS-1. Owner approval of the five row-card budgets: \"1 appeove\", in session on 2026-12-11. Budget 580: the T0-PROSE-PIN-ROWS-1 figure of 12.3 lines per row (budget 580 for 47 prototype rows, its 459-line diff plus 26%) times the 47 rows expected here (85% of 31 `pin` and 20% of 102 `mixed` candidates at 43223b35); at or below the 670 lines the owner approved. Registration gate: prototype this range as T0-PROSE-PIN-ROWS-1 did, read each row against its test (docs/LESSONS.md, T1-BUG-PROPERTY-INDEX), and replace the expected counts in Draft evidence with the measured rows, reasons, supplemental results and diff. A measured diff plus 20% above 670 lines, or more than 60 rows, goes to the owner (a budget, or a split by file range). Codex gpt-6-astra round 1 on the five drafts: NOT YET; its required changes A to E are taken in the rules this card shares with T0-PROSE-PIN-ROWS-1. Round 2: NOT YET only for one reason line per file, code and source; taken. Round 3: AGREE on all five and on convergence."
---

# T0-PROSE-PIN-ROWS-5

Issue: 516 (rows 5 of 5; this card closes the issue)

## Deliverable
Each candidate prose pin of range 5 has a `prose-pin` row in `docs/reliability/test-audit.json` or a one-line reason in `docs/reliability/test-audit.md`.

## Context
T0-PROSE-PIN-CLASS defined the class `prose-pin` and the mixed-test rule. T0-PROSE-PIN-FINDER added `scripts/prose-pins.ts`, which lists the candidates, and the subsection Candidate search. T0-PROSE-PIN-ROWS-1 added the subsection Candidates with no row, with the four reason codes. Five row cards cover the tracked `tests/**/*.test.ts` files in the order the script sorts them (code-unit order). Range 5 is every such file after `tests/surface/readme.test.ts`, to the last. A file added later falls in the range its path sorts into. All five cards edit the same two files, so each depends on the one before. This card is the last. With it, every candidate that the finder printed for a range at the base commit of that range's card, and every test that card's supplemental search added, has a row or a reason, so its PR closes issue 516. A test added to a range after its card's base commit is a follow-up.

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
Run each step over the test files of range 5. An import line is not a hit. A hit finds a test when it shows the test, or code it calls, reading a prose file of the repository; the Attempt evidence counts the other hits. Completing S1 to S5 meets R7.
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
- C1. Run `node scripts/prose-pins.ts` at the base commit and keep the lines whose file is in range 5. Each kept line matches one new row by file and name, or one reason line of the range-5 block by file and call line. The finder line can exceed the call line by the count of U+2028 and U+2029 characters above the call. No candidate matches both. The rows with `Supplemental search.` and the reason lines marked `(supplemental)` match the tests that the Attempt evidence lists for S1 to S5. The block counts equal the matches.
- C2. For each new row: the fields follow the field rules, and the kind in E equals the finder kind of a finder candidate. Each named range holds assertions of its arm only, besides lines that declare or read what they check, and every assertion of the test falls in one range.
- C3. For each reason line: each test it names meets the rule of its code and no earlier rule.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 7 and 8 pass; items 2 to 6 and 9 hold on review.

## Draft evidence
| Check | Result |
|---|---|
| Finder prototype at 43223b35 | range 5: 41 files, 133 candidates, 31 `pin`, 102 `mixed` |
| Expected rows and reasons (issue 516 follow-ups) | 47 rows, 86 reasons; estimates until the range prototype |
| Budget | 580 = 12.3 x 47, rounded to 10; approved 670 |
| Range prototype, S1 to S5 and measured diff | registration gate (hygiene) |

## Attempt evidence
Base `d28747f2` (origin/main at PREPARE). Range 5 at the base holds the 41 files and 133 candidates of the draft prototype at `43223b35`.

| Check | Result |
|---|---|
| Finder at `d28747f2`, `node scripts/prose-pins.ts` | exit 0; 550 lines; range 5 (41 files, `tests/surface/release-version.test.ts` to `tests/surface/worktree-path-once.test.ts`, the tracked `tests/**/*.test.ts` files that sort after `tests/surface/readme.test.ts`): 133 candidates, 31 `pin`, 102 `mixed`, none `(computed)`. `tests/surface/text-inventory.test.ts:384` holds one U+2028. The finder counts U+000A only, so each finder line is the `git grep -n` call line (checked for all 133). |
| C1, candidate to row or reason (script over the finder list and the written JSON and md files) | 133 candidates: 36 rows, 97 reason entries in 12 lines; 0 match both, 0 match neither, 0 new rows unmatched; rows in finder order; block counts equal the matches. 2 supplemental tests in 1 line. Table below. |
| C2, arm ranges (TypeScript AST over each row's test) | Every `assert` call, from its first to its last line, lies inside one named range. No line is in both arms, no range lies outside its test, and each range holds an assertion. No row's test calls a helper under `tests/` that holds an `assert`; the `section` closure of `tests/surface/verifier.test.ts:482` lies inside the test. E form, the finder kind in E and A checked on all 36 rows: 0 errors. |
| Changelog source of each row | 26 rows name `CHANGELOG.md`. Each reads the whole file, reads it through `changelogSince010` of `tests/infra/changelog.ts` (from `## Unreleased` down to the 0.1.0 heading), or slices it itself from `## Unreleased` to `## 0.1.0`, which holds the 0.2.0 section. No row slices the Unreleased section alone, so no row names `CHANGELOG.md Unreleased`. |
| Existence and `shared` rules | The existence assertions of `tests/surface/removed-surface.test.ts:115`, `:154` and `:188` are other arms. `:42` only checks existence and reads no file, so it is `data`. Each `shared` line names the fixed text that its assertion combines with another check. No consistency check without fixed text is `shared`. |
| Rows | 36: 23 `remove` (all `pin`, `Other arms: none`), 13 `update`. 8 are `mixed` with other arms. 5 are `pin` with other arms: existence checks (`removed-surface.test.ts:115`, `:154`, `:188`), the count of the release entries, a size check (`release-version.test.ts:22`), and the form check of the `--dod-receipt` examples, a doc check (`unattended.test.ts:67`). |
| Reasons | 97 finder candidates in 12 lines: 88 `data`, 6 `shared`, 3 `excluded`, 0 `unnamed`. 2 supplemental tests in 1 line: `excluded` (supplemental). |
| S1 `git grep -n -E 'readdirSync\|opendirSync\|globSync\|\.readdir\(' -- <41 files>` | 75 hits, 19 import lines, 56 others. None lists a prose directory of the repository: they list `src/`, `src/probes`, `tests/`, `.claude`, `templates`, the workflow directory, or a temporary, state, cache or case directory. Issue 1031 form, a bracketed string key: `git grep -n -E "[A-Za-z_]\[['\"\`](readFileSync\|readFile\|readdirSync\|openSync\|createReadStream)['\"\`]\]"` has 3 hits, `tests/surface/web-guidance.test.ts:455`, `:457` and `:466`. They replace `readdirSync` for the `specs/tasks` of a temporary repository. Adds 0 tests. |
| S2 `git grep -n -E 'README\.md\|CHANGELOG\|changelog\.d\|OPERATIONS\|ARCHITECTURE\|LESSONS\|DELIVERY-OPS\|THIRD-PARTY\|(^\|[^A-Za-z])(docs\|specs\|intent\|plans)([^A-Za-z]\|$)' -- <41 files>` | 405 hits: 1 import line, 254 inside a candidate's call, 64 inside 16 other tests, 86 outside every test call. The hits inside other tests are values: in-memory trees and fixture rows of `text-inventory.test.ts`, a literal that `task-ps1-argv.test.ts:130` counts in `src/`, test names of `test-temp-cleanup.test.ts:147`, the `intent` helper of `verifier-binding.test.ts` and `verifier.test.ts`, and the `specs/tasks` of a temporary repository (`web-guidance.test.ts:452`). The hits outside every call are comments, fixture builders, in-memory trees, and constants and helpers that only listed candidates read (`audit` of `test-audit.test.ts`, `section` of `verifier-binding.test.ts`, the sentence constants and `docsHold` of `review-bench.test.ts` and `templates.test.ts`). Adds 0 tests. |
| S3 `git grep -n -E 'process\.env\|readFileSync\((path\.)?(join\|resolve)\([A-Za-z_]+\)' -- <41 files>` | 27 hits: 26 `process.env`, and `verifier-binding.test.ts:277` in `section`, read only by candidate `:305`. `tests/surface/stats.test.ts:478` and `:609` run `aidlc review stats` with `cwd: root`. The command reads the cards of this repository through `loadCardRegistry` (`src/cli/main.ts`, `review stats`), so the hits find the tests `stats.test.ts:471` and `:599`: `excluded` (supplemental). The other hits pass, filter or replace the environment of a child process in a temporary directory. Adds 2 tests. |
| S4 `git grep -n -E '(^\|[^A-Za-z_.])(it\|test)\.(skip\|only\|todo\|each)\(\|[=:,(]\s*(it\|test)\s*[,;)]' -- <41 files>` | 0 hits. Adds 0 tests. |
| S5 `git grep -n -E "(^\|[^A-Za-z_.])(it\|test)\(\s*[^'\"[:space:]]" -- <41 files>` | 47 hits: 46 calls with a template name, none a finder candidate, and `test-audit.test.ts:113`, a string of the fixture source. Of the files where S2 has a hit outside the candidates' calls, `web-guidance.test.ts` (27 hits) and `test-audit.test.ts` hold S5 hits; their values are refusal forms, platforms and layouts of temporary repositories. The tests of `review-git-bounds.test.ts`, `review-ids-once.test.ts`, `secret-token-patterns.test.ts` and `web-devtools-cli.test.ts` read `src/` files or no file. Adds 0 tests. |
| DoD `npm run typecheck && node --test tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts` | exit 0; typecheck clean; `check:tree` in the typecheck: tests 466, pass 466; DoD tests 8, pass 8. `tests/surface/prose-pins.test.ts` and `tests/surface/text-inventory.test.ts`, which name the md file: tests 25, pass 25. |
| `git diff --numstat` outside the card file | JSON 288 added; md 55 added, 1 deleted; fragment 1 added: 345 of 580 |

Acceptance items:

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/test-audit.test.ts` (in the DoD) | pass |
| 2 | C1 script over the finder list and the written files (table below) | 133 matched: 36 rows, 97 reasons; 0 both, 0 neither; S1 to S5 add 2 tests, each with a reason; block counts equal |
| 3 | C2 script (arm ranges), the E pattern and the changelog source check over all 36 rows | 0 errors; A is `remove` only for `pin` with `Other arms: none` |
| 4 | Each reason line read against its tests; the first rule that applies gives the code | 13 lines checked |
| 5 | Diff of `docs/reliability/test-audit.md` and the JSON file | range-5 block right after the range-4 block; Rows by class `prose-pin` 228; the 196 rows of main and `commit` `1a757adb` unchanged and first |
| 6 | S1 to S5 rows above | commands, hit counts, 2 tests added with their reason |
| 7 | `node --test tests/surface/changelog-fragments.test.ts` (in the DoD) | pass |
| 8 | `npm run typecheck`, which runs `npm run check:tree` | exit 0; check:tree 466 of 466 |
| 9 | `## PR summary`, Why / Intent | holds `Closes #516` |

C1 table (finder order; `#` is the line of the range-5 finder list):

| # | kind | finder line | match |
|---|---|---|---|
| 1 | pin | `tests/surface/release-version.test.ts:22` | row, update |
| 2 | mixed | `tests/surface/release-version.test.ts:35` | reason `shared` |
| 3 | pin | `tests/surface/removed-surface.test.ts:22` | row, remove |
| 4 | pin | `tests/surface/removed-surface.test.ts:42` | reason `data` |
| 5 | pin | `tests/surface/removed-surface.test.ts:47` | row, remove |
| 6 | pin | `tests/surface/removed-surface.test.ts:68` | row, remove |
| 7 | mixed | `tests/surface/removed-surface.test.ts:99` | row, update |
| 8 | pin | `tests/surface/removed-surface.test.ts:115` | row, update |
| 9 | pin | `tests/surface/removed-surface.test.ts:137` | row, remove |
| 10 | pin | `tests/surface/removed-surface.test.ts:154` | row, update |
| 11 | pin | `tests/surface/removed-surface.test.ts:177` | row, remove |
| 12 | pin | `tests/surface/removed-surface.test.ts:188` | row, update |
| 13 | mixed | `tests/surface/review-bench-export.test.ts:117` | reason `data` |
| 14 | mixed | `tests/surface/review-bench-export.test.ts:144` | reason `data` |
| 15 | mixed | `tests/surface/review-bench-export.test.ts:155` | reason `data` |
| 16 | mixed | `tests/surface/review-bench-export.test.ts:178` | reason `data` |
| 17 | mixed | `tests/surface/review-bench-export.test.ts:202` | reason `data` |
| 18 | mixed | `tests/surface/review-bench-export.test.ts:221` | reason `data` |
| 19 | mixed | `tests/surface/review-bench-export.test.ts:237` | reason `data` |
| 20 | mixed | `tests/surface/review-bench-export.test.ts:268` | reason `data` |
| 21 | mixed | `tests/surface/review-bench-export.test.ts:279` | reason `data` |
| 22 | mixed | `tests/surface/review-bench-export.test.ts:293` | reason `data` |
| 23 | mixed | `tests/surface/review-bench-export.test.ts:306` | reason `data` |
| 24 | mixed | `tests/surface/review-bench-export.test.ts:326` | reason `data` |
| 25 | mixed | `tests/surface/review-bench-export.test.ts:346` | reason `data` |
| 26 | mixed | `tests/surface/review-bench-export.test.ts:365` | reason `data` |
| 27 | mixed | `tests/surface/review-bench-export.test.ts:387` | reason `data` |
| 28 | mixed | `tests/surface/review-bench-export.test.ts:408` | reason `data` |
| 29 | mixed | `tests/surface/review-bench-export.test.ts:424` | reason `data` |
| 30 | mixed | `tests/surface/review-bench-export.test.ts:443` | reason `data` |
| 31 | mixed | `tests/surface/review-bench-export.test.ts:457` | reason `data` |
| 32 | mixed | `tests/surface/review-bench-export.test.ts:471` | reason `data` |
| 33 | mixed | `tests/surface/review-bench-export.test.ts:505` | reason `data` |
| 34 | mixed | `tests/surface/review-bench-export.test.ts:527` | reason `data` |
| 35 | mixed | `tests/surface/review-bench-export.test.ts:556` | reason `data` |
| 36 | mixed | `tests/surface/review-bench-export.test.ts:604` | reason `data` |
| 37 | mixed | `tests/surface/review-bench-export.test.ts:626` | reason `data` |
| 38 | mixed | `tests/surface/review-bench-export.test.ts:639` | reason `data` |
| 39 | mixed | `tests/surface/review-bench-export.test.ts:653` | reason `data` |
| 40 | mixed | `tests/surface/review-bench-export.test.ts:679` | reason `data` |
| 41 | mixed | `tests/surface/review-bench-export.test.ts:691` | reason `data` |
| 42 | mixed | `tests/surface/review-bench-export.test.ts:731` | reason `data` |
| 43 | mixed | `tests/surface/review-bench-export.test.ts:750` | reason `data` |
| 44 | mixed | `tests/surface/review-bench-export.test.ts:780` | reason `data` |
| 45 | mixed | `tests/surface/review-bench-export.test.ts:809` | reason `data` |
| 46 | mixed | `tests/surface/review-bench-export.test.ts:822` | reason `data` |
| 47 | mixed | `tests/surface/review-bench-export.test.ts:842` | reason `data` |
| 48 | mixed | `tests/surface/review-bench-export.test.ts:867` | reason `data` |
| 49 | mixed | `tests/surface/review-bench-export.test.ts:905` | reason `data` |
| 50 | mixed | `tests/surface/review-bench-export.test.ts:926` | row, update |
| 51 | mixed | `tests/surface/review-bench-formal-command.test.ts:101` | reason `data` |
| 52 | mixed | `tests/surface/review-bench-formal-command.test.ts:137` | reason `data` |
| 53 | mixed | `tests/surface/review-bench-formal-command.test.ts:151` | reason `data` |
| 54 | mixed | `tests/surface/review-bench-order-pre.test.ts:98` | reason `data` |
| 55 | mixed | `tests/surface/review-bench-order-pre.test.ts:154` | reason `data` |
| 56 | mixed | `tests/surface/review-bench-order-pre.test.ts:216` | reason `data` |
| 57 | mixed | `tests/surface/review-bench-rounds.test.ts:115` | reason `data` |
| 58 | mixed | `tests/surface/review-bench-rounds.test.ts:135` | reason `data` |
| 59 | mixed | `tests/surface/review-bench-rounds.test.ts:190` | reason `data` |
| 60 | mixed | `tests/surface/review-bench-rounds.test.ts:246` | reason `data` |
| 61 | mixed | `tests/surface/review-bench.test.ts:135` | reason `data` |
| 62 | mixed | `tests/surface/review-bench.test.ts:151` | reason `data` |
| 63 | mixed | `tests/surface/review-bench.test.ts:171` | reason `data` |
| 64 | mixed | `tests/surface/review-bench.test.ts:213` | reason `data` |
| 65 | mixed | `tests/surface/review-bench.test.ts:258` | reason `data` |
| 66 | mixed | `tests/surface/review-bench.test.ts:295` | reason `data` |
| 67 | mixed | `tests/surface/review-bench.test.ts:330` | reason `data` |
| 68 | mixed | `tests/surface/review-bench.test.ts:356` | reason `data` |
| 69 | mixed | `tests/surface/review-bench.test.ts:393` | reason `data` |
| 70 | mixed | `tests/surface/review-bench.test.ts:428` | reason `data` |
| 71 | mixed | `tests/surface/review-bench.test.ts:507` | reason `shared` |
| 72 | mixed | `tests/surface/review-bench.test.ts:531` | reason `data` |
| 73 | mixed | `tests/surface/review-bench.test.ts:556` | reason `data` |
| 74 | pin | `tests/surface/review-bench.test.ts:572` | row, remove |
| 75 | mixed | `tests/surface/review-bench.test.ts:593` | reason `data` |
| 76 | mixed | `tests/surface/review-bench.test.ts:651` | reason `data` |
| 77 | mixed | `tests/surface/review-bench.test.ts:689` | reason `data` |
| 78 | mixed | `tests/surface/review-bench.test.ts:714` | reason `data` |
| 79 | mixed | `tests/surface/review-bench.test.ts:729` | reason `data` |
| 80 | mixed | `tests/surface/review-bench.test.ts:746` | reason `data` |
| 81 | mixed | `tests/surface/review-bench.test.ts:768` | reason `data` |
| 82 | mixed | `tests/surface/review-bench.test.ts:817` | reason `data` |
| 83 | mixed | `tests/surface/review-bench.test.ts:837` | reason `data` |
| 84 | mixed | `tests/surface/review-bench.test.ts:867` | reason `data` |
| 85 | mixed | `tests/surface/review-bench.test.ts:923` | reason `data` |
| 86 | mixed | `tests/surface/review-bench.test.ts:946` | reason `data` |
| 87 | mixed | `tests/surface/review-bench.test.ts:981` | reason `data` |
| 88 | mixed | `tests/surface/review-bench.test.ts:1026` | reason `data` |
| 89 | mixed | `tests/surface/review-bench.test.ts:1053` | reason `data` |
| 90 | mixed | `tests/surface/review-bench.test.ts:1070` | reason `data` |
| 91 | mixed | `tests/surface/review-bench.test.ts:1097` | reason `data` |
| 92 | mixed | `tests/surface/review-bench.test.ts:1115` | reason `data` |
| 93 | mixed | `tests/surface/review-bench.test.ts:1144` | reason `data` |
| 94 | mixed | `tests/surface/review-bench.test.ts:1171` | reason `data` |
| 95 | mixed | `tests/surface/review-bench.test.ts:1207` | reason `data` |
| 96 | mixed | `tests/surface/review-bench.test.ts:1247` | reason `data` |
| 97 | mixed | `tests/surface/review-bench.test.ts:1269` | reason `data` |
| 98 | mixed | `tests/surface/review-bench.test.ts:1289` | row, update |
| 99 | mixed | `tests/surface/review-bench.test.ts:1294` | reason `data` |
| 100 | pin | `tests/surface/reviewer-env.test.ts:111` | row, remove |
| 101 | pin | `tests/surface/templates.test.ts:114` | row, remove |
| 102 | mixed | `tests/surface/templates.test.ts:136` | reason `data` |
| 103 | mixed | `tests/surface/templates.test.ts:224` | row, update |
| 104 | mixed | `tests/surface/templates.test.ts:245` | row, update |
| 105 | pin | `tests/surface/templates.test.ts:267` | row, remove |
| 106 | mixed | `tests/surface/templates.test.ts:282` | row, update |
| 107 | mixed | `tests/surface/templates.test.ts:302` | row, update |
| 108 | pin | `tests/surface/templates.test.ts:326` | row, remove |
| 109 | pin | `tests/surface/templates.test.ts:342` | row, remove |
| 110 | mixed | `tests/surface/templates.test.ts:389` | reason `shared` |
| 111 | pin | `tests/surface/templates.test.ts:397` | row, remove |
| 112 | mixed | `tests/surface/templates.test.ts:625` | reason `shared` |
| 113 | pin | `tests/surface/templates.test.ts:689` | row, remove |
| 114 | pin | `tests/surface/templates.test.ts:734` | row, remove |
| 115 | pin | `tests/surface/templates.test.ts:801` | row, remove |
| 116 | mixed | `tests/surface/templates.test.ts:860` | reason `shared` |
| 117 | pin | `tests/surface/templates.test.ts:882` | row, remove |
| 118 | mixed | `tests/surface/templates.test.ts:948` | reason `shared` |
| 119 | mixed | `tests/surface/test-audit.test.ts:118` | reason `excluded` |
| 120 | pin | `tests/surface/test-audit.test.ts:176` | reason `excluded` |
| 121 | pin | `tests/surface/test-audit.test.ts:190` | reason `excluded` |
| 122 | mixed | `tests/surface/text-inventory.test.ts:53` | reason `data` |
| 123 | mixed | `tests/surface/text-inventory.test.ts:85` | reason `data` |
| 124 | mixed | `tests/surface/text-inventory.test.ts:450` | reason `data` |
| 125 | mixed | `tests/surface/tsconfig-gate.test.ts:23` | row, update |
| 126 | pin | `tests/surface/unattended.test.ts:21` | row, remove |
| 127 | pin | `tests/surface/unattended.test.ts:57` | row, remove |
| 128 | pin | `tests/surface/unattended.test.ts:67` | row, update |
| 129 | pin | `tests/surface/unattended.test.ts:82` | row, remove |
| 130 | pin | `tests/surface/unattended.test.ts:94` | row, remove |
| 131 | pin | `tests/surface/verifier-binding.test.ts:305` | row, remove |
| 132 | pin | `tests/surface/verifier.test.ts:229` | row, remove |
| 133 | pin | `tests/surface/verifier.test.ts:482` | row, remove |

## PR summary
### What
The test audit lists the prose pins of range 5, from the test file after `tests/surface/readme.test.ts` to the last test file. Each finder candidate there has a `prose-pin` row or a one-line reason.

### Why / Intent
Closes #516

Rows 5 of 5: every candidate the finder printed for a range at the base commit of that range's card, and every test that card's supplemental search added, now has a row or a reason. A test added to a range later is a follow-up. The class needs owner-approvable rows before any prose pin is removed.

### How / Behaviour
New rows join `docs/reliability/test-audit.json`, and the table renders them. `docs/reliability/test-audit.md` gains the block of range 5 under Candidates with no row.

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
Card T0-PROSE-PIN-ROWS-5, issue 516.

### Docs
`docs/reliability/test-audit.md` gains the block of range 5. The fragment `changelog.d/T0-PROSE-PIN-ROWS-5.md` records the change.
