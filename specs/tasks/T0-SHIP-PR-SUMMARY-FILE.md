---
id: T0-SHIP-PR-SUMMARY-FILE
title: "`GitHubShipPath` gives a draft or final pull request the attempt summary of a ship request whose commit is HEAD, through a final file in `.review/` whose bytes `gh` receives (issue 1379, part 1 of 2)"
status: merged
branch: T0-SHIP-PR-SUMMARY-FILE
worktree: D:\wt\AIDLC\T0-SHIP-PR-SUMMARY-FILE
allow_paths:
  - src/delivery/ship.ts
  - src/delivery/github-ship.ts
  - tests/infra/pr-summary.test.ts
  - tests/infra/github-ship-publish.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-PR-SUMMARY-FILE.md
  - specs/tasks/T0-SHIP-PR-SUMMARY-FILE.md
dod_command: npm run typecheck && node --test tests/infra/pr-summary.test.ts tests/infra/github-ship-publish.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `ShipRequest` shall carry an optional `prSummary` of `text` and `sha`.
  - R2. WHEN `prSummary.sha` is HEAD and `prSummaryBody` accepts `prSummary.text`, `GitHubShipPath` shall write the body `prSummaryBody` gives to `.review/pr-body-<stage>-<head>.md` and pass the bytes read back as the `--body` of `gh`.
  - R3. In R2, `<stage>` and the review line shall be `draft` with no pass in `publish`, and `final` with the verdict rule of the card text in `ship`.
  - R4. IF `prSummary` names another commit, `prSummaryBody` gives a reason for it, or the request has none, THEN `GitHubShipPath` shall send the text of the card as before and write no file.
  - R5. WHEN R2 holds, the `PR body:` line of the ship output shall name `the PR summary of the attempt`.
  - R6. The Pull request text paragraph of `docs/OPERATIONS.md` shall state (a) that a ship request can carry `prSummary`, an attempt summary and its commit, (b) that when that commit is HEAD and the paragraph's checks accept the text, it takes the place of the card section, with the same rule and `Card:` last line, (c) that the path writes that text to `.review/pr-body-<stage>-<head>.md`, `draft` in `publish` and `final` in `ship`, and `gh` gets the bytes read back, (d) that the output line names `the PR summary of the attempt`, and (e) that another commit, a refused text and no summary give the card text and write no file.
  - R7. The `GitHubShipPath` entry of `docs/ARCHITECTURE.md` shall state in one clause that a `prSummary` whose commit is HEAD and whose text `prSummaryBody` accepts takes the place of the card section, through `.review/pr-body-<stage>-<head>.md`, whose bytes `gh` gets.
  - R8. `changelog.d/T0-SHIP-PR-SUMMARY-FILE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `T0-SHIP-PR-SUMMARY-FILE acceptance 1` of `tests/infra/pr-summary.test.ts` passes. With a summary of HEAD that holds non-ASCII text and a final line feed, the ship creates the pull request, and rewrites a text the ship wrote, with the bytes of the final file. A hand-edited text is kept. Another commit, a summary with `@` and none give the card text and no file. RED at its first `assert.deepEqual`. [R1] [R2] [R3] [R4] [R5] [dod arm 2]
  - 2. `T0-SHIP-PR-SUMMARY-FILE acceptance 2` of `tests/infra/github-ship-publish.test.ts` passes. The draft gets the bytes of `pr-body-draft-<head>.md` with the no-pass line; another commit and none give the card text, and `.review/` stays empty. RED at its first `assert.deepEqual`. [R2] [R3] [R4] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails the test the row names. [R2] [R3] [R4] [R5]
  - 4. Reviewer-verified against the diff: the paragraph meets R6, the entry meets R7 and the fragment meets R8; `changelog-fragments.test.ts` passes. Replaced code: the two `prBody` calls of `publish` and `ship` give way to `finalBody`, which keeps `prBody` for the card text. [R6] [R7] [R8] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included, and every other test of the two test files passes unchanged. [R1] [R4] [dod arm 1] [dod arm 2]
depends_on: [T0-ATTEMPT-PR-SUMMARY]
budget: 80
tdd: true
sweep: "On ce42ca2a with the prototypes of issues 1393, 1376 (both cards), 1375, 1377 (both cards) and 1378 applied: `github-ship.ts:440` holds the draft body, 632-633 the final body and its source words, 752 `rewriteBody`, 775 the manual-body check; `ship.ts:72` the last `ShipRequest` field. No caller sets `prSummary` before card 2. Impact: impact-c1.txt."
forbid:
  - network
  - "a change to `prSummaryBody`, `prBody`, `shipWroteBody`, `prTitle`, the secret scan, the verdict gates or the CI resume"
  - "a caller that sets `prSummary`: card T0-SHIP-ATTEMPT-PR-SUMMARY owns it"
  - "a change to either implementer copy or to an aidlc-loop skill file"
non_goals:
  - "the loop that reads the attempt's `pr-summary` file and sets `prSummary`: T0-SHIP-ATTEMPT-PR-SUMMARY (issue 1379, part 2)"
  - "a final file for the card text: a run without an attempt summary keeps card handling, and `.review/` stays as before"
  - "the scaffold and dry-run paths: they ignore `prSummary`"
  - "a final file that cannot be written: `publish` returns that error as any throw; `ship` throws after the push, and the loop settles it as a thrown ship"
hygiene: "Prototype on ce42ca2a with the prototypes of issues 1393, 1376, 1375, 1377 and 1378 applied: 56 changed lines outside this file (github-ship.ts 16, ship.ts 2, pr-summary.test.ts 21, github-ship-publish.test.ts 12, docs 4, fragment 1). The whole PR has a 120-line limit (Size)."
doc_sync: "docs/OPERATIONS.md, Pull request text (line 1009 on the prototype base): five sentences after its last one; docs/ARCHITECTURE.md, the `GitHubShipPath` entry (line 257), one clause; the changelog fragment."
---

# T0-SHIP-PR-SUMMARY-FILE

Issue: 1379 (step 2 of 3; part 1 of 2). T0-SHIP-ATTEMPT-PR-SUMMARY follows and closes the issue.

## Deliverable
A ship request can carry an attempt summary and its commit, and the GitHub path sends it to `gh` through a final file per candidate and stage.

## Decision
Codex's solution is the decision under the owner's delegation (`_local/orch-2026-12-19/solutions/answer-A19.txt`, `#1379`, as changed by `answer-A20.txt`, Evidence sequence). The issue was edited at 04:48Z, after A19. This card follows the edited text; `prompt-1.md` names each difference from A19. Codex accepted the split into two cards in card round 1, for the size of the prototype, and agreed to both cards in round 2 (`answer-1.txt`, `answer-2.txt`).

