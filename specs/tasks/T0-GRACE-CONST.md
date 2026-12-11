---
id: T0-GRACE-CONST
title: "The `Deadlines` schema default and the release runner read the reconciliation grace from `RECONCILE_GRACE_MS`"
status: merged
branch: T0-GRACE-CONST
worktree: D:\wt\AIDLC\T0-GRACE-CONST
allow_paths:
  - src/core/types.ts
  - src/loop/release-runner.ts
  - tests/surface/grace-once.test.ts
  - specs/tasks/T0-GRACE-CONST.md
dod_command: npm run typecheck && node --test tests/surface/grace-once.test.ts tests/core/deadlines.test.ts tests/core/types.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-lease.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `graceMs` line of the `Deadlines` schema (`src/core/types.ts:709`) shall take its default from `RECONCILE_GRACE_MS` (`src/core/types.ts:1347`) and hold no digit.
  - R2. `src/loop/release-runner.ts` shall compute the end of the reconciliation grace of a release attempt (`:487`) as `addMs(attempt.deadline, RECONCILE_GRACE_MS)` and hold no `5 * 60 * 1000`.
  - R3. `Deadlines.parse` of a record without `graceMs` shall give `graceMs` 300000.
  - R4. A release wait on an operation of unknown outcome shall end 300000 ms after the attempt deadline.
acceptance:
  - 1. `tests/surface/grace-once.test.ts`, new, reads the two source files as text. `src/loop/release-runner.ts` holds `addMs(attempt.deadline, RECONCILE_GRACE_MS)` and no `5 * 60 * 1000`. `src/core/types.ts` has exactly one line that starts with `graceMs:` after its indent, and that line holds `RECONCILE_GRACE_MS` and no digit. Each site's guard fails on main: the release-runner assertion on its `5 * 60 * 1000`, the schema assertion on the digits of its `graceMs` line; the one-`graceMs`-line count already passes on main. [R1] [R2] [dod arm 2]
  - 2. Same file. `Deadlines.parse` of a record with only `createdAt` and `goalDeadline` gives `graceMs` 300000, written as a literal, and `extensions` `[]`. Passes on main and after. [R3] [dod arm 2]
  - 3. `tests/scenarios/release-reissue.test.ts` (the wait end at line 101, the STOP past the grace at line 127), `tests/scenarios/release-lease.test.ts` (the STOP after the grace at line 203), `tests/core/deadlines.test.ts` and `tests/core/types.test.ts` pass with no line changed. [R4] [dod arm 2]
  - 4. Guard sweep in the attempt evidence. Each row is a pattern edit, run alone against the named test file, then restored. `5 * 60 * 1000` put back at either site fails item 1. `RECONCILE_GRACE_MS + 1` at the release site fails `release-reissue.test.ts`. `RECONCILE_GRACE_MS + 1` as the schema default fails item 2. [R1] [R2] [R3] [R4] [dod arm 2]
  - 5. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: []
budget: 80
tdd: true
sweep: "Main fa5654eb. `git grep -n -E 'RECONCILE_GRACE_MS|5 \\* 60 \\* 1000|graceMs' -- src tests docs README.md`. The two literals: `src/core/types.ts:709` and `src/loop/release-runner.ts:487` (comment at :484). The constant: types.ts:1347, read by deadlines.ts:14, :38, :65 and card-runner.ts:24, :2120, :2125, :2885. Other meanings of 5 minutes, out of scope: `src/delivery/ops.ts:88` (`maxStalenessMs`) and :232 (an ops command timeout). Tests: types.test.ts:51, deadlines.test.ts:11 and :43-45, card-machine.test.ts:34-36, r3-fallback and t0-flow read the constant; release-reissue.test.ts:101 and :131 use `5 * MINUTE_MS`; release-lease.test.ts:203-209; r2-fallback.test.ts:16 holds a test-local `GRACE_MS = 5 * 60 * 1000`. No test calls `Deadlines.parse`. `README.md:98` states 5 min and cites deadlines.ts and card-machine.ts; no doc names the literal. Issue 540 cited types.ts:1338 and :707 at fc3b8684; they are now :1347 and :709."
forbid: [network, credentials]
non_goals:
  - "the three owner decisions of issue 540: whether the card machine and the release runner honour a stored non-default `graceMs`; one comparator or two for the end of the grace (`release-runner.ts:488` `>`, `deadlines.ts:65-70` `>=`); whether `aidlc goal extend` moves a release attempt deadline"
  - "the 5-minute values of other meanings in `src/delivery/ops.ts` and the test-local `GRACE_MS` of `tests/scenarios/r2-fallback.test.ts`"
  - "a changelog fragment, a doc change or a `README.md` change: no behaviour changes"
hygiene: "`RECONCILE_GRACE_MS` is declared at `src/core/types.ts:1347`, after `Deadlines` at :701. A direct read at :709 is TS2448 at typecheck and a ReferenceError when the module loads. Either the schema reads the constant lazily or the time constants move above the schema; budget 80 allows either, with the new test, the PR summary and the guard-sweep evidence."
doc_sync: none
---

# T0-GRACE-CONST

## Deliverable
Issue 540 (index 532): one source of the reconciliation grace default. The `Deadlines` schema default and the release runner read `RECONCILE_GRACE_MS` in place of `5 * 60 * 1000`. No value or comparison changes.

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/grace-once.test.ts tests/core/deadlines.test.ts tests/core/types.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release-lease.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on main and passes after; items 2 and 3 pass on main and after.
