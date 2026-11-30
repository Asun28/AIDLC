---
id: T0-SHIP-CALL-RETRY
title: "The github ship repeats a failed fetch, PR listing or push"
status: merged
branch: T0-SHIP-CALL-RETRY
worktree: D:\wt\AIDLC\T0-SHIP-CALL-RETRY
allow_paths:
  - src/delivery/github-ship.ts
  - tests/infra/github-ship.test.ts
  - tests/scenarios/t0-flow.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-CALL-RETRY.md
  - specs/tasks/T0-SHIP-CALL-RETRY.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/infra/pr-summary.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/t0-flow.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `GitHubShipPath.ship` (`src/delivery/github-ship.ts`), remote mode, shall repeat with the same arguments, after `sleep(5000)` of its `sleep` option, a call that completed with an exit code other than 0 and 127, `timedOut` false: the first base sync's fetch, each `gh pr list` subprocess of the reconciliation and the `gh pr view` after the merge up to three calls in all, the push up to two.
  - R2. A call that exits 0 or 127, timed out or has no exit code shall not be repeated, and every other call shall be made as on main, the account lookup, `gh pr create`, the commit and the merge retry of `github-ship.ts:477-507` with its state reads and base sync included.
  - R3. A failure of the last call R1 allows shall end the ship as on main with that call's output, the `GhProbeError` the view after the merge throws included.
  - R4. `docs/OPERATIONS.md` shall state R1 to R3 after the Base sync sentence that starts `A failed fetch` (line 812), kept, and in place of the one that starts `A numeric non-zero exit` (line 820); `docs/ARCHITECTURE.md` in its `GitHubShipPath` item (line 240).
  - R5. `changelog.d/T0-SHIP-CALL-RETRY.md` shall state R1 and R3 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/infra/github-ship.test.ts`, a new describe block recording calls and waits. The fetch (exit 1, and exit 128), the listing and the view after the merge fail once and twice, the push once, then answer: `merged`, the call sequence of a ship without failures with that call repeated in place, one 5000 wait per failure, one `gh pr create`, one `gh pr merge`. RED on main. [R1] [dod arm 3]
  - 2. Same block. A full first page (100 entries), then a search listing that fails once: the first page is requested once, the search twice with the same arguments. RED on main. [R1] [dod arm 3]
  - 3. Same block. Three failures of the fetch, the listing or the view, two of the push: main's sentinel and class with the last stderr (the view throws `GhProbeError`), and the sequence ends there. A failure then a time-out: two calls, ending as main's time-out of that call, the push `[SHIP-EFFECT-UNKNOWN]`. RED on main. [R3] [dod arm 3]
  - 4. Same block, passing on main with main's call sequence and no wait: exit 127 of the fetch; exit 1 with `timedOut` true of the push, fetch, listing and view; exit null of the push and view; exit 0 without JSON of the listing and view; exit 1 of `gh pr create`, `git commit` and `gh api user`. `github-ship-merge-refused.test.ts` (one read, line 226; one fetch, line 236) and the other DoD files pass unchanged. [R2] [dod arm 3]
  - 5. `tests/scenarios/t0-flow.test.ts`: `shipOnGitHub` (line 4744) gets an option failing its ship's first fetch, listing, push and view once each; one `card next` gives `close`, one merge operation `succeeded` with one `OPERATION_RESULT`, one `gh pr create`, one merge. RED on main (STOP/tool). [R1] [dod arm 3]
  - 6. Guard sweep in the attempt evidence, each alone, then restored: no `timedOut` check, 127 repeated, three push calls, three fetches after a refused merge; each fails a row. [R1] [R2] [dod arm 3]
  - 7. The docs state R4 and the changelog R5 (reviewer-verified); the pins `t0-flow.test.ts:4901`, `github-ship.test.ts:1276` and `templates.test.ts:107` pass. [R4] [R5] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 140
tdd: true
diagnosis:
  root_cause: "`GitHubShipPath` makes these targeted calls once (the merge and the CI poll already repeat): one non-zero exit of the fetch (`github-ship.ts:617`), push (`:412`) or listing (`:377`) is a sentinel (`ship.ts:85`, `:92`, `:91`) stopped as final `tool` (`card-runner.ts:3742`, `:3770`; `stop.ts:18`). The view after the merge (`:508`) throws: UNKNOWN (`card-runner.ts:1992`)."
  same_class: "The runner's reads after a merge (`card-runner.ts:3541`, `:3564`) are a later card. `gh.ts:114` views only a retained PR, and `:377` passes none; the PR text view is no gate (`github-ship.ts:531`)."
sweep: "Main b06b3f32. `git grep -n -E \"this\\.gh\\.[a-zA-Z]+\\(|this\\.runner\\('(git|gh)'|git\\(\\['fetch'\" -- src/delivery/github-ship.ts`: 19 lines; R1: 377, 412, 508, and 617 of the sync at 400. `git grep -n -E 'fetchBase\\(|\\.prView\\(' -- src`: also `card-runner.ts:3541`, `:3564` (later card), adopt-merge `:3895`, `:3904`."
forbid: [network, credentials]
non_goals:
  - "the runner's reads after a merge (`card-runner.ts:3541`, `:3564`): a later card"
  - "a retry of `gh api user`: remaining issue-613 work, deferred because `github-ship-account.test.ts:36` pins one call; not part of the runner-reads card either"
  - "a new sentinel, class or stop; a change of `src/probes/gh.ts`, `src/delivery/ship.ts` or `src/loop/card-runner.ts`; the scaffold path"