## Design
`finalBody` is one private method for both stages. It takes the summary only when its `sha` is HEAD: `publish` has already refused a HEAD that is not the candidate, and `ship` reads HEAD after its commit step. `prSummaryBody` checks the text again, since a library caller can write an unchecked `pr-summary` file (T0-ATTEMPT-PR-SUMMARY, non_goals). The file sits directly under `.review/`, which `aidlc init` ignores and worktree retirement copies to the kept directory. Each call writes it, then reads it back, so `gh` gets exactly the file's bytes. The body ends with the same `Card:` line, so `shipWroteBody` and the manual-body rule of `rewriteBody` apply unchanged. Titles, the secret scan, the verdict gates and the CI resume do not change.

## RED
The RED commit holds the test changes only. `GitHubShipPath` ignores `prSummary` at run time. Draft RED (red-c1.txt):

```text
not ok 5 - T0-SHIP-PR-SUMMARY-FILE acceptance 2 - publish gives the draft the bytes of its final file only for a summary of HEAD; another head or none keeps the text of the card and writes no file
Expected values to be strictly deep-equal:
not ok 10 - T0-SHIP-PR-SUMMARY-FILE acceptance 1 - the final ship gives gh the bytes of its final file only for a summary of the head; a hand-edited text is kept; another head, a refused summary and none keep the card text and write no file
the PR summary of the attempt
```

## Mutants
Each is applied alone (mutants-c1.txt, by `mutants.mjs <worktree> file`). All 10 fail a test.

| Id | Change | Fails |
|---|---|---|
| M1 | no head check | acceptance 1 and 2 |
| M2 | no `prSummaryBody` check | acceptance 1 |
| M3 | no file: `gh` gets the text in memory | acceptance 1 and 2 |
| M4 | the file is written as latin1 and read back | acceptance 1 and 2 |
| M5 | `gh` gets the text in memory; the file has a final line feed | acceptance 1 and 2 |
| M6 | the card text is written to the file too | acceptance 1 and 2 |
| M7, M8 | the draft says pass; the draft writes the `final` file | acceptance 2 |
| M9 | the output names the card for an attempt summary | acceptance 1 |
| M10 | a reused text is rewritten whoever wrote it | acceptance 1 |

## Order with other cards
`depends_on` holds T0-ATTEMPT-PR-SUMMARY, the last registered card of the evidence sequence; it shares `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md`. T0-SHIP-ATTEMPT-PR-SUMMARY follows. No issue 1342 archive card quotes the Pull request text paragraph or the `GitHubShipPath` entry. The prototype adds no card, requirement or acceptance reference in a `src` comment (comment-refs.txt). The card changes no file the verify-card-run-writes coverage record names.

## Size
The card PR, run records included, stays within 120 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The first candidate had 58 lines outside this file. The repairs of R3 decisions 1 and 2 (no file on a CI resume, no write through a link), with their tests, added 20. The run records have 37. The limit was 99 until 2026-12-23. A stand-in agent raised it under the owner's delegation of 2026-12-22 (`_local/orch-2026-12-23/DECISIONS.md`, D12). IF the card PR, run records included, exceeds 120 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/pr-summary.test.ts tests/infra/github-ship-publish.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 4 and 5 pass; on the RED commit, acceptance 1 and 2 fail at an assertion.

## Draft evidence
In `_local/orch-2026-12-19/issue-1379/`: `red-c1.txt` (by `red-excerpt.mjs`) and `red-c1-full.txt`, `green-c1.txt`, `dod-c1.txt`, `mutants-c1.txt`, `comment-refs.txt`, `proto-c1.diff`, `numstat-c1.txt`, `impact-c1.txt`, `validate-c1.txt`, `issue.md`, `issue-edits.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.
