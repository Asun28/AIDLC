---
id: T0-PROSE-PIN-ROWS-2
title: "The test audit gives each candidate prose pin of range 2, from the test file after `tests/scenarios/fault-points.test.ts` to `tests/scenarios/t0-flow.test.ts`, a `prose-pin` row or a one-line reason, by fixed row rules (issue 516, rows 2 of 5)"
status: merged
branch: T0-PROSE-PIN-ROWS-2
worktree: D:\wt\AIDLC\T0-PROSE-PIN-ROWS-2
allow_paths:
  - docs/reliability/test-audit.json
  - docs/reliability/test-audit.md
  - changelog.d/T0-PROSE-PIN-ROWS-2.md
  - specs/tasks/T0-PROSE-PIN-ROWS-2.md
dod_command: npm run typecheck && node --test tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For each line that `node scripts/prose-pins.ts` prints at the card's base commit for a file of range 2, the card shall add one row to `docs/reliability/test-audit.json` or name the candidate in one reason line, not both.
  - R2. Each new row shall have the file and the literal name of its test, the class `prose-pin` and `coveredBy` `none`.
  - R3. Each new row's `evidence` shall have the form of field rule E, with the arm lines of the arm rules.
  - R4. A new row shall propose `remove` when its evidence names no other arm and, for a finder candidate, the finder kind is `pin`; it shall propose `update` otherwise.
  - R5. A test shall get a reason line, not a row, when a reason rule applies, and its code shall be the first that applies in the order of the reason rules.
  - R6. Under Candidates with no row, after the block of range 1, `docs/reliability/test-audit.md` shall gain a block for range 2 that names the range by its boundaries, the card, the finder commit, the counts of candidates, kinds, rows and reasons, and the count of tests the supplemental search adds, then one reason line per file, code and source.
  - R7. The card shall run supplemental search steps S1 to S5 over range 2, and give a row or a reason to each test they find that the finder does not list and that reads a prose file of the repository.
  - R8. Rows by class shall give the count of each class in the JSON file, and the table between the two markers shall stay the rendering of the JSON file.
  - R9. The rows and `commit` of main shall stay unchanged; the new rows shall follow them, first the finder candidates in the finder's order, then the tests the supplemental search adds, by file and call line.
  - R10. `changelog.d/T0-PROSE-PIN-ROWS-2.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/test-audit.test.ts` passes unchanged: each new row names an existing test by its literal name, the schema and the remove rule accept each row, and the table is the rendering of the JSON file. [R2] [R8] [dod arm 2]
  - 2. Reviewer check C1, mechanical: each finder line of range 2 at the base commit matches one new row or one reason line, none matches both, the tests the supplemental search adds match the rest, and the block counts equal the matches. [R1] [R6] [R9]
  - 3. Reviewer check C2 for each new row: the fields follow the field rules, and the arm lines follow the arm rules. [R2] [R3] [R4]
  - 4. Reviewer check C3 for each reason line: each test it names meets the rule of its code and no earlier rule. [R5]
  - 5. Reviewer-verified against the diff: the block of range 2 follows the block of range 1 and makes the statements of R6, and Rows by class, the rows of main and `commit` are as R8 and R9 state. [R6] [R8] [R9]
  - 6. Attempt evidence records, for each of S1 to S5, the command, its hit count and each test it adds with its row or reason. [R7]
  - 7. The fragment is one line that states the deliverable, and `tests/surface/changelog-fragments.test.ts` passes. [R10] [dod arm 2]
  - 8. The typecheck and `npm run check:tree` pass; `check:tree` runs `tests/surface/test-audit.test.ts`. [dod arm 1]
