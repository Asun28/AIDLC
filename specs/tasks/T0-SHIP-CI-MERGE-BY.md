---
id: T0-SHIP-CI-MERGE-BY
title: "A ship request can carry `mergeBy`: from that moment the GitHub ship path starts no `gh pr merge`, and a CI gate still pending ends with `[CI-GATE-TIMEOUT]`"
status: merged
branch: T0-SHIP-CI-MERGE-BY
worktree: D:\wt\AIDLC\T0-SHIP-CI-MERGE-BY
allow_paths:
  - src/delivery/ship.ts
  - src/delivery/github-ship.ts
  - tests/infra/github-ship.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-SHIP-CI-MERGE-BY.md
  - specs/tasks/T0-SHIP-CI-MERGE-BY.md
dod_command: npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/ship.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `ShipRequest` (`src/delivery/ship.ts`) shall declare an optional `mergeBy`, an ISO timestamp; `mergeBy` is reached when `Date.now()` is at or after `Date.parse(mergeBy)`, or when `Date.parse` returns no number.
  - R2. When a set `mergeBy` is reached before a remote `gh pr merge` call, the first or the retry, `GitHubShipPath` shall make no such call and end with `[CI-GATE-TIMEOUT]` naming `mergeBy`, with the PR number.
  - R3. When a set `mergeBy` comes before the gate's `ciTimeoutMs` deadline and a pending or unreadable check read ends at or after it, the CI gate shall end with `[CI-GATE-TIMEOUT]` naming `mergeBy`, with the PR number.
  - R4. A check read that holds a red check shall end the gate with `[CI-GATE-RED]` as on main, whether `mergeBy` is reached or not.
  - R5. When `mergeBy` is not set, or does not come before the `ciTimeoutMs` deadline, the CI gate's pending and unreadable timeouts shall be those of main.
  - R6. `docs/OPERATIONS.md`, section Ship gates, shall state (a) that a caller can set `mergeBy` on a ship request; (b) that once it is reached no `gh pr merge` starts, a retry included; (c) that an unreadable value counts as reached.
  - R7. `docs/OPERATIONS.md`, section Ship gates, shall state (a) that a pending gate ends at the earlier of `mergeBy` and `ciTimeoutMs`; (b) that a red check still ends it as red; (c) that no configuration key sets `mergeBy`.
  - R8. `changelog.d/T0-SHIP-CI-MERGE-BY.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/github-ship.test.ts`, a new describe block. Each of rows 2 to 6 is one subtest through `ship` in remote mode and one through `resumeCi`, on PR 42, with `ShipRequest`-typed requests. The clock is node:test `mock.timers` over `Date`, moved by the `sleep` option and by scripted reads. Each refusal row asserts `ci-timeout`, the whole failure line naming `mergeBy`, `prNumber` 42 and no `gh pr merge` unless stated. RED rows are RED on main. [R1] [dod arm 2]
  - 2. `mergeBy` 60 s ahead and `ciTimeoutMs` 30 minutes: pending reads; then, a separate row, reads that throw. No check read after the first that ends at or after `mergeBy`. RED. [R3]
  - 3. A read that starts before `mergeBy` and returns all green after it; green checks with `mergeBy` reached exactly at the first merge; `mergeBy` `not-a-date` with green checks. RED. [R1] [R2]
  - 4. The first `gh pr merge` refused, then BLOCKED and CLEAN reads: `mergeBy` reached during the BLOCKED wait, and, a separate row, reached exactly at the retry. Each: one `gh pr merge` call. RED. [R2]
  - 5. A red read after `mergeBy`: `ci-red` and its line. [R4]
  - 6. `mergeBy` in the year 2999 with green checks; `ciTimeoutMs` 60 s with `mergeBy` 90 s ahead and one pending read, then one thrown read, that each end at 100 s. Each row's outcome, failure line and `gh` calls equal literals captured from main f43aac8f, with the temporary path as the only normalised field. [R2] [R5]
  - 7. Every test of the DoD files that exists on main passes with no line changed. [R5] [dod arm 2]
  - 8. Doc text (reviewer-verified against the diff). `docs/OPERATIONS.md` makes statements (a) to (c) of R6 and (a) to (c) of R7, and the Ship gates pins of `github-ship.test.ts` and `templates.test.ts` pass. [R6] [R7] [dod arm 2]
  - 9. The fragment of R8 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R8] [dod arm 2]
depends_on: []
budget: 145
tdd: true
diagnosis:
  root_cause: "The CI gate (src/delivery/github-ship.ts:506-540) ends only at `ciTimeoutMs`, and neither the merge (:543) nor its retry (:560) checks a deadline, so a resumed CI wait could merge after the card deadline (owner decision A of 2026-12-06 on issue 614)."
  same_class: "The remote `ship` shares the gate, so it honours `mergeBy` too; no caller sets it in this card."
sweep: "git grep at main f43aac8f. `ShipRequest`: ship.ts:52; its one runner caller: card-runner.ts:2001. Local merge: github-ship.ts:469, before the gate. Gate: :506-540, timeouts at :516 and :536; merge at :543, retry at :560 after `mergeStateAfterRefusal` (:628). Pins: github-ship.test.ts:1274 and templates.test.ts:104 read Ship gates; enum-once and budget-doc scan github-ship.ts; github-ship-sentinels iterates the sentinels (none added). `checkAdmission` (deadlines.ts:65) also treats the deadline moment as passed."
non_goals:
  - "the caller that sets `mergeBy`: T0-SHIP-CI-WAIT-RESUME sets the card deadline on a CI resume; the ordinary ship sets none"
  - "local mode: its `git merge` (github-ship.ts:469) ignores `mergeBy`; `resumeCi` never runs it; the scaffold and dry-run paths ignore it too"
  - "a `gh pr merge` call already started when `mergeBy` is reached: it runs to its end"
  - "the PR view after the merge, the check-run read and the merge-state read, which accept a timed-out receipt: unchanged, a follow-up issue"
hygiene: "Owner decision A of 2026-12-06 on issue 614: a resume checks the card deadline before the merge. Ten newest lessons of docs/LESSONS.md checked on 2026-12-06: complete RED TAP (T0-SWEEP3-METHODS, T0-LABELS-GPT-62-SOL); TEMP and TMP outside the profile in a lane scratch directory (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE); one subtest per row and whole-result pins (T0-GRACE-STORED-GE, T0-DONE-GOAL-TERMINAL); a whole failure line per row (T0-SHIP-CI-RESUME); the rest do not apply. Estimate (added plus deleted): ship.ts 2, github-ship.ts 26, github-ship.test.ts 100 (helper 25, eleven rows 50, assertions 25), OPERATIONS.md 6, changelog 1; 135."
doc_sync: docs/OPERATIONS.md
---

# T0-SHIP-CI-MERGE-BY

From issue 614. Order: this card and T0-SHIP-CI-WAIT in either order; then T0-SHIP-CI-WAIT-GUARDS, -RESUME, -RESULTS, -FAULTS, -ON, -DOCS.

## Deliverable
A ship request can name the moment from which no remote merge may start, and the GitHub ship path keeps it at every merge call. No caller sets it yet.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/ship.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new `mergeBy` rows pass; every other DoD test passes unchanged.
