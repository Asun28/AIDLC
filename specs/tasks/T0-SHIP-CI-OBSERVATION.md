---
id: T0-SHIP-CI-OBSERVATION
title: "A red or timed-out CI gate of the GitHub ship path returns a typed ciObservation read from GitHub's check runs and job records (issue 1116)"
status: todo
branch: T0-SHIP-CI-OBSERVATION
worktree: D:\wt\AIDLC\T0-SHIP-CI-OBSERVATION
allow_paths:
  - src/delivery/github-ship.ts
  - tests/infra/github-ship.test.ts
  - tests/infra/github-ship-remote.test.ts
  - changelog.d/T0-SHIP-CI-OBSERVATION.md
  - specs/tasks/T0-SHIP-CI-OBSERVATION.md
dod_command: npm run typecheck && node --test tests/infra/github-ship.test.ts tests/scenarios/ci-narrative.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `GitHubShipPath` ends a ship or a CI resume with `[CI-GATE-RED]` or `[CI-GATE-TIMEOUT]`, its result shall carry `ciObservation` beside `ciEvidence`.
  - R2. On a red gate, `ciObservation` shall hold the gate `red`, the name, status and conclusion of each red check run as GitHub gave them, and one job per Actions job the gate read.
  - R3. Each job shall hold its check, the run and job ids, the first failed step of its job record or null, and the printed lines of that step, when the gate printed them.
  - R4. On a timeout with a check list, `ciObservation` shall hold the gate `timeout`, each pending check run and each absent required check, and no job.
  - R5. On any other timeout, such as an unreadable check-run read, `ciObservation` shall hold the gate `timeout`, no check and no job.
  - R6. The card shall change no line of the ship output, no `ciEvidence` and no gh call.
  - R7. `changelog.d/T0-SHIP-CI-OBSERVATION.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `T0-SHIP-CI-OBSERVATION acceptance 1` of `tests/infra/github-ship.test.ts` passes: the cases of the Test cases section give the records it names. RED on T0-CI-OBSERVATION-SCAN: `ciObservation` is undefined. [R1] [R2] [R3] [dod arm 2]
  - 2. `T0-SHIP-CI-OBSERVATION acceptance 2` passes: a pending check and an absent required check, then an unreadable read. RED on T0-CI-OBSERVATION-SCAN: `ciObservation` is undefined. [R1] [R4] [R5] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants section, applied alone, fails the item it names. [R2] [R3] [R4] [R5]
  - 4. No existing line of a test file changes, except a needed update of the gh stub of `tests/infra/github-ship-remote.test.ts` that keeps every assertion. Every test of the files that name `GitHubShipPath` passes. The DoD runs `github-ship.test.ts` and `ci-narrative.test.ts`; the lane also runs `github-ship-remote.test.ts` when it exists. [R6] [dod arm 2]
  - 5. The changelog fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CI-OBSERVATION-SCAN]
budget: 55
tdd: true
resources: [ship-gh-script]
sweep: "At `grep -n` on 7f1d4d8f, `fail` (src/delivery/github-ship.ts:454-458) ends every gate; its CI sentinels come from :652, :653, :670, :673, :674 and :681. `ciLogLines` (:974-994) reads each Actions job's record and log. On 7f1d4d8f `git grep -ln GitHubShipPath -- tests` lists 18 test files. With the prototype their tests and those of tests/core/ci-observation.test.ts pass, 477 in all (ghship-all-3.log)."
forbid: [network]
non_goals:
  - "reading `ciObservation` in the card runner: T0-CARD-CI-OBSERVATION"
  - "removing `ciEvidence` or a gate line: the output and `ciEvidence` stay as they are"
  - "the scaffold and dry-run ship paths: they set no `ciObservation`, and the card runner reads their receipt as before"
hygiene: "Issue 1116. Prototype on the T0-CI-OBSERVATION-SCAN prototype over 7f1d4d8f: 51 changed lines outside the card file (src 29, the test 21, the fragment 1). Budget 55. RED, Windows, Node 22.23.1: both new tests fail, `ciObservation` undefined (red-3.txt). Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (mutants run alone, restored after each); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base); T0-BASE-SYNC-CLEAN-MERGE (the new tests spawn no git process)."
doc_sync: "none in this card: T0-CARD-CI-OBSERVATION states the field in docs/OPERATIONS.md and docs/ARCHITECTURE.md when the card runner reads it."
---

# T0-SHIP-CI-OBSERVATION

Issue: 1116

## Deliverable
A red or timed-out CI gate of `GitHubShipPath` returns `ciObservation`, typed records read from GitHub. The output and `ciEvidence` stay as they are.

## Decision
The owner's ruling of 2026-12-18 kept issue 1116 open for the typed CI observation, and FINAL-REPORT.md carries #1116 as an owner item. On 2026-12-20 the owner asked for Codex's solutions on all open issues ("25 issues left ask codex for solutions"). Codex's solution, section "### #1116" of `_local/orch-2026-12-19/solutions/answer-A1.txt`, is the decision: class READY, four cards in order. This card is the third: "populate observations in `github-ship.ts`, with adapter tests". The second is split in two for the size cap, so this card follows T0-CI-OBSERVATION-SCAN. The instruction settles the owner question, and the solution sets the design.

## Design
`ciLogLines` already reads each Actions job's record and log for the printed lines. It now also returns each job as a record: the run and job ids of the verified details URL, the first failed step and the printed lines of that step. The red gate passes its failed check runs and those jobs to `fail`. The two pending timeouts pass their pending list. Every other timeout gets an observation with no check and no job. Names stay as GitHub gives them; only the gate lines encode them.

## Test cases
- Acceptance 1: a red Actions job `check [x] runs/2` (run 123, job 456) failed in `Run npm run check` with a failing test. A red check `lint` is not an Actions job. The observation holds both checks and one job, whose excerpt is the printed step lines. An unreadable job record gives step null and no excerpt. An unreadable log gives the step and no excerpt.
- Acceptance 2: a pending check `test` and a required check `build` that never reported give two checks, the second with status `absent`. An unreadable check-run read gives no check.

## Mutants
| Id | Change in `src/delivery/github-ship.ts` | Fails |
|---|---|---|
| Q1 | the red gate passes no jobs | acceptance 1 |
| Q2 | red checks keep every field of the check run | acceptance 1 |
| Q3 | no excerpt recorded | acceptance 1 |
| Q4 | the record's first step, not its first failed step | acceptance 1 |
| Q5 | an absent required check left out of a timeout | acceptance 2 |
| Q6 | a timeout with no records labelled `red` | acceptance 2 |
| Q7 | names encoded as on the gate line | acceptance 1 |
| Q8 | a job whose record cannot be read is dropped | acceptance 1 |

## Order with other cards
This card depends on T0-CI-OBSERVATION-SCAN. Per the orch instruction, it carries `resources: [ship-gh-script]`, as T0-SHIP-REVIEWED-REMOTE-SHA does, so the two lanes never run at the same time. This card adds no gh call, so the script of `tests/infra/github-ship-remote.test.ts` needs no change. The file is in `allow_paths` only so the later lane can update that script if a change is needed. If that file exists on the lane's base, the lane runs it beside the DoD.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered first, so the PR changes this file by run records only. The prototype changes 51 lines outside this file. Recent card PRs wrote 32 to 52 lines of run records, most 39 to 43. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship.test.ts tests/scenarios/ci-narrative.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: acceptance 1 and 2 pass, every existing test of the two files passes unchanged, and the typecheck and `check:tree` are clean.

## Draft evidence
In `_local/orch-2026-12-19/issue-1116/`, Windows 11, Node 22.23.1: `red-3.txt`, `dod-3.txt`, `mutants-3.txt` (table `mutants-3.json`), `ghship-all-3.log`, `validate-3.txt`, prototype `proto-3.diff` on top of `proto-2s.diff`, Codex round answers `answer-<n>.txt`.

## PR summary
### What
A red or timed-out CI gate of `GitHubShipPath` now returns `ciObservation` beside `ciEvidence`. The ship output and `ciEvidence` do not change.
### Why / Intent
Issue 1116, card 4 of 5: the card runner can then read typed records from GitHub, not the printed gate lines. Card 5 makes the runner read it.
### How / Behaviour
`ciLogLines` also returns each Actions job it read: run and job ids, first failed step or null, and the printed step lines. The red gate passes its red checks and those jobs. A pending timeout passes its pending checks; any other timeout passes no check.
### System impact
`ShipResult` gains a value in an optional field that no caller reads yet.
CLI/API/state compatibility: no command, exit code, output line or stored record changes.
Performance and resource lifetime: Not applicable: no new gh call, file or process.
Concurrency and locking: Not applicable: no lock or state.
### Security
Permissions and trust boundaries: Not applicable: no new path runs.
Untrusted input: names stay as GitHub gives them in the record; the gate lines still encode them.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.
### Tests and review
Acceptance 1 and 2 of `tests/infra/github-ship.test.ts` pin the red and timeout records.
Failure cases: a non-Actions red check, an unreadable job record, an unreadable log, a first failed step with no start time, an absent required check and an unreadable check-run read.
Evidence and verification limits: DoD passed on Windows 11, Node 22.23.1. Linux runs in CI only.
### Risk
Low: no caller reads the field yet.
Failure and detection: a wrong record fails acceptance 1 or 2.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-SHIP-CI-OBSERVATION, goal g-20261220185404-30d75c, issue 1116.
### Docs
Not applicable: card 5 documents the field (`doc_sync`).

## Attempt evidence
RED a665ae49: on main both new tests fail at `deepStrictEqual`, `ciObservation` undefined. Q1 to Q8 applied alone fail acceptance 1 or 2 as the Mutants table names. R3 decision 1 (P2): a first failed step with no start time got a later step's lines; now no excerpt, and acceptance 1 asserts it. Guard sweep, each fails acceptance 1: `excerpt` always set; no start-time check. Q3, Q4, Q6 and Q8 cover the others.

| Item | Proof | Result |
|---|---|---|
| 1, 2 | DoD: acceptance 1 and 2 of `github-ship.test.ts` | pass |
| 3 | Q1 to Q8 applied alone | pass |
| 4 | DoD; the 20 test files that name `GitHubShipPath`: 498 pass | pass |
| 5 | DoD: `changelog-fragments.test.ts` | pass |
| 6 | DoD: typecheck and `check:tree` | pass |
