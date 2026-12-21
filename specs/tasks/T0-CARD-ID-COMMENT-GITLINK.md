---
id: T0-CARD-ID-COMMENT-GITLINK
title: "`scripts/card-id-comment-ci.ts` skips a gitlink at a `src/**/*.ts` path instead of exiting 2 (issue 1416)"
status: todo
branch: T0-CARD-ID-COMMENT-GITLINK
worktree: D:\wt\AIDLC\T0-CARD-ID-COMMENT-GITLINK
allow_paths:
  - scripts/card-id-comment-ci.ts
  - tests/surface/card-id-comment-ci.test.ts
  - changelog.d/T0-CARD-ID-COMMENT-GITLINK.md
  - specs/tasks/T0-CARD-ID-COMMENT-GITLINK.md
dod_command: npm run typecheck && node --test tests/surface/card-id-comment-ci.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the destination mode of a raw diff record is `160000`, `scripts/card-id-comment-ci.ts` shall skip that record after it reads all the record's fields and before `git diff` of its ids or `git cat-file blob`.
  - R2. For a record whose destination mode is not `160000`, the script shall keep its path test, rename handling, findings, output, exit codes and error message unchanged.
  - R3. `changelog.d/T0-CARD-ID-COMMENT-GITLINK.md` shall hold one line that states the deliverable.
acceptance:
  - 1. The new test `T0-CARD-ID-COMMENT-GITLINK acceptance 1` passes. An added and then a modified gitlink at `src/sub.ts` each exit 0 with no output. RED on the base: it fails at its first `deepEqual` (exit 2). [R1] [dod arm 2]
  - 2. In the same test, a commit that renames the gitlink to `src/moved.ts` (an `R100` record) and adds an executable `src/z.ts` holding `// T0-NEW` exits 1 and prints only `src/z.ts:1: T0-NEW`. [R1] [R2] [dod arm 2]
  - 3. `T0-CARD-ID-COMMENT-CI acceptance 1` and `2` pass unchanged, the partial-clone exit 2 for a missing blob included. [R2] [dod arm 2]
  - 4. Attempt evidence: each mutant G1 to G7 of the Mutants table, applied alone to the candidate, fails `T0-CARD-ID-COMMENT-GITLINK acceptance 1`. [R1] [R2]
  - 5. Reviewer-verified against the diff: the record destructuring names the destination mode, and one skip line follows the path index. Replaced code: the unnamed second field of that destructuring. [R1] [R2]
  - 6. Reviewer-verified against the diff: the fragment meets R3. `tests/surface/changelog-fragments.test.ts` passes. [R3] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CARD-ID-COMMENT-CI-2]
budget: 30
tdd: true
diagnosis:
  root_cause: "Line 12 drops the destination mode of each raw record, so a gitlink's commit id reaches `git diff` and `git cat-file blob` as a blob id."
  same_class: "No other site sends a raw-diff id to `cat-file blob`; `src/review/mutants.ts:143` and `src/probes/git.ts:212,395` test the mode or type first."
forbid:
  - network
  - "a change to `.github/`, `docs/`, `src/`, `package.json` or `scripts/card-id-comments.ts`"
non_goals:
  - "a type change (status `T`), such as a blob that becomes a gitlink or the reverse: `--diff-filter=AMR` leaves it out, as before"
  - "references inside a submodule: the check reads no submodule content and fetches nothing"
hygiene: "Each mutant G1 to G7 fails `T0-CARD-ID-COMMENT-GITLINK acceptance 1`."
doc_sync: "The changelog fragment. `docs/OPERATIONS.md` stays: its Ship gates paragraph reads `src/**/*.ts` files, and a gitlink is none."
---

# T0-CARD-ID-COMMENT-GITLINK

Issue: 1416 (follow-up of issue 1385: R3 finding F8 of T0-CARD-ID-COMMENT-CI, deferred by the owner on 2026-12-21)

## Deliverable
The card-id comment check skips a gitlink (mode 160000) at a `src/**/*.ts` path. Today it sends the gitlink's commit id to `git cat-file blob` and exits 2.

## Decision
Codex's solution (answer W3, #1416) is the decision under the owner's delegation. A renamed gitlink (`R100`) also exits 2 on the base, and the same skip covers it.

## Test
The test writes each gitlink with `git update-index --cacheinfo 160000,<commit id>,<path>` and `git commit`. The `commit` helper runs `git add -A`, which would stage the absent submodule directory as a deletion. A fixture assertion checks the rename commit's raw diff: the `R100` record, then the `100755` record.

