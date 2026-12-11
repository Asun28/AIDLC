---
id: T0-PROSE-PIN-ROWS-1
title: "The test audit gives each candidate prose pin of range 1, from the first test file to `tests/scenarios/fault-points.test.ts`, a `prose-pin` row or a one-line reason, by fixed row rules (issue 516, rows 1 of 5)"
status: todo
branch: T0-PROSE-PIN-ROWS-1
worktree: D:\wt\AIDLC\T0-PROSE-PIN-ROWS-1
allow_paths:
  - docs/reliability/test-audit.json
  - docs/reliability/test-audit.md
  - changelog.d/T0-PROSE-PIN-ROWS-1.md
  - specs/tasks/T0-PROSE-PIN-ROWS-1.md
dod_command: npm run typecheck && node --test tests/surface/test-audit.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For each line that `node scripts/prose-pins.ts` prints at the card's base commit for a file of range 1, the card shall add one row to `docs/reliability/test-audit.json` or name the candidate in one reason line, not both.
  - R2. Each new row shall have the file and the literal name of its test, the class `prose-pin` and `coveredBy` `none`.
  - R3. Each new row's `evidence` shall have the form of field rule E, with the arm lines of the arm rules.
  - R4. A new row shall propose `remove` when its evidence names no other arm and, for a finder candidate, the finder kind is `pin`; it shall propose `update` otherwise.
  - R5. A test shall get a reason line, not a row, when a reason rule applies, and its code shall be the first that applies in the order of the reason rules.
  - R6. Under Prose pins after Candidate search, `docs/reliability/test-audit.md` shall gain the subsection Candidates with no row, which states (a) that each row card adds a block for its range, (b) one reason per test with no row, (c) how a line names tests, and (d) the four reason codes.
  - R7. The subsection shall hold a block for range 1 that names the range by its boundaries, the card, the finder commit, the counts of candidates, kinds, rows and reasons, and the count of tests the supplemental search adds, then one reason line per file, code and source.
  - R8. The card shall run supplemental search steps S1 to S5 over range 1, and give a row or a reason to each test they find that the finder does not list and that reads a prose file of the repository.
  - R9. Rows by class shall give the count of each class in the JSON file, and the table between the two markers shall stay the rendering of the JSON file.
  - R10. The rows and `commit` of main shall stay unchanged; the new rows shall follow them, first the finder candidates in the finder's order, then the tests the supplemental search adds, by file and call line.
  - R11. `changelog.d/T0-PROSE-PIN-ROWS-1.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/test-audit.test.ts` passes unchanged: each new row names an existing test by its literal name, the schema and the remove rule accept each row, and the table is the rendering of the JSON file. [R2] [R9] [dod arm 2]
  - 2. Reviewer check C1, mechanical: each finder line of range 1 at the base commit matches one new row or one reason line, none matches both, the tests the supplemental search adds match the rest, and the block counts equal the matches. [R1] [R7] [R10]
  - 3. Reviewer check C2 for each new row: the fields follow the field rules, and the arm lines follow the arm rules. [R2] [R3] [R4]
  - 4. Reviewer check C3 for each reason line: each test it names meets the rule of its code and no earlier rule. [R5]
  - 5. Reviewer-verified against the diff: the subsection makes statements (a) to (d) of R6, and Rows by class, the rows of main and `commit` are as R9 and R10 state. [R6] [R9] [R10]
  - 6. Attempt evidence records, for each of S1 to S5, the command, its hit count and each test it adds with its row or reason. [R8]
  - 7. The fragment is one line that states the deliverable, and `tests/surface/changelog-fragments.test.ts` passes. [R11] [dod arm 2]
  - 8. The typecheck and `npm run check:tree` pass; `check:tree` runs `tests/surface/test-audit.test.ts`. [dod arm 1]
depends_on: [T0-PROSE-PIN-FINDER]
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
  - "a test outside range 1, or a test added to range 1 after the card's base commit: a follow-up issue"
  - "a change to the finder, to its output, or to the line it prints for a file that holds U+2028 or U+2029: a follow-up"
  - "a change to the rules of Prose pins or Candidate search, or a reason code beyond the four of R6"
  - "a test that checks that the rows cover the finder list: no test changes"
  - "the top-level `commit` of `docs/reliability/test-audit.json`: it records the search of T1-TEST-AUDIT-LIST (T0-PROSE-PIN-CLASS non_goals)"
hygiene: "Issue 516, owner decision of 2026-11-27; the class is merged (T0-PROSE-PIN-CLASS, PR 1021) and the finder is T0-PROSE-PIN-FINDER. Owner approval of the five row-card budgets: \"1 appeove\", in session on 2026-12-11. Prototype on a scratch worktree detached at 43223b35, with the finder prototype `scripts/prose-pins.ts` and its doc subsection staged as the base: 120 candidates, 47 rows (39 remove, 8 update), 73 candidates in 19 reason lines; S1 to S5 add no test. Each row was read against its test before drafting (docs/LESSONS.md, T1-BUG-PROPERTY-INDEX). `git diff --numstat`: JSON 376 added, md 81 added 1 deleted, fragment 1: 459 lines; budget 580 adds 26%. The per-row figure 580 / 47 = 12.3 lines sets the budgets of rows 2 to 5, each at or below the budget the owner approved. 47 rows is under the 60-row split threshold. Codex gpt-6-astra round 1: NOT YET on all five and on convergence; required changes taken: supplemental tests get evidence, order and counts of their own and `unnamed` covers registrations the audit test cannot name (A); rule 2 overrides rule 1 and `shared` needs an other arm (B); an assertion in a helper counts at its call line (C); S1 to S5 bound the search (D); row 5 states completeness per range base (E). Round 2: NOT YET only for one reason line per file, code and source; taken. Round 3: AGREE on all five and on convergence."
---