depends_on: [T0-PROSE-PIN-FINDER, T0-PROSE-PIN-ROWS-1]
budget: 540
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
  - "a test outside range 2, or a test added to range 2 after the card's base commit: a follow-up issue"
  - "a change to the rows or reason lines of another range, or a new search of a range whose card has merged"
  - "a change to the finder, to its output, or to the line it prints for a file that holds U+2028 or U+2029: a follow-up"
  - "a change to the rules of Prose pins, Candidate search or Candidates with no row, or a reason code beyond the four there"
  - "a test that checks that the rows cover the finder list: no test changes"
  - "the top-level `commit` of `docs/reliability/test-audit.json`: it records the search of T1-TEST-AUDIT-LIST (T0-PROSE-PIN-CLASS non_goals)"
hygiene: "Issue 516, owner decision of 2026-11-27; the class is T0-PROSE-PIN-CLASS (PR 1021), the finder T0-PROSE-PIN-FINDER, and the reason codes come from T0-PROSE-PIN-ROWS-1. Owner approval of the five row-card budgets: \"1 appeove\", in session on 2026-12-11. Budget 540: the T0-PROSE-PIN-ROWS-1 figure of 12.3 lines per row (budget 580 for 47 prototype rows, its 459-line diff plus 26%) times the 44 rows expected here (85% of 42 `pin` and 20% of 43 `mixed` candidates at 43223b35); at or below the 580 lines the owner approved. Registration gate: prototype this range as T0-PROSE-PIN-ROWS-1 did, read each row against its test (docs/LESSONS.md, T1-BUG-PROPERTY-INDEX), and replace the expected counts in Draft evidence with the measured rows, reasons, supplemental results and diff. A measured diff plus 20% above 580 lines, or more than 60 rows, goes to the owner (a budget, or a split by file range). Codex gpt-6-astra round 1 on the five drafts: NOT YET; its required changes A to E are taken in the rules this card shares with T0-PROSE-PIN-ROWS-1. Round 2: NOT YET only for one reason line per file, code and source; taken. Round 3: AGREE on all five and on convergence."
---

# T0-PROSE-PIN-ROWS-2

Issue: 516 (rows 2 of 5)

## Deliverable
Each candidate prose pin of range 2 has a `prose-pin` row in `docs/reliability/test-audit.json` or a one-line reason in `docs/reliability/test-audit.md`.

## Context
T0-PROSE-PIN-CLASS defined the class `prose-pin` and the mixed-test rule. T0-PROSE-PIN-FINDER added `scripts/prose-pins.ts`, which lists the candidates, and the subsection Candidate search. T0-PROSE-PIN-ROWS-1 added the subsection Candidates with no row, with the four reason codes. Five row cards cover the tracked `tests/**/*.test.ts` files in the order the script sorts them (code-unit order). Range 2 is every such file after `tests/scenarios/fault-points.test.ts`, up to and including `tests/scenarios/t0-flow.test.ts`. A file added later falls in the range its path sorts into. All five cards edit the same two files, so each depends on the one before.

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
Run each step over the test files of range 2. An import line is not a hit. A hit finds a test when it shows the test, or code it calls, reading a prose file of the repository; the Attempt evidence counts the other hits. Completing S1 to S5 meets R7.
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
- C1. Run `node scripts/prose-pins.ts` at the base commit and keep the lines whose file is in range 2. Each kept line matches one new row by file and name, or one reason line of the range-2 block by file and call line. The finder line can exceed the call line by the count of U+2028 and U+2029 characters above the call. No candidate matches both. The rows with `Supplemental search.` and the reason lines marked `(supplemental)` match the tests that the Attempt evidence lists for S1 to S5. The block counts equal the matches.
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
| Finder prototype at 43223b35 | range 2: 76 files, 85 candidates, 42 `pin`, 43 `mixed` |
| Expected rows and reasons (issue 516 follow-ups) | 44 rows, 41 reasons; estimates until the range prototype |
| Budget | 540 = 12.3 x 44, rounded to 10; approved 580 |
| Range prototype, S1 to S5 and measured diff | registration gate (hygiene) |

## Attempt evidence
Base `46f63822` (origin/main at PREPARE). Between the draft prototype base `43223b35` and `46f63822`, no range-2 file changed: the finder lists the same 85 range-2 candidates, kinds and names as the draft prototype.

