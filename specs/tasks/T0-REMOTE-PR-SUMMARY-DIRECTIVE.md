---
id: T0-REMOTE-PR-SUMMARY-DIRECTIVE
title: "On the GitHub ship path, the build and formal repair narrations of a remote run ask for the PR summary with `--pr-summary` on the successful attempt in place of a card section, unless a card item names the PR summary (issue 1380, card 1 of 2)"
status: todo
branch: T0-REMOTE-PR-SUMMARY-DIRECTIVE
worktree: D:\wt\AIDLC\T0-REMOTE-PR-SUMMARY-DIRECTIVE
allow_paths:
  - src/loop/card-act.ts
  - tests/scenarios/pr-summary-ask.test.ts
  - PR-TEMPLATE.md
  - templates/PR-TEMPLATE.md
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-REMOTE-PR-SUMMARY-DIRECTIVE.md
  - specs/tasks/T0-REMOTE-PR-SUMMARY-DIRECTIVE.md
dod_command: npm run typecheck && node --test tests/scenarios/pr-summary-ask.test.ts tests/scenarios/accept-table.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/scenarios/dod-receipt-required.test.ts tests/surface/pr-template.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE the stored `mode` is `remote`, `shipPath` is `github` and no `requirements` or `acceptance` item holds `PR summary` in any letter case, the build and formal repair narrations shall carry the attempt summary instruction once and no section instruction.
  - R2. WHERE the stored `mode` is `remote` and a condition of R1 does not hold, the build and formal repair narrations shall carry the section instruction once and no attempt summary instruction.
  - R3. The build and formal repair narrations of a run stored as `local` shall carry neither summary instruction, on every ship path.
  - R4. The attempt summary instruction shall ask for (a) `--pr-summary "<text>"` with the successful attempt, not in the card, (b) the nine `### ` sections of `PR-TEMPLATE.md` with its labelled lines, within its rules and without the `## PR summary` heading, (c) no review proof in it, and (d) a fresh summary with every repaired candidate.
  - R5. Both `PR-TEMPLATE.md` copies shall stay byte-identical and state that the loop takes the nine sections from the `--pr-summary` text of the successful attempt where the build directive asks for it, else from the card section.
  - R6. The PR summary instruction paragraph of `docs/OPERATIONS.md` shall state (a) the conditions of R1, (b) the attempt summary instruction whole, (c) that the publish and the ship read the summary of the latest eligible attempt, so the card gets no section, (d) that `PR-TEMPLATE.md` keeps the outline, the labelled lines and the limits, (e) that the section instruction stays for the scaffold and dry-run ship paths and for a card whose items name the PR summary, and (f) that closure keeps `stripRunRecords` for such a section.
  - R7. The `GitHubShipPath` entry of `docs/ARCHITECTURE.md` shall state in one clause that the build and formal repair narrations of a remote run on that path ask for the summary with the successful attempt unless a card item names the PR summary, and name the Operations paragraph.
  - R8. `changelog.d/T0-REMOTE-PR-SUMMARY-DIRECTIVE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `T0-REMOTE-PR-SUMMARY-DIRECTIVE acceptance 1` of `tests/scenarios/pr-summary-ask.test.ts` passes. Seven rows read the build narrations before and after RED: github with and without an R3 command give the attempt summary; scaffold, dry-run and an acceptance item or a requirement that names the PR summary give the section; a local run gives neither. The R3 repair narration of a github run gives the attempt summary. RED at its `deepEqual`, row `github`. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. The other tests of `pr-summary-ask.test.ts` and the files `accept-table`, `build-red-narration`, `dispute-running-attempt` and `dod-receipt-required` pass unchanged. Replaced code: `runRecordAsks(run, proof)` gives way to `runRecordAsks(deps, card, run)`, which calls `proofReadable` itself; `firstBuild` takes optional card items and `repairNarration` an optional ship path. [R2] [R3] [dod arm 2]
  - 3. Each mutant of the Mutants table, applied alone to the candidate, fails the test the row names, and the review proof gives each result. [R1] [R2] [R3] [R4]
  - 4. `node --test tests/scenarios/fault-points.test.ts` passes on the candidate, the outcome of the verify-card-run-writes skill (in sync), and the review proof gives the result. [R1]
  - 5. Reviewer-verified against the diff: both template copies meet R5, the paragraph meets R6, the entry meets R7 and the fragment meets R8; `pr-template.test.ts` and `changelog-fragments.test.ts` pass. [R5] [R6] [R7] [R8] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-SHIP-ATTEMPT-PR-SUMMARY]
budget: 62
tdd: true
sweep: "On f28ac718 with the prototypes of issues 1393, 1376 (both cards), 1375, 1377 (both cards), 1378 and 1379 (both cards) applied: `PR_SUMMARY_ASK` at `card-act.ts:38`, `runRecordAsks` at 44, its callers at 122 and 313 to 315; the paragraph at `OPERATIONS.md:641`; the `GitHubShipPath` entry at `ARCHITECTURE.md:257`; line 4 of both `PR-TEMPLATE.md` copies. `ScaffoldShipPath` is built only for `shipPath` `scaffold` (`card-runner.ts:82`). No skill or agent file names the section instruction."
forbid:
  - network
  - "a change to `proofReadable`, to the text of the proof, table or section instruction, to `recordAttempt`, `attemptProof`, a review prompt, shipping, closure or `stripRunRecords`"
  - "a change to either implementer copy or to an aidlc-loop skill file"
non_goals:
  - "the end-to-end run of both channels through R3, the ship and closure: T0-REMOTE-PR-SUMMARY-E2E (card 2 of 2)"
  - "the scaffold ship path: it ignores `prSummary`, and its own script can read the card section, so it keeps the section instruction"
  - "a repository without `PR-TEMPLATE.md`: `aidlc init` installs it, and `card attempt` refuses a summary whose headings are wrong and names the reason"
  - "the closure status commit: issue 1052"
hygiene: "Prototype on f28ac718 with the prototypes of the sweep applied: 61 changed lines outside this file (card-act.ts 18, pr-summary-ask.test.ts 34, both templates 4, OPERATIONS 2, ARCHITECTURE 2, fragment 1). The 99-line limit of the whole PR binds first (Size)."
doc_sync: "docs/OPERATIONS.md, Findings and dispositions, line 641 of f28ac718 (the PR summary instruction paragraph): five sentences end it. docs/ARCHITECTURE.md, the `GitHubShipPath` entry (line 257 on the prototype base): one clause. Line 4 of both PR-TEMPLATE.md copies. No issue 1342 archive card quotes or moves the paragraph."
---

# T0-REMOTE-PR-SUMMARY-DIRECTIVE

Issue: 1380 (card 1 of 2; T0-REMOTE-PR-SUMMARY-E2E follows and closes the issue)

## Deliverable
A remote run on the GitHub ship path asks for the PR summary with the successful attempt, not in the card.

## Decision
Codex's solution is the decision under the owner's delegation: `answer-A19.txt`, `#1380`, and `answer-A20.txt`, Evidence sequence, order 9. The issue was edited at 04:48Z, after A19; `prompt-1.md` names each difference. The whole issue measured 89 lines outside the card files, so the draft splits it. Codex accepted the split in card round 1 and agreed to both cards in round 2 (`answer-1.txt`, `answer-2.txt`).

