---
id: T0-CLOSE-RUN-RECORDS
title: "`card close --metadata` removes the sections `Attempt evidence` and `PR summary` of the card it marks merged, when `HEAD` holds them"
status: todo
branch: T0-CLOSE-RUN-RECORDS
worktree: D:\wt\AIDLC\T0-CLOSE-RUN-RECORDS
allow_paths:
  - src/loop/card-closure.ts
  - src/probes/git.ts
  - tests/scenarios/card-close-cleanup.test.ts
  - tests/infra/git.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CLOSE-RUN-RECORDS.md
  - specs/tasks/T0-CLOSE-RUN-RECORDS.md
dod_command: npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/fault-points.test.ts tests/infra/git.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the metadata step of `card close` marks a card merged on a ship path other than dry-run, the step shall write the text that `stripRunRecords` returns for the card text with `status` set to `merged`.
  - R2. IF the removal would change the text, and the card file at `HEAD` of the main checkout is absent, cannot be normalized by R3, or differs from the file after R3, THEN the step shall fail without writing the card file. Its error shall name the file and instruct the operator to commit the card file, then run the step again.
  - R3. The comparison of R2 shall read both texts with the `status` value set to `merged` and each CRLF read as LF.
  - R4. WHEN the removal would change nothing, the step shall run no git command and write the file only if the `status` value changes.
  - R5. On the dry-run ship path the step shall write no file and run no git command, as on main.
  - R6. `GitProbe` shall return the text of a file at a commit, and undefined when the commit holds no such file or git fails.
  - R7. `docs/OPERATIONS.md` shall state R1 to R5 in the paragraph on run records, in place of the sentence that says closure keeps both sections.
  - R8. `changelog.d/T0-CLOSE-RUN-RECORDS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New tests in `tests/scenarios/card-close-cleanup.test.ts`, each on a real repository whose `HEAD` holds the card with both sections, one of them with a fenced TAP line. On the `github` path the metadata step leaves the card with `status` `merged` and without both sections, equal to a text the test builds from the card as it was before the sections. The flag is recorded true. Include a following retained H1 or H2 section in a committed fixture and assert its independently specified contents survive. Give the card worktree a distinct card file and assert it remains unchanged. A second metadata call neither writes the main card file nor adds a git command. RED on main. [R1] [R4] [dod arm 2]
  - 2. Same file. A file with CRLF line ends and `status` `merged`, whose copy at `HEAD` has LF line ends and `status` `todo`, loses both sections and keeps its CRLF line ends. RED on main. [R3] [dod arm 2]
  - 3. Same file. Four cases fail the step, leave the flag false and leave the file unchanged: an unstaged added line, the same line staged, a card absent from HEAD, and a valid working card whose HEAD copy has no status. Each test asserts that the error contains the card's file path and the instruction to commit the card file, then run the step again. RED on main. [R2] [R6] [dod arm 2]
  - 4. Same file. On the dry-run path a card with both sections stays as it is, and the runner records no command. It passes on main. [R5] [dod arm 2]
  - 5. The tests the file holds on main pass with no line of them changed. Among them is `T0-CLOSE-CLEANUP-2 acceptance 6` with the title `metadata sets the status value and no other byte`. Its card differs from HEAD in more than the status and holds no section, so it shows that this difference does not block metadata. Add a separate test with no removable section that asserts zero runner commands while the status changes; leave every existing test unchanged. [R4] [dod arm 2]
  - 6. `tests/scenarios/fault-points.test.ts` passes with no line changed. The step adds no card-run write and no journal append. [R1] [dod arm 2]
  - 7. Reviewer-verified against the diff. `docs/OPERATIONS.md` states R1 to R5, the sentence of `Closure steps (card T0-CLOSE-CLEANUP-2)` stays as it is, and the fragment states the deliverable in one line; `tests/surface/changelog-fragments.test.ts` passes. [R7] [R8] [dod arm 2]
  - 8. The typecheck and `npm run check:tree` pass. [R1] [R6] [dod arm 1]
  - 9. New test in `tests/infra/git.test.ts`, on a scripted runner. The method returns every byte git prints for `git cat-file blob <ref>:<file>`, and undefined when git fails. The tests the file holds on main pass with no line of them changed. RED on main. [R6] [dod arm 2]
depends_on: [T0-RUN-RECORDS-MODULE]
budget: 130
tdd: true
sweep: "Main d28747f2. `git grep -n -F -e 'withCardStatus(' -e 'writeMergedStatus(' -- src` gives four lines. They are `src/artifacts/card.ts:217` (the definition), `src/loop/card-closure.ts:276` (the call in `markClosure`), `:452` (`writeMergedStatus`) and `:456` (its one use of `withCardStatus`). No other code writes `status` `merged`. `GitProbe` (`src/probes/git.ts`) has no method that returns the text of a blob. `.claude/skills/verify-card-run-writes/SKILL.md` names `markClosure` of this file; the metadata step writes a card file, not a card-run record. The metadata tests of `tests/scenarios/card-close-cleanup.test.ts` use cards with no section. `tests/infra/git.test.ts` holds the tests of `GitProbe` on a scripted runner."
forbid: [network, credentials, a commit made by the step, a changed line in a test that a test file holds on main]
non_goals:
  - "the cards merged before this card: commit ccf36d36 removed the sections of the cards merged by then; a card merged later keeps them until the owner orders a second run; closure reads only the card it closes"
  - "a removal when `HEAD` does not hold the text: the step makes no commit; the operator commits the card file and runs the step again"
  - "`scripts/strip-run-records.ts` and the rule of `stripRunRecords`: unchanged"
  - "`src/delivery/github-ship.ts`: it reads `## PR summary` in the card worktree before the merge, and is unchanged"
  - "the sentence of card T0-CLOSE-CLEANUP-2 on the cleanup and metadata steps, pinned in the guide, the architecture note, both `card-loop.md` copies, the close directive and the changelog: unchanged, and still true"
  - "a card under `archiveDir`: the step writes the card under `cardsDir` only, as on main"
