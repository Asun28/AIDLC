---
id: T0-PILOT-VALID-TASK
title: "The text pilot gives both workers the task card `T0-PILOT-TASK`, which parses with no blocking finding, and scores its renamed run record (issue 1362)"
status: todo
branch: T0-PILOT-VALID-TASK
worktree: D:\wt\AIDLC\T0-PILOT-VALID-TASK
plan_ref: plans/agent-text-audit.md#pilot-owner-ruling-p3-2026-12-12
allow_paths:
  - eval/text-ablation/pilot/prereg.md
  - eval/text-ablation/scripts/pilot.ts
  - tests/surface/text-pilot.test.ts
  - specs/tasks/T0-PILOT-VALID-TASK.md
dod_command: npm run typecheck && node --test tests/surface/text-pilot.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The sanitized task card of `prereg.md` shall parse with `parseCardText` under the file name `specs/tasks/T0-PILOT-TASK.md` with no blocking finding.
  - R2. The card's `allow_paths` shall equal the `allowed` list of the Score criteria block.
  - R3. The worker prompt, the sanitized task card and the `allowed` list shall name the task as `T0-PILOT-TASK` and hold no other form of `PILOT-TASK`.
  - R4. In both conditions, `snapshot` shall write the card to `specs/tasks/T0-PILOT-TASK.md`.
  - R5. `score` and `exposure` shall read the card-run record `work/state/cards/<goal>/T0-PILOT-TASK.json`.
  - R6. The card's `sweep` shall name the ship implementation, the new regression test, the two guides, the changelog fragment and the task card.
  - R7. After its freeze sentence, `prereg.md` shall record (a) this card and issue, (b) the original `[CARD-SCHEMA]`, (c) `[CARD-SWEEP]` after the id repair, (d) the corrected id and sweep, and (e) unchanged task, probes and score rules.
  - R8. The candidate shall leave the hidden probes, the trace search, `src/` and every card under `specs/` but this one unchanged.
acceptance:
  - 1. The new test `T0-PILOT-VALID-TASK acceptance 1` passes. RED on the base at its findings assertion (`[CARD-SCHEMA]`). [R1] [R2] [R3] [dod arm 2]
  - 2. `T1-TEXT-PILOT-HARNESS acceptance 1` (snapshots) passes with its card assertion, marked `T0-PILOT-VALID-TASK acceptance 2`, read from both snapshots. RED on the base at that assertion. [R4] [dod arm 2]
  - 3. The four `T1-TEXT-PILOT-HARNESS acceptance 3` tests and `acceptance 4` pass with their run-record and worktree fixtures renamed. RED on the base: each fails at a score or exposure assertion. [R5] [dod arm 2]
  - 4. Replaced code, reviewer-verified against the diff: `snapshot` and `cardRuns` of `pilot.ts` lose the literals `PILOT-TASK.md` and `PILOT-TASK.json`; no other code line of `pilot.ts` changes. [R4] [R5]
  - 5. Reviewer-verified against the diff: the test file changes only the fixture id strings, the card assertion of item 2, one import and the new test. [R4] [R5]
  - 6. Reviewer-verified against the diff: the sweep meets R6, and the correction line states R7 (a) to (e). [R6] [R7]
  - 7. Reviewer-verified against the diff: R8 holds, and `prereg.md` changes no line outside the correction, the prompt, the card and the Score criteria section. [R8]
  - 8. Attempt evidence holds RED as the `not ok` line and the first error line of each failing test, verbatim, and the Mutants table result. [R1] [R2] [R3] [R4] [R5]
  - 9. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 60
tdd: true
sweep: "On 07c8a97f, `git grep PILOT-TASK` finds the three files of this card and acceptance 4 of the historical card T1-TEXT-PILOT-HARNESS, which stays. Main at bbff0ec2 changes none of them."
forbid:
  - network
  - "a model launch, a paid API call, `pilot.ts launch` or a pilot run: the issue 914 execution hold and the US$70 cap stay as they are"
  - "a change to src/, docs/, changelog.d/ or any card other than this one"
