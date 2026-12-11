---
id: T0-SHIP-CI-RESUME
title: "The GitHub ship path gets a CI resume entry, `resumeCi`, that checks the retained PR and then waits for the checks and merges, with no commit, push, PR creation or body edit"
status: merged
branch: T0-SHIP-CI-RESUME
worktree: D:\wt\AIDLC\T0-SHIP-CI-RESUME
allow_paths:
  - src/delivery/github-ship.ts
  - src/delivery/ship.ts
  - tests/infra/github-ship.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-SHIP-CI-RESUME.md
  - specs/tasks/T0-SHIP-CI-RESUME.md
dod_command: npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/pr-summary.test.ts tests/infra/ship.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `GitHubShipPath.resumeCi(req, prNumber)` (`src/delivery/github-ship.ts`) shall make the calls of `ship(req)` in their order, except the calls R3 to R8 refuse, skip or end early.
  - R2. The `ShipPath` interface (`src/delivery/ship.ts`) shall declare `resumeCi` as an optional member, which `ScaffoldShipPath` and `DryRunShipPath` leave undefined.
  - R3. When `git diff --cached --quiet` exits 1, `req.mode` is not `remote`, or `req.candidateSha` is absent or not the worktree HEAD, `resumeCi` shall end with `[SHIP-RESUME-REFUSED]` and make no commit and no later call.
  - R4. When the view of PR `prNumber` fails after the repeats of card T0-SHIP-CALL-RETRY, or its answer is no JSON or does not parse as `PrInfo`, `resumeCi` shall end with `[SHIP-RESUME-REFUSED]` naming the PR, before any check read.
  - R5. When the view names another number, reads CLOSED, or reads OPEN with a head other than the candidate or a base other than the one `ship` targets for `req.base`, `resumeCi` shall end as R4 states.
  - R6. When the view of PR `prNumber` reads MERGED, `resumeCi` shall end as `ship` ends for a merged PR its reconciliation finds, with `prNumber`, and read no check run.
  - R7. `resumeCi` shall make no `git commit`, `git fetch`, `git merge-tree`, `git merge`, `git push`, `gh pr list`, `gh pr create`, `gh pr edit` or `gh pr view --json body` call.
  - R8. When GitHub refuses the merge and the merge state read leads `ship` to a second base sync, `resumeCi` shall end with `[SHIP-MERGE-FAIL]` naming the PR and that state, without the sync.
  - R9. When the view reads the PR OPEN at the candidate head and the base of R5, `resumeCi` shall run the CI gate, the squash merge and the view after it with the lines and outcomes of `ship`.
  - R10. `GITHUB_SHIP_FAILURES` shall list `[SHIP-RESUME-REFUSED]`, and `classifyShipOutput` reads it as `pr-failed`.
  - R11. `ship(req)` shall make the calls and return the results it makes and returns on main.
  - R12. No module under `src/` other than `src/delivery/github-ship.ts` shall call `resumeCi`.
  - R13. `docs/ARCHITECTURE.md`, `ShipPath` line, shall state (a) that `ShipPath` has the optional member `resumeCi` and (b) that only `GitHubShipPath` implements it and no caller uses it yet (R2, R12).
  - R14. `docs/ARCHITECTURE.md`, `GitHubShipPath` item, shall state that `resumeCi` refuses (a) staged changes, local mode and a missing or other candidate (R3), and (b) an unreadable retained PR, a CLOSED one, or an OPEN one at another head or base (R4, R5).
  - R15. `docs/ARCHITECTURE.md`, `GitHubShipPath` item, shall state (a) that a MERGED retained PR ends `resumeCi` as merged (R6) and (b) that it makes no commit, fetch, merge-tree, merge, push, PR listing, PR creation or PR body call (R7).
  - R16. `docs/ARCHITECTURE.md`, `GitHubShipPath` item, shall state (a) that a refused merge for which `ship` syncs the base again ends `resumeCi` with `[SHIP-MERGE-FAIL]` (R8) and (b) that it otherwise waits and merges as `ship` does (R9).
  - R17. `changelog.d/T0-SHIP-CI-RESUME.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/github-ship.test.ts`, a new describe block recording calls and waits, `fixture` and `runnerWith` reused. An OPEN PR 42 at `HEAD` into `main`, a first check read pending, then green: `merged`, one `ciPollMs` wait, and the call list of R1 with no call R7 names and one `gh pr merge`. Called through a `ShipPath`-typed value. RED on main. [R1] [R2] [R7] [R9] [dod arm 2]
  - 2. Same block, one row each, each with its outcome, its whole failure line and no call R7 names: checks pending past `ciTimeoutMs` (`ci-timeout`); check reads that throw past it (`ci-timeout`, `check runs unreadable`); a red check (`ci-red`, no `gh pr merge`); a merge that times out (`effect-unknown`); a view after the merge that reads OPEN (`merge-failed`); one that fails three times (throws `GhProbeError`). RED on main. [R9] [dod arm 2]
  - 3. Same block, one row each: staged changes, mode `local`, no `candidateSha`, a `candidateSha` other than `HEAD`. Each is `pr-failed` whose failure line starts `[SHIP-RESUME-REFUSED]`, with no `git commit` and no call after the refusal. RED on main. [R3] [R10] [dod arm 2]
  - 4. Same block, one row each, with exact view calls and waits: the view exits 1 three times (three calls, two 5000 waits); times out, exits 127 or ends without an exit code (one call, no wait); exits 0 with no JSON; prints JSON whose `state` is `DRAFT`; names PR 43; reads CLOSED; reads OPEN with base `dev`, another head, or no head. Each is `pr-failed`, the `[SHIP-RESUME-REFUSED]` line names PR 42, and no check run is read. RED on main. [R4] [R5] [R10] [dod arm 2]
  - 5. Same block. A view that exits 1 once, then answers: merged after one 5000 wait. `req.base` `origin/main` resumes a PR into `main`, and `origin/origin/main` one into `origin/main`. RED on main. [R4] [R5] [R9] [dod arm 2]
  - 6. Same block. The view reads MERGED: `merged`, the `already MERGED` line of PR 42, `[SAGA-DONE]`, `prNumber` 42, no check read and no `gh pr merge`. RED on main. [R6] [dod arm 2]
  - 7. Same block, one row each: after a refused merge the state reads `CONFLICTING`, reads `mergeStateStatus` `DIRTY`, reads `UNKNOWN` on all five reads, or reads `BLOCKED` then `CLEAN` and the second merge is refused with `CONFLICTING`. Each is `merge-failed` with a `[SHIP-MERGE-FAIL]` line naming PR 42 and the state, and no call R7 names. RED on main. [R8] [dod arm 2]
  - 8. `GITHUB_SHIP_FAILURES` includes `[SHIP-RESUME-REFUSED]`, and `tests/infra/github-ship-sentinels.test.ts` passes with no line changed. [R10] [dod arm 2]
  - 9. Every test of the DoD files that exists on main passes with no line changed. [R11] [dod arm 2]
  - 10. `git grep -n resumeCi -- src` lists only `src/delivery/github-ship.ts` and `src/delivery/ship.ts` (reviewer-verified against the diff). [R12]
  - 11. Doc text (reviewer-verified against the diff). `docs/ARCHITECTURE.md` makes the statements of R13 to R16. [R13] [R14] [R15] [R16]
  - 12. The fragment of R17 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R17] [dod arm 2]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "`GitHubShipPath.ship` (src/delivery/github-ship.ts:327) is the one entry of the path, and it always commits, syncs the base, pushes and creates or edits the PR before its CI wait. Pending checks at `ciTimeoutMs` end it with `[CI-GATE-TIMEOUT]` (:478, :498). `ci-policy.ts:166` reads that as class `unknown`, and `card-runner.ts:3683-3725` stores STOP/ci. No adapter call can wait on the same PR again without a whole ship."
  same_class: "An unreadable check-run read ends at the same timeout (:474-481). `ScaffoldShipPath` and `DryRunShipPath` have no CI wait to resume. `card ci-reconcile` (card-runner.ts:3789) reconciles a rerun only. The runner change is card 2 of the owner's split."