# T0-PROSE-PIN-ROWS-1

Issue: 516 (rows 1 of 5; ranges 2 to 5 follow in T0-PROSE-PIN-ROWS-2 to -5)

## Deliverable
Each candidate prose pin of range 1 has a `prose-pin` row in `docs/reliability/test-audit.json` or a one-line reason in `docs/reliability/test-audit.md`.

## Context
T0-PROSE-PIN-CLASS defined the class `prose-pin` and the mixed-test rule. T0-PROSE-PIN-FINDER added `scripts/prose-pins.ts`, which lists the candidates, and the subsection Candidate search. Five row cards cover the tracked `tests/**/*.test.ts` files in the order the script sorts them (code-unit order). Range 1 is every such file from the first to `tests/scenarios/fault-points.test.ts`. A file added later falls in the range its path sorts into. All five cards edit the same two files, so each depends on the one before.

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
Run each step over the test files of range 1. An import line is not a hit. A hit finds a test when it shows the test, or code it calls, reading a prose file of the repository; the Attempt evidence counts the other hits. Completing S1 to S5 meets R8.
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
- C1. Run `node scripts/prose-pins.ts` at the base commit and keep the lines whose file is in range 1. Each kept line matches one new row by file and name, or one reason line of the range-1 block by file and call line. The finder line can exceed the call line by the count of U+2028 and U+2029 characters above the call (2 files in range 1 at 43223b35). No candidate matches both. The rows with `Supplemental search.` and the reason lines marked `(supplemental)` match the tests that the Attempt evidence lists for S1 to S5. The block counts equal the matches.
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
| Finder prototype at 43223b35, by the copy in the scratch worktree | 548 candidates (200 `pin`, 348 `mixed`), the counts of af047a92; range 1: 175 files, 120 candidates, 44 `pin`, 76 `mixed` |
| Prototype rows and reasons | 47 rows: 39 `remove`, 8 `update`; 73 reasons in 19 lines: 64 `data`, 5 `unnamed`, 4 `shared`, 0 `excluded` (`_local/issue-cards-2026-12-11f/516-rows/rows1-spec.mjs`) |
| Prototype diff, `git diff --numstat` against the staged finder base | JSON 376 added; md 81 added, 1 deleted; fragment 1 added: 459 lines (`proto-rows1.diff`) |
| The DoD command in the scratch worktree with this card in place | exit 0; check:tree tests 460, pass 460; DoD tests 8, pass 8 (`dod-rows1.txt`) |
| `cards validate --worktree --card T0-PROSE-PIN-ROWS-1` in the scratch worktree | exit 0; `"ok": true`, no blocking finding; one warn `[CARD-TIER] tier=S` |
| S1 | 57 hits; each lists `src/`, a temporary directory, a state directory or a fixture; none lists a prose directory of the repository |
| S2 | 814 hits; each outside a candidate's call is a value, a message, a fixture file or a constant that a listed candidate reads (`supp1.txt`) |
| S3 | 112 hits; none reads a prose path from the environment or a file |
| S4 | 0 hits besides import lines |
| S5 | 210 hits; 5 are finder candidates (`unnamed`); in the files where S2 has a hit outside a candidate's call, the loop values and the factory `row` of `tests/scenarios/dod-receipt-required.test.ts` pass no prose path of the repository |
| Finder line against file line | 19 candidates in `tests/infra/github-ship.test.ts` and `tests/scenarios/dod-receipt-required.test.ts`: the finder prints the TypeScript line, which counts U+2028 and U+2029 as line ends |
| Codex gpt-6-astra | round 1 NOT YET on all five and on convergence, five required changes, all taken (`answer-1.txt`); round 2 NOT YET for one change, a reason line per file, code and source, taken (`answer-2.txt`); round 3 AGREE on all five and on convergence (`answer-3.txt`) |

## PR summary
### What
The test audit lists the prose pins of range 1, from the first test file to `tests/scenarios/fault-points.test.ts`. Each finder candidate there has a `prose-pin` row or a one-line reason.

### Why / Intent
Part of #516 (rows 1 of 5). The class needs owner-approvable rows before any prose pin is removed.

### How / Behaviour
47 rows join `docs/reliability/test-audit.json`, and the table renders them. `docs/reliability/test-audit.md` gains the subsection Candidates with no row, with the reason codes and the block of range 1.

### System impact
No code or test changes. The four rows of main and the top-level `commit` stay.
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
Evidence and verification limits: The DoD passed on Windows. CI runs the full suite and the build.

### Risk
Low. Data and doc only.
Failure and detection: A wrong row shows in the reviewer checks; no test changes until the owner approves rows.
Rollback and state recovery: Revert the commit. No stored state changes.

### Ownership
Card T0-PROSE-PIN-ROWS-1, issue 516.

### Docs
`docs/reliability/test-audit.md` gains the subsection Candidates with no row. The fragment `changelog.d/T0-PROSE-PIN-ROWS-1.md` records the change.