| Check | Result |
|---|---|
| Finder at `46f63822`, `node scripts/prose-pins.ts` | exit 0; 550 lines; range 2 (76 files, `tests/scenarios/finding-identity.test.ts` to `tests/scenarios/t0-flow.test.ts`): 85 candidates, 42 `pin`, 43 `mixed`. No range-2 file holds U+2028 or U+2029, so each finder line is the `git grep -n` call line. |
| C1, candidate to row or reason (script over the written JSON and md files) | 85 candidates: 41 rows, 44 reason entries in 10 lines; 0 match both, 0 match neither, 0 rows left unmatched; rows in finder order; the kind in each row's E equals the finder kind; block counts equal the matches. Table below. |
| C2, arm ranges (TypeScript AST over each row's test) | every `assert` call and every call to a same-file helper holding an `assert` (`section` of `tests/scenarios/review-release.test.ts` and `tests/scenarios/review-resolve.test.ts`) lies inside the named range; no range lies outside its test. E form and A checked by pattern on all 41 rows. |
| Changelog source of each row (same script: the test body and the same-file helpers it calls) | 35 rows name `CHANGELOG.md`: 34 read `changelogSince010` of `tests/infra/changelog.ts` (from `## Unreleased` down to the 0.1.0 heading), directly or through `unreleasedOf`, `placed`, `missingDocText`; `tests/scenarios/ship-throw.test.ts:242` reads the whole file. 3 rows name `CHANGELOG.md Unreleased`: `tests/scenarios/finding-repro.test.ts:232` (line 238) and the two `placed` rows of `tests/scenarios/review-r3-wait.test.ts` (lines 285-287) slice from `## Unreleased` to the next `## ` heading. The other 3 rows read only `docs/OPERATIONS.md`. |
| Rows | 41: 41 `remove` (all `pin`, `Other arms: none`), 0 `update` |
| Reasons | 44 in 10 lines: 41 `data`, 3 `unnamed`, 0 `shared`, 0 `excluded`. The 43 `mixed` candidates read card, intent or lesson files that the test writes into a fixture checkout or a temporary repository; `tests/scenarios/review-no-run.test.ts:150` and `:160` have template names, so `unnamed` comes first. |
| S1 `git grep -n -E 'readdirSync\|opendirSync\|globSync\|\.readdir\(' -- <76 files>` | 55 hits, 17 import lines, 38 others; each lists a state directory, a temporary directory, `src/loop`, `.review/` or a review-queue directory, or replaces `fs.readdirSync` in a stub; none lists a prose directory of the repository. Adds 0 tests. |
| S2 `git grep -n -E 'README\.md\|CHANGELOG\|changelog\.d\|OPERATIONS\|ARCHITECTURE\|LESSONS\|DELIVERY-OPS\|THIRD-PARTY\|(^\|[^A-Za-z])(docs\|specs\|intent\|plans)([^A-Za-z]\|$)' -- <76 files>` | 363 hits, 0 import lines, 168 inside a candidate's call; the 195 others are constants and helpers that a listed candidate reads, operation-intent words, plan and card paths passed as values, request texts, scripted git output, comments, or files written into a fixture checkout. Issue 1031 form, a bracketed string key: `git grep -n -E "[A-Za-z_]\[['\"\`](readFileSync\|readFile\|readdirSync\|openSync\|createReadStream)['\"\`]\]"` has 9 hits (`tests/scenarios/goal-owed.test.ts:47`, `tests/scenarios/goal-update.test.ts:32`, `:40`, `tests/scenarios/journal-lock-refusal.test.ts:36`, `:40`, `:62`, `tests/scenarios/prod-gate-generation.test.ts:91`, `:92`, `:100`); each saves or replaces an `fs` function in a fault stub and reads no prose file. Adds 0 tests. |
| S3 `git grep -n -E 'process\.env\|readFileSync\((path\.)?(join\|resolve)\([A-Za-z_]+\)' -- <76 files>` | 72 hits, all `process.env` (2 inside candidate calls); each passes or restores an environment variable, a state directory or a git setting; none reads a prose file. Adds 0 tests. |
| S4 `git grep -n -E '(^\|[^A-Za-z_.])(it\|test)\.(skip\|only\|todo\|each)\(\|[=:,(]\s*(it\|test)\s*[,;)]' -- <76 files>` | 3 hits: 2 `import` lines from `node:test`, and `tests/scenarios/t0-flow.test.ts:2095` (the text `source: test)` inside candidate `:2090`), which registers no test. Adds 0 tests. |
| S5 `git grep -n -E "(^\|[^A-Za-z_.])(it\|test)\(\s*[^'\"[:space:]]" -- <76 files>` | 38 hits; 3 are finder candidates (`unnamed`); in the files where S2 has a hit outside the candidates' calls (`tests/scenarios/intake-target.test.ts`, `journal-owed.test.ts`, `merge-unconfirmed.test.ts`, `op-intent-dup.test.ts`, `project-cards-narration.test.ts`, `release.test.ts`), the loop values are request texts, commands, rows, statuses, card ids and labels, and none passes a prose path of the repository. Adds 0 tests. |
| DoD `npm run typecheck && node --test tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts` | exit 0; typecheck clean; `check:tree` in the typecheck: tests 466, pass 466; DoD tests 8, pass 8 (`tests/surface/prose-pins.test.ts`, which names the md file in a comment: tests 2, pass 2) |
| `git diff --numstat` outside the card file | JSON 328 added; md 57 added, 1 deleted; fragment 1 added: 387 of 540 |

Acceptance items:

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/test-audit.test.ts` (in the DoD) | pass |
| 2 | C1 script over the finder list and the written files (table below) | 85 matched: 41 rows, 44 reasons; 0 both, 0 neither; S1 to S5 add 0 tests; block counts equal |
| 3 | C2 script (arm ranges), the E pattern and the changelog source check over all 41 rows | 0 errors; A is `remove` only for `pin` with `Other arms: none` |
| 4 | Each reason line read against its tests; the first rule applies (3 `unnamed` names are templates) | 10 lines checked |
| 5 | Diff of `docs/reliability/test-audit.md` and the JSON file | range-2 block right after the range-1 block; Rows by class `prose-pin` 88; 4 main rows, 47 range-1 rows and `commit` unchanged and first |
| 6 | S1 to S5 rows above | commands, hit counts, 0 tests added |
| 7 | `node --test tests/surface/changelog-fragments.test.ts` (in the DoD) | pass |
| 8 | `npm run typecheck`, which runs `npm run check:tree` | exit 0; check:tree 466 of 466 |