hygiene: "Prototype on a clone of main d28747f2 with the move of T0-RUN-RECORDS-MODULE applied, `git diff --numstat`: src/loop/card-closure.ts 21 added and 3 deleted, src/probes/git.ts 6 added, tests/scenarios/card-close-cleanup.test.ts 66 added, tests/infra/git.test.ts 5 added, docs/OPERATIONS.md 1 added and 1 deleted, the fragment 1; the estimate is 104 and budget 130 adds 25%. Mutants the prototype tests catch, 14 of 14. The sections not removed, the removal not checked against `HEAD`, `HEAD` compared when nothing is removed, `HEAD` read for every card with the text unused, a status value that differs from `HEAD` stopping the removal, line ends that differ stopping it, a committed card with no status giving another message, a card file `HEAD` does not hold passing, the dry-run path removing the sections, the file written before the check, the index read in place of `HEAD`, empty text returned when git fails, the text trimmed, the message without the file name."
doc_sync: "docs/OPERATIONS.md; .claude/skills/verify-card-run-writes/SKILL.md (the sync commit, at CLOSE)"
---

# T0-CLOSE-RUN-RECORDS

## Deliverable
Closure removes the two run-record sections from the card it marks merged. It removes them only when a commit holds the removed text.

## Context
The owner decided on 2026-12-11 to remove the sections `Attempt evidence` and `PR summary` from merged cards, and that closure removes them from each card it marks merged (`_local/four-goals-consensus/consensus.md`, section 6, answers 1 and 2).

Each card that merges brings about 151 lines of the two sections. At about 33 closures a day that is about 5,000 lines a day. The one-time removal from the cards already merged is undone in about 16 days unless closure removes the sections.

A lane writes both sections in its candidate. R3 reads them in the diff, and the pull request text is the summary. After the merge no code reads them. The merge commit keeps them: `git show <merge commit>:<cardsDir>/<id>.md`.

The metadata step is `writeMergedStatus` (`src/loop/card-closure.ts:452`). It reads the card file of the main checkout, sets `status` to `merged` and writes the file; the session commits it. With this card the step also applies `stripRunRecords` (`src/artifacts/run-records.ts`, card T0-RUN-RECORDS-MODULE).

The removal must lose no text. In the normal run the main checkout holds the merge commit, so the card file equals its copy at `HEAD`. A file with text that no commit holds is the exception. Then the step fails and writes nothing, and the operator commits the file and runs the step again. A `status` value that an earlier call wrote and line ends that a checkout converted are no such text, so R3 leaves them out of the comparison.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/fault-points.test.ts tests/infra/git.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 and 9 pass, and every test the three test files hold on main passes unchanged.

