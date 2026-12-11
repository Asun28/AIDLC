---
id: T0-TIMEOUT-SHIP-READS
title: "The GitHub ship path reads a timed-out PR listing or account lookup as a failed read, and a `GitProbe` call through `must` that timed out throws, whatever the exit code"
status: merged
branch: T0-TIMEOUT-SHIP-READS
worktree: D:\wt\AIDLC\T0-TIMEOUT-SHIP-READS
allow_paths:
  - src/delivery/github-ship.ts
  - src/probes/gh.ts
  - src/probes/git.ts
  - src/state/claims.ts
  - tests/infra/github-ship.test.ts
  - tests/infra/github-ship-account.test.ts
  - tests/infra/git.test.ts
  - tests/infra/claims.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-TIMEOUT-SHIP-READS.md
  - specs/tasks/T0-TIMEOUT-SHIP-READS.md
dod_command: npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/pr-summary.test.ts tests/infra/gh.test.ts tests/infra/git.test.ts tests/infra/claims.test.ts tests/infra/git-drift.test.ts tests/infra/git-optional-locks.test.ts tests/infra/worktree.test.ts tests/infra/temp-checkout.test.ts tests/scenarios/prepare-worktree.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/t0-flow.test.ts tests/surface/mutants.test.ts tests/surface/stop-journal.test.ts tests/surface/hook-lazy.test.ts tests/surface/budget-doc.test.ts tests/surface/doc-claims.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/pr-template.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a PR listing call of `ship` times out, the GitHub ship path shall end with `[SHIP-PR-BASE-UNKNOWN]` naming the `GhProbeError` of that call, with no base sync, push or wait, whatever its exit code and output.
  - R2. When the account lookup `gh api user -q .login` times out with an exit code other than 4, `GhProbe.account` shall return no login and `unavailable` `gh api user timed out after 60000 ms`, whatever its output.
  - R3. When a git call that a `GitProbe` method makes through `must` times out, the method shall throw `GitProbeError` with that receipt, whatever its exit code and output.
  - R4. The message of `GitProbeError` shall hold `failed (timed out)` for a receipt that timed out, and `failed (exit <code>)` for any other receipt, as on main.
  - R5. When the git status of the planning claims throws a `GitProbeError` whose receipt timed out, the claims line shall be `UNREADABLE: git status failed (UNREADABLE)`, whatever the exit code.
  - R6. When none of these calls times out, the ship path, `GhProbe`, `GitProbe` and the planning claims shall handle it as on main.
  - R7. `docs/OPERATIONS.md`, the T0-SHIP-TIMEOUT paragraph, shall state that a timed-out read, whatever its exit code, gives (a) `[SHIP-PR-BASE-UNKNOWN]` for the listing, (b) `[SHIP-GH-UNAVAILABLE]` for the account lookup except exit 4, and (c) a thrown `GitProbeError` for the HEAD read.
  - R8. `changelog.d/T0-TIMEOUT-SHIP-READS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/github-ship.test.ts`, new describe block `T0-TIMEOUT-SHIP-READS`, recording calls and waits, one subtest per row. The listing times out with exit 0 and stderr `killed`, printing `[]`, or one MERGED entry of the branch. A third row: a full first page of 100 OPEN entries, then the search listing times out with exit 0. Each: `pr-failed`, the whole `[SHIP-PR-BASE-UNKNOWN]` line with `failed (exit 0): killed`, no fetch, push or wait. RED on main. [R1] [dod arm 2]
  - 2. Same block. The worktree `git rev-parse --verify HEAD` times out with exit 0 and prints the head sha: `ship` throws `GitProbeError` whose message starts `git rev-parse --verify HEAD failed (timed out)`, and the calls end there. RED on main. [R3] [R4] [dod arm 2]
  - 3. `tests/infra/github-ship-account.test.ts`, new describe block. The lookup times out with exit 0 and prints `alice`: first line `[SHIP-GH-UNAVAILABLE] gh api user timed out after 60000 ms`, `pr-failed`, one lookup; `GhProbe.login` returns undefined. RED on main. [R2] [dod arm 2]
  - 4. `tests/infra/git.test.ts`, new describe block, one subtest per method. `worktrees`, `head`, `ignored`, `status`, `commonDir` and `numstat`: their call times out with exit 0 and prints an answer the method parses. `pinCandidate`: its hook lookup answers, then `update-ref` times out with exit 0. Each throws `GitProbeError` with that receipt and `failed (timed out)`. RED on main. [R3] [R4] [dod arm 2]
  - 5. `tests/infra/claims.test.ts`, new subtest: a `GitProbeError` with exit code 0 and `timedOut` true gives `UNREADABLE: git status failed (UNREADABLE)`. RED on main. [R5] [dod arm 2]
  - 6. Every test of the DoD files passes with no line changed, among them `github-ship.test.ts:1916-1918`, `github-ship-account.test.ts:77-83` and `:152`, `git.test.ts:60-62` and `claims.test.ts:307-328`. [R4] [R6] [dod arm 2]
  - 7. Doc text (reviewer-verified against the diff). `docs/OPERATIONS.md` makes statements (a) to (c) of R7. [R7]
  - 8. The fragment of R8 states the deliverable (reviewer-verified against the diff); `tests/surface/changelog-fragments.test.ts` passes. [R8] [dod arm 2]