## Mutants
Each is applied alone to `scripts/card-id-comment-ci.ts` of the prototype.

| Id | Change | Fails at |
|---|---|---|
| G1 | no gitlink skip | added gitlink |
| G2 | the source mode in place of the destination mode | added gitlink |
| G3 | an added gitlink only | modified gitlink |
| G4 | an added or modified gitlink, not a renamed one | rename commit, exit 2 |
| G5 | `break` in place of `continue` | rename commit, exit 0 |
| G6 | the skip before the paths are read, two fields on | rename commit, exit 2 |
| G7 | every mode but `100644` skipped | rename commit, exit 0 |

## Size
IF the card PR, run records included, exceeds 99 changed lines by `git diff --numstat` THEN the lane stops before ship and reports.

## Attempt evidence
RED on base 4c5c200c (commit 7f88772e), `node --test tests/surface/card-id-comment-ci.test.ts`, exit 1:
`not ok 3 - T0-CARD-ID-COMMENT-GITLINK acceptance 1: a gitlink at a src/**/*.ts path, added, modified or renamed, is skipped, and a reference after it still fails (issue 1416) [R1] [R2]`
First error line: `Expected values to be strictly deep-equal:`, at test line 46 (the first `deepEqual`), actual exit `2` with `fatal: git cat-file <id>: bad file`.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-CARD-ID-COMMENT-GITLINK acceptance 1`, lines 46 and 48 | pass; RED above |
| 2 | the same test, the raw-diff `assert.match` and line 54 | pass |
| 3 | `T0-CARD-ID-COMMENT-CI acceptance 1` and `2`, unchanged | pass |
| 4 | each mutant applied alone, then the test file (table below) | 7 of 7 fail |
| 5 | the destructuring names `mode`; the skip line follows the path index | reviewer |
| 6 | `tests/surface/changelog-fragments.test.ts` | pass |
| 7 | `npm run typecheck`, `check:tree` included | exit 0 |

| Mutant | Fails | First difference |
|---|---|---|
| G1 | acceptance 1, line 46 | exit `2`, expected `0` |
| G2 | acceptance 1, line 46 | exit `2`, expected `0` |
| G3 | acceptance 1, line 48 | exit `2`, expected `0` |
| G4 | acceptance 1, line 54 | exit `2`, expected `1` |
| G5 | acceptance 1, line 54 | exit `0`, expected `1` |
| G6 | acceptance 1, line 54 | exit `2`, expected `1` |
| G7 | acceptance 1, line 54 | exit `0`, expected `1` |

Guard sweep: the one guard is `mode === '160000'`. G1 removes it, G2 tests the source mode, G3 and G4 narrow it, G5 ends the loop, G6 moves it, G7 widens it; each fails above.

## PR summary

### What
The card-id comment check skips a gitlink at a `src/**/*.ts` path. Before, it exited 2 on one; now it reads the other records.

### Why / Intent
Issue 1416: the check sent the gitlink's commit id to `git cat-file blob` and failed the PR check job. Reading the submodule was not taken: the check fetches nothing.

### How / Behaviour
The loop names the destination mode of each raw diff record. After it reads the record's paths, it skips a record whose mode is `160000`.

### System impact
CLI/API/state compatibility: Not applicable: no command, option or stored record changes; exit codes keep their meaning.
Performance and resource lifetime: a gitlink record starts no `git diff` or `git cat-file`; nothing else changes.
Concurrency and locking: Not applicable: the script takes no lock.

### Security
Permissions and trust boundaries: Not applicable: the script reads the same repository as before.
Untrusted input: the mode is compared to one literal and is not passed to any command.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
`T0-CARD-ID-COMMENT-GITLINK acceptance 1` commits an added, a modified and a renamed gitlink, and a new reference after the rename.
Failure cases: the reference in `src/z.ts` still exits 1; mutants G1 to G7 each fail the test.
Evidence and verification limits: the DoD ran on Windows; CI runs the full suite and the build.

### Risk
Low: one comparison in a CI script; the existing tests pass unchanged.
Failure and detection: a wrong skip would pass a reference; the PR check job shows exit 0.
Rollback and state recovery: revert the commit; the script keeps no state.

### Ownership
Card T0-CARD-ID-COMMENT-GITLINK, goal g-20261221231059-58118a, issue 1416.

### Docs
The changelog fragment. `docs/OPERATIONS.md` stays: a gitlink is not a `src/**/*.ts` file.