## Draft evidence
| Check | Result |
|---|---|
| Prototype on a clone of main d28747f2: the nine new tests, eight in the scenario file and one in `tests/infra/git.test.ts` | 9 of 9 pass |
| DoD test arm on the prototype (`card-close-cleanup`, `fault-points`, `git`, `changelog-fragments`) | 144 tests: 142 pass, 0 fail, 2 skipped |
| `npm run typecheck` on the prototype | exit 0; 466 tree tests pass |
| Mutant sweep of the prototype | 14 of 14 caught |
| The nine new tests on main, without the closure change | 7 fail; the dry-run case of item 4 and the no-record case of item 5 pass |
| Codex agreement | round 5 AGREE on closure removal after owner approval, with a check that the removed text is recoverable; round 6 AGREE on the outline; round 10 AGREE on the split and the design, AMEND on R2, on acceptance 1, 3 and 5 and on the document, with one prototype defect (every amendment applied, the defect corrected); round 11 AGREE on the applied amendments and on the changes made after round 10 (the probe test of item 9, its file in `allow_paths` and the DoD, budget 110 to 130), "Agreed for registration as written" |

## PR summary

### What
`aidlc card close --metadata` now removes the `## Attempt evidence` and `## PR summary` sections of the card it marks merged. It removes them only when `HEAD` of the main checkout holds the card text, so the removed text stays in a commit.

### Why / Intent
The owner decided on 2026-12-11 that closure removes both sections from each card it marks merged. Each merged card brings about 151 lines of them, and no code reads them after the merge.

### How / Behaviour
Read `writeMergedStatus` in `src/loop/card-closure.ts`, then `GitProbe.fileAt` in `src/probes/git.ts`. The step sets `status` to `merged` and applies `stripRunRecords`. When that removes text, it reads `git cat-file blob HEAD:<cardsDir>/<id>.md` and compares both texts with `status` set to `merged` and CRLF read as LF. A missing copy, a copy with no `status` or a difference fails the step before any write; the message names the file and says to commit the card file, then run the step again.

### System impact
Only the metadata step changes. A card with no section runs no git command, as before.
CLI/API/state compatibility: no command, option, exit code or configuration key changes. `GitProbe` gains `fileAt`.
Performance and resource lifetime: one `git cat-file` per closure that removes a section.
Concurrency and locking: no new lock; the card lease of the closing session guards the write, as before.

### Security
Permissions and trust boundaries: the step writes only the card file under `cardsDir` of the main checkout.
Untrusted input: the card text is read as before; the git argument is the card path, passed in an argv array. The read fetches no missing blob and opens no transport.
Secrets and personal data: the message names the file path only.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/card-close-cleanup.test.ts` gains eight tests (acceptance 1 to 5); `tests/infra/git.test.ts` gains two (acceptance 9 and a partial clone).
Failure cases: an unstaged added line, the same line staged, a card absent from `HEAD`, a `HEAD` copy with no `status`.
Evidence and verification limits: the DoD and a mutant sweep ran on Windows. The full suite runs in CI.

### Risk
Low: the step fails closed and writes nothing when `HEAD` does not hold the card text.
Failure and detection: `card close --metadata` exits nonzero, journals the cause as `closureFailures` and keeps `closure.metadata` false.
Rollback and state recovery: revert the commit; a removed section stays in Git, `git show <merge commit>:<cardsDir>/<id>.md`.

### Ownership
Card T0-CLOSE-RUN-RECORDS, goal g-20261214072153-1174ea; owner decision of 2026-12-11.

### Docs
`docs/OPERATIONS.md`, the paragraph on run records of merged cards; `changelog.d/T0-CLOSE-RUN-RECORDS.md`.

## Attempt evidence

Base: main 7f0956c8, which holds T0-RUN-RECORDS-MODULE (PR 1049), the cleanup-leftover family (PRs 1075, 1083, 1088, 1093) and the runner splits. `writeMergedStatus` is unchanged on this base, so the card's design fits; the sweep's line numbers moved: `withCardStatus` is at `src/artifacts/card.ts:220`, the call in `recordClosure` at `src/loop/card-closure.ts:278` and `writeMergedStatus` at `:464`.
RED commit 4f2066f8 holds the tests on main's src (first RED commit bcaab25b, then the tests shared one fixture runner to stay in budget). Each run sets `GIT_CONFIG_GLOBAL` to an empty file, `GIT_CONFIG_NOSYSTEM=1`, and TEMP and TMP outside every checkout. Windows, Node 22.23.1, git 2.56.1.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-CLOSE-RUN-RECORDS acceptance 1` | RED on main (the sections stay); passes |
| 2 | `acceptance 2` | RED on main; passes |
| 3 | the four `acceptance 3` tests | RED on main (`the call throws`); pass |
| 4 | `acceptance 4` | passes on main and on the candidate |
| 5 | `acceptance 5`; `git diff origin/main -- tests` | passes on main and on the candidate; 0 removed test lines; every test of main in the file passes |
| 6 | `tests/scenarios/fault-points.test.ts` in the DoD | passes unchanged; the step adds no card-run write and no journal append |
| 7 | `docs/OPERATIONS.md`, `changelog.d/T0-CLOSE-RUN-RECORDS.md`, `changelog-fragments.test.ts` | the sentence on run records is replaced; the T0-CLOSE-CLEANUP-2 sentence is unchanged; passes |
| 8 | `npm run typecheck` (with `check:tree`) in the DoD | exit 0; 470 tree tests pass |
| 9 | `GitProbe.fileAt (card T0-CLOSE-RUN-RECORDS)` | RED on main (`fileAt is not a function`); passes |

