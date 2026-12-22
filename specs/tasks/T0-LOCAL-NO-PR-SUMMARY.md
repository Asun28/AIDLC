---
id: T0-LOCAL-NO-PR-SUMMARY
title: "A card run stored in local mode gets the acceptance table instruction and no PR summary instruction in its build and formal repair narrations (issue 1375)"
status: todo
branch: T0-LOCAL-NO-PR-SUMMARY
worktree: D:\wt\AIDLC\T0-LOCAL-NO-PR-SUMMARY
allow_paths:
  - src/loop/card-act.ts
  - tests/scenarios/pr-summary-ask.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-LOCAL-NO-PR-SUMMARY.md
  - specs/tasks/T0-LOCAL-NO-PR-SUMMARY.md
dod_command: npm run typecheck && node --test tests/scenarios/pr-summary-ask.test.ts tests/scenarios/accept-table.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHILE the `mode` stored on a card run is `local`, the build narrations before and after RED, on every ship path, and the formal repair narration shall carry the table instruction once and no PR summary instruction.
  - R2. The narrations shall read the `mode` stored on the card run, not the configured `mode`.
  - R3. WHILE the stored `mode` is `remote`, each of those narrations shall carry the PR summary instruction once, directly before the table instruction.
  - R4. The PR summary instruction paragraph of `docs/OPERATIONS.md` shall state (a) that a run stored in `remote` mode gets the instruction, (b) that a run stored in `local` mode gets none before RED, after RED or in a formal repair, since a local merge creates no pull request, (c) that the table instruction stays, and (d) that a run stores the configured `mode` at creation and a run stored without one reads as `remote`.
  - R5. `changelog.d/T0-LOCAL-NO-PR-SUMMARY.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `T0-LOCAL-NO-PR-SUMMARY acceptance 1` of `tests/scenarios/pr-summary-ask.test.ts` passes: the build narrations before and after RED, on the dry-run and scaffold paths. RED at its `doesNotMatch`. [R1] [dod arm 2]
  - 2. `T0-LOCAL-NO-PR-SUMMARY acceptance 2` passes: the R3 repair narration of a run stored in local mode, with the configured mode local and remote, and of a run stored in remote mode with the configured mode local. RED at its `doesNotMatch`. [R1] [R2] [dod arm 2]
  - 3. The four `T0-PR-SUMMARY-ASK acceptance 1` tests pass, and `accept-table`, `build-red-narration` and `dispute-running-attempt` pass unchanged. Replaced code: the body of the R3 repair test moves into `repairNarration`; the test keeps its name and assertion. [R3] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails the test the row names. [R1] [R2] [R3]
  - 5. Reviewer-verified against the diff: the paragraph meets R4 and the fragment meets R5; `changelog-fragments.test.ts` passes. [R4] [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-REVIEW-ATTEMPT-EVIDENCE]
budget: 60
tdd: true
sweep: "On 38ee5206 with the prototypes of issues 1392, 1393 and 1376 applied: `PR_SUMMARY_ASK` at `card-act.ts:38`, the repair narration at 109, the build narrations at 300 to 302, the local merge at `github-ship.ts:602`, the paragraph at `OPERATIONS.md:639`. No skill, agent or template names the instruction."
forbid:
  - network
  - "a change to shipping, closure, `stripRunRecords`, `prBody` or a ship path"
  - "a change to the text of the summary or the table instruction"
non_goals:
  - "the remote summary channel and the evidence destination: issues 1380 and 1377 extend `runRecordAsks`"
  - "a run stored without `mode`: it parses as `remote` and keeps the summary instruction"
doc_sync: "docs/OPERATIONS.md, Findings and dispositions, line 639 of 38ee5206: the remote condition enters the first sentence, and two sentences end the paragraph."
---

# T0-LOCAL-NO-PR-SUMMARY

Issue: 1375

## Deliverable
A card run stored in local mode gets the table instruction and no PR summary instruction in its build and formal repair narrations.

## Decision
Codex's solution is the decision under the owner's delegation: `answer-A19.txt`, `#1375`, and `answer-A20.txt`, Evidence sequence, order 5. The issue has had no edit since A19. Codex agreed in card round 1 (`answer-1.txt`), with no split.

## Design
`runRecordAsks(run)` returns the table instruction when the stored `mode` is `local`. Otherwise it returns the text of every site before this card: the summary instruction, a space, the table instruction. The four sites call it: two builds before RED, the build after RED and the formal repair. `ensureCardRun` stores the configured `mode`, and nothing changes it later.

