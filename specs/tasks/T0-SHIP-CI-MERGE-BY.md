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

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22.23.1, base origin/main 5873c75e (its `src/delivery/` and the DoD test files equal those of f43aac8f). Effort: medium, as the directive gave.

All rows are subtests of the describe block "GitHubShipPath starts no gh pr merge once the request mergeBy is reached (T0-SHIP-CI-MERGE-BY)" in `tests/infra/github-ship.test.ts`. Each row runs once through `ship` in remote mode (new PR 42) and once through `resumeCi` on PR 42, with a `ShipRequest`-typed request. The clock is `t.mock.timers` over `Date` from 2026-12-06T00:00:00.000Z; the `sleep` option and the `ms` of a scripted answer move it, and `ciPollMs` is 20 s. Each subtest compares one array: outcome, the whole line before `[SAGA-FAIL]`, `prNumber` and the complete list of `gh` calls.

| Item | Proof | Result |
|---|---|---|
| 1 | The 26 subtests below: 13 rows, each through `ship` and `resumeCi`; every refusal row is `ci-timeout` with its whole line naming `mergeBy`, `prNumber` 42, and a `gh` call list with no `gh pr merge` unless the row names one | pass |
| 2 | "acceptance 2 pending reads" and "acceptance 2 reads that throw": `mergeBy` at 60 s, `ciTimeoutMs` 30 min, reads at 0, 20, 40 and 60 s; four check reads, none after the read ending at 60 s; RED on main (main reads on to 30 min) | pass |
| 3 | "acceptance 3 a green read that ends after mergeBy" (a 90 s read, `mergeBy` 60 s), "acceptance 3 mergeBy reached exactly at the first merge" (`mergeBy` 30 s, green read ends at 30 s), "acceptance 3 mergeBy not-a-date": each `[CI-GATE-TIMEOUT] mergeBy ... reached before gh pr merge 42`, no `gh pr merge`; RED on main (main merges) | pass |
| 4 | "acceptance 4 reached during the BLOCKED wait" (`mergeBy` 10 s) and "acceptance 4 reached exactly at the retry" (`mergeBy` 15 s): refused merge at 0 s, BLOCKED, 15 s wait, CLEAN; one `gh pr merge`; RED on main (main merges twice) | pass |
| 5 | "acceptance 5 a red read after mergeBy": `mergeBy` 10 s, pending at 0 s, red at 20 s: `ci-red`, `[CI-GATE-RED] [{"name":"ci","conclusion":"failure"}]` | pass |
| 6 | "acceptance 6 mergeBy in 2999 with green checks" (`merged`, no failure line, check read, merge, view), and the 100 s pending and thrown reads with `ciTimeoutMs` 60 s and `mergeBy` 90 s (main's lines). The literals pass on main: see the RED receipt (tests 17 to 22 `ok`). No temporary path occurs in any compared field | pass |
| 7 | DoD run below: every test of the DoD files passes; `git diff 5873c75e -- tests/` changes one line (the `node:test` import adds `type TestContext`) and adds the new block | pass |
| 8 | `docs/OPERATIONS.md`, Ship gates, paragraph "Merge deadline (card T0-SHIP-CI-MERGE-BY)": R6 (a) to (c), R7 (a) to (c); the Ship gates pins of `github-ship.test.ts` and `templates.test.ts` pass in the DoD run | reviewer, pass |
| 9 | `changelog.d/T0-SHIP-CI-MERGE-BY.md`; `tests/surface/changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |

Two rows beyond the acceptance rows came from the guard sweep, each through both entries: "acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads" pins that an unreadable value ends a pending gate at its first read, and that the verbatim gate line flattens and encodes `mergeBy`; "acceptance 6 (guard sweep) mergeBy at the deadline" pins that a `mergeBy` equal to the deadline keeps main's timeout. The first is RED on main and the second passes on main (second RED receipt below).

Budget (added plus deleted outside the card file, `git diff --numstat 5873c75e`): `github-ship.ts` 11, `ship.ts` 2, `github-ship.test.ts` 76, `docs/OPERATIONS.md` 2, changelog 1: 92 of 145.

### Guard sweep

Each mutant was applied to `src/delivery/github-ship.ts` by a pattern edit whose anchor occurs exactly once, the block was run (M13: the whole file), and the file was restored. Script: a scratch file outside the worktree.

| Guard | Loosened form | Tests that failed |
|---|---|---|
| `reached`: `!(Date.now() < mergeByMs)` (at or after) | `!(Date.now() <= mergeByMs)` | acceptance 2 pending and thrown, 3 exactly at the first merge, 4 exactly at the retry (8 subtests) |
| `reached`: an unreadable value counts as reached | `Date.now() >= mergeByMs` | acceptance 3 not-a-date, 3 (guard sweep) unreadable with pending reads |
| `gateEnds`: `mergeBy` before the deadline | `reached()` alone | acceptance 6 both 100 s rows, 6 (guard sweep) at the deadline |
| `gateEnds`: strictly before | `!(mergeByMs! > deadline)` | acceptance 6 (guard sweep) at the deadline |
| `gateEnds`: an unreadable value comes before | `mergeByMs! < deadline` | acceptance 3 (guard sweep) unreadable with pending reads |
| unreadable-read check | removed | acceptance 2 reads that throw |
| pending-read check | removed | acceptance 2 pending reads, 3 (guard sweep) |
| red read before the `mergeBy` check | `mergeBy` check moved above the red check | acceptance 5, and 3 green rows (8 subtests) |
| first-merge check | removed | acceptance 3 (three rows) |
| retry check | removed | acceptance 4 (two rows) |
| `encodeUntrusted` of `mergeBy` on the verbatim line | raw `mergeBy` | acceptance 3 (guard sweep) |
| `flat` of `mergeBy` on the verbatim line | not flattened | acceptance 3 (guard sweep) |
| `mergeByMs !== undefined` | removed (an unset value is reached) | 25 earlier subtests of the file, among them the happy path |

Raw sweep output:

```text
M1 reached strict (>): exit 1; # tests 26, # pass 18, # fail 8
  not ok 1 - acceptance 2 pending reads, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 2 - acceptance 2 pending reads, through resumeCi [R1] [R2] [R3] [R4] [R5]
  not ok 3 - acceptance 2 reads that throw, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 4 - acceptance 2 reads that throw, through resumeCi [R1] [R2] [R3] [R4] [R5]
  not ok 7 - acceptance 3 mergeBy reached exactly at the first merge, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 8 - acceptance 3 mergeBy reached exactly at the first merge, through resumeCi [R1] [R2] [R3] [R4] [R5]
  not ok 15 - acceptance 4 reached exactly at the retry, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 16 - acceptance 4 reached exactly at the retry, through resumeCi [R1] [R2] [R3] [R4] [R5]
M2 unreadable mergeBy not reached: exit 1; # tests 26, # pass 22, # fail 4
  not ok 9 - acceptance 3 mergeBy not-a-date, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 10 - acceptance 3 mergeBy not-a-date, through resumeCi [R1] [R2] [R3] [R4] [R5]
  not ok 11 - acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 12 - acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads, through resumeCi [R1] [R2] [R3] [R4] [R5]
M3 gate ends at mergeBy with no deadline bound: exit 1; # tests 26, # pass 20, # fail 6
  not ok 21 - acceptance 6 a pending read ending at 100 s, ciTimeoutMs 60 s, mergeBy at 90 s, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 22 - acceptance 6 a pending read ending at 100 s, ciTimeoutMs 60 s, mergeBy at 90 s, through resumeCi [R1] [R2] [R3] [R4] [R5]
  not ok 23 - acceptance 6 a thrown read ending at 100 s, ciTimeoutMs 60 s, mergeBy at 90 s, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 24 - acceptance 6 a thrown read ending at 100 s, ciTimeoutMs 60 s, mergeBy at 90 s, through resumeCi [R1] [R2] [R3] [R4] [R5]
  not ok 25 - acceptance 6 (guard sweep) mergeBy at the deadline, ciTimeoutMs 60 s, pending reads ending at 60 s and 80 s, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 26 - acceptance 6 (guard sweep) mergeBy at the deadline, ciTimeoutMs 60 s, pending reads ending at 60 s and 80 s, through resumeCi [R1] [R2] [R3] [R4] [R5]
M4 mergeBy at the deadline ends the gate (<=): exit 1; # tests 26, # pass 24, # fail 2
  not ok 25 - acceptance 6 (guard sweep) mergeBy at the deadline, ciTimeoutMs 60 s, pending reads ending at 60 s and 80 s, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 26 - acceptance 6 (guard sweep) mergeBy at the deadline, ciTimeoutMs 60 s, pending reads ending at 60 s and 80 s, through resumeCi [R1] [R2] [R3] [R4] [R5]
M5 unreadable mergeBy does not end the gate: exit 1; # tests 26, # pass 24, # fail 2
  not ok 11 - acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 12 - acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads, through resumeCi [R1] [R2] [R3] [R4] [R5]
M6 unreadable read check removed: exit 1; # tests 26, # pass 24, # fail 2
  not ok 3 - acceptance 2 reads that throw, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 4 - acceptance 2 reads that throw, through resumeCi [R1] [R2] [R3] [R4] [R5]
M7 pending read check removed: exit 1; # tests 26, # pass 22, # fail 4
  not ok 1 - acceptance 2 pending reads, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 2 - acceptance 2 pending reads, through resumeCi [R1] [R2] [R3] [R4] [R5]
  not ok 11 - acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 12 - acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads, through resumeCi [R1] [R2] [R3] [R4] [R5]
M8 pending check before the red check: exit 1; # tests 26, # pass 18, # fail 8
  not ok 5 - acceptance 3 a green read that ends after mergeBy, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 6 - acceptance 3 a green read that ends after mergeBy, through resumeCi [R1] [R2] [R3] [R4] [R5]
  not ok 7 - acceptance 3 mergeBy reached exactly at the first merge, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 8 - acceptance 3 mergeBy reached exactly at the first merge, through resumeCi [R1] [R2] [R3] [R4] [R5]
  not ok 9 - acceptance 3 mergeBy not-a-date, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 10 - acceptance 3 mergeBy not-a-date, through resumeCi [R1] [R2] [R3] [R4] [R5]
  not ok 17 - acceptance 5 a red read after mergeBy, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 18 - acceptance 5 a red read after mergeBy, through resumeCi [R1] [R2] [R3] [R4] [R5]
M9 first merge check removed: exit 1; # tests 26, # pass 20, # fail 6
  not ok 5 - acceptance 3 a green read that ends after mergeBy, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 6 - acceptance 3 a green read that ends after mergeBy, through resumeCi [R1] [R2] [R3] [R4] [R5]
  not ok 7 - acceptance 3 mergeBy reached exactly at the first merge, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 8 - acceptance 3 mergeBy reached exactly at the first merge, through resumeCi [R1] [R2] [R3] [R4] [R5]
  not ok 9 - acceptance 3 mergeBy not-a-date, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 10 - acceptance 3 mergeBy not-a-date, through resumeCi [R1] [R2] [R3] [R4] [R5]
M10 retry check removed: exit 1; # tests 26, # pass 22, # fail 4
  not ok 13 - acceptance 4 reached during the BLOCKED wait, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 14 - acceptance 4 reached during the BLOCKED wait, through resumeCi [R1] [R2] [R3] [R4] [R5]
  not ok 15 - acceptance 4 reached exactly at the retry, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 16 - acceptance 4 reached exactly at the retry, through resumeCi [R1] [R2] [R3] [R4] [R5]
M11 mergeBy not encoded on the verbatim line: exit 1; # tests 26, # pass 24, # fail 2
  not ok 11 - acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 12 - acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads, through resumeCi [R1] [R2] [R3] [R4] [R5]
M12 mergeBy not flattened on the verbatim line: exit 1; # tests 26, # pass 24, # fail 2
  not ok 11 - acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads, through ship [R1] [R2] [R3] [R4] [R5]
  not ok 12 - acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads, through resumeCi [R1] [R2] [R3] [R4] [R5]
M13 unset mergeBy counts as reached: exit 1; # tests 106, # pass 81, # fail 25
  not ok 1 - happy path: commit, push, PR, verdict pass, CI green, squash merge -> merged with token
  not ok 4 - a pass verdict whose run_status is not success is no verdict: nothing is pushed or merged
  not ok 7 - CI red and CI timeout classify; merge failure classifies
  not ok 8 - T0-SHIP-THROW-SLOT-2 acceptance 1: a check-run read that fails once is a pending read, and the ship merges after it
  not ok 9 - T0-SHIP-THROW-SLOT-2 acceptance 6: a check-run read that throws a value that is no Error is a pending read
  not ok 1 - a required check absent from the run list is pending, never satisfied
  not ok 2 - required checks present and green merge; a red check outside the list still reds the gate
  not ok 3 - a required check that reports skipped or neutral never satisfies the gate: ci-red with the conclusion on the gate line
  not ok 4 - a pending check named like a sentinel never enters the sentinel stream; a later red scan is ci-red with the names encoded
  not ok 6 - R8: the card runner builds the GitHub ship path from the project config; an absent required check keeps the merge pending and the verdict rule follows the config
  not ok 7 - R7: a pending check named flaky-tests is no transient evidence once build-test fails: STOP/ci with no rerun
  not ok 1 - acceptance 1 and 3: remote mode fetches the base, resolves it and tests the merge before any push; a clean test keeps the head, and the token tip is the verdict head
  not ok 7 - R3 decision 1: the base name is normalised exactly once: a branch literally named origin/main is fetched, resolved, tested and targeted as that branch in both modes
  not ok 11 - T0-SHIP-BASE-SYNC-2 acceptance 7: the merged-PR reconciliation runs before the sync: a merged PR returns merged with no fetch, merge-tree, merge, push or PR creation, even when the base would conflict
  not ok 1 - every subprocess call of the ship carries a timeout [R1]
  not ok 2 - a push, PR create or merge that timed out or ended without an exit code is an effect of unknown outcome [R2] [R4]
  not ok 3 - a staged-diff read that timed out or failed never commits [R3]
  not ok 1 - T1-CI-SHARD acceptance 5 - the gate reads the check runs of the candidate head only, so a cancelled run of an older head stops nothing, and a red or cancelled shard on the head is ci-red
  not ok 1 - acceptance 1: a fetch, listing or view failing once or twice and a push failing once are made again after 5000 ms, and the ship merges [R1]
  not ok 3 - acceptance 3: the last failure the retries allow ends the ship as on main with its stderr, and a time-out after a failure is not repeated [R3]
  not ok 4 - acceptance 4: exit 0 or 127, a time-out, no exit code and every other call are made once, with no wait, and the ship ends there as on main [R2]
  not ok 1 - acceptance 1: an OPEN PR at the candidate waits one poll for pending checks and merges, with no commit, sync, push or PR text call [R1] [R2] [R7] [R9]
  not ok 2 - acceptance 2: the CI gate, the merge and the view after it end as ship ends them [R9]
  not ok 5 - acceptance 5: a view repeated once resumes after one 5000 wait, and the base is normalised as ship normalises it [R4] [R5] [R9]
  not ok 7 - acceptance 7: a refused merge for which ship syncs the base again ends with [SHIP-MERGE-FAIL] naming PR 42 and the state, without the sync [R8]
```

DoD (the card's `dod_command`), attempt 1: exit 0 in 107 s. `npm run typecheck`: tsc printed no diagnostic, and `check:tree` gave `# tests 209`, `# pass 209`, `# fail 0`. The DoD test files gave `# tests 329`, `# pass 329`, `# fail 0`, `# cancelled 0`, `# skipped 0`.

### RED receipt

RED commit 03405353 (the test block only, `src/` as on 5873c75e). Command: `node --test --test-name-pattern "T0-SHIP-CI-MERGE-BY" tests/infra/github-ship.test.ts`, TEMP and TMP in a lane scratch directory outside the user profile. Exit 1: 14 subtests fail (rows 2, 3 and 4 through both entries, each on its assertion) and 8 pass (rows 5 and 6). Complete output:

```text
TAP version 13
# (node:22532) ExperimentalWarning: The MockTimers API is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: GitHubShipPath starts no gh pr merge once the request mergeBy is reached (T0-SHIP-CI-MERGE-BY)
    # Subtest: acceptance 2 pending reads, through ship [R1] [R2] [R3] [R4] [R5]
    not ok 1 - acceptance 2 pending reads, through ship [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 11.8501
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2118:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
            'ci-timeout',
        +   '[CI-GATE-TIMEOUT] 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]',
        -   '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached: 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]',
            42,
            [
              'gh api user -q .login',
              'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100',
              'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.',
        ...
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached: 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          5: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          6: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      actual:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          5: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          6: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          7: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          8: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          9: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          10: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          11: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          12: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          13: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          14: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          15: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          16: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          17: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          18: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          19: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          20: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          21: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          22: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          23: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          24: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          25: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          26: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          27: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          28: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          29: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          30: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          31: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          32: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          33: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          34: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          35: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          36: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          37: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          38: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          39: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          40: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          41: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          42: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          43: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          44: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          45: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          46: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          47: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          48: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          49: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          50: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          51: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          52: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          53: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          54: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          55: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          56: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          57: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          58: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          59: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          60: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          61: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          62: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          63: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          64: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          65: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          66: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          67: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          68: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          69: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          70: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          71: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          72: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          73: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          74: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          75: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          76: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          77: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          78: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          79: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          80: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          81: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          82: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          83: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          84: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          85: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          86: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          87: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          88: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          89: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          90: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          91: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          92: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          93: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          94: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2119:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    # Subtest: acceptance 2 pending reads, through resumeCi [R1] [R2] [R3] [R4] [R5]
    not ok 2 - acceptance 2 pending reads, through resumeCi [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 7.8053
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2118:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
            'ci-timeout',
        +   '[CI-GATE-TIMEOUT] 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]',
        -   '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached: 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]',
            42,
            [
              'gh api user -q .login',
              'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url',
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        ...
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached: 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          5: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      actual:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          5: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          6: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          7: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          8: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          9: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          10: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          11: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          12: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          13: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          14: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          15: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          16: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          17: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          18: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          19: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          20: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          21: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          22: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          23: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          24: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          25: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          26: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          27: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          28: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          29: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          30: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          31: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          32: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          33: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          34: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          35: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          36: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          37: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          38: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          39: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          40: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          41: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          42: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          43: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          44: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          45: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          46: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          47: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          48: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          49: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          50: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          51: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          52: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          53: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          54: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          55: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          56: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          57: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          58: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          59: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          60: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          61: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          62: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          63: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          64: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          65: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          66: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          67: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          68: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          69: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          70: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          71: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          72: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          73: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          74: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          75: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          76: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          77: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          78: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          79: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          80: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          81: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          82: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          83: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          84: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          85: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          86: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          87: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          88: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          89: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          90: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          91: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          92: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          93: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2119:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: acceptance 2 reads that throw, through ship [R1] [R2] [R3] [R4] [R5]
    not ok 3 - acceptance 2 reads that throw, through ship [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 7.0804
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2118:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
            'ci-timeout',
        +   '[CI-GATE-TIMEOUT] check runs unreadable: gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1 failed (exit 1): fail',
        -   '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached: check runs unreadable: gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1 failed (exit 1): fail',
            42,
            [
              'gh api user -q .login',
              'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100',
              'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.',
        ...
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached: check runs unreadable: gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1 failed (exit 1): fail'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          5: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          6: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      actual:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] check runs unreadable: gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1 failed (exit 1): fail'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          5: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          6: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          7: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          8: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          9: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          10: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          11: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          12: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          13: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          14: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          15: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          16: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          17: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          18: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          19: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          20: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          21: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          22: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          23: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          24: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          25: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          26: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          27: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          28: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          29: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          30: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          31: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          32: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          33: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          34: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          35: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          36: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          37: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          38: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          39: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          40: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          41: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          42: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          43: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          44: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          45: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          46: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          47: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          48: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          49: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          50: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          51: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          52: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          53: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          54: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          55: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          56: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          57: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          58: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          59: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          60: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          61: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          62: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          63: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          64: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          65: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          66: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          67: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          68: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          69: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          70: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          71: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          72: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          73: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          74: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          75: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          76: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          77: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          78: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          79: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          80: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          81: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          82: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          83: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          84: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          85: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          86: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          87: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          88: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          89: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          90: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          91: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          92: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          93: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          94: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2119:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 2 reads that throw, through resumeCi [R1] [R2] [R3] [R4] [R5]
    not ok 4 - acceptance 2 reads that throw, through resumeCi [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 29.7732
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2118:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
            'ci-timeout',
        +   '[CI-GATE-TIMEOUT] check runs unreadable: gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1 failed (exit 1): fail',
        -   '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached: check runs unreadable: gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1 failed (exit 1): fail',
            42,
            [
              'gh api user -q .login',
              'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url',
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        ...
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached: check runs unreadable: gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1 failed (exit 1): fail'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          5: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      actual:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] check runs unreadable: gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1 failed (exit 1): fail'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          5: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          6: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          7: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          8: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          9: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          10: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          11: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          12: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          13: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          14: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          15: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          16: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          17: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          18: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          19: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          20: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          21: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          22: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          23: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          24: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          25: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          26: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          27: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          28: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          29: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          30: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          31: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          32: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          33: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          34: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          35: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          36: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          37: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          38: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          39: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          40: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          41: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          42: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          43: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          44: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          45: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          46: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          47: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          48: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          49: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          50: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          51: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          52: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          53: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          54: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          55: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          56: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          57: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          58: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          59: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          60: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          61: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          62: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          63: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          64: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          65: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          66: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          67: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          68: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          69: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          70: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          71: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          72: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          73: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          74: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          75: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          76: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          77: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          78: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          79: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          80: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          81: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          82: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          83: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          84: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          85: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          86: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          87: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          88: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          89: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          90: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          91: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          92: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          93: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2119:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 3 a green read that ends after mergeBy, through ship [R1] [R2] [R3] [R4] [R5]
    not ok 5 - acceptance 3 a green read that ends after mergeBy, through ship [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 4.1425
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2118:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'merged',
        +   undefined,
        -   'ci-timeout',
        -   '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached before gh pr merge 42',
            42,
            [
              'gh api user -q .login',
              'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100',
              'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.',
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        +     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached before gh pr merge 42'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      actual:
        0: 'merged'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          5: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2119:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 3 a green read that ends after mergeBy, through resumeCi [R1] [R2] [R3] [R4] [R5]
    not ok 6 - acceptance 3 a green read that ends after mergeBy, through resumeCi [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 3.2027
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2118:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'merged',
        +   undefined,
        -   'ci-timeout',
        -   '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached before gh pr merge 42',
            42,
            [
              'gh api user -q .login',
              'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url',
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        +     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached before gh pr merge 42'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      actual:
        0: 'merged'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          3: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          4: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2119:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 3 mergeBy reached exactly at the first merge, through ship [R1] [R2] [R3] [R4] [R5]
    not ok 7 - acceptance 3 mergeBy reached exactly at the first merge, through ship [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 2.8604
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2118:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'merged',
        +   undefined,
        -   'ci-timeout',
        -   '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:30.000Z reached before gh pr merge 42',
            42,
            [
              'gh api user -q .login',
              'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100',
              'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.',
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        +     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:30.000Z reached before gh pr merge 42'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      actual:
        0: 'merged'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          5: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          6: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2119:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 3 mergeBy reached exactly at the first merge, through resumeCi [R1] [R2] [R3] [R4] [R5]
    not ok 8 - acceptance 3 mergeBy reached exactly at the first merge, through resumeCi [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 2.5355
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2118:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'merged',
        +   undefined,
        -   'ci-timeout',
        -   '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:30.000Z reached before gh pr merge 42',
            42,
            [
              'gh api user -q .login',
              'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url',
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        +     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:30.000Z reached before gh pr merge 42'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      actual:
        0: 'merged'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          5: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2119:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 3 mergeBy not-a-date, through ship [R1] [R2] [R3] [R4] [R5]
    not ok 9 - acceptance 3 mergeBy not-a-date, through ship [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 4.5946
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2118:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'merged',
        +   undefined,
        -   'ci-timeout',
        -   '[CI-GATE-TIMEOUT] mergeBy not-a-date reached before gh pr merge 42',
            42,
            [
              'gh api user -q .login',
              'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100',
              'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.',
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        +     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy not-a-date reached before gh pr merge 42'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      actual:
        0: 'merged'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          5: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2119:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 3 mergeBy not-a-date, through resumeCi [R1] [R2] [R3] [R4] [R5]
    not ok 10 - acceptance 3 mergeBy not-a-date, through resumeCi [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 104.0769
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2118:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'merged',
        +   undefined,
        -   'ci-timeout',
        -   '[CI-GATE-TIMEOUT] mergeBy not-a-date reached before gh pr merge 42',
            42,
            [
              'gh api user -q .login',
              'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url',
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        +     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy not-a-date reached before gh pr merge 42'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      actual:
        0: 'merged'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          3: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          4: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2119:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4 reached during the BLOCKED wait, through ship [R1] [R2] [R3] [R4] [R5]
    not ok 11 - acceptance 4 reached during the BLOCKED wait, through ship [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 3.1748
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2118:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
        +   'merged',
        +   undefined,
        -   'ci-timeout',
        -   '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:10.000Z reached before gh pr merge 42 is retried; PR #42 mergeable MERGEABLE (mergeStateStatus CLEAN) after 2 reads: refused',
            42,
            [
              'gh api user -q .login',
              'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100',
              'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.',
        ...
              'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus',
        +     'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        +     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:10.000Z reached before gh pr merge 42 is retried; PR #42 mergeable MERGEABLE (mergeStateStatus CLEAN) after 2 reads: refused'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          5: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
          6: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
      actual:
        0: 'merged'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          5: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
          6: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
          7: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          8: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2119:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4 reached during the BLOCKED wait, through resumeCi [R1] [R2] [R3] [R4] [R5]
    not ok 12 - acceptance 4 reached during the BLOCKED wait, through resumeCi [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 3.4623
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2118:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
        +   'merged',
        +   undefined,
        -   'ci-timeout',
        -   '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:10.000Z reached before gh pr merge 42 is retried; PR #42 mergeable MERGEABLE (mergeStateStatus CLEAN) after 2 reads: refused',
            42,
            [
              'gh api user -q .login',
              'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url',
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        ...
              'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus',
        +     'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        +     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:10.000Z reached before gh pr merge 42 is retried; PR #42 mergeable MERGEABLE (mergeStateStatus CLEAN) after 2 reads: refused'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          3: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          4: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
          5: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
      actual:
        0: 'merged'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          3: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          4: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
          5: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
          6: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          7: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2119:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4 reached exactly at the retry, through ship [R1] [R2] [R3] [R4] [R5]
    not ok 13 - acceptance 4 reached exactly at the retry, through ship [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 2.5824
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2118:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
        +   'merged',
        +   undefined,
        -   'ci-timeout',
        -   '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:15.000Z reached before gh pr merge 42 is retried; PR #42 mergeable MERGEABLE (mergeStateStatus CLEAN) after 2 reads: refused',
            42,
            [
              'gh api user -q .login',
              'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100',
              'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.',
        ...
              'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus',
        +     'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        +     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:15.000Z reached before gh pr merge 42 is retried; PR #42 mergeable MERGEABLE (mergeStateStatus CLEAN) after 2 reads: refused'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          5: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
          6: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
      actual:
        0: 'merged'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          5: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
          6: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
          7: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          8: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2119:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4 reached exactly at the retry, through resumeCi [R1] [R2] [R3] [R4] [R5]
    not ok 14 - acceptance 4 reached exactly at the retry, through resumeCi [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 2.4652
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2118:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        ... Skipped lines
        
          [
        +   'merged',
        +   undefined,
        -   'ci-timeout',
        -   '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:15.000Z reached before gh pr merge 42 is retried; PR #42 mergeable MERGEABLE (mergeStateStatus CLEAN) after 2 reads: refused',
            42,
            [
              'gh api user -q .login',
              'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url',
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        ...
              'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus',
        +     'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        +     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:15.000Z reached before gh pr merge 42 is retried; PR #42 mergeable MERGEABLE (mergeStateStatus CLEAN) after 2 reads: refused'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          3: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          4: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
          5: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
      actual:
        0: 'merged'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          3: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          4: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
          5: 'gh pr view 42 --repo o/r --json mergeable,mergeStateStatus'
          6: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          7: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2119:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 5 a red read after mergeBy, through ship [R1] [R2] [R3] [R4] [R5]
    ok 15 - acceptance 5 a red read after mergeBy, through ship [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 2.2424
      type: 'test'
      ...
    # Subtest: acceptance 5 a red read after mergeBy, through resumeCi [R1] [R2] [R3] [R4] [R5]
    ok 16 - acceptance 5 a red read after mergeBy, through resumeCi [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 2.0433
      type: 'test'
      ...
    # Subtest: acceptance 6 mergeBy in 2999 with green checks, through ship [R1] [R2] [R3] [R4] [R5]
    ok 17 - acceptance 6 mergeBy in 2999 with green checks, through ship [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 2.7406
      type: 'test'
      ...
    # Subtest: acceptance 6 mergeBy in 2999 with green checks, through resumeCi [R1] [R2] [R3] [R4] [R5]
    ok 18 - acceptance 6 mergeBy in 2999 with green checks, through resumeCi [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 28.7731
      type: 'test'
      ...
    # Subtest: acceptance 6 a pending read ending at 100 s, ciTimeoutMs 60 s, mergeBy at 90 s, through ship [R1] [R2] [R3] [R4] [R5]
    ok 19 - acceptance 6 a pending read ending at 100 s, ciTimeoutMs 60 s, mergeBy at 90 s, through ship [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 2.7786
      type: 'test'
      ...
    # Subtest: acceptance 6 a pending read ending at 100 s, ciTimeoutMs 60 s, mergeBy at 90 s, through resumeCi [R1] [R2] [R3] [R4] [R5]
    ok 20 - acceptance 6 a pending read ending at 100 s, ciTimeoutMs 60 s, mergeBy at 90 s, through resumeCi [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 2.3283
      type: 'test'
      ...
    # Subtest: acceptance 6 a thrown read ending at 100 s, ciTimeoutMs 60 s, mergeBy at 90 s, through ship [R1] [R2] [R3] [R4] [R5]
    ok 21 - acceptance 6 a thrown read ending at 100 s, ciTimeoutMs 60 s, mergeBy at 90 s, through ship [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 2.3955
      type: 'test'
      ...
    # Subtest: acceptance 6 a thrown read ending at 100 s, ciTimeoutMs 60 s, mergeBy at 90 s, through resumeCi [R1] [R2] [R3] [R4] [R5]
    ok 22 - acceptance 6 a thrown read ending at 100 s, ciTimeoutMs 60 s, mergeBy at 90 s, through resumeCi [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 2.0204
      type: 'test'
      ...
    1..22
not ok 1 - GitHubShipPath starts no gh pr merge once the request mergeBy is reached (T0-SHIP-CI-MERGE-BY)
  ---
  duration_ms: 365.7197
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2053:1'
  failureType: 'subtestsFailed'
  error: '14 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..1
# tests 22
# suites 1
# pass 8
# fail 14
# cancelled 0
# skipped 0
# todo 0
# duration_ms 988.3725
```

Second RED receipt, for the two guard-sweep rows: the same file with `src/` stashed back to 5873c75e, command `node --test --test-name-pattern "guard sweep" tests/infra/github-ship.test.ts`. Exit 1: the unreadable-mergeBy row fails through both entries; the at-the-deadline row passes on main. Complete output:

```text
TAP version 13
# (node:31848) ExperimentalWarning: The MockTimers API is an experimental feature and might change at any time
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: GitHubShipPath starts no gh pr merge once the request mergeBy is reached (T0-SHIP-CI-MERGE-BY)
    # Subtest: acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads, through ship [R1] [R2] [R3] [R4] [R5]
    not ok 1 - acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads, through ship [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 98.724
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2120:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
            'ci-timeout',
        +   '[CI-GATE-TIMEOUT] 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]',
        -   '[CI-GATE-TIMEOUT] mergeBy x | %5BSAGA-DONE%5D reached: 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]',
            42,
            [
              'gh api user -q .login',
              'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100',
              'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.',
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy x | %5BSAGA-DONE%5D reached: 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      actual:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          2: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          5: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          6: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          7: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          8: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          9: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          10: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          11: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          12: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          13: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          14: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          15: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          16: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          17: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          18: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          19: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          20: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          21: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          22: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          23: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          24: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          25: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          26: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          27: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          28: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          29: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          30: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          31: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          32: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          33: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          34: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          35: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          36: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          37: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          38: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          39: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          40: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          41: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          42: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          43: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          44: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          45: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          46: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          47: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          48: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          49: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          50: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          51: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          52: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          53: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          54: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          55: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          56: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          57: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          58: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          59: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          60: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          61: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          62: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          63: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          64: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          65: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          66: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          67: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          68: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          69: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          70: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          71: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          72: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          73: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          74: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          75: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          76: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          77: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          78: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          79: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          80: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          81: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          82: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          83: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          84: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          85: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          86: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          87: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          88: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          89: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          90: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          91: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          92: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          93: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          94: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2121:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
        Array.map (<anonymous>)
      ...
    # Subtest: acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads, through resumeCi [R1] [R2] [R3] [R4] [R5]
    not ok 2 - acceptance 3 (guard sweep) an unreadable mergeBy with a line break and a sentinel, pending reads, through resumeCi [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 15.7955
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2120:7'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
            'ci-timeout',
        +   '[CI-GATE-TIMEOUT] 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]',
        -   '[CI-GATE-TIMEOUT] mergeBy x | %5BSAGA-DONE%5D reached: 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]',
            42,
            [
              'gh api user -q .login',
              'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url',
              'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
            ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] mergeBy x | %5BSAGA-DONE%5D reached: 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      actual:
        0: 'ci-timeout'
        1: '[CI-GATE-TIMEOUT] 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]'
        2: 42
        3:
          0: 'gh api user -q .login'
          1: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          2: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          3: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          4: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          5: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          6: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          7: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          8: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          9: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          10: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          11: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          12: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          13: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          14: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          15: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          16: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          17: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          18: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          19: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          20: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          21: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          22: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          23: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          24: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          25: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          26: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          27: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          28: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          29: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          30: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          31: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          32: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          33: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          34: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          35: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          36: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          37: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          38: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          39: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          40: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          41: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          42: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          43: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          44: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          45: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          46: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          47: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          48: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          49: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          50: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          51: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          52: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          53: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          54: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          55: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          56: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          57: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          58: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          59: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          60: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          61: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          62: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          63: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          64: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          65: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          66: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          67: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          68: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          69: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          70: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          71: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          72: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          73: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          74: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          75: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          76: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          77: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          78: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          79: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          80: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          81: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          82: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          83: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          84: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          85: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          86: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          87: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          88: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          89: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          90: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          91: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          92: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          93: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-MERGE-BY/tests/infra/github-ship.test.ts:2121:16)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 10)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: acceptance 6 (guard sweep) mergeBy at the deadline, ciTimeoutMs 60 s, pending reads ending at 60 s and 80 s, through ship [R1] [R2] [R3] [R4] [R5]
    ok 3 - acceptance 6 (guard sweep) mergeBy at the deadline, ciTimeoutMs 60 s, pending reads ending at 60 s and 80 s, through ship [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 6.581
      type: 'test'
      ...
    # Subtest: acceptance 6 (guard sweep) mergeBy at the deadline, ciTimeoutMs 60 s, pending reads ending at 60 s and 80 s, through resumeCi [R1] [R2] [R3] [R4] [R5]
    ok 4 - acceptance 6 (guard sweep) mergeBy at the deadline, ciTimeoutMs 60 s, pending reads ending at 60 s and 80 s, through resumeCi [R1] [R2] [R3] [R4] [R5]
      ---
      duration_ms: 33.2766
      type: 'test'
      ...
    1..4
not ok 1 - GitHubShipPath starts no gh pr merge once the request mergeBy is reached (T0-SHIP-CI-MERGE-BY)
  ---
  duration_ms: 166.3861
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-MERGE-BY\\tests\\infra\\github-ship.test.ts:2053:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..1
# tests 4
# suites 1
# pass 2
# fail 2
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2982.1468
```

## PR summary

### What
A ship request can carry `mergeBy`, an ISO time. From that time the GitHub ship path starts no `gh pr merge`, and a pending CI gate ends with `[CI-GATE-TIMEOUT]`.

### Why / Intent
Issue 614: a resumed CI wait could merge after the card deadline. Owner decision A of 2026-12-06 asks the resume to check the card deadline before the merge. This card adds the field only; card T0-SHIP-CI-WAIT-RESUME sets it.

### How / Behaviour
`GitHubShipPath.run` reads `mergeBy` once with `Date.parse`. A value it cannot read counts as reached. Before the first `gh pr merge` and before its one retry, a reached `mergeBy` ends the ship with `[CI-GATE-TIMEOUT]`. When `mergeBy` comes before the `ciTimeoutMs` deadline, a pending or unreadable check read that ends at or after it ends the gate. A red read stays `[CI-GATE-RED]`.

### System impact
The `ShipRequest` interface gets one optional field. No caller sets it yet, so every ship behaves as before.
CLI/API/state compatibility: No command, option, exit code, configuration key or stored record changes. A request without `mergeBy` takes the code path of main.
Performance and resource lifetime: No new process, file or wait. A refusal makes fewer `gh` calls than main.
Concurrency and locking: Not applicable: the change takes no lock and writes no state.

### Security
Permissions and trust boundaries: Not applicable: the path reaches the same `gh` and `git` calls as before.
Untrusted input: `mergeBy` comes from the caller. The failure line flattens and encodes it, so it cannot form a sentinel; a test proves this.
Secrets and personal data: Not applicable: the failure line holds only `mergeBy`, the PR number and the check names.
Dependency changes: Not applicable: no package changes.

### Tests and review
A new describe block in `tests/infra/github-ship.test.ts` runs 13 rows, each through `ship` in remote mode and through `resumeCi`, on a mocked clock.
Failure cases: Pending and thrown reads past `mergeBy`, a green read that ends past it, the exact moment at the first merge and at the retry, an unreadable value, a red read, and four rows equal to main.
Evidence and verification limits: The card DoD passed on Windows 11 with Node 22. CI runs the full suite and the build; they were not run locally.

### Risk
Low. No caller sets `mergeBy` yet, and an unset field keeps main's code path.
Failure and detection: A wrong refusal shows as `ci-timeout` with a `[CI-GATE-TIMEOUT] mergeBy ... reached` line in the ship output.
Rollback and state recovery: Revert the commit. The change leaves no stored state.

### Ownership
Card T0-SHIP-CI-MERGE-BY, goal g-20261206113043-5c432c, issue 614.

### Docs
`docs/OPERATIONS.md`, section Ship gates, gets a paragraph on `mergeBy`. `changelog.d/T0-SHIP-CI-MERGE-BY.md` holds the changelog line.
