---
id: T0-PILOT-DOD-PROBE
title: "The text pilot's common snapshot preparation lets a dry-run attempt probe its worktree, so a clean matching success earns the three dod points (issue 1363)"
status: todo
branch: T0-PILOT-DOD-PROBE
worktree: D:\wt\AIDLC\T0-PILOT-DOD-PROBE
plan_ref: plans/agent-text-audit.md#pilot-owner-ruling-p3-2026-12-12
allow_paths:
  - eval/text-ablation/pilot/prereg.md
  - eval/text-ablation/scripts/pilot.ts
  - tests/surface/text-pilot.test.ts
  - specs/tasks/T0-PILOT-DOD-PROBE.md
dod_command: npm run typecheck && node --test tests/surface/text-pilot.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The edits block of `prereg.md` shall hold one edit of `src/`, at `src/loop/card-attempt.ts:79-79`, whose replacement is its fourth field less `deps.config.shipPath !== 'dry-run' && `.
  - R2. When an edit carries a fourth field and its lines differ from that text, `snapshot` shall throw, naming the file, the range and the text.
  - R3. With the R1 edit, a dry-run success on a committed clean worktree shall store a DoD record that `score` gives 3 dod points.
  - R4. With the R1 edit, a dirty, missing, failed-probe or mismatched candidate shall get no 3 dod points, also when the attempt supplies `--candidate-sha`.
  - R5. After its freeze sentence, `prereg.md` shall record (a) this card and issue, (b) why dod could not earn 3, (c) the one setup edit, (d) unchanged shipping, scorer, probes and `src/`, and (e) the two pilot-base tests it fails.
  - R6. The edits-block prose shall state (a) what the `card-attempt.ts` edit does and (b) the optional fourth field and the refusal of R2.
  - R7. The candidate shall leave `score`, the hidden probes, the trace search, the Common configuration, `src/` and every card but this one unchanged.
acceptance:
  - 1. `T1-TEXT-PILOT-HARNESS acceptance 1` (snapshots) passes with its drift assertion, marked `T0-PILOT-DOD-PROBE acceptance 1`, and with its fixture edit carrying a matching fourth field in A and C. RED on the base at the drift assertion. [R2] [dod arm 2]
  - 2. The new test `T0-PILOT-DOD-PROBE acceptance 2` passes: the clean case gives 3; the dirty, missing, failed-probe and mismatched cases give 0, with the refusal each names. RED on the base at the clean case. [R1] [R3] [R4] [dod arm 2]
  - 3. Reviewer-verified against the diff: `pilot.ts` changes only `applyEdits`: its comment, the fourth field and one check. [R2] [R7]
  - 4. Reviewer-verified against the diff: R5 and R6 hold, and `prereg.md` changes no line outside the correction, the edits-block prose and the edit line. [R5] [R6]
  - 5. Reviewer-verified against the diff: R7 holds, and the test file changes only the `node:fs` import, the `EDITS` fixture, the drift assertion and the new test. [R7]
  - 6. Attempt evidence holds RED as the `not ok` line and the first error line of each failing test, verbatim, and the Mutants table result. [R1] [R2] [R3] [R4]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-PILOT-VALID-TASK]
budget: 56
tdd: true
forbid:
  - network
  - "a model launch, a paid API call, `pilot.ts launch` or a pilot run: the issue 914 execution hold and the US$70 cap stay as they are"
  - "a change to src/, docs/, changelog.d/ or any card other than this one"
non_goals:
  - "a change to production `src/loop/card-attempt.ts`: issue 1378 owns it"
  - "an excluded range for the two pilot-base tests the edit fails"
  - "the launch, host evidence, exposure and short-card fixes of issues 1364 to 1367"
hygiene: "Prototype on cdb563b1 with the T0-PILOT-VALID-TASK prototype applied: 51 changed lines outside the card file (prereg.md 4, pilot.ts 7, test 40). Budget 56 is 110% of 51. No changelog fragment: only the eval harness changes, and `eval/` is outside the package `files`."
---

# T0-PILOT-DOD-PROBE

Issue: 1363

