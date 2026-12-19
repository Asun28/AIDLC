---
id: T0-EVAL-REPLAY-CHECK-COUNTS
title: "`aidlc evals run --case <id> --trials <n>` counts the failed runs of each check of the case by number and type, in `checkFailures` and on a `check failures:` line (issue 1206)"
status: todo
branch: T0-EVAL-REPLAY-CHECK-COUNTS
worktree: D:\wt\AIDLC\T0-EVAL-REPLAY-CHECK-COUNTS
allow_paths:
  - src/evals/runner.ts
  - tests/surface/evals.test.ts
  - docs/OPERATIONS.md
  - evals/README.md
  - templates/evals/README.md
  - changelog.d/T0-EVAL-REPLAY-CHECK-COUNTS.md
  - specs/tasks/T0-EVAL-REPLAY-CHECK-COUNTS.md
dod_command: npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/evals-exit.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a replay run of `runTrials` runs the checks of its case, a skip-model run included, `runTrials` shall count that run once for each of those checks that failed.
  - R2. IF a replay run has a model error, a quota hold or a failed checkout, THEN `runTrials` shall count that run for no check.
  - R3. A replay report shall carry `checkFailures` only when a count is not 0, with one `{ check, type, failed }` entry per such check in case order and `check` numbered from 1.
  - R4. WHEN a report has `checkFailures`, `formatTrials` shall print, right after the total line, `check failures: ` and its entries as `check <check> (<type>) <failed>`, joined by `, `.
  - R5. Apart from R3 and R4, `runTrials` and `formatTrials` shall give the report and the text they give without this card, for a replay and for a run without `caseId`.
  - R6. `docs/OPERATIONS.md` shall state (a) when a replay has `checkFailures`; (b) entry number, type and failed runs, case order; (c) the line after the total; (d) the runs that add no count; (e) skip-model counts; (f) suite and variant unchanged; (g) this card.
  - R7. `evals/README.md` and `templates/evals/README.md` shall state, in identical lines, (a) when a replay has `checkFailures`; (b) the check number and type; (c) the `check failures:` line.
  - R8. `changelog.d/T0-EVAL-REPLAY-CHECK-COUNTS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/evals.test.ts`, test `T0-EVAL-REPLAY-CHECK-COUNTS acceptance 1`. Case `rb` checks `red`, then `blue`. The replies `red red red`, `red blue red` and `blue blue blue` give check 2 3; check 1 1 and check 2 2; check 1 3. Case `kinds`, with a failing `command` and `contains` check, gives check 1 (command) 1 and check 2 (contains) 1 for one run. An error reply, then `red` twice, gives check 2 2. `red`, then a quota hold, gives check 2 1. `red and blue` gives no field and no line. Each text keeps the replay line first, and the counts line follows the total line. RED on 67797285: `json: undefined` for the first row. [R1] [R2] [R3] [R4] [R5] [dod arm 2]
  - 2. Same file, acceptance 2. A skip-model replay of `rb` over 2 trials counts 2 for each check. A run of 3 trials without `caseId` has no `checkFailures` key and 2 text lines. RED on 67797285: `undefined` for the skip-model replay. [R1] [R3] [R5] [dod arm 2]
  - 3. Every existing test of the DoD files passes with no line changed. Among them are the T0-EVAL-CASE-REPLAY tests (replay line, no gate, exit codes), T1-EVAL-VARIANT and T0-EVALS-EXIT. Reviewer-verified: `--json` prints the report whole (src/cli/main.ts:148), and the exit code reads only `checkoutError` (:1844). [R5] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence. Each mutant alone fails a named test. Counts without `caseId`, and no skip-model count: item 2. No outcome guard, a quota hold counted, zero counts kept, an empty list kept, one type for every entry, no text line, and the line before the total line: item 1. Passing checks counted, and numbers from 0: items 1 and 2. [R1] [R2] [R3] [R4]
  - 5. Reviewer-verified against the diff: the OPERATIONS.md line meets R6, the README lines meet R7, and the fragment meets R8. `tests/surface/command-lines.test.ts` keeps the two READMEs identical. [R6] [R7] [R8] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-EVAL-LOST-CASE-WARNING]
budget: 58
tdd: true
sweep: "`aidlc cards impact --worktree` on the prototype at 67797285. The tests that import runner.ts (exec-sync-tree, enum-once, eval-transcripts, review-bench, templates), layers, eval-test-temp, test-git-helper, test-temp, text-inventory, doc-claims, prose, readme, bench and card-impact passed (330 tests). Many tests read their own OPERATIONS.md section; this card adds no heading, so those sections stay. The open cards on runner.ts, evals.test.ts and the READMEs run first. The other open cards on OPERATIONS.md change other paragraphs; T0-PROVIDER-CACHE-USAGE changes Evals at :849-851. runner.ts gains no export, so public-surface.txt stays."
forbid:
  - network
  - "a paid model call: every test uses MockProvider or skipModel"
non_goals:
  - "counts in a suite run, a `--trials` run without `--case` or a variant run: the issue leaves those reports unchanged"
  - "a gate, an exit code, a persisted record or another model call from the counts"
  - "a check label, a detail or a rate in the counts: labels hold commands and paths, and the issue asks for counts only"
