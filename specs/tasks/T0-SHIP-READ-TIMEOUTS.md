---
id: T0-SHIP-READ-TIMEOUTS
title: "The GitHub ship path reads a timed-out check-run read, merge-state read or PR view after the merge as a failed read, whatever its exit code"
status: merged
branch: T0-SHIP-READ-TIMEOUTS
worktree: D:\wt\AIDLC\T0-SHIP-READ-TIMEOUTS
allow_paths:
  - src/delivery/github-ship.ts
  - tests/infra/github-ship.test.ts
  - tests/infra/github-ship-merge-refused.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-SHIP-READ-TIMEOUTS.md
  - specs/tasks/T0-SHIP-READ-TIMEOUTS.md
dod_command: npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/pr-summary.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/t0-flow.test.ts tests/surface/budget-doc.test.ts tests/surface/enum-once.test.ts tests/surface/pr-template.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a check-run read of the CI gate times out, the GitHub ship path shall read it as an unreadable read, pending until `ciTimeoutMs`, whatever its exit code and output.
  - R2. When the merge-state read after a refused merge times out, the GitHub ship path shall end with `[SHIP-MERGE-FAIL]` naming the state unreadable, with no base sync, wait or second merge, whatever its exit code and output.
  - R3. When the PR view after the merge times out, the GitHub ship path shall throw `GhProbeError` naming the view, with no repeat, wait or merge token, whatever its exit code and output.
  - R4. `resumeCi` shall handle the three reads of R1 to R3 as `ship` handles them.
  - R5. When a read of R1 to R3 does not time out, the GitHub ship path shall handle it as on main.
  - R6. `resumeCi` shall refuse a retained-PR view that timed out as on main (card T0-SHIP-CI-RESUME, R4).
  - R7. `docs/OPERATIONS.md`, the timeout paragraph of card T0-SHIP-TIMEOUT, shall state that a timed-out read, whatever its exit code, is (a) a check read still pending, (b) an unreadable merge state and (c) a failed view after the merge.
  - R8. `changelog.d/T0-SHIP-READ-TIMEOUTS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/github-ship.test.ts`, a new describe block recording calls and waits. The first check read times out with exit 0 and prints a red run; the next reads green. `merged`, one poll wait, one whole `[CI-GATE-WAIT] check runs unreadable:` line with `(exit 0)`, no `[CI-GATE-RED]`. RED on main. [R1] [dod arm 2]
  - 2. Same block. Every check read times out with exit 0 and prints green runs, `ciTimeoutMs` 0: `ci-timeout`, the whole `[CI-GATE-TIMEOUT] check runs unreadable:` line, no `gh pr merge`. RED on main. [R1] [dod arm 2]
  - 3. `tests/infra/github-ship-merge-refused.test.ts`, one row each: the state read times out with exit 0 and prints `CONFLICTING` with `DIRTY`, or `MERGEABLE` with `CLEAN`. Each: one read, no fetch after the refusal, no wait, one `gh pr merge`, the whole `[SHIP-MERGE-FAIL]` line naming `mergeable unreadable`. RED on main. [R2] [dod arm 2]
  - 4. `tests/infra/github-ship.test.ts`, same block. The view after the merge times out with exit 0 and prints a MERGED PR: `GhProbeError` with its whole message, the calls ending at that one view, no wait and no merge token. RED on main. [R3] [dod arm 2]
  - 5. Same block, through `resumeCi` of PR 42, one row each: the check reads of acceptance 1, the state read of acceptance 3 with `CONFLICTING`, and the view of acceptance 4. Each ends as that item states. RED on main. [R4] [dod arm 2]
  - 6. Every test of the DoD files that exists on main passes with no line changed. [R5] [R6] [dod arm 2]
  - 7. Doc text (reviewer-verified against the diff). `docs/OPERATIONS.md` makes statements (a) to (c) of R7. [R7]
  - 8. The fragment of R8 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R8] [dod arm 2]
depends_on: []
budget: 100
tdd: true
diagnosis:
  root_cause: "`GhProbe.json` (src/probes/gh.ts:87-95) reads the exit code alone, so a receipt that timed out with exit 0 is parsed as an answer. Three reads of `GitHubShipPath.run` reach it with no `timedOut` check: check runs (src/delivery/github-ship.ts:512), the view after the merge (:572) and the merge state (:635)."
  same_class: "T0-SHIP-CI-RESUME refuses a timed-out retained-PR view with a runner that throws `GhProbeError` (:417-421); this card reuses that runner. Left as they are, outside issue 820: the PR listing (:440), the base-sync and CHANGELOG-merge git reads (:681-777), `GitProbe.head` (:392) and the account lookup, which keeps a login from a timed-out exit 0 (gh.ts:252-254)."
sweep: "git grep at main 5873c75e; 8258d662 changes none of these files. gh reads of `run`: account :377, listing :440, resume view :424, check runs :512, view after the merge :572, merge state :635, job record and log :805-806, body view :595. Pins: github-ship.test.ts :183-243, :1880-1923 and :2004-2006; github-ship-merge-refused.test.ts :222-231. Docs: OPERATIONS.md:857 (Ship gates, read by github-ship.test.ts:1274 and templates.test.ts:104)."
non_goals:
  - "the reads of `same_class` left as they are: each still trusts a timed-out exit 0; the owner decides on a follow-up issue"
  - "`GhProbe.json`: unchanged for its other callers"
  - "a command repeat of a timed-out read: none, as on main (card T0-SHIP-CALL-RETRY); the CI gate still polls again after an unreadable check read"
hygiene: "From issue 820. Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md: T0-SHIP-CI-RESUME (refuse a timed-out receipt before GhProbe reads it) is this card; whole lines pinned (T0-DONE-GOAL-TERMINAL); one subtest per RED row (T0-GRACE-STORED-GE); TEMP, TMP and saved output in this lane's scratch directory outside the profile (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE); the rest do not apply. verify-card-run-writes: no file of its coverage record is touched. Overlapping todo cards: T0-SHIP-CI-MERGE-BY, T1-SHIP-PUBLISH, T1-SHIP-SCAN; no dependency, since none changes these reads. Estimate (added plus deleted): github-ship.ts 18; github-ship.test.ts 55 (six rows); github-ship-merge-refused.test.ts 10 (two rows); OPERATIONS.md 2; changelog 1; 86."
doc_sync: docs/OPERATIONS.md
---

# T0-SHIP-READ-TIMEOUTS

From issue 820.

## Deliverable
A timed-out check-run read, merge-state read or PR view after the merge fails as a failed read of that kind, in `ship` and in `resumeCi`.

## Design
The retained-PR view runner of `resumeCi` becomes one helper that throws `GhProbeError` on a timed-out receipt. The view after the merge uses it over `retrying(3)`. The check-run and merge-state reads use it over `this.runner`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/pr-summary.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/t0-flow.test.ts tests/surface/budget-doc.test.ts tests/surface/enum-once.test.ts tests/surface/pr-template.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the eight timed-out rows pass; every other DoD test passes with no line changed.