hygiene: "Answers come from `scriptedRunner`, waits from the injected `sleep`: no real sleep, gh or network (`shipPathFor` passes no `sleep`). Issue 613's check `a second failure still stops` is replaced by R3 on purpose."
doc_sync: none
---

# T0-SHIP-CALL-RETRY

## Deliverable
Issue 613, design D5 agreed with Codex. One transient non-zero exit of the fetch, the PR listing or the push stops the card as final `tool` (twice in 408 ships). Here those calls and the PR view after the merge are repeated in the same ship operation (R1). The third failed read or fetch, or the second failed push, exhausts the retries; an exhausted post-merge view throws and leaves the operation UNKNOWN. The merge retry, unknown-effect handling and candidate identity stay as on main.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/infra/pr-summary.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/t0-flow.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
The GitHub ship path makes a failed fetch, PR listing, push or post-merge PR view again in the same ship. It waits 5 seconds before each new call.

### Why / Intent
One transient failure of these calls stopped the card as final `tool` (issue 613, twice in 408 ships). A second call usually succeeds.

### How / Behaviour
In remote mode, a call that exits other than 0 and 127, without a time-out, is made again with the same arguments. The fetch of the first base sync, each `gh pr list` and the `gh pr view` after the merge get up to three calls; `git push` gets up to two. The last failure ends the ship as before.

### System impact
Only `src/delivery/github-ship.ts` changes. The account lookup, the commit, `gh pr create`, the merge, its retry, the merge-state reads and the base sync after a refused merge stay as before.

### Security
No new input, credential or network endpoint. The repeated calls use the same arguments and bounds.

### Tests and review
A new describe block in `tests/infra/github-ship.test.ts` records the calls and the waits for each case. A scenario in `tests/scenarios/t0-flow.test.ts` closes a card through the runner after one failure of each call. A guard sweep loosens each new guard and sees a test fail.

### Risk
A push that failed after it took effect is pushed again; a second push of the same commit changes nothing. Each new call adds a wait of 5 seconds, at most 45 seconds in one ship.

### Ownership
The loop maintainers own the GitHub ship path.

### Docs
`docs/OPERATIONS.md` (Base sync and the time-out paragraph), `docs/ARCHITECTURE.md` (the `GitHubShipPath` item) and `changelog.d/T0-SHIP-CALL-RETRY.md`.

## Attempt evidence

RED: commit 666a92da (fixture fix of bec82c85), on the main source: acceptance 1 to 3 and 5 fail on the assertion (one call, no wait; acceptance 5 STOP with the operation `failed`); acceptance 4 passes.

| Item | Test or command | Result |
|---|---|---|
| 1 | `acceptance 1: a fetch, listing or view failing once or twice ...` | RED on main, pass |
| 2 | `acceptance 2: after a full first page, a search listing ...` | RED on main, pass |
| 3 | `acceptance 3: the last failure the retries allow ...` | RED on main, pass |
| 4 | `acceptance 4: exit 0 or 127, a time-out, no exit code ...`, each row the full call sequence of a clean ship up to the failed call, no wait, and the outcome with the failure line or the `GhProbeError` of main: exit 127 (fetch); exit 1 timed out (push, fetch, listing, view); exit null (push, view); exit 0 without JSON (listing, view); exit 1 (`gh pr create`, `git commit`, `gh api user`). Failure then time-out: acceptance 3. Other DoD files unchanged | pass on main and after |
| 5 | `T0-SHIP-CALL-RETRY acceptance 5` in `tests/scenarios/t0-flow.test.ts` | RED on main, pass |
| 6 | guard sweep below, each form alone, then restored | each form fails a row |
| 7 | `docs/OPERATIONS.md` Base sync and time-out sentences, `docs/ARCHITECTURE.md` line 240, `changelog.d/T0-SHIP-CALL-RETRY.md` | pins pass in the DoD |
| 8 | `npm run typecheck && npm run check:tree` | exit 0 in the DoD |
| R3 F1 | Acceptance 1 to 5 compare the whole recorded call sequence (acceptance 5: the ship's and the runner's calls) with the clean sequence, the repeated call in place, and assert where it stops and the outcome with its failure line or `GhProbeError`; no count, `Set` or `includes` on calls. Mutant: a fetch exit 127 that goes on to the push | the old acceptance 4 passes it, the new one fails it; acceptance 1 to 3 and 5 still RED on main |

| Loosened form | Row that failed |
|---|---|
| `r.timedOut` check dropped | acceptance 4; T0-SHIP-TIMEOUT `[SHIP-EFFECT-UNKNOWN]` test |
| `exitCode === 127` dropped | acceptance 4 |
| `exitCode === null` dropped | acceptance 4; T0-SHIP-TIMEOUT test |
| `exitCode === 0` dropped | acceptance 1 to 4; merge-refused tests |
| `retrying(3)` for the push | acceptance 3 |
| four reads, four first-sync fetches | acceptance 3 |
| wait 1000 ms | acceptance 1 to 3 |
| `retrying(3)` for the fetch after a refused merge | `github-ship-merge-refused.test.ts` second-sync test (one fetch) |