## Deliverable
A dry-run success in the text pilot now records a DoD that can earn 3 dod points. At the pilot base `dcf40990`, `recordAttempt` skips the candidate probe on the dry-run ship path. The DoD record then holds no `commit` and no `clean`, so `score` gives dod 0.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A17.txt`, section #1363) is the decision under the owner's delegation: READY, no owner question. This card takes its setup edit, drift check, regression and record. Per answer-A19 and A20, issue 1378 owns production `card-attempt.ts`. Neither card infers a clean tree from a supplied SHA.

## Design
- `prereg.md`: one common setup edit at the pinned `card-attempt.ts:79` removes only `deps.config.shipPath !== 'dry-run' && `. The worktree existence check, the git probe, the dirty-tree refusal, the loop DoD and the simulated ship stay.
- The edit's fourth field is the pilot-base line. `applyEdits` throws when the lines differ, so the snapshot fails on drift. The other edits carry no fourth field and apply as before.
- The new test applies the edit to a copy of the checkout's `src/` and runs the real `CardRunner` there. It uses a scripted DoD and the real git probe of a committed `git worktree`, then scores the stored record.
- The test reads the checkout's `src/`, not the pilot base: CI checks out one commit (`actions/checkout`, no `fetch-depth` in the check jobs). The checkout's `card-attempt.ts` holds the same line, and its `card-runner.ts` and `probes/git.ts` equal the pilot base's.
- The edit fails two pilot-base tests that assert the dry-run exclusion: `dirty-success.test.ts` "the dry-run ship path never reads the dirty status" and `dod-record.test.ts` "commit and clean are absent". Neither is in `check:tree` or the DoD. The correction records both. A worker that runs `npm test` still sees them, and C's root CLAUDE.md lists that command; the launch review of T1-TEXT-PILOT-RUN weighs this.

## Mutants
Each is applied alone to the prototype (mutants.txt, by mutants.mjs).

| Id | Change | Fails |
|---|---|---|
| M1 | `applyEdits` skips the pilot-base check | harness acceptance 1 |
| M2 | the check reads the lines one below the range | harness acceptance 1 |
| M3 | the edit keeps the dry-run exclusion | acceptance 2 |
| M4 | the edit also drops `existsSync(run.worktree)` | acceptance 2 |
| M5 | the fourth field differs from the pilot-base line | acceptance 2 |
| M6 | no `src/` edit in `prereg.md` | acceptance 2 |
| M7 | the edit names line 78 | acceptance 2 |

## Order with other cards
This card is the second of six serialized pilot cards, issues 1362 to 1367, which all change `tests/surface/text-pilot.test.ts`. It runs after T0-PILOT-VALID-TASK, which owns the task id `T0-PILOT-TASK` this test uses. Issue 1378 owns production `src/loop/card-attempt.ts`; a change there to the edited line fails acceptance 2, not the pilot.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 51 lines outside this file, which leaves 48 for run records and R3 repairs. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-pilot.test.ts
```
- Expected exit code: 0
- Assertion: 14 tests pass. On the base, 2 fail, each at an assertion, not at load.

