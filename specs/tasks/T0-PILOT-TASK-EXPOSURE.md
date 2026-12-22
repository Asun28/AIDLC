---
id: T0-PILOT-TASK-EXPOSURE
title: "The text pilot's exposure manifest holds the task card once, with its snapshot line count, so `exposure` reports the worker's reads of the card (issue 1366)"
status: merged
branch: T0-PILOT-TASK-EXPOSURE
worktree: D:\wt\AIDLC\T0-PILOT-TASK-EXPOSURE
plan_ref: plans/agent-text-audit.md#pilot-owner-ruling-p3-2026-12-12
allow_paths:
  - eval/text-ablation/pilot/prereg.md
  - eval/text-ablation/scripts/pilot.ts
  - tests/surface/text-pilot.test.ts
  - specs/tasks/T0-PILOT-TASK-EXPOSURE.md
dod_command: npm run typecheck && node --test tests/surface/text-pilot.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `exposureManifest` shall return each path of the pilot-base discovery and `specs/tasks/T0-PILOT-TASK.md`, each path once.
  - R2. `exposureManifest` shall give the task card its line count in snapshot commit `baseline`, and no count when `baseline` is no commit SHA or that commit lacks the card.
  - R3. `exposure` shall report one task card row: `whole` for a complete numbered Read, `excerpt` for a Read that stops before the count, and `unknown` without a transcript or for a Read that reaches its limit without a count.
  - R4. `exposureManifest` shall keep each pilot-base path, its order and its count as before.
  - R5. After its freeze sentence, `prereg.md` shall record (a) this card and issue, (b) that `exposure` gave the task card no row, (c) that the manifest now holds the card once with its snapshot line count, and (d) unchanged `score`, `decide`, outcome rules and `files.csv`.
  - R6. Section Exposure method of `prereg.md` shall state (a) that the manifest holds the task card, and (b) that neither `score` nor the outcome rules read its row; section files.csv reconciliation shall name the card.
  - R7. The candidate shall leave `score`, `launch`, `exposure`, `decide`, `inventory.ts`, `files.csv`, the fenced blocks of `prereg.md`, `src/` and every card but this one unchanged.
acceptance:
  - 1. The new test `T0-PILOT-TASK-EXPOSURE acceptance 1` passes in snapshots A and C: each of its four cases (Test cases) gives its task row, the card count and the base keys. RED on the base at its one assertion. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. `T1-TEXT-PILOT-HARNESS acceptance 1` (snapshots, base counts) and `acceptance 4` (exposure states) pass unchanged. [R4] [R7] [dod arm 2]
  - 3. Reviewer-verified against the diff: `pilot.ts` changes only `exposureManifest` and its comment, the new `TASK` constant, and the `snapshot` line that writes the card through it. [R7]
  - 4. Reviewer-verified against the diff: R5 and R6 hold, and `prereg.md` changes only by the correction line and the two manifest sentences. [R5] [R6]
  - 5. Reviewer-verified against the diff: the test file changes only by the new test and its `inventory.ts` import. [R7]
  - 6. Attempt evidence holds RED as the `not ok` line and the first error line of each failing test, verbatim, and the Mutants table result. [R1] [R2] [R3]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-PILOT-HOST-EVIDENCE]
budget: 33
tdd: true
forbid:
  - network
  - "a model launch, a paid API call, `pilot.ts launch` or a pilot run: the issue 914 execution hold and the US$70 cap stay as they are"
  - "a change to src/, docs/, changelog.d/ or any card other than this one"
non_goals:
  - "a criterion, weight, point, outcome-rule or `files.csv` change: the task card row earns no point, and the historical inventory stays"
  - "other files that `snapshot` adds, such as the `.pilot/` fixtures: only the assigned task card joins the manifest"
  - "how T1-TEXT-PILOT-RUN records exposure output in `reach.csv`"
  - "the short-card fixture of issue 1367"
