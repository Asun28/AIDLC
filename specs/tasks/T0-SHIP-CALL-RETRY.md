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
