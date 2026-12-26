---
id: T0-SHIP-REVIEWED-COMMIT
title: "The GitHub ship pushes and merges the commit of the verdict, not the tip of the card branch"
status: todo
branch: T0-SHIP-REVIEWED-COMMIT
worktree: D:\wt\AIDLC\T0-SHIP-REVIEWED-COMMIT
allow_paths:
  - src/delivery/github-ship.ts
  - tests/infra/ship-reviewed-commit.test.ts
  - tests/infra/github-ship.test.ts
  - changelog.d/T0-SHIP-REVIEWED-COMMIT.md
  - specs/tasks/T0-SHIP-REVIEWED-COMMIT.md
dod_command: npm run typecheck && node --test tests/infra/ship-reviewed-commit.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-remote.test.ts tests/infra/github-ship-scan.test.ts tests/infra/pr-summary.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `GitHubShipPath.ship` shall push (mode remote) and merge (mode local) the HEAD commit of the card worktree, which is the commit that the verdict names, whatever commit the card branch points to.
  - R2. The subject of the local merge commit shall stay `Merge branch '<card id>'`. The line of a push or a local merge without a result shall name the command that ran.
  - R3. `changelog.d/T0-SHIP-REVIEWED-COMMIT.md` shall state R1.
acceptance:
  - "1. tests/infra/ship-reviewed-commit.test.ts :: `T0-SHIP-REVIEWED-COMMIT acceptance 1`, one test for each mode, on a real repository with a bare repository as origin: the worktree is detached at the reviewed commit and the card branch is one commit later. Mode local: the second parent of the merge is the reviewed commit, and the subject is that of R2. Mode remote: the branch on origin is at the reviewed commit. In both modes the card branch keeps the later commit. [R1] [R2] [dod arm 2]"
  - "2. tests/infra/github-ship.test.ts: the tests that name the text of the push or of the local merge take the new text; no other expectation changes. [R1] [R2] [dod arm 2]"
  - "3. The other tests of the DoD files pass unchanged. [R1] [dod arm 2]"
  - "4. Attempt evidence: each of the 4 mutants of `mut59.mjs` in the draft folder alone fails a test of 1 or 2. [R1] [R2]"
  - "5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R3. [R3] [dod arm 2]"
depends_on: [T0-SHIP-VERDICT-SHA]
budget: 95
tdd: true
sweep: "`git push` runs in two places of `src/`: `ship`, and `publish`, which already pushes the commit by its sha. The local merge runs in one place. No code reads the upstream branch that `git push -u` set. `docs/ARCHITECTURE.md` (`GitHubShipPath`) already states that the reviewed head is the commit pushed, gated and merged."
forbid:
  - "a change of the verdict gate, the base sync or the CI gate"
  - "a removed or weaker expectation in an existing test"
non_goals:
  - "`ScaffoldShipPath` and `scripts/task.ps1`"
  - "what happens with a later commit that stays on the card branch"
doc_sync: "none: docs/ARCHITECTURE.md states the rule, and docs/OPERATIONS.md names `git merge --no-ff --no-edit` and `git push`, which stay true."
---

# T0-SHIP-REVIEWED-COMMIT

## Deliverable
The commit that a ship pushes or merges is the commit that the review passed.

## Decisions
- The ship uses the sha, as `publish` does. The option not taken is to refuse a ship when the card branch is at another commit: the reviewed commit is known, so a refusal would only stop a correct ship.

## RED
The new tests fail on the base in both modes, each on the commit that arrived.

## PR text
State R1 and R2 in the words of this card. No issue belongs to it.

## Attempt evidence
RED: commit e13af85f holds the new test alone. Both modes fail there on the commit that arrived (`ERR_ASSERTION`).

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/infra/ship-reviewed-commit.test.ts`, one test for each mode | pass, 2 of 2 |
| 2 | `tests/infra/github-ship.test.ts`: the expected commands take the new text. The row of the local merge in `EFFECTS` now names the whole command, so R2 is checked for a merge without a result | pass |
| 3 | The other DoD files, unchanged | pass |
| 4 | The mutants of `mut59.mjs`, each alone on a copy; the control passes | 4 of 4 fail a test |
| 5 | `tests/surface/changelog-fragments.test.ts` | pass |

| Mutant | A test that fails |
|---|---|
| the push sends the branch | acceptance 1, mode remote |
| the merge takes the branch | `acceptance 1: local mode issues no fetch, ...` |
| the merge without its message | `acceptance 1: local mode issues no fetch, ...` |
| the text of the push names the branch | `acceptance 3: the last failure the retries allow ...` |
| added in the lane: the text of the local merge names the branch | `a push, PR create or merge that timed out ...` |
| added in the lane: the refspec without `^{commit}` | acceptance 1, mode remote |

Guard sweep: the change adds no guard (no condition, bound, pattern or filter).

R3 decision 1, repaired:
- The line of a local merge without a result now names the whole command, with `-m` and the subject. The call and the line take the same argument list.
- The new test removes each inherited `GIT_` name from its process, and its repository sets its own identity, no signing and its own hooks directory. A check ran the test with `GIT_DIR`, `GIT_WORK_TREE` and `GIT_INDEX_FILE` of another repository, and with a home that has no identity and has signing on. Before the repair 2 and 1 of the 2 tests failed; after it both pass, and the other repository is unchanged.

R3 decision 3, repaired:
- The push names `<sha>^{commit}`, so a tag with the name of the sha is not its source. The new test holds such a tag at the later commit in both modes. Before the repair, mode remote failed on the commit that arrived. The local merge took the reviewed commit without a change.
- `publish` still pushes the plain sha. It is outside R1, and `tests/infra/github-ship-publish.test.ts`, which holds the exact text of that push, is not in `allow_paths`. It is left for a follow-up.
