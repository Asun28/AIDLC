---
id: T0-SECOND-PASS-FOLLOWUP
title: "`bench/outcome/run.ts` prints `summary_second_pass_followup` unless `--no-history` is given: the decided formal second passes, their blocks, and each block once as cited file changed, all cited files unchanged, or unknown, from the `findings` and `finding_fixes` tables (issue 1143)"
status: merged
branch: T0-SECOND-PASS-FOLLOWUP
worktree: D:\wt\AIDLC\T0-SECOND-PASS-FOLLOWUP
allow_paths:
  - bench/outcome/views/40-history.sql
  - bench/outcome/README.md
  - tests/surface/outcome-history.test.ts
  - tests/surface/outcome-github.test.ts
  - changelog.d/T0-SECOND-PASS-FOLLOWUP.md
  - specs/tasks/T0-SECOND-PASS-FOLLOWUP.md
dod_command: npm run typecheck && node --test tests/surface/outcome-history.test.ts tests/surface/outcome-github.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `bench/outcome/views/40-history.sql` shall define `summary_second_pass_followup`, one row with the columns `second_passes`, `second_pass_blocks`, `cited_file_changed`, `cited_files_unchanged` and `unknown`, in that order.
  - R2. `second_passes` shall count the `review_decisions` rows with stage `formal`, `secondPass` true and outcome `pass` or `block`. `second_pass_blocks` shall count those of them with outcome `block`.
  - R3. The findings of a block shall be the `findings` rows with stage `formal`, `advisory` not true, the block's `goalId`, `cardId` and `candidateSha`, and `round` equal to the block's `decision`. The view shall join each finding to the `finding_fixes` row with its `goalId`, `cardId`, `id` and `candidateSha`, compared without letter case.
  - R4. The view shall count each block in exactly one column. IF a finding of the block has `changedAfter` `true`, THEN the block is `cited_file_changed`. IF not, and the block has a finding and each has `changedAfter` `false`, THEN it is `cited_files_unchanged`. Every other block shall be `unknown`.
  - R5. The view shall read only `review_decisions`, `findings` and `finding_fixes`. `history.ts`, `run.ts` and `ingest.ts` shall stay as on main, so the run makes no new git call. WHEN `--no-history` is given, `run.ts` shall print no `summary_second_pass_followup`.
  - R6. Every other view and its rows, `bench/outcome/summary.json`, `bench/outcome/escaped.json`, REVIEW.md, the configuration and the files under docs/reliability/ shall stay as on main.
  - R7. bench/outcome/README.md, section Views (`views/40-history.sql`), shall describe the view: its columns, the match of R3, the rule of R4, that it makes no git call, and that a changed file is a lead for adjudication, not proof of a defect or a repair. The paragraph on `tests/surface/outcome-history.test.ts` shall name the new test.
  - R8. `changelog.d/T0-SECOND-PASS-FOLLOWUP.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/outcome-history.test.ts`, new test `T0-SECOND-PASS-FOLLOWUP acceptance 1`, skipped with `no duckdb binary` as the other view tests are. It writes hand-written `review_decisions`, `findings` and `finding_fixes` tables with `writeTables`, runs `views/10-cards.sql` and `views/40-history.sql` through DuckDB, and checks the one row `{ second_passes: 7, second_pass_blocks: 6, cited_file_changed: 2, cited_files_unchanged: 1, unknown: 3 }`. Changed: a block with two findings, one `false` and one `true`, in upper-case sha, its `finding_fixes` rows lowered as history.ts writes them; and a block with one `true` finding and one finding with no row. Unchanged: a block with two `false` findings, beside an advisory `true` finding, a `true` finding of another candidate, of round 1 and of stage `pre`, and a `true` `finding_fixes` row of another candidate. Unknown: the block of another goal for the same card, sha and decision; a block with a `false` finding and a finding with no row; a block with a `false` finding and an `unknown` one. Not counted: an ordinary first-pass block with a `true` finding, a no-verdict second pass and a pre-review entry with `secondPass` true. One second-pass `pass` counts in `second_passes` only. The three classes sum to 6. RED on efd4ddd5, Windows, Node 22.23.1, DuckDB 1.5.6: exit 1, `Catalog Error: Table with name summary_second_pass_followup does not exist!`. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. `tests/surface/outcome-github.test.ts`, `T1-OUTCOME-GITHUB-2 acceptance 12`, the view list of the run with every stage on (line 556) gains `summary_second_pass_followup`. The `--no-history` runs of the same test still list only the card and GitHub views. RED on efd4ddd5: `deepStrictEqual` fails `the views of the four files`, `summary_second_pass_followup` missing. [R1] [R5] [dod arm 2]
  - 3. `tests/surface/outcome-history.test.ts`, `T1-OUTCOME-HISTORY acceptance 6`, the `--no-history` run: the pattern of absent views (line 426) gains `second_pass_followup`, and the run prints none. It passes on the base too and guards R5. [R5] [dod arm 2]
  - 4. Existing tests: every other test of the DoD files passes, and the other assertions of acceptance 6 keep their rows, so the view adds no row to another view. Only the lines of items 2 and 3, the two import lines and the appended test change. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R6] [dod arm 2]
  - 5. Reviewer-verified against the diff: no file under bench/outcome other than `views/40-history.sql` and README.md changes, so the run makes no new git or gh call. The attempt evidence holds the TAP of the DoD run with DuckDB present, items 1 to 3 run and `skipped 0`, and one run of every `tests/surface/outcome-*.test.ts` file with DuckDB present, `fail 0` and `skipped 0`. [R5] [R6]
  - 6. Mutant sweep in the attempt evidence. Each mutant runs alone, and item 1 fails. M1 no `secondPass` filter. M2 no outcome filter. M3 no goal match. M4 no card match. M5 no round match. M6 no candidate match on the block. M7 advisory findings kept. M8 letter case compared. M9 no candidate match on `finding_fixes`. M10 unchanged when some finding is `false`. M11 `unknown` read as `false`. M12 a finding with no row ignored. M13 a change counted only when no finding is unknown. M14 a block with no finding read as unchanged. M15 one row per finding. M16 a block with no finding left out of `unknown`. M17 no stage filter on the entries. M18 no stage filter on the findings. [R2] [R3] [R4]
  - 7. Reviewer-verified against the diff: the README meets R7, and the fragment states the deliverable in one line. `tests/surface/changelog-fragments.test.ts` passes. [R7] [R8] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 99