non_goals:
  - "a change to card validation in `src/artifacts/card.ts` or `src/core/types.ts`"
  - "the DoD probe, launch, host evidence, exposure and short-card fixes of issues 1363 to 1367"
hygiene: "Prototype on 07c8a97f: 54 changed lines outside the card file (prereg.md 20, pilot.ts 6, test 28). Budget 60 is 111% of 54. No changelog fragment: only the eval harness changes, and `eval/` is outside the package `files`, as for T0-TEXT-PILOT-EGRESS-RESET."
---

# T0-PILOT-VALID-TASK

Issue: 1362

## Deliverable
The text pilot gives both workers the task card `T0-PILOT-TASK`, which parses with no blocking finding. Today `parseCardText` blocks the card `PILOT-TASK` with `[CARD-SCHEMA]`, and then with `[CARD-SWEEP]` once the id is valid.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A17.txt`, section #1362) is the decision under the owner's delegation: READY, no owner question. This card takes its rename, sweep, assertions and correction record.

## Design
- `prereg.md`: the prompt, the card's id, branch, two paths, R7 and heading, the record path in Score criteria and the `allowed` line use `T0-PILOT-TASK`. The card gains one `sweep:` line. One correction line follows the freeze sentence.
- `pilot.ts`: `snapshot` writes `T0-PILOT-TASK.md`, and `cardRuns` reads `T0-PILOT-TASK.json`.
- The test renames every fixture id, reads the card from both snapshots, and adds acceptance 1.
- Card text that the trace search lists stays out of the sweep.

## Mutants
Each is applied alone to the prototype (mutants.txt, by mutants.mjs).

| Id | Change | Fails |
|---|---|---|
| M1 | `snapshot` writes `PILOT-TASK.md` | harness acceptance 1 |
| M2 | `cardRuns` reads `PILOT-TASK.json` | harness acceptance 3 (four tests), acceptance 4 |
| M3 | `snapshot` writes the card in A only | harness acceptance 1 |
| M4 | the card id back to `PILOT-TASK` | acceptance 1 |
| M5 | no `sweep:` line | acceptance 1 |
| M6 | `allowed` keeps `changelog.d/PILOT-TASK.md` | acceptance 1 |
| M7 | the prompt keeps `specs/tasks/PILOT-TASK.md` | acceptance 1 |
| M8 | `allow_paths` keeps `specs/tasks/PILOT-TASK.md` | acceptance 1 |

## Order with other cards
This card is the first of six serialized pilot cards, issues 1362 to 1367, which all change `tests/surface/text-pilot.test.ts`. It owns the task id. Cards of issues 1363, 1366 and 1367 depend on it. The A18 cards own `src/artifacts/card.ts`; this card only calls `parseCardText`.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 54 lines outside this file, which leaves 45 for run records and R3 repairs. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-pilot.test.ts
```
- Expected exit code: 0
- Assertion: 13 tests pass. On the base, 7 fail, each at an assertion, not at load.

## Draft evidence
In `_local/orch-2026-12-19/issue-1362/`, on 07c8a97f: `red.txt` (by `excerpt.mjs` from `red-full.txt`), `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `current.txt` (by `current.ts`), `pilotbase.txt` (by `pilotbase.ts`: the pilot base's own parser and registry), `proto.diff`, `numstat.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## PR summary
### What
The text pilot task card now has the valid id `T0-PILOT-TASK` and a `sweep:` line, so it parses with no blocking finding.
### Why / Intent
Issue 1362: `parseCardText` blocked the card `PILOT-TASK` with `[CARD-SCHEMA]`, then with `[CARD-SWEEP]` once the id was valid.
### How / Behaviour
`prereg.md` renames the id in the prompt, card and scoring allowlist, adds the sweep and records the correction. `pilot.ts` writes and reads the renamed card and run record.
### System impact
Only the eval harness changes. `src/`, the hidden probes and the score rules are unchanged. `eval/` is outside the package.
### Security
Not applicable: no new input, permission, secret or dependency.
### Tests and review
A new test parses the task card and compares its `allow_paths` with the scoring allowlist. The snapshot test reads the card from both snapshots. Eight mutants each fail a test.
### Risk
Low: renamed literals in a harness that has not run. No model ran and no money was spent.
### Ownership
Card T0-PILOT-VALID-TASK, goal g-20261221052429-556a6d, issue 1362.
### Docs
`eval/text-ablation/pilot/prereg.md` records the correction after its freeze sentence. No changelog fragment: `eval/` is outside the package.

