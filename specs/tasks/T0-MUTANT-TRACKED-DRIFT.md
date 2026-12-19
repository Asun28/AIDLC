---
id: T0-MUTANT-TRACKED-DRIFT
title: "`aidlc card mutants` writes no report when a tracked file still differs from HEAD after the sweep or that status read fails (issue 1194)"
status: todo
branch: T0-MUTANT-TRACKED-DRIFT
worktree: D:\wt\AIDLC\T0-MUTANT-TRACKED-DRIFT
allow_paths:
  - src/review/mutants.ts
  - tests/surface/mutants.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-MUTANT-TRACKED-DRIFT.md
  - specs/tasks/T0-MUTANT-TRACKED-DRIFT.md
dod_command: npm run typecheck && node --test tests/surface/mutants.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the HEAD check after a sweep passes and `git status`, read with the read-only git runner, lists a tracked change, staged or not, `runMutants` shall refuse the report naming each such entry.
  - R2. IF that final `git status` read fails, THEN `runMutants` shall refuse to write the report with an error that names the failure.
  - R3. On the refusals of R1 and R2, `runMutants` shall leave the tracked change as it is, the source restored, no marker and an earlier report with its bytes.
  - R4. WHEN the final `git status` lists only untracked entries, `runMutants` shall write the report as before.
  - R5. `runMutants` shall keep the initial clean-tree refusal and give the HEAD-moved refusal before the R1 read.
  - R6. `docs/OPERATIONS.md` shall state (a) after the HEAD check, a tracked change, staged or not, refuses the report naming each changed path; (b) a failed final `git status` refuses it; (c) an untracked file does not.
  - R7. `docs/OPERATIONS.md` shall state (a) a refusal leaves the edit, the restored source, no marker and an earlier report; (b) an edit made and undone before the final read is not detected; (c) this card, issue 1194.
  - R8. `changelog.d/T0-MUTANT-TRACKED-DRIFT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/mutants.test.ts`, test `T0-MUTANT-TRACKED-DRIFT acceptance 1`, three rows. During the baseline the DoD edits tracked `tests/m.test.ts`. Row 1 also edits `src/m.d.ts`, both unstaged, with no report before. Row 2 stages it, with an earlier report. Row 3 makes an empty commit first, with an earlier report. Rows 1 and 2 reject with the R1 message naming each edited path, row 3 with the HEAD-moved message. Each runs all four mutants. Each leaves the edit, the committed source, no marker, and the earlier report or none. RED on 7900fac8: `Missing expected rejection.` [R1] [R3] [R5] [dod arm 2]
  - 2. Same file, test `T0-MUTANT-TRACKED-DRIFT acceptance 2`. A git runner that fails the second `git status` with exit 128 gives a rejection naming its stderr, no marker, no report and the committed bytes. Then a DoD that writes untracked `out/coverage.txt` gets the report of the candidate, 1 killed and 3 survived. RED on 7900fac8: `Missing expected rejection.` [R2] [R3] [R4] [dod arm 2]
  - 3. Every existing test of `tests/surface/mutants.test.ts` passes with no line changed, among them acceptance 2 (the initial refusal), acceptance 7 (a commit, naming both shas) and acceptance 13 (each git call, the final status included, carries `--no-optional-locks`). [R1] [R4] [R5] [dod arm 2]
  - 4. Mutant sweep in the attempt evidence: each mutant of `hygiene`, applied alone, fails a named test of items 1 and 2. [R1] [R2] [R3] [R4] [R5]
  - 5. Reviewer-verified against the diff: the docs meet R6 and R7, and the fragment meets R8. [R6] [R7] [R8] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-MUTANT-NULL-EXIT]
budget: 46
tdd: true
diagnosis:
  root_cause: "`runMutants` (src/review/mutants.ts on 7900fac8) refuses a dirty tree only before the baseline (:196-200). After the sweep it checks only HEAD (:252-253). A persistent edit to a file no mutant is on, such as a test, can change outcomes, and the report still names the unchanged candidate."
  same_class: "`git grep -n 'status(worktree)\\|head(worktree)' -- src/` on 7900fac8: the sweep's initial status (:196) and final HEAD read (:252) are its only tree checks; card-act.ts:200 reads untracked node_modules only. The per-file guards (:218, :230) cover the file under mutation. `card attempt` refuses a dirty candidate on success (src/loop/card-attempt.ts:84-91)."
sweep: "`aidlc cards impact --worktree` on the prototype: the 6 other test files that import mutants.ts, test-git-helper.test.ts, mutant-gen.test.ts, doctor-interrupted-writes.test.ts and 3 doc tests ran 244 tests: 243 pass, 1 skip. Open card T0-MUTANT-NULL-EXIT changes the same three files; T0-MUTANT-EVIDENCE-IDENTITY changes another paragraph of the same OPERATIONS.md section. See Shared hunks."
forbid:
  - network
  - credentials
  - "a lease, a lock, a checkout change, a new ship gate, a new mutant outcome, a report field or a schema change"