tdd: true
sweep: "Base: origin/main 80018d27. The prototype ran on efd4ddd5, which differs from it only in .claude/skills/verify-card-run-writes/SKILL.md and specs/tasks/T0-SHIP-MERGE-QUEUE.md. Lines read with `git grep -n` on the base. The issue reviewed 34684061; its lines hold: the finding match at bench/outcome/labels.ts:71, `fixesOf` at bench/outcome/history.ts:231-242, the views at bench/outcome/views/40-history.sql (37 lines) and the lists at tests/surface/outcome-github.test.ts:556. history.ts lowers a 40-hex sha (:24) and `ingestState` keeps it as stored (bench/outcome/ingest.ts:137, :144), so R3 compares without letter case. A finding's `file` is the first `@ <path>` of its reason, from `findingLocation` (src/core/review-policy.ts:349-354, :606). A reason tagged with a known finding id raises that finding again (:585-598) and adds no finding. The same second-pass counts appear per week in `summary_review_by_week` (10-cards.sql:50) and in `aidlc review stats` (src/review/stats.ts:393-394); neither changes. run.ts prints every `summary_*` view (:131) and leaves out 40-history.sql under `--no-history` (:127), so run.ts does not change. The exact view lists at outcome-github.test.ts:481, :541 and :547 come from runs with `--no-history` and do not change. Overlap: T0-COHORT-GOAL-ERRORS held bench/outcome/README.md and merged in PR 1176, before the base. Its README edits are in the base, and the prototype patch applies there with no conflict. This card adds a bullet after line 215 and edits line 258. T0-SHIP-MERGE-QUEUE also merged (PR 1177). T0-BENCH-COMPARE-INPUTS, T0-ORCH-AGREE-METRICS and T0-REPAIR-FORMS-RETIRE hold no path of this card, and `aidlc cards impact T0-SECOND-PASS-FOLLOWUP` names no open card."
forbid:
  - network
  - credentials
  - "a change under src/, to bench/outcome/history.ts, run.ts, ingest.ts or labels.ts, or to bench/outcome/summary.json or escaped.json"
  - "a change to REVIEW.md, aidlc.config.json or a file under docs/"
  - "a change to an existing test line other than those of acceptance items 2 and 3 and the two import lines"
  - "a test that reads real review data: every table is written in a temporary directory"
