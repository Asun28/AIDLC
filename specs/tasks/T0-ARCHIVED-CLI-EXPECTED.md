---
id: T0-ARCHIVED-CLI-EXPECTED
title: "The cards validate CLI tests pin the archived-card report and the malformed-card error as literals (issue 1234)"
status: merged
branch: T0-ARCHIVED-CLI-EXPECTED
worktree: D:\wt\AIDLC\T0-ARCHIVED-CLI-EXPECTED
allow_paths:
  - tests/surface/cards-validate-one.test.ts
  - specs/tasks/T0-ARCHIVED-CLI-EXPECTED.md
dod_command: npm run typecheck && node --test tests/surface/cards-validate-one.test.ts tests/surface/card.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The test `acceptance 2: an id a card or an archived card has, and no --card, print what validateRegistry gives` shall assert that `cards validate --card T0-ONE-ARCHIVED` exits 0 and prints the literal JSON `{ ok: true, cards: 1, blocking: [], errors: [], findings: { 'T0-ONE-ARCHIVED': [] } }`.
  - R2. The test `acceptance 2: a registry parse error is printed and fails the valid id, a missing id and the whole registry` shall assert that `errors`, the list each of its CLI reports is compared with, equals the literal `['T0-ONE-BROKEN.md: no front matter [CARD-FM-MISSING]']`.
  - R3. The card shall only add lines: every existing line of `tests/surface/cards-validate-one.test.ts`, each assertion included, stays, and no file under `src/` changes.
acceptance:
  - 1. Every test of the two DoD files passes on unchanged `src/`, the two changed tests included. [R1] [R2] [dod arm 2]
  - 2. Mutant sweep, in the attempt evidence. Each mutant of the Mutants table, applied alone in a disposable checkout of the candidate, fails the changed file at the assertion its row names. [R1] [R2]
  - 3. Reviewer-verified against the diff: R3. [R3]
  - 4. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 10
tdd: false
sweep: "Main 0d96e186. The test file is unchanged since the issue's commit 85278e07: `fromRegistry` :40-50, the parity test :68-86, the parse-error test :88-102. The issue's `if (!isArchived)` moved from src/artifacts/card.ts:307 to :313."
forbid:
  - network
  - credentials
non_goals:
  - "a literal for the text form of `--card T0-ONE-ARCHIVED`: the issue asks for the JSON and the exit code"
  - "an archived fixture card with parse findings: without one, deleting `if (archived) result.findings = [];` (:242) survives main's tests and this card's"
hygiene: "Issue 1234, from the test audit of 85278e07. Lessons T0-TEST-GIT-HELPER and T0-CARDS-VALIDATE-WORKTREE apply to the mutant anchors. No behaviour changes: no changelog fragment, no document change."
doc_sync: none
---

# T0-ARCHIVED-CLI-EXPECTED

Issue: 1234

## Deliverable
`tests/surface/cards-validate-one.test.ts` fails on six one-line mutants of `src/artifacts/card.ts` that main's copy of the file passes.

## Mutants
Lines of `src/artifacts/card.ts` on 0d96e186. M1 is the issue's. Refuse a mutant unless its anchor occurs exactly once in the file. The anchors of M2 and M3 include the next line, since their first line occurs twice.

| Id | Change | Fails at |
|---|---|---|
| M1 | `if (!isArchived) {` made `if (true) {` (:313) | the archived JSON (R1) |
| M2 | `result.archived = archived;` before `cards.push(result);` made `= false;` (:243) | the archived JSON (R1) |
| M3 | `read(archiveDir, true);` before `return { dir, archiveDir, cards, errors };` made `read(archiveDir, false);` (:248) | the archived JSON (R1) |
| M4 | the `[CARD-FM-MISSING]` finding of the no-front-matter return made `findings: []` (:94) | the `errors` literal (R2) |
| M5 | `errors.push({ file, error: result.error, findings: result.findings })` made `findings: []` (:239) | the `errors` literal (R2) |
| M6 | `error: 'no front matter'` made `error: 'unparseable'` (:94) | the `errors` literal (R2) |

M1 also fails the typecheck, since `isArchived` is then unused; `node --test` runs it by type stripping.

## Mutation evidence replacing RED
The changed tests pass on main's `src/`, so the card sets `tdd: false` and the loop asks no RED receipt. `aidlc card attempt` records the success with `--dod-receipt` alone. Run each mutant in a detached `git worktree add` of the candidate with a `node_modules` junction, never in the card worktree. Record each result in `## Attempt evidence`.

## Shared hunks
None. No open card lists `tests/surface/cards-validate-one.test.ts` or `src/artifacts/card.ts` in `allow_paths` on 0d96e186. T0-CARD-CONTEXT-MINIMUM and T0-CONTEXT-KEEP-CARD-ROW are merged.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`. The card PR, run records included, stays at most 99 changed lines. The card is registered on main first, so the PR changes this file by run records only. The prototype has 5 lines outside the card file. That leaves 94 lines for run records and R3 repairs, or 89 at the budget of 10. Recent card PRs wrote 30 to 46 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/cards-validate-one.test.ts tests/surface/card.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 4 pass.

## Draft evidence
In `_local/orch-2026-12-19/issue-1234/`, Windows 11, Node 22.23.1, on 0d96e186. The prototype adds 5 lines and deletes none (`proto.diff`). DoD exit 0 in 28 s, with the card file in `specs/tasks/`: `check:tree` 470 of 470, then 51 of 51 (`dod.txt`). Main's copy of the test file passes each of M1 to M6 (`mutants.txt`). The changed file fails M1 to M3 at the archived JSON (:89). It fails M4 to M6 at the `errors` literal (:96). `card.test.ts` fails M1 to M4 too; M5 and M6 fail no test of the two files on main.
