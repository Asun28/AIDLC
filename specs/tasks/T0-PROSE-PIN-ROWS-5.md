---
id: T0-PROSE-PIN-ROWS-5
title: "The test audit gives each candidate prose pin of range 5, from the test file after `tests/surface/readme.test.ts` to the last test file, a `prose-pin` row or a one-line reason, by fixed row rules (issue 516, rows 5 of 5)"
status: todo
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
