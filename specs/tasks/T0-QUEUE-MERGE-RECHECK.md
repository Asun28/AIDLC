---
id: T0-QUEUE-MERGE-RECHECK
title: "A ship or queued resume views a PR once more after a negative queue read, and a merge into another base closes nothing (issue 1212)"
status: merged
branch: T0-QUEUE-MERGE-RECHECK
worktree: D:\wt\AIDLC\T0-QUEUE-MERGE-RECHECK
allow_paths:
  - src/delivery/github-ship.ts
  - tests/scenarios/merge-queue.test.ts
  - tests/infra/github-ship.test.ts
  - tests/infra/github-ship-merge-refused.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-QUEUE-MERGE-RECHECK.md
  - specs/tasks/T0-QUEUE-MERGE-RECHECK.md
dod_command: npm run typecheck && node --test tests/scenarios/merge-queue.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/scenarios/ci-wait-resume.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the view after `gh pr merge` reads OPEN and the queue read succeeds without exactly `true`, `GitHubShipPath` shall view the PR once more and use that view only for the PR at the candidate head.
  - R2. WHEN a queued resume's queue read succeeds without exactly `true`, `resumeCi` shall view the PR once more and end `merged` only on the PR at the candidate head MERGED into the base.
  - R3. IF a view after `gh pr merge` reads MERGED into another base or none, THEN `GitHubShipPath` shall end `[SHIP-MERGE-FAIL]` naming the PR and both bases.
  - R4. IF the queue read fails or reads exactly `true`, or the fresh view fails or names another PR or head, THEN `GitHubShipPath` shall end as before this card.
  - R5. docs/OPERATIONS.md (merge queue) and docs/ARCHITECTURE.md (`GitHubShipPath`) shall each state (a) one fresh view after a queue read neither `true` nor failed, on a ship or a queued resume; (b) only the PR at the head counts.
  - R6. The same two sections shall each state (a) a MERGED view after the merge into another base, or none, ends `[SHIP-MERGE-FAIL]` naming both bases; (b) a queued resume otherwise keeps its `left the merge queue` text; (c) this card.
  - R7. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `tests/scenarios/merge-queue.test.ts` test `T0-QUEUE-MERGE-RECHECK`: PR 42 turns MERGED inside a negative queue read, on a ship and on a queued resume. `close`, three views. RED before the change. [R1] [R2] [dod arm 2]
  - 2. Same test: the PR stays OPEN, or turns MERGED into `release` or at another head. `stop`, two views. Each row makes one push, check read and merge. A positive queue read adds no view. [R1] [R2] [R3] [R4] [dod arm 2]
  - 3. Same test: a failed queue read while the PR turns MERGED. `stop`, one view. [R4] [dod arm 2]
  - 4. `tests/infra/github-ship.test.ts` T0-SHIP-CI-RESUME `acceptance 2`: a view after the merge into `release` (RED before the change) or no base names both bases. A fresh view of PR 43, or a failed one, gives `state OPEN after merge`. [R3] [R4] [dod arm 2]
  - 5. Every other DoD test passes; only the fixtures under Test cases change. [dod arm 2]
  - 6. Attempt evidence: each mutant under Test cases fails a DoD test. [R1] [R2] [R3] [R4]
  - 7. Reviewer-verified against the diff: R5, R6 and R7. [R5] [R6] [R7] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-RETAINED-PR-BASE]
budget: 53
tdd: true
diagnosis:
  root_cause: "On 82ab09f7 github-ship.ts:713-715 and :549-551 read the view and then the queue, at two points in time. Neither checks the base of a MERGED view after the merge."
sweep: "`git grep \"state [!=]== 'MERGED'\" src`: the listing passes `--base` (gh.ts:102), and `card adopt-merge` checks the base (card-closure.ts:187). The 23 test files `cards impact` lists pass."
forbid: [network]
non_goals:
  - "a head or number check on the first view after the merge: the token checks the head (t0-flow.test.ts T1-AUDIT-FACTS-2)"
  - "a base check in `applyShipResult`, an explicit-`false` queue read, or the GraphQL alternative"
hygiene: "No file is in the verify-card-run-writes coverage."
doc_sync: "docs/OPERATIONS.md line 947. docs/ARCHITECTURE.md line 248."
---

# T0-QUEUE-MERGE-RECHECK

Issue: 1212

## Deliverable
A PR that GitHub merges between the OPEN view and a negative queue read closes the card on one fresh view; a merge into another base stops it.

## Shared hunks
T0-RETAINED-PR-BASE runs first; issues 1222 and 1233 follow. Lines on 82ab09f7: github-ship.ts after 523, 549-551 and 713-715; github-ship.test.ts 1120, 2034 and 2082; github-ship-merge-refused.test.ts 73; merge-queue.test.ts rig lines 24, 31 and 32 (also T0-RETAINED-PR-BASE) and a final test.

## Test cases
Fixtures that gain the ship's base in the view after the merge: github-ship.test.ts 1120 and 2082, github-ship-merge-refused.test.ts 73.

Mutants, one guard each: no fresh view on a ship, on a resume; one at another head, of another PR, counts; the resume ignores its base; no base check, an absent base accepted; a fresh view after a failed queue read, after MERGED; a failed one throws.

## Size estimate
The prototype changes 50 lines outside the card file. At the budget of 53, 46 lines remain for run records under the issue's cap of 99. IF the card PR exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/merge-queue.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/scenarios/ci-wait-resume.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 pass; before the change items 1 and 4 fail.