sweep: "git grep at main 711ea3a4; main f5d00a57 changes none of the files cited. `ShipPath.ship` callers: src/loop/card-runner.ts:2001, the one call; it passes `candidateSha`. Implementers: GitHubShipPath github-ship.ts:304, ScaffoldShipPath ship.ts:330, DryRunShipPath ship.ts:426. Steps resumeCi changes: staged-diff check :377, HEAD read :382, PR reconciliation :401, base sync :427, push :439, PR create :455, body rewrite :464, refused-merge sync :526. Tests that pin the touched code: github-ship-sentinels.test.ts iterates GITHUB_SHIP_FAILURES; ship.test.ts holds a sentinel table and a frozen copy of main's map, neither naming the new sentinel; enum-once.test.ts scans github-ship.ts and ship.ts for the `local`/`remote` pair; budget-doc.test.ts reads github-ship.ts for budget sentinels; public-surface.txt gains no export. GitHubShipPath tests: the github-ship, pr-summary, t0-flow, ship-effect-unknown, ship-failure-text, journal-owed and review-rule-ship files of the DoD. Docs: ARCHITECTURE.md:238 (`ShipPath` has three methods) and :241 change; OPERATIONS.md Ship gates (:830-856) does not, since no operator reaches resumeCi before card 2."
non_goals:
  - "the runner side of issue 614: the CI WAIT checkpoint on `CardRun`, its selection, dispatch, recovery, deadline, lease, generation and review checks, and the call of `resumeCi` (card 2 of the owner's split)"
  - "`resumeCi` on `ScaffoldShipPath` and `DryRunShipPath`: undefined; card 2 resumes only a GitHub `ci-timeout`"
  - "`aidlc card ci-reconcile` and `aidlc card continue` for a ci stop: unchanged"
  - "`github.ciTimeoutMs` (alternative A of the issue): unchanged"
  - "files the resume's `git add -A` stages before an R3 refusal stay staged and uncommitted"
  - "a HEAD read or account lookup that fails, a check-run read and a merge-state read: `resumeCi` handles each as `ship` does"
  - "docs/OPERATIONS.md: card 2 states the CI WAIT there"
