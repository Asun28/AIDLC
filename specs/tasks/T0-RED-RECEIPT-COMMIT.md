---
id: T0-RED-RECEIPT-COMMIT
title: "A successful attempt is refused when its RED receipt starts with a sha that is no commit of the candidate (issue 1667)"
status: todo
branch: T0-RED-RECEIPT-COMMIT
worktree: D:\wt\AIDLC\T0-RED-RECEIPT-COMMIT
allow_paths:
  - src/loop/card-attempt.ts
  - tests/scenarios/red-tests.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-RED-RECEIPT-COMMIT.md
  - specs/tasks/T0-RED-RECEIPT-COMMIT.md
dod_command: npm run typecheck && node --test tests/scenarios/red-tests.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a success attempt on a `tdd: true` card would record a RED receipt that starts with 7 to 40 hexadecimal digits, and the candidate that the call read from the worktree does not hold a commit of that name, `recordAttempt` shall refuse it before it records anything. The message shall name the digits and the way on.
  - R2. Every other attempt shall be recorded or refused as on main, and a RED receipt that is recorded shall be stored as given.
  - R3. The paragraph `Tests changed after RED` in `docs/OPERATIONS.md` shall state R1 and what it leaves open, and `changelog.d/T0-RED-RECEIPT-COMMIT.md` shall state the change for a user.
acceptance:
  - "1. tests/scenarios/red-tests.test.ts :: `T0-RED-RECEIPT-COMMIT acceptance 1`, with the real git: a sha with one wrong digit, one that git does not know, a commit of another branch, an object that is no commit, and the receipt that the run already holds are refused with the exact message, and the stored run is the same. A short sha in capitals, a text, a word of 6 digits, a longer word, and a card without `tdd` are recorded. [R1] [R2] [dod arm 2]"
  - "2. The other tests of the DoD files pass with their assertions unchanged. [R2] [dod arm 2]"
  - "3. Attempt evidence: each mutant alone fails acceptance 1: no check; the check of a card without `tdd`; only the receipt of the call and not the one of the run; one letter case; a length of 6; no word end; no space in front; the object type `commit` in place of `contains`; only a commit that git knows and the candidate lacks. [R1] [R2]"
  - "4. `verify-card-run-writes`: `tests/scenarios/fault-points.test.ts` passes, and its sync check gives `in sync`: one save, no added write or journal append. [R1] [dod arm 2]"
  - "5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R3. [R3] [dod arm 2]"
depends_on: []
budget: 60
tdd: true
sweep: "`recordAttempt` is the one place that stores a RED receipt of a session. `card-act.ts` fills it from the scaffold ship path as `<sha>:<dodExit>`, with a sha that the ship path read from git. `redTests` reads the same first word and gives no `red` for one that is no commit of the branch; R3 is then told that nothing was compared, and that stays for a git that fails."
forbid:
  - "a change of `redTests`, of the R3 prompt or of a stored run"
  - "a change of an existing assertion"
non_goals:
  - "proof that the tests failed on that commit"
  - "a receipt that starts with other text, such as the name of a CI run or `RED at <sha>`: it is stored as given"
  - "a run without a worktree that git can read, and the dry-run ship path: nothing is compared there today"
doc_sync: "docs/OPERATIONS.md (R3). At CLOSE, move the Sync commit of `.claude/skills/verify-card-run-writes/SKILL.md` to the merge commit: in sync."
---

# T0-RED-RECEIPT-COMMIT

Issue: 1667

## Deliverable
A mistyped sha in `--red-receipt` is refused at once, with the word that is wrong. Today it is stored, and only the review tells that no test was compared.

## Decisions
- The stored receipts were counted on 2026-12-29. In this repository 920 start with 7 to 40 hexadecimal digits, and 18 of them name no commit here. 115 start with other text. In a downstream repository 296 start with digits and all name a commit; 9 start with other text. No stored one starts with the number of a CI run.
- So the check takes the digits alone, and text stays allowed.
- The check asks whether the candidate contains the commit, not only whether git knows it. Two worktrees share their objects, so git also knows the commit of another card.

## Size estimate
A prototype changes 39 lines: `card-attempt.ts` 3, the test file 33, the docs 2, the fragment 1.
Checked on 3b181b36: the typecheck, the DoD files and the mutants (`mut.mjs` of the draft folder). Of the 114 test files that record an attempt, 1,026 tests passed and none failed before the run was stopped for a device check; the full suite runs in CI.

## RED
On main, the first refused row is recorded.

## PR text
`Closes #1667`.

## Attempt evidence
RED: commit `a8d80383c2104303bb71843799c8239e4a32bdda`. On it `red-tests.test.ts` gives 5 pass and 1 fail: acceptance 1, `Missing expected exception.` at the first refused row.

| Item | Proof | Result |
|---|---|---|
| 1 | `red-tests.test.ts`, the new test | pass |
| 2 | the DoD on ae2263e5; no assertion of an older test is changed | exit 0; 485 and 239 tests, 0 fail, 1 skipped |
| 3 | `mut5.mjs` of the lane folder: the nine mutants of the item, each alone on ae2263e5 | control passes, each mutant fails acceptance 1 |
| 4 | `fault-points.test.ts` in the DoD, and the diff of `recordAttempt` | pass; in sync: one save, no added write or journal append |
| 5 | `changelog-fragments.test.ts`, and the texts in the diff | pass |

Guards beyond item 3, each loosened alone on ae2263e5: no start anchor, 41 digits, at least 8 digits, no condition on the probe, no object type, and the digits read as a name. Each fails acceptance 1.

R3 decision 1 found that git takes a branch or a tag named like the digits, and a tag object for its commit. Two rows show both; the row of the branch failed before the repair, and the mutant without the object type fails on the row of the tag object. The check now reads the digits as an object id.

R3 decision 2 found that the tag of the test takes `tag.gpgSign` of the user. With that setting and a missing signing program the test failed; with `--no-sign` it passes.

R3 decision 3 found the same for `init.defaultObjectFormat`. The test file now gives git an empty home folder and makes its repositories with sha1. The whole file passes with a user file that sets sha256 objects, reftable, signatures, colours, `autocrlf` and an external diff, and with a temp folder inside another repository.

A git that fails or times out during the check refuses too: git then names no commit, as for an unknown sha. The refusal records nothing and can be repeated, and a wrong sha that is recorded takes no correction without a withdrawal. A short sha that fits two objects is recorded when one of them is a commit of the candidate; no test shows this.