non_goals:
  - "a report in a verdict, a directive narration, `aidlc review findings` or `aidlc review stats`: the measure is the bench view only, as the issue proposes"
  - "a decision to keep or turn off the second pass, or any change to `formalReview.secondPass`: a changed file is a lead for adjudication"
  - "files a reason cites after its first `@ <path>`: a finding records one file"
  - "a block whose reasons all raise earlier findings again: it has no finding of its own and is `unknown`"
  - "a per-card or per-week breakdown"
hygiene: "Issue 1143, fix cap 125 changed lines (36 SQL, 65 tests, 24 docs and changelog). No code defect, so no diagnosis. Design choices made here: (1) the column names; (2) `candidateSha` compared without letter case in the `finding_fixes` join, since history.ts lowers a sha and the state may not; (3) one count per stored entry, as `summary_review_by_week` counts second-pass blocks; (4) the view sits in 40-history.sql, so it exists only with history. Prototype on efd4ddd5: 79 changed lines outside the card file (40-history.sql 27, outcome-history.test.ts 46, outcome-github.test.ts 2, README 3, the fragment 1). Budget 99 is 125% of 79, rounded up. RED, Windows, Node 22.23.1, DuckDB 1.5.6: `node --test tests/surface/outcome-history.test.ts tests/surface/outcome-github.test.ts` exits 1, tests 43, fail 2, as items 1 and 2 state. The DoD needs DuckDB (`DUCKDB_BIN`, else `duckdb` on PATH); without it the view tests skip, and a skipped run is no DoD receipt. outcome-github.test.ts takes about 2 minutes. On the prototype the DoD passed (check:tree 470 of 470, DoD tests 47 of 47, skipped 0), and the 16 `tests/surface/outcome-*.test.ts` files gave 155 tests, 0 fail, 0 skipped. Each of M1 to M18 failed item 1, and the view as written passed. `aidlc cards impact T0-SECOND-PASS-FOLLOWUP` lists no test file, since the tests read the views by a joined path. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T1-RUNNER-SPLIT-ATTEMPT (run every outcome test file before R3, not only the DoD files); the other eight do not apply. Older: T0-EVALS-EXIT-LOAD (mutants in copies with a node_modules junction); T1-REVIEW-STATS and T1-REVIEW-COVERAGE-2 (the measure reads the recorded findings and `finding_fixes`, not a counter); T1-OPUS55-R3-3 (a mutant for every filter and join term of the view); T0-CI-RED-LOGS-2 (the card states before review that the output is a lead, never a gate)."
doc_sync: "bench/outcome/README.md, section Views (`views/40-history.sql`) and the paragraph on tests/surface/outcome-history.test.ts, is in this card's diff (R7). changelog.d/T0-SECOND-PASS-FOLLOWUP.md. No file under docs/ describes the history views; docs/reliability/rule-retirement.md, section 3, holds the frozen second-pass count and stays."
---

# T0-SECOND-PASS-FOLLOWUP

Issue: 1143

## Deliverable
The owner can see how often a second-pass R3 block was followed by a change to a file it cited. `node bench/outcome/run.ts` prints one more line unless `--no-history` is given, for example:

```json
{"view":"summary_second_pass_followup","rows":[{"second_passes":7,"second_pass_blocks":6,"cited_file_changed":2,"cited_files_unchanged":1,"unknown":3}]}
```

The same rows go into the `views` of a `--summary` file. Nothing changes in a verdict, a directive narration, `aidlc review findings` or `aidlc review stats`.

## Context
Two samples disagree on how often the second pass blocks: 0 of 13 decided second passes in the retirement record, 8 of 74 in the loop evidence. Neither says whether a block led to a change. A cited file is the `file` of a non-advisory finding of the block, the first `@ <path>` of its reason. `finding_fixes` already says whether that file differs between the block's candidate and the next reviewed candidate of the run. The view reads that table and makes no git call. A block with no finding, a finding without a row, or an `unknown` row is `unknown` unless another finding shows a change. A changed file is a lead for adjudication: it does not show that the finding was a real defect or that the change repaired it.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/outcome-history.test.ts tests/surface/outcome-github.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass with DuckDB present; on efd4ddd5 they fail as each states. Items 3 and 4 hold every existing test of the DoD files.

## PR summary

### What
`node bench/outcome/run.ts` prints one more view, `summary_second_pass_followup`, unless `--no-history` is given. Before, it had no such line. After, it prints one row, for example `{"second_passes":7,"second_pass_blocks":6,"cited_file_changed":2,"cited_files_unchanged":1,"unknown":3}`.