## Design
`runRecordAsks(deps, card, run)` gives no summary instruction for a `local` run. For a `remote` run it gives the attempt summary instruction where `shipPath` is `github` and no item matches `/pr summary/i`, else the section instruction. Then it gives the proof or the table, as `proofReadable` chooses. The four narration sites call it.

Only the GitHub path reads `prSummary`, through `attemptProof`, with no R3 condition. An item that names the PR summary reads as a contract for the card section, as `proofReadable` reads Attempt evidence.

The attempt summary instruction:

```text
Pass the PR summary with the successful attempt, not in the card: `--pr-summary "<text>"` to `aidlc card attempt --outcome success`, the nine `### ` sections of `PR-TEMPLATE.md` with its labelled lines, within its rules and without the `## PR summary` heading. The GitHub ship path makes it the public text of the pull request, so keep the review proof out of it. Pass a fresh summary with every repaired candidate.
```

## RED
The RED commit holds the test changes only. Draft RED (red-c1.txt):

```text
not ok 7 - T0-REMOTE-PR-SUMMARY-DIRECTIVE acceptance 1: a remote GitHub run asks for the summary with the attempt before and after RED and in the R3 repair; the scaffold and dry-run paths and an item that names the PR summary keep the section, and local mode asks for none [R1] [R2] [R3] [R4]
Expected values to be strictly deep-equal:
```

## Mutants
Each is applied alone to `card-act.ts` (mutants-c1.txt, by mutants.mjs). 14 of 15 fail acceptance 1.

| Id | Change |
|---|---|
| M1, M2 | no ship path check (also fails T0-PR-SUMMARY-ASK); any path but dry-run |
| M3 to M6 | no item check; acceptance only; requirements only; case-sensitive |
| M7, M8 | a local github run gets the attempt summary; the attempt summary needs an R3 command |
| M9 | the attempt summary comes with the section |
| M10, M12, M13 | the repair, the build before RED off scaffold, or the build after RED keeps the old text |
| M14, M15 | the instruction drops its repair sentence, or its proof sentence |

M11, the scaffold build before RED with the old text, is equivalent: only `shipPath` `scaffold` builds `ScaffoldShipPath`, and that path keeps the section.

## Order and checks
`depends_on` holds T0-SHIP-ATTEMPT-PR-SUMMARY, the last registered card that shares a file (`docs/OPERATIONS.md`, `docs/ARCHITECTURE.md`). T0-ATTEMPT-PROOF-REPAIR is the last card before this one on `card-act.ts`. No registered card lists a `PR-TEMPLATE.md` copy. The fault-point check passes, 51 tests (fault-points.txt): in sync, since no write changes. The new `src` comments hold no card or requirement reference (comment-refs.txt).

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The lane runs before this change merges, so it writes a `## PR summary` section of about 30 lines. No item names Attempt evidence, so the proof goes with the attempt. The prototype has 61 lines outside this file, which leaves about 8 for R3 repairs. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Draft evidence
`_local/orch-2026-12-19/issue-1380/`: red-c1, green-c1, dod-c1, mutants-c1, fault-points, comment-refs, proto-c1.diff, numstat-c1, impact-c1, validate-c1, and the Codex rounds `prompt-1.md`, `prompt-2.md`, `answer-1.txt`, `answer-2.txt` (AGREE in round 2).

