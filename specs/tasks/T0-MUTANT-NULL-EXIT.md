---
id: T0-MUTANT-NULL-EXIT
title: "`aidlc card mutants` stops with no report when a mutant's DoD run ends with no exit code and no timeout, so that run is no kill (issue 1192)"
status: todo
branch: T0-MUTANT-NULL-EXIT
worktree: D:\wt\AIDLC\T0-MUTANT-NULL-EXIT
allow_paths:
  - src/review/mutants.ts
  - tests/surface/mutants.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-MUTANT-NULL-EXIT.md
  - specs/tasks/T0-MUTANT-NULL-EXIT.md
dod_command: npm run typecheck && node --test tests/surface/mutants.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a mutant's DoD run did not time out and has no exit code, `runMutants` shall stop the sweep, after the file holds its original bytes, with an error naming the mutant as `file:line:column operator` and the missing exit code.
  - R2. On the stop of R1, `runMutants` shall run no further DoD, report no progress line for that mutant, delete the marker and write no report, so an earlier report keeps its bytes.
  - R3. `runMutants` shall record a timed-out run as `timeout` whatever its exit code, compare a numeric exit code with `dod_exit`, a nonzero one included, and keep the stop that leaves a changed file and the marker.
  - R4. `docs/OPERATIONS.md` shall state (a) `killed` as an exit code other than `dod_exit`; (b) the stop of R1, naming the mutant; (c) the restored file, the deleted marker, no report and an earlier report kept; (d) this card, issue 1192.
  - R5. `changelog.d/T0-MUTANT-NULL-EXIT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/mutants.test.ts`, test `T0-MUTANT-NULL-EXIT acceptance 1`, two rows. Row 1: exit `null` and `SIGTERM` on mutant 1, no report before. Row 2: exit `null` and no signal on mutant 3 after two kills, a report before. Each rejects with the exact R1 message and makes no later DoD call. Each reports no progress line for that mutant, leaves the committed bytes and no marker, and leaves the earlier report or none. RED on 85278e07: `Missing expected rejection.` [R1] [R2] [dod arm 2]
  - 2. Every existing test of `tests/surface/mutants.test.ts` passes with no line changed, among them acceptance 4 (`null` with a timeout is `timeout`), acceptance 1 (`dod_exit` 3) and acceptance 7 (a rewritten file keeps the marker). [R3] [dod arm 2]
  - 3. Mutant sweep in the attempt evidence: each mutant of `hygiene`, applied alone, fails a named test of items 1 and 2. [R1] [R2] [R3]
  - 4. Reviewer-verified against the diff: the docs meet R4 and the fragment meets R5. [R4] [R5] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 30
tdd: true
diagnosis:
  root_cause: "`outcomeOf` (src/review/mutants.ts:163-166 on 85278e07) returns `killed` for every run that did not time out and did not exit with `dod_exit`, a `null` exit code included. The runner gives `null` when a signal ends the process (src/probes/exec.ts:340), so an interrupted run counts as a kill."
  same_class: "`git grep -n exitCode` on 85278e07 under src/review and the `dodCall` callers. The sweep baseline (mutants.ts:208) refuses `null`, since `null` is not `dod_exit`. The loop DoD record (src/loop/card-runner.ts:182) stores `null`, which never passes. Finding reproduction requires a number (src/review/repro.ts:209)."
sweep: "`aidlc cards impact --worktree` on the prototype: the 6 other test files that import mutants.ts, mutant-gen.test.ts (it pins the Mutant sweep text above `#### Running a sweep`) and 6 doc tests ran 268 tests: 267 pass, 1 skip. The open cards that change OPERATIONS.md (T0-ARC-MISSING-CARD-WAIT, T0-ARC-REPAIR-MERGED-REFUSAL, T0-CLAUDE-TRUNCATED-COMPLETION, T0-EVAL-INCOMPLETE-TOOL-EVIDENCE, T0-EVAL-TRIAL-HEAD-PIN, T0-RUN-FAILURE-CURRENT-DIRECTIVE, T1-R3-PANEL, -FOLD and -ON) change other sections."
forbid:
  - network
  - credentials
  - "a new mutant outcome, report field or schema change"
non_goals:
  - "a retry of the stopped mutant: the user runs the sweep again"
  - "the R3 reading of a report (issue 1193) and tracked-file changes during a sweep (issue 1194)"