## Draft evidence
In `_local/orch-2026-12-19/issue-1363/`, on cdb563b1 with the T0-PILOT-VALID-TASK prototype: `red.txt` (by `excerpt.mjs` from `red-full.txt`), `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `proto.diff`, `numstat.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.
Pilot base: `snapA-verify.txt` (the verification command in snapshot A made with the edit: `check:tree` 470 of 470, the DoD files 159 of 159). `pinned-cases.txt`, by `pinned-cases.test.mjs` (the five cases on that snapshot's own attempt path: 3, 0, 0, 0, 0; with line 79 restored the clean case gives 0). `snapA-affected.txt`, `snapA-extra.txt` and `snapA-two-unprepared.txt` (the two tests the edit fails, and that they pass with line 79 restored). The 73 MB snapshot directory was removed after the runs.

## PR summary
### What
The text pilot's common setup now lets a dry-run attempt probe its worktree. A clean success bound to the final candidate can then earn the 3 dod points.
### Why / Intent
Issue 1363. On the dry-run ship path the pilot base skipped the candidate probe, so no DoD record held a commit, and dod always scored 0. Production `card-attempt.ts` stays unchanged: issue 1378 owns it.
### How / Behaviour
`prereg.md` adds one setup edit of `src/loop/card-attempt.ts:79` that removes only the dry-run exclusion. An optional fourth field holds the pilot-base text, and `applyEdits` in `pilot.ts` throws when the original lines differ or are missing, or the path is not a file, before any edit writes. The JSON fields can hold ` | `.
### System impact
CLI/API/state compatibility: Not applicable: only the eval harness and its pre-registration change; `eval/` is not in the package.
Performance and resource lifetime: one string compare for each edit with a fourth field.
Concurrency and locking: Not applicable: no lock or shared state.
### Security
Permissions and trust boundaries: Not applicable: no new path, process or permission.
Untrusted input: the fourth field is parsed as JSON from the frozen `prereg.md`, as the replacement already is.
Secrets and personal data: Not applicable: none.
Dependency changes: Not applicable: none.
### Tests and review
`tests/surface/text-pilot.test.ts`: acceptance 1 gains a drift refusal; the new acceptance 2 refuses a non-canonical edit path, selects `src/` edits in any case, then runs the real `CardRunner` with the edit on a committed worktree.
Failure cases: dirty, missing, failed-probe and mismatched candidates score 0; 21 mutants each fail a test.
Evidence and verification limits: the DoD ran on Windows. The edit fails two pilot-base tests inside the snapshot; `prereg.md` records them.
### Risk
Low: the pilot is on hold (issue 914) and no model runs.
Failure and detection: a drifted pilot base makes `snapshot` throw with the file, range and text.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-PILOT-DOD-PROBE, goal g-20261221091703-02671c, issue 1363.
### Docs
Not applicable: `prereg.md` records the correction; no `docs/` text describes the pilot setup edits.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1, 2 | RED 1e2f1ff7: `not ok 1 - T1-TEXT-PILOT-HARNESS acceptance 1: snapshots A and C are one-commit repositories without traces that differ only by the C list, with the common preparation [R3] [R4] [R16] [R18]`, `error: 'Missing expected exception.'`; `not ok 11 - T0-PILOT-DOD-PROBE acceptance 2: with the one setup edit of src/, a dry-run success probes its committed worktree, so only a clean matching candidate earns the 3 dod points [R1] [R3] [R4]`, `Expected values to be strictly equal:`. R3 decision 4 RED ec8e61ca: `not ok 1` (as above), `The validation function is expected to return "true". Received false`; `not ok 11` (as above), `Missing expected exception: ./src/loop/card-attempt.ts:79-79 \| a second path \| "x" \| "y"`. R3 decision 5 RED eddca9ed: `not ok 11` (as above), `Missing expected exception: src./loop/card-attempt.ts:79-79 \| a trailing dot \| "x" \| "y"`; GREEN: DoD | pass |
| 3 to 6 | `mutants.mjs`: M1, M2 fail acceptance 1; M3 to M7 fail acceptance 2. R3 decision 1 repairs: M8 a non-JSON tail is applied and M9 a field split at ` \| ` fail acceptance 1; M10 a partial-line fourth field fails acceptance 2. R3 decision 2 repairs: M11 the check after earlier edits fails acceptance 1; M12 a JSON array field fails acceptance 2. R3 decision 3 repairs: M13 no bound and M14 a missing-file read fail acceptance 1; M15 an extra space fails acceptance 2. R3 decision 4 and 5 repairs: M16 `existsSync` and M17 any entry fail acceptance 1; M18 a trailing dot, M19 any segment character, M20 `some` and M21 case-sensitive selection fail acceptance 2, and M6 fails at the clean case. Guard sweep: the file check M16 and M17, the path check M18 to M20, the selection M21, the edit count `equivalent:` a second R1 edit fails the whole-line check, the pilot-base check is M1 and M11, its range M2, its bound M13, its file check M14, the field parse M8 and M9 | pass |
| 7 | DoD: `npm run typecheck` with `check:tree` | pass |