## PR summary
### What
A remote run on the GitHub ship path now asks for the PR summary with `aidlc card attempt --pr-summary "<text>"`. Before, the build directive asked for a `## PR summary` section in the card file.
### Why / Intent
Issue 1380, card 1 of 2. A summary in the card file makes the reviewed diff longer than the change itself. The option to move every ship path was not taken: only the GitHub path reads the summary of an attempt.
### How / Behaviour
`runRecordAsks` chooses the instruction from the stored mode, the ship path and the card items. A card whose items name the PR summary keeps the section. Read `card-act.ts` first, then the test, then the documents.
### System impact
CLI/API/state compatibility: only the directive text changes. No command, option, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: the code only builds text.
Concurrency and locking: Not applicable: no lock, write or order of writes changes.
### Security
Permissions and trust boundaries: no new path, process or permission.
Untrusted input: the code tests card items against one fixed pattern and does not run them.
Secrets and personal data: the new instruction says that the text is public and keeps the review proof out of it.
Dependency changes: Not applicable: no package changes.
### Tests and review
One new test reads the build directive before and after RED for seven configurations, and the directive of one R3 repair.
Failure cases: a local run, the scaffold and dry-run paths, an item that names the PR summary, and an item that names only the option.
Evidence and verification limits: the tests ran on Windows with scripted reviewers. The end-to-end run is card 2 of issue 1380. CI runs the full suite.
### Risk
Low: a wrong choice changes where the author writes the summary, not a gate.
Failure and detection: without a valid summary, the pull request gets the fixed line, and the ship output names the reason.
Rollback and state recovery: revert the commit. No stored state needs a repair.
### Ownership
Card T0-REMOTE-PR-SUMMARY-DIRECTIVE, goal g-20261223020125-63f0fa, issue 1380.
### Docs
`docs/OPERATIONS.md` (PR summary instruction), `docs/ARCHITECTURE.md` (`GitHubShipPath`), both `PR-TEMPLATE.md` copies and the changelog fragment.