hygiene: "Prototype at 85278e07: 20 lines (mutants.ts 2, mutants.test.ts 15, OPERATIONS.md 2, fragment 1). Mutants: M1 no guard; M2 no `timedOut` test; M3 the guard before the file check and the restore; M4 the guard after the progress line; M5 `continue` for the stop; M6 `signal !== null` for `exitCode === null`. Each failed a named test: M2 acceptance 4, the others item 1."
doc_sync: "docs/OPERATIONS.md, Running a sweep: the outcome sentence of the paragraph at line 807. The `mutants.ts` sentence of docs/ARCHITECTURE.md stays true."
---

# T0-MUTANT-NULL-EXIT

Issue: 1192

## Deliverable
A mutant DoD run that ends with no exit code and no timeout stops the sweep with no report, so it never counts as a kill.

## Design
One guard follows `if (!receipt) throw failure?.error;` in the `runMutants` loop. By then the file holds its original bytes and `applied` is false. The existing catch then deletes the marker and throws before the report is built. `outcomeOf` stays as it is.

## Shared hunks
The card of issue 1194 (T0-MUTANT-TRACKED-DRIFT) runs after this one and changes the same files. This card adds only:
- mutants.ts, `runMutants`: a comment and a guard line after `:233`. Issue 1194 changes the final checks after `:252`.
- mutants.test.ts: one test after `acceptance 6` (`:350-360`), before `acceptance 7` (`:362`). No import or helper changes. Issue 1194 can add its tests after `:403`.
- OPERATIONS.md: line 807, the outcome sentence. Issue 1194 changes the last sentence of line 809. Blank line 808 lies between them.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. This card counts its whole PR. The prototype has 20 lines outside the card file. The card is registered on main before the lane starts, so the PR changes this file by its run records only. The run records and any R3 repair share the other 79 lines. Recent card PRs wrote 43 to 73 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/mutants.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 5 pass, and the fragment test passes.

## Draft evidence
In `_local/orch-2026-12-19/issue-1192/`: RED, the new test fails with `Missing expected rejection.` (`red.txt`). M1 to M6 each fail a test (`mutants.txt`). DoD exit 0: check:tree 470 tests, then 66 pass and 2 symlink skips (`dod.txt`). A `git merge-file` with a stand-in for the issue 1194 hunks has no conflict (`merge.txt`).

## PR summary
### What
`aidlc card mutants` stops with no report when a mutant's DoD run ends with no exit code and no timeout.
### Why / Intent
Issue 1192: `outcomeOf` counted such a run as `killed`. A signal that ends the DoD gives no exit code, so an interrupted run counted as a kill.
### How / Behaviour
One guard in `runMutants` follows the restore of the file. It throws an error that names the mutant. The existing catch deletes the marker, and no report is written.
### System impact
Only a sweep with such a run changes. `outcomeOf`, the outcomes and the report form stay as they are.
### Security
Not applicable: no input, secret or permission changes.
### Tests and review
`tests/surface/mutants.test.ts` adds `T0-MUTANT-NULL-EXIT acceptance 1`, two rows. Six mutants each fail a test. R3 reviews the candidate.
### Risk
Low. The sweep is advisory, and no gate reads its report.
### Ownership
The mutant sweep code in `src/review/mutants.ts`.
### Docs
`docs/OPERATIONS.md`, Running a sweep, states the stop. A changelog fragment states the change.

## Attempt evidence
RED on 4f3db1bc: acceptance 1 fails with `Missing expected rejection.` (`_local/lanes/T0-MUTANT-NULL-EXIT/red.txt`).

| Item | Proof | Result |
|---|---|---|
| 1 | mutants.test.ts, `T0-MUTANT-NULL-EXIT acceptance 1`, both rows | pass |
| 2 | DoD: mutants.test.ts and changelog-fragments.test.ts 66 pass, 2 symlink skips, 0 fail; no existing line changed | pass |
| 3 | M1-M6 each fail a test (`_local/lanes/T0-MUTANT-NULL-EXIT/mutants.txt`) | pass |
| 4 | OPERATIONS.md, Running a sweep, outcome sentence; changelog fragment | for R3 |
| 5 | `npm run typecheck` exit 0, `check:tree` 470 of 470 | pass |

Guard sweep: no guard (M1), no `timedOut` test (M2, fails acceptance 4), guard before the file check (M3), guard after the progress line (M4), `continue` (M5), `signal !== null` (M6); M1 and M3-M6 fail item 1.