depends_on: []
budget: 110
tdd: true
diagnosis:
  root_cause: "A timed-out receipt with exit 0 is parsed as an answer. The listing runs through `retrying(3)` with no timeout check (src/delivery/github-ship.ts:373, :438). `GhProbe.account` keeps its login (src/probes/gh.ts:252). `GitProbe.must` reads the exit code alone (src/probes/git.ts:103-107)."
  same_class: "T0-SHIP-READ-TIMEOUTS refuses three ship reads with `refuseTimedOut` (:297); the listing takes `views` (:375), which wraps it. Base-sync reads: card T0-TIMEOUT-BASE-SYNC. Left as on main: `GitProbe` readers outside `must` and `GhProbe.json` callers outside the ship path (non_goals)."
sweep: "git grep at main 429b550a. github-ship.ts: `refuseTimedOut` :297, `reads` :373 (used only at :438; catch :439, return :442), `views` :375, account :381, HEAD :396 and :468. gh.ts: `account` :250-257, called only at github-ship.ts:381; `login` :239 has no src caller; second listing :104. git.ts: `must` :103; its callers `pinCandidate` :112, `worktrees` :116, `head` :155, `ignored` :171, `status` :176, `commonDir` :268, `numstat` :302; `candidate` :188 calls `head` and `status`; `GitProbeError` :317. Readers outside `must`, unchanged: `userIdentity`, `commitOf`, `divergence`, `resolveBase`, `contains`, `changedBetween`, `changedPaths`, `commitFiles`, `answer`, `fetchBase`. Exit-code readers of `GitProbeError`: claims.ts:346 (changed), probes/base-sync.ts:65 (reads outside `must`). Docs: OPERATIONS.md:859."
non_goals:
  - "the base-sync and CHANGELOG-merge reads: card T0-TIMEOUT-BASE-SYNC"
  - "the `GitProbe` readers outside `must` named in sweep, and `GhProbe.json` callers outside the ship path: each still trusts a timed-out exit 0; a follow-up issue"
  - "a repeat of a timed-out call: none, as on main (card T0-SHIP-CALL-RETRY)"
hygiene: "Issue 826, card 1 of 2; T0-TIMEOUT-BASE-SYNC follows. Fifteen newest lessons of docs/LESSONS.md checked on 2026-12-07: whole lines and one subtest per RED row (model T0-SHIP-READ-TIMEOUTS); bind receipt literals to a const before a typed parameter (T0-LEASE-RULES-CORE); read new regexes back byte by byte (T0-GATE-LINE-SHIP, T0-MERGE-TOKEN-ONE); wait for the DoD exit (T0-TEMP-CHECKOUT-REPRO); check `loopDod.timedOut` (T0-JOURNAL-PAYLOAD-GOAL); the rest do not apply. No new module or export. No verify-card-run-writes file; no busy file. Estimate: src 20, github-ship.test.ts 40, account test 10, git.test.ts 26, claims.test.ts 8, docs 2, changelog 1; 107."
doc_sync: docs/OPERATIONS.md
---

# T0-TIMEOUT-SHIP-READS

From issue 826, card 1 of 2.

## Deliverable
A PR listing, an account lookup or a `GitProbe` call through `must` that timed out fails as a failed read of that kind, whatever its exit code.

## Design
The listing runs through `views`, the `refuseTimedOut` runner, and `reads` goes. `GhProbe.account`, `GitProbe.must`, `GitProbeError` and the claims `gitErrorCode` read `timedOut` before the exit code.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/pr-summary.test.ts tests/infra/gh.test.ts tests/infra/git.test.ts tests/infra/claims.test.ts tests/infra/git-drift.test.ts tests/infra/git-optional-locks.test.ts tests/infra/worktree.test.ts tests/infra/temp-checkout.test.ts tests/scenarios/prepare-worktree.test.ts tests/scenarios/worktree-reclaim.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/t0-flow.test.ts tests/surface/mutants.test.ts tests/surface/stop-journal.test.ts tests/surface/hook-lazy.test.ts tests/surface/budget-doc.test.ts tests/surface/doc-claims.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/pr-template.test.ts tests/surface/enum-once.test.ts tests/surface/templates.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the rows of items 1 to 5 fail on main and pass after; every other DoD test passes with no line changed.