hygiene: "Prototype at 67797285: 48 lines (runner.ts 9, evals.test.ts 33, OPERATIONS.md 1, the READMEs 2 each, the fragment 1). Budget 58 is about 120% of 48. RED as items 1 and 2 state. All 11 mutants of item 4 failed their named tests. The two new tests take about 7 s for 23 temporary checkouts. Lessons checked: T0-CARD-SIZE-PATHS (lines read with git grep -n on 67797285); T0-BASE-SYNC-CLEAN-MERGE (the tests commit only through `setup`, whose git helper passes an identity); T0-EVAL-TRANSCRIPT-FIXTURES (the text is split into lines and compared whole)."
doc_sync: "docs/OPERATIONS.md, Evals: one line right after the Case replay paragraph line (867), with no blank line between, so it continues that paragraph. evals/README.md and templates/evals/README.md: two lines at the end of the replay bullet, after line 103. docs/ARCHITECTURE.md names no report field of `runTrials`, so it stays as it is."
---

# T0-EVAL-REPLAY-CHECK-COUNTS

Issue: 1206

## Deliverable
A replay with a failed check reports, per failed check of its case, the runs that failed it, by number from 1 and type.

## Design
`runTrials` keeps one count per check of the replayed case. A run adds to them only when its outcome is `ok` or absent (skip-model). A model error and a quota hold leave the one `model` entry in `checks`, and a failed checkout stops the run before the count. So the entry index is the check index. The report takes the type from the case, never the check label, which holds commands and paths. `formatTrials` prints the line after the total line, before the `stopped:` and `left:` lines. The CLI prints the report as it is, so `main.ts` does not change.

## Shared hunks
This card runs last of the eval-runner cards: after T0-EVAL-INCOMPLETE-TOOL-EVIDENCE (issue 1196, merged), T0-EVAL-TRIAL-HEAD-PIN (issue 1204), T0-EVAL-PATTERN-PREFLIGHT (issue 1197) and T0-EVAL-LOST-CASE-WARNING (issue 1205). Line numbers are those of 67797285. This card changes only these hunks:
- runner.ts: 2 lines after `replay?: string;` (:461); 2 lines after the `caseId` block (:527); 2 lines after the `runs` push (:556); 2 lines after `report.left = left` (:576); 1 line after the total line of `formatTrials` (:588).
- evals.test.ts: 2 constants, a helper and two tests at the end of the file, after `T0-EVAL-CASE-REPLAY acceptance 2` (:851-860). No import changes.
- OPERATIONS.md: one line right after the Case replay line (:867). No existing line changes.
- evals/README.md and templates/evals/README.md: 2 lines after :103.

The 1204 hunks (runner.ts :543-544, evals.test.ts after :580, OPERATIONS.md after the blank line :868), the 1197 hunks (runner.ts :82, :118, :255, :284, :289, evals.test.ts after :769, the READMEs after :54) and the 1205 hunks (runner.ts after :466 and :573, the import line :9, evals.test.ts :805, OPERATIONS.md before :867) are not on these lines. A three-way merge with the three prototypes on 67797285 has no conflict in the five files. The OPERATIONS.md line continues the Case replay paragraph because an edit of line 867 itself conflicts with the 1205 paragraph. On the merged tree the DoD exits 0, with the DoD files at 87 of 87 tests.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. The card PR, run records included, stays within 99 changed lines. The prototype has 48 lines outside the card file (runner.ts 9, evals.test.ts 33, OPERATIONS.md 1, the READMEs 2 each, the fragment 1). The card is registered on main first, so the PR changes the card file by its run records only. That leaves 51 lines for the run records and any R3 repair. Recent card PRs wrote 35 to 73 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/evals-exit.test.ts tests/surface/command-lines.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3 and 6 pass; on 67797285 items 1 and 2 fail as they state. `command-lines.test.ts` holds the README copies of item 5 identical.

## PR summary
### What
A case replay now counts the failed runs of each case check, by check number from 1 and check type.
### Why / Intent
Issue 1206: a replay gave only pass totals, so a reader could not see which check failed.
### How / Behaviour
`runTrials` keeps one count per check of the replayed case. It sets `checkFailures` when a count is not 0. `formatTrials` prints a `check failures:` line after the total line.
### System impact
CLI/API/state compatibility: suite, `--trials` and variant reports are unchanged. Exit codes stay. Performance and resource lifetime: one loop over the checks of each run. Concurrency and locking: Not applicable: no lock changes.
### Security
Permissions and trust boundaries: Not applicable: no new input. Untrusted input: none; the entries hold no label, command or provider text. Secrets and personal data: none. Dependency changes: none.
### Tests and review
Two tests in `tests/surface/evals.test.ts` use MockProvider and skipModel replays. Failure cases: a model error, a quota hold and a passing replay add no count. Evidence and verification limits: DoD exit 0 on Windows 11; CI runs the full suite on Linux.
### Risk
Low: one optional report field and one text line, read by no gate. Failure and detection: a wrong count, number, type or line order fails the two new tests. Rollback and state recovery: revert the commit; no state.
### Ownership
Card T0-EVAL-REPLAY-CHECK-COUNTS, goal g-20261219174334-02870c, issue 1206.
### Docs
`docs/OPERATIONS.md`, Evals: one line after Case replay. Both evals READMEs: two lines. Changelog fragment.

## Attempt evidence
RED on 0829d8da (tests only): acceptance 1 got `json: undefined` for the first row; acceptance 2 got `undefined` for the skip-model replay.

| Item | Proof | Result |
|---|---|---|
| 1, 2 | `T0-EVAL-REPLAY-CHECK-COUNTS acceptance 1`, `acceptance 2` | pass |
| 3 | DoD: 87 of 87 tests of the four files pass; no existing test line changed | pass |
| 4 | Guard sweep M1-M11: each loosened guard fails acceptance 1 or 2 | 11 of 11 killed |
| 5 | OPERATIONS.md line, README lines, fragment; command-lines.test.ts keeps the READMEs identical | for R3 |
| 6 | `npm run typecheck` exit 0, check:tree included | pass |