C1 table (finder order; `#` is the line of the range-2 finder list):

| # | kind | finder line | match |
|---|---|---|---|
| 1 | pin | `tests/scenarios/finding-repro.test.ts:232` | row, remove |
| 2 | pin | `tests/scenarios/goal-card-count.test.ts:109` | row, remove |
| 3 | pin | `tests/scenarios/goal-card-count.test.ts:120` | row, remove |
| 4 | mixed | `tests/scenarios/goal-card-reason.test.ts:35` | reason `data` |
| 5 | pin | `tests/scenarios/journal-owed.test.ts:527` | reason `unnamed` |
| 6 | mixed | `tests/scenarios/lesson-dup.test.ts:42` | reason `data` |
| 7 | mixed | `tests/scenarios/lesson-dup.test.ts:63` | reason `data` |
| 8 | pin | `tests/scenarios/lesson-dup.test.ts:122` | row, remove |
| 9 | pin | `tests/scenarios/merge-unconfirmed.test.ts:421` | row, remove |
| 10 | pin | `tests/scenarios/mutants-review.test.ts:365` | row, remove |
| 11 | mixed | `tests/scenarios/narration-quote.test.ts:65` | reason `data` |
| 12 | mixed | `tests/scenarios/narration-quote.test.ts:77` | reason `data` |
| 13 | mixed | `tests/scenarios/narration-quote.test.ts:90` | reason `data` |
| 14 | pin | `tests/scenarios/op-intent-dup.test.ts:354` | row, remove |
| 15 | pin | `tests/scenarios/op-intent-dup.test.ts:358` | row, remove |
| 16 | pin | `tests/scenarios/op-intent-dup.test.ts:362` | row, remove |
| 17 | pin | `tests/scenarios/op-intent-dup.test.ts:366` | row, remove |
| 18 | pin | `tests/scenarios/op-intent-dup.test.ts:370` | row, remove |
| 19 | pin | `tests/scenarios/r3-fallback.test.ts:758` | row, remove |
| 20 | pin | `tests/scenarios/repair-check.test.ts:85` | row, remove |
| 21 | pin | `tests/scenarios/review-admit-foreign.test.ts:225` | row, remove |
| 22 | pin | `tests/scenarios/review-admit-foreign.test.ts:229` | row, remove |
| 23 | pin | `tests/scenarios/review-admit-foreign.test.ts:233` | row, remove |
| 24 | pin | `tests/scenarios/review-admit-foreign.test.ts:237` | row, remove |
| 25 | pin | `tests/scenarios/review-admit-foreign.test.ts:241` | row, remove |
| 26 | pin | `tests/scenarios/review-admit-strand.test.ts:233` | row, remove |
| 27 | pin | `tests/scenarios/review-admit-strand.test.ts:237` | row, remove |
| 28 | pin | `tests/scenarios/review-admit-strand.test.ts:241` | row, remove |
| 29 | pin | `tests/scenarios/review-admit-strand.test.ts:245` | row, remove |
| 30 | pin | `tests/scenarios/review-admit-strand.test.ts:249` | row, remove |
| 31 | mixed | `tests/scenarios/review-no-run.test.ts:150` | reason `unnamed` |
| 32 | mixed | `tests/scenarios/review-no-run.test.ts:160` | reason `unnamed` |
| 33 | mixed | `tests/scenarios/review-no-run.test.ts:178` | reason `data` |
| 34 | mixed | `tests/scenarios/review-no-run.test.ts:189` | reason `data` |
| 35 | pin | `tests/scenarios/review-no-run.test.ts:225` | row, remove |
| 36 | pin | `tests/scenarios/review-no-run.test.ts:229` | row, remove |
| 37 | mixed | `tests/scenarios/review-r3-areas.test.ts:116` | reason `data` |
| 38 | mixed | `tests/scenarios/review-r3-areas.test.ts:122` | reason `data` |
| 39 | mixed | `tests/scenarios/review-r3-areas.test.ts:132` | reason `data` |
| 40 | mixed | `tests/scenarios/review-r3-areas.test.ts:139` | reason `data` |
| 41 | mixed | `tests/scenarios/review-r3-areas.test.ts:147` | reason `data` |
| 42 | mixed | `tests/scenarios/review-r3-areas.test.ts:160` | reason `data` |
| 43 | mixed | `tests/scenarios/review-r3-wait.test.ts:171` | reason `data` |
| 44 | mixed | `tests/scenarios/review-r3-wait.test.ts:220` | reason `data` |
| 45 | mixed | `tests/scenarios/review-r3-wait.test.ts:243` | reason `data` |
| 46 | pin | `tests/scenarios/review-r3-wait.test.ts:296` | row, remove |
| 47 | pin | `tests/scenarios/review-r3-wait.test.ts:300` | row, remove |
| 48 | pin | `tests/scenarios/review-release.test.ts:798` | row, remove |
| 49 | pin | `tests/scenarios/review-release.test.ts:805` | row, remove |
| 50 | pin | `tests/scenarios/review-resolve.test.ts:995` | row, remove |
| 51 | pin | `tests/scenarios/review-resolve.test.ts:1001` | row, remove |
| 52 | pin | `tests/scenarios/review-resolve.test.ts:1007` | row, remove |
| 53 | mixed | `tests/scenarios/second-pass.test.ts:124` | reason `data` |
| 54 | mixed | `tests/scenarios/second-pass.test.ts:135` | reason `data` |
| 55 | mixed | `tests/scenarios/second-pass.test.ts:151` | reason `data` |
| 56 | mixed | `tests/scenarios/second-pass.test.ts:165` | reason `data` |
| 57 | mixed | `tests/scenarios/second-pass.test.ts:177` | reason `data` |
| 58 | mixed | `tests/scenarios/second-pass.test.ts:193` | reason `data` |
| 59 | mixed | `tests/scenarios/second-pass.test.ts:205` | reason `data` |
| 60 | mixed | `tests/scenarios/second-pass.test.ts:220` | reason `data` |
| 61 | mixed | `tests/scenarios/second-pass.test.ts:233` | reason `data` |
| 62 | mixed | `tests/scenarios/second-pass.test.ts:254` | reason `data` |
| 63 | mixed | `tests/scenarios/second-pass.test.ts:274` | reason `data` |
| 64 | mixed | `tests/scenarios/second-pass.test.ts:288` | reason `data` |
| 65 | mixed | `tests/scenarios/second-pass.test.ts:301` | reason `data` |
| 66 | mixed | `tests/scenarios/second-pass.test.ts:315` | reason `data` |
| 67 | mixed | `tests/scenarios/second-pass.test.ts:335` | reason `data` |
| 68 | mixed | `tests/scenarios/second-pass.test.ts:350` | reason `data` |
| 69 | mixed | `tests/scenarios/second-pass.test.ts:392` | reason `data` |
| 70 | mixed | `tests/scenarios/second-pass.test.ts:406` | reason `data` |
| 71 | mixed | `tests/scenarios/second-pass.test.ts:432` | reason `data` |
| 72 | pin | `tests/scenarios/ship-throw.test.ts:242` | row, remove |
| 73 | mixed | `tests/scenarios/t0-flow.test.ts:35` | reason `data` |
| 74 | mixed | `tests/scenarios/t0-flow.test.ts:228` | reason `data` |
| 75 | mixed | `tests/scenarios/t0-flow.test.ts:2090` | reason `data` |
| 76 | mixed | `tests/scenarios/t0-flow.test.ts:2116` | reason `data` |
| 77 | mixed | `tests/scenarios/t0-flow.test.ts:3656` | reason `data` |
| 78 | pin | `tests/scenarios/t0-flow.test.ts:4037` | row, remove |
| 79 | pin | `tests/scenarios/t0-flow.test.ts:4102` | row, remove |
| 80 | pin | `tests/scenarios/t0-flow.test.ts:4261` | row, remove |
| 81 | pin | `tests/scenarios/t0-flow.test.ts:4500` | row, remove |
| 82 | pin | `tests/scenarios/t0-flow.test.ts:4635` | row, remove |
| 83 | pin | `tests/scenarios/t0-flow.test.ts:4727` | row, remove |
| 84 | pin | `tests/scenarios/t0-flow.test.ts:4929` | row, remove |
| 85 | pin | `tests/scenarios/t0-flow.test.ts:5012` | row, remove |

## PR summary
### What
The test audit lists the prose pins of range 2, from the test file after `tests/scenarios/fault-points.test.ts` to `tests/scenarios/t0-flow.test.ts`. Each finder candidate there has a `prose-pin` row or a one-line reason.
The 85 candidates give 41 rows, all `remove`, and 44 reasons in 10 lines. The supplemental search adds 0 tests.

### Why / Intent
Part of #516 (rows 2 of 5). The class needs owner-approvable rows before any prose pin is removed.

### How / Behaviour
New rows join `docs/reliability/test-audit.json`, and the table renders them. `docs/reliability/test-audit.md` gains the block of range 2 under Candidates with no row.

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
Card T0-PROSE-PIN-ROWS-2, issue 516.

### Docs
`docs/reliability/test-audit.md` gains the block of range 2. The fragment `changelog.d/T0-PROSE-PIN-ROWS-2.md` records the change.