### Why / Intent
Issue 1143: the owner cannot see whether a second-pass R3 block led to a change to a file it cited. The view reads recorded tables only. A report in a verdict or in `aidlc review stats` was not taken, because the issue asks for the bench view only.

### How / Behaviour
The view in `bench/outcome/views/40-history.sql` selects the formal second-pass entries with outcome `pass` or `block`. It joins each block to its non-advisory formal findings by goal, card, candidate and round. It joins each finding to its `finding_fixes` row, with the sha compared without letter case. Each block counts once: changed when a finding changed, unchanged when every finding is `false`, else unknown.

### System impact
Only the bench run output changes.
CLI/API/state compatibility: one new view line in the run output and in a `--summary` file; every other view keeps its rows.
Performance and resource lifetime: one more DuckDB query over tables the run already loads; no new process, file or git call.
Concurrency and locking: Not applicable: the view takes no lock and writes nothing.

### Security
The view reads local tables of the run.
Permissions and trust boundaries: Not applicable: no new path, command or permission.
Untrusted input: Not applicable: no new input; the view reads tables the run already writes.
Secrets and personal data: Not applicable: the view prints counts only.
Dependency changes: Not applicable: none.

### Tests and review
"T0-SECOND-PASS-FOLLOWUP acceptance 1" checks the row over hand-written tables. Two existing view lists gain the new view name or pattern.
Failure cases: each filter and join term has a mutant that fails acceptance 1 (M1 to M20 in the Attempt evidence).
Evidence and verification limits: the DoD ran on Windows with DuckDB present, skipped 0. CI runs the full suite.

### Risk
Low: a new read-only bench view.
Failure and detection: a SQL error makes `run.ts` exit non-zero with the DuckDB message.
Rollback and state recovery: revert the commit; the view leaves no state.

### Ownership
Card T0-SECOND-PASS-FOLLOWUP, goal g-20261218212943-463d63, issue 1143.

### Docs
`bench/outcome/README.md`, section Views (`views/40-history.sql`) and the test paragraph. `changelog.d/T0-SECOND-PASS-FOLLOWUP.md`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | DoD, `T0-SECOND-PASS-FOLLOWUP acceptance 1`; RED on 7e4d8931 with the tests only: `Catalog Error: Table with name summary_second_pass_followup does not exist!` | pass, skipped 0 |
| 2 | DoD, `T1-OUTCOME-GITHUB-2 acceptance 12`; RED on 7e4d8931: `the views of the four files` | pass |
| 3 | DoD, `T1-OUTCOME-HISTORY acceptance 6` | pass |
| 4 | DoD files, every other test; `git diff origin/main...HEAD -U0 -- tests/` holds only items 2 and 3, the two import lines and the new test | pass |
| 5 | DoD TAP skipped 0; every `tests/surface/outcome-*.test.ts` file with DuckDB present; diff under bench/outcome holds only 40-history.sql and README.md | DoD: check:tree 470/470, tests 47 pass 47 fail 0 skipped 0; outcome-*: tests 155 pass 155 fail 0 skipped 0 |
| 6 | Mutant sweep, each mutant alone, test `T0-SECOND-PASS-FOLLOWUP acceptance 1` | M1 to M18, and M19 and M20 of the R3 repair, each fail it (fail 1); the view as written passes |
| 7 | `tests/surface/changelog-fragments.test.ts` in the DoD; README and fragment by review | pass |
| 8 | `npm run typecheck`, `check:tree` included | pass |

Guard sweep (each guard the view adds, its loosened form, the result): M1 `secondPass IS TRUE` removed; M2 outcome filter removed; M3 goal match removed; M4 card match removed; M5 round match removed; M6 block candidate match removed; M7 advisory filter removed; M8 `lower()` removed; M9 `finding_fixes` candidate match removed; M10 unchanged when any finding is `false`; M11 `unknown` counted as `false`; M12 findings counted from `finding_fixes` rows; M13 changed only when no finding is unknown; M14 `findings > 0` removed; M15 grouped per finding; M16 `findings = 0` removed from unknown; M17 entry stage filter removed; M18 finding stage filter removed; M19 goal match on `finding_fixes` removed; M20 card match on `finding_fixes` removed. Each made acceptance 1 fail. M19 and M20 come from the second R3 pass, which found that both survived; acceptance 1 gained a true `finding_fixes` row of another goal and one of another card. No guard is equivalent.