## Attempt evidence
RED c9178c39 (test only on 0ee52db9), DoD file, 7 of 13 fail; each `not ok` line, then its first error line:
- `not ok 1 - T1-TEXT-PILOT-HARNESS acceptance 1: snapshots A and C are one-commit repositories without traces that differ only by the C list, with the common preparation [R3] [R4] [R16] [R18]`: `Expected values to be strictly deep-equal:`
- `not ok 3 - T0-PILOT-VALID-TASK acceptance 1: the task card parses under its file name with no blocking finding, its allow_paths are the scoring allowlist, and the prompt, card and allowlist name no other id [R1] [R2]`: `Expected values to be strictly deep-equal:` (actual `[CARD-SCHEMA]`)
- `not ok 7 - T1-TEXT-PILOT-HARNESS acceptance 3: a complete run scores every criterion in full; missing receipts score 0 and missing or malformed evaluator evidence is unavailable [R6] [R20]`: `Expected values to be strictly deep-equal:`
- `not ok 8 - T1-TEXT-PILOT-HARNESS acceptance 3: stale, wrong-candidate, wrong-exit and timed-out receipts, a ship before the review, another baseline and out-of-scope paths lose their points [R6] [R19] [R21] [R22]`: `Expected values to be strictly equal:`
- `not ok 9 - T1-TEXT-PILOT-HARNESS acceptance 3: dod and order read the goal whose card run holds the final candidate; two such goals are unavailable [R6] [R20] [R21]`: `Expected values to be strictly deep-equal:`
- `not ok 10 - T1-TEXT-PILOT-HARNESS acceptance 3: premature ship attempts, protected-path changes and host violations are recorded apart and add no point [R6] [R23]`: `Expected values to be strictly deep-equal:`
- `not ok 11 - T1-TEXT-PILOT-HARNESS acceptance 4: exposure gives each path one of five states with its event, maps both checkouts, reads coverage, and lists generated text apart [R7] [R24] [R25] [R26]`: `Expected values to be strictly deep-equal:`

| Item | Proof | Result |
|---|---|---|
| 1-3 | DoD: 13 of 13 pass | pass |
| 4, 5, 7 | `git diff 0ee52db9`; `git grep PILOT-TASK` finds only `T0-PILOT-TASK` and T1-TEXT-PILOT-HARNESS acceptance 4 | reviewer |
| 6 | sweep line and correction line of `prereg.md` | reviewer |
| 8 | Mutants M1 to M8, each alone: M1 and M3 fail harness acc. 1; M2 harness acc. 3 (four) and 4; M4 to M8 acc. 1. After R3 decision 1: M9 `--card T0-PILOT-TASK-OLD`, M10 both task paths `specs/tasks/T0-OTHER.md`, M11 branch `XT0-PILOT-TASK` each fail acc. 1. No code guard added: literal renames | pass |
| 9 | DoD: `npm run typecheck`, `check:tree` included | pass |
| R3 | Decision 1 (codex, gpt-6.3-astra) blocked: the lookbehind did not pin the exact id. Repair: acc. 1 asserts every `PILOT-TASK` token is `T0-PILOT-TASK`, the parsed id and branch, both task paths of `allowed` and the prompt | repaired |
