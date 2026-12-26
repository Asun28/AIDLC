---
id: T0-SHIP-REVIEWED-COMMIT
title: "The GitHub ship pushes and merges the commit of the verdict, not the tip of the card branch"
status: merged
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