## RED
The RED commit holds the test changes only. Draft RED (red.txt):

```text
not ok 5 - T0-LOCAL-NO-PR-SUMMARY acceptance 1: in local mode the build directives before RED, on both ship paths, and after RED ask for the table and no PR summary [R1]
The input was expected to not match the regular expression /PR summary/. Input:
not ok 6 - T0-LOCAL-NO-PR-SUMMARY acceptance 2: the R3 repair directive follows the mode its run was created in, not the configured mode: local asks for the table and no PR summary [R1] [R2]
The input was expected to not match the regular expression /PR summary/. Input:
```

## Mutants
Each is applied alone (mutants.txt). All 8 fail a test.

| Id | Change | Fails |
|---|---|---|
| M1 | the helper ignores the mode | acceptance 1, 2 |
| M2 | every site reads the configured mode | acceptance 2 |
| M3 | local mode drops the table too | acceptance 1, 2 |
| M4 | remote mode drops the summary | T0-PR-SUMMARY-ASK, acceptance 2 |
| M5 | the repair site keeps the old text | acceptance 2 |
| M6 to M8 | one build site keeps the old text | acceptance 1 |

## Order and checks
T0-REVIEW-ATTEMPT-EVIDENCE is the last registered card that shares a file, `docs/OPERATIONS.md`. Issues 1377 and 1380 follow on `card-act.ts`, the test file and Operations. No issue 1342 archive card moves a sentence of the changed paragraph. `card-act.ts` is outside the verify-card-run-writes coverage record, and the card adds no write. The new `src` comment holds no card or requirement reference.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 56 lines outside this file: `card-act.ts` 13, the test 40, Operations 2, the fragment 1. That leaves 43 for run records and R3 repairs. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/pr-summary-ask.test.ts tests/scenarios/accept-table.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3, 5 and 6 pass; on the RED commit, acceptance 1 and 2 fail at an assertion.

## Draft evidence
`_local/orch-2026-12-19/issue-1375/`: red, green, dod, mutants, proto diff, numstat, impact, validate and the Codex rounds.

## PR summary
### What
A card run in local mode no longer gets the instruction to write a `## PR summary` section. It still gets the instruction to write the acceptance table.
### Why / Intent
Issue 1375: a local merge creates no pull request, so nothing used the summary. A check of the configured mode was not used, because a run keeps the mode it was created with.
### How / Behaviour
`runRecordAsks(run)` in `card-act.ts` returns the instructions for the stored `mode`. Three build narrations and the formal repair narration call it.
### System impact
CLI/API/state compatibility: only the narration text of local runs changes. A run stored without a mode reads as remote and gets the same text as before.
Performance and resource lifetime: Not applicable: the change only selects a string.
Concurrency and locking: Not applicable: the change adds no lock and no write.
### Security
Permissions and trust boundaries: no change.
Untrusted input: Not applicable: the change reads no new input.
Secrets and personal data: Not applicable: the text is fixed.
Dependency changes: Not applicable: no package changes.
### Tests and review
Two new tests prove the text of the build and repair narrations in local mode. The remote tests keep their assertions.
Failure cases: the configured mode differs from the stored mode, in each direction for a repair and from local to remote for a build.
Evidence and verification limits: the DoD passed on Windows. CI runs the full suite and the build. No live local-mode card was run.
### Risk
Low: the change affects instruction text only.
Failure and detection: a wrong mode gives a wrong instruction in the `card next` output. No gate reads that text.
Rollback and state recovery: revert the commit. The change leaves no state.
### Ownership
Card T0-LOCAL-NO-PR-SUMMARY, goal g-20261222212339-0475dd, issue 1375.
### Docs
`docs/OPERATIONS.md` (Findings and dispositions) and the changelog fragment.
## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-LOCAL-NO-PR-SUMMARY acceptance 1`; RED at 02287246: `expected to not match the regular expression /PR summary/` | pass |
| 2 | `T0-LOCAL-NO-PR-SUMMARY acceptance 2`; RED at 02287246, same message | pass |
| 3 | the four `T0-PR-SUMMARY-ASK acceptance 1` tests; the three other scenario files, unchanged | pass |
| 4 | M1 to M8, and the configured mode at each build site, each alone on b62197ac. Guard sweep: the one new guard is `run.mode === 'local'` (M1, M3) | each fails the named test |
| 5 | the diff of the paragraph and the fragment; `changelog-fragments.test.ts` | pass |
| 6 | `npm run typecheck` | pass |
