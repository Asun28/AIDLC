---
id: T0-RETAINED-PR-BASE
title: "A CI resume refuses a retained PR merged into another base or none (issue 1211)"
status: merged
branch: T0-RETAINED-PR-BASE
worktree: D:\wt\AIDLC\T0-RETAINED-PR-BASE
allow_paths:
  - src/delivery/github-ship.ts
  - tests/infra/github-ship.test.ts
  - tests/scenarios/merge-queue.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-RETAINED-PR-BASE.md
  - specs/tasks/T0-RETAINED-PR-BASE.md
dod_command: npm run typecheck && node --test tests/infra/github-ship.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/merge-queue.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF `resumeCi` reads the retained PR MERGED into a base other than the request base without one leading `origin/`, or into none, THEN the ship path shall end `[SHIP-RESUME-REFUSED]` naming the PR and both bases, before any check read.
  - R2. WHEN the bases match, `resumeCi` shall end `merged`, as before.
  - R3. WHEN a CI wait resumes on a PR that R1 refuses, the card runner shall stop the card with no succeeded operation and no verified merge.
  - R4. WHEN the PR is MERGED into the base at another head than the candidate, the card runner shall verify no merge, as before.
  - R5. docs/OPERATIONS.md (CI WAIT) and docs/ARCHITECTURE.md (`resumeCi`) shall each state (a) a MERGED view into another base or none is refused; (b) one into the base ends `merged`; (c) this card.
  - R6. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. `tests/infra/github-ship.test.ts` T0-SHIP-CI-RESUME `acceptance 4`, rows MERGED into `release` and no base. RED on 06e53d38. [R1] [dod arm 2]
  - 2. Same describe, `acceptance 6`, the new `origin/main` assertion. [R2] [dod arm 2]
  - 3. `tests/scenarios/merge-queue.test.ts` test `T0-RETAINED-PR-BASE`, rows `release` and no base. RED on 06e53d38. [R1] [R3] [dod arm 2]
  - 4. Same test, rows `main` at the candidate and at another head. [R2] [R4] [dod arm 2]
  - 5. Every other DoD test passes unchanged. [dod arm 2]
  - 6. Attempt evidence: each mutant fails item 1, 2 or 3: no base check, an absent base accepted, `req.base` compared. [R1] [R2]
  - 7. Reviewer-verified against the diff: R5 and R6. [R5] [R6] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
budget: 39
tdd: true
diagnosis:
  root_cause: "On 06e53d38 github-ship.ts:543 returns `merged` for a MERGED view before the base check at :547. `applyShipResult` checks no base."
sweep: "`git grep \"state === 'MERGED'\"` in src finds no other retained-PR view. The 21 `cards impact` test files pass."
forbid: [network]
non_goals:
  - "base or head checks in `applyShipResult` or after `gh pr merge` (github-ship.ts:713-715, issue 1212)"
hygiene: "Prototype: 31 lines. No file is in the verify-card-run-writes coverage."
doc_sync: "docs/OPERATIONS.md line 947. docs/ARCHITECTURE.md line 248."
---

# T0-RETAINED-PR-BASE

Issue: 1211

## Deliverable
A CI resume refuses a retained PR merged into another base or none, so the card stops instead of closing.

## Shared hunks
Issues 1212, 1222 and 1233 follow in that order. Hunks on 06e53d38:
- src/delivery/github-ship.ts lines 542-543; issue 1212 changes lines 547-551 and 713-716.
- tests/infra/github-ship.test.ts after lines 2070 and 2087.
- tests/scenarios/merge-queue.test.ts rig lines 24, 30 and 32, and a final test.

## Size estimate
The card PR leaves 60 lines for run records at the budget. IF it exceeds 99 changed lines, run records included, THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/merge-queue.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 5 pass; on 06e53d38 items 1 and 3 fail.