hygiene: "Owner's design: comment of 2026-12-01 on issue 614 (T1 size, two cards; card 1 adds and tests the guarded resume entry of the adapter with behaviour unchanged). Its prerequisite T0-SHIP-CALL-RETRY merged (PR 701). verify-card-run-writes: the card touches no file of its coverage record. Checked against the ten newest lessons of docs/LESSONS.md on 2026-12-06: complete RED TAP with nested subtests (T0-SWEEP3-METHODS, T0-LABELS-GPT-62-SOL), TEMP and TMP outside the user profile (T0-SHIP-SKIPRED-DECLARED), whole failure lines pinned (T0-DONE-GOAL-TERMINAL), budget at one subtest per row (T0-GRACE-STORED-GE). Size estimate: src about 50 (`resumeCi` calls `ship` with the PR number as a second, internal argument; the push is the one block re-indented, PR creation is skipped because the PR number is set), tests about 95 in row tables over `fixture` and `runnerWith`, docs 4, changelog 1. Fixed ISO timestamps."
doc_sync: docs/ARCHITECTURE.md
---

# T0-SHIP-CI-RESUME

From issue 614, card 1 of the two the owner set on 2026-12-01.

## Deliverable
`GitHubShipPath.resumeCi(req, prNumber)` waits for the checks of a retained PR and merges it, after it checks the candidate and the PR, and makes no commit, push, PR creation or body edit. No caller uses it yet, so the loop behaves as on main.

## Why
A CI wait that ends with checks pending stops the card for `ci` (issue 614). The checks of goal `g-20261111073728-3443ce` were green 15 minutes later, and the card was replaced. Card 2 stores a CI WAIT and calls this entry to wait again on the same PR.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/pr-summary.test.ts tests/infra/ship.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/surface/enum-once.test.ts tests/surface/budget-doc.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new `resumeCi` block passes; every other DoD file passes unchanged.