non_goals:
  - "an edit made and undone during the sweep: the final read cannot see it, as R7 (b) states"
  - "an untracked file the DoD writes: build or test output is left out, as R4 states"
  - "a cap on the entries the R1 error names: it names each tracked entry"
hygiene: "Prototype on 7900fac8: 38 changed lines outside the card file (mutants.ts 3, mutants.test.ts 32, OPERATIONS.md 2, fragment 1). Budget 46 is 120% of 38, rounded up. Mutants: M1 no final check; M2 untracked entries kept; M3 the check before the HEAD check; M4 `> 1` for `> 0`; M5 a failed read swallowed as no change; M6 the check before the marker is deleted; M7 an error naming the count, not the entries; M8 an error naming the first entry only. M2 and M5 fail item 2, M3, M4, M7 and M8 item 1, M1 and M6 both."
doc_sync: "docs/OPERATIONS.md, Running a sweep: the last sentence of the `--max` paragraph (line 811 on 7900fac8). The `mutants.ts` sentence of docs/ARCHITECTURE.md stays true."
---

# T0-MUTANT-TRACKED-DRIFT

Issue: 1194

## Deliverable
A sweep that leaves a tracked change, staged or not, writes no report, so an edited test cannot decide the outcomes of a report.

## Design
After the existing HEAD check, `runMutants` calls `git.status(worktree)` once more. `git` is the `GitProbe` over the read-only runner of the initial read. Entries that start with `??` are left out. Any other entry throws an error that names each entry. A failed read throws the `GitProbeError` of `status`, which names the git failure. By then the source holds its original bytes and the marker is deleted, so the throw only withholds the report.

## Shared hunks
T0-MUTANT-NULL-EXIT (issue 1192) runs first and changes the same files. This card changes only:
- mutants.ts, `runMutants`: a comment and two lines after the HEAD check (`:253` on 7900fac8). Issue 1192 adds its guard in the mutant loop (`:233`).
- mutants.test.ts: two tests after `acceptance 7: a DoD that makes a commit` (`:403`). Issue 1192 adds its test after `acceptance 6` (`:360`).
- OPERATIONS.md: the `--max` paragraph (line 811 on 7900fac8). Issue 1192 changes line 809 and issue 1193 (T0-MUTANT-EVIDENCE-IDENTITY) line 813.

`git merge-file` of this prototype with the issue 1192 prototype exits 0 for each file. The OPERATIONS.md result merged with the issue 1193 hunk exits 0. The merged test file passes: 66 tests, 2 symlink skips (`merge.txt`).

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. The card PR, run records included, stays at most 99 changed lines. The card is registered on main first, so the PR changes this file by run records only. The prototype has 38 lines outside the card file. That leaves 61 lines for run records and R3 repairs, or 53 at the budget of 46. Recent card PRs wrote 35 to 73 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/mutants.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 and 6 pass, and the fragment test passes.

## Draft evidence
In `_local/orch-2026-12-19/issue-1194/`: RED, both new tests fail with `Missing expected rejection.` (`red.txt`). M1 to M8 each fail a named test (`mutants.txt`). DoD exit 0 (`dod.txt`). Three-way merge with the issue 1192 and 1193 prototypes (`merge.txt`).

## PR summary
### What
`aidlc card mutants` writes no report when a tracked file still differs from HEAD after the sweep. It also writes none when that final `git status` read fails.
### Why / Intent
An edited test can change mutant outcomes. The report still named the unchanged candidate (issue 1194).
### How / Behaviour
After the HEAD check, `runMutants` reads `git status` once more with the read-only git runner. Untracked entries are left out. Any other entry, or a failed read, refuses the report.
### System impact
Only `runMutants` changes. No gate reads the mutant report, so ship behaviour is unchanged.
### Security
No new input, path or command. The read uses the existing read-only git runner.
### Tests and review
Two new tests in `tests/surface/mutants.test.ts` cover acceptance items 1 and 2. Eight guard mutants each fail one of them. R3 reviews the candidate.
### Risk
Low. A sweep with a tracked edit now refuses where it wrote a report before.
### Ownership
Card T0-MUTANT-TRACKED-DRIFT, issue 1194.
### Docs
`docs/OPERATIONS.md`, Running a sweep, and `changelog.d/T0-MUTANT-TRACKED-DRIFT.md`.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-MUTANT-TRACKED-DRIFT acceptance 1`; RED on 339910ce: `Missing expected rejection.` | pass |
| 2 | `T0-MUTANT-TRACKED-DRIFT acceptance 2`; RED on 339910ce: `Missing expected rejection.` | pass |
| 3 | DoD: every other test of `tests/surface/mutants.test.ts`, unchanged | pass |
| 4 | Guard sweep: M1, M6 fail tests 1 and 2; M3, M4, M7, M8 fail test 1; M2, M5 fail test 2 | all 8 killed |
| 5 | Docs and fragment in the diff, for R3 | R3 |
| 6 | DoD: `npm run typecheck`, `check:tree` included | pass |