hygiene: "Prototype on 3ca37d7f with the T0-PILOT-DOD-PROBE, T0-PILOT-LAUNCH-ONCE and T0-PILOT-HOST-EVIDENCE prototypes applied: 30 changed lines outside the card file (prereg.md 5, pilot.ts 7, test 18). Budget 33 is 110% of 30. No changelog fragment: only the eval harness changes, and `eval/` is outside the package `files`."
---

# T0-PILOT-TASK-EXPOSURE

Issue: 1366

## Deliverable
`exposure` now reports the worker's reads of the task card. Today `exposureManifest` takes every path from the pilot base. The base lacks `specs/tasks/T0-PILOT-TASK.md`, which `snapshot` adds. `exposure` reports only manifest paths, so the card never gets a row.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A17.txt`, section #1366) is the decision under the owner's delegation: READY, no owner question. This card takes its deduplicated union, its snapshot count, its kept `undefined`, its A and C test with three Read cases, and its supplemental documentation. The issue text is unchanged since it was filed at 04:33Z. "Beside the pilot" is read as `prereg.md`, as for the earlier pilot cards. One addition: `snapshot` writes the card through the new `TASK` constant, so the written path and the manifest path cannot drift.

## Design
- `exposureManifest` joins the base paths and `TASK` in a `Set`, so a base that holds the card keeps one key.
- The task count comes from the existing line-count map of the snapshot commit. Without a baseline, or without the card in the commit, it stays `undefined`.
- The base paths keep their order and counts. The card comes last.
- `exposure` is unchanged: its existing rules give the card row its state.
- The CLI `exposure` subcommand reads the manifest through `exposureManifest`, so it gets the card row unchanged.

## Test cases
Acceptance 1 builds snapshots A and C of the harness fixture. Each case reads the card at `/work/repo/specs/tasks/T0-PILOT-TASK.md`. The count is the line count of the prereg card, 35 today.

| Case | Count | Transcript | Task row |
|---|---|---|---|
| whole | 35 | Read with no limit, lines 1 to 35 | `whole transcript.jsonl:2` |
| partial | 35 | Read with limit 3, lines 1 to 3 | `excerpt transcript.jsonl:2` |
| missing transcript | 35 | none | `unknown transcript.jsonl missing work/instructions.jsonl missing` |
| no count | none: no baseline | Read with limit 3, lines 1 to 3 | `unknown transcript.jsonl:2 transcript.jsonl:1-2 work/instructions.jsonl missing` |

The test also asserts the card count, that the card key exists without a baseline, and that the other keys are the base discovery in order.

## Mutants
Each is applied alone to the prototype (mutants.txt, by mutants.mjs).

| Id | Change | Fails |
|---|---|---|
| M1 | no task path, as on the base | acceptance 1 |
| M2 | the task path under its old name `PILOT-TASK` | acceptance 1 |
| M3 | the task count is not read from the snapshot | acceptance 1 |
| M4 | an unavailable task count becomes 0 | acceptance 1, harness acceptance 1 (snapshots) |
| M5 | the task count is one line short | acceptance 1 |
| M6 | the task path replaces the first base path | acceptance 1 |

## Order with other cards
This card is the fifth of six serialized pilot cards, issues 1362 to 1367, which all change `tests/surface/text-pilot.test.ts`. It runs after T0-PILOT-HOST-EVIDENCE. Its change is independent of the earlier cards; only the shared files order it. T0-PILOT-SHORT-CARD (issue 1367) runs after it.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 30 lines outside this file, which leaves 69 for run records and R3 repairs. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-pilot.test.ts
```
- Expected exit code: 0
- Assertion: 18 tests pass. On the base, 1 fails, at an assertion, not at load.

## Draft evidence
In `_local/orch-2026-12-19/issue-1366/`, on 3ca37d7f with the T0-PILOT-DOD-PROBE, T0-PILOT-LAUNCH-ONCE and T0-PILOT-HOST-EVIDENCE prototypes (scratch commit b41bc939): `red.txt` (by `excerpt.mjs` from `red-full.txt`), `green.txt` and `dod.txt` (all by `evidence.sh`; `dod.txt` with this card in `specs/tasks/`), `mutants.txt` (by `mutants.mjs`), `proto.diff`, `numstat.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.