RED on 4f2066f8 (main's src), the nine new tests: 7 fail, the dry-run case of item 4 and the no-record case of item 5 pass.
DoD on the source of this candidate with the tests of RED commit bcaab25b: typecheck exit 0, 470 tree tests pass; the four test files, 201 tests, 195 pass, 0 fail, 6 skipped; exit 0 in 1233 s while 16 mutant runs shared the host. The DoD of the committed candidate is the loop run that `aidlc card attempt` records.
The guard sweep ran twice, on the tests of bcaab25b and of 4f2066f8, with the same result.

Guard sweep: each guard loosened in its own scratch copy, then the RUN-RECORDS, CLEANUP-2 and `fileAt` tests run.

| Guard and its loosened form | Test that fails |
|---|---|
| the check only when the removal changes the text -> always | CLEANUP-2 acceptance 6 and 9, RUN-RECORDS acceptance 1 and 5 |
| the HEAD comparison -> always held | the four acceptance 3 tests |
| CRLF read as LF -> not folded | acceptance 2 |
| `status` set to `merged` in the comparison -> not set | acceptance 2 |
| a HEAD copy with no status caught -> rethrown with another message | acceptance 3, a HEAD copy with no status |
| `HEAD` -> the index (`:<file>`) | acceptance 3, the same line staged |
| the dry-run return -> removed | CLEANUP-2 acceptance 7, RUN-RECORDS acceptance 4 |
| the written text -> without the removal | acceptance 1 and 2 |
| the write only on a change -> always | CLEANUP-2 acceptance 6 and 9, RUN-RECORDS acceptance 1 |
| the file name in the message -> removed | the four acceptance 3 tests |
| the write after the check -> before it | the four acceptance 3 tests |
| the path joined with `/` -> with `path.sep` | acceptance 1 and 2 (Windows) |
| `fileAt` on a failed git -> its stdout, or `''` | acceptance 9 |
| `fileAt` output -> trimmed | acceptance 9, acceptance 1 and 2 |
| `committed !== undefined` -> removed | equivalent: `withCardStatus(undefined)` throws inside the `try`, so the step fails the same way |
| `fileAt` env `GIT_NO_LAZY_FETCH=1` -> removed | acceptance 9 (the scripted runner records the env) |
| `fileAt` env `GIT_ALLOW_PROTOCOL=''` -> removed | acceptance 9 |

R3 decision 1 (block) on 50295b36: P0 at `src/probes/git.ts:384`, `fileAt` could fetch a blob a partial clone lacks, which the card forbids (network, credentials). Repair: `fileAt` sets `GIT_NO_LAZY_FETCH=1` and `GIT_ALLOW_PROTOCOL=''`, as `cleanMergeParent` and `firstAfter` do. The acceptance 9 test now also asserts both values, and a new test `fetches no blob that a partial clone lacks` runs `fileAt` on a `--filter=blob:none` clone. On the src of 50295b36 both tests fail; the clone fetched the blob. Each env value removed alone fails the acceptance 9 test. To stay in budget, the repair also folded two comments and one test line. Budget: 129 lines outside the card file.
