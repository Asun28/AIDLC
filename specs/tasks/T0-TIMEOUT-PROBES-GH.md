---
id: T0-TIMEOUT-PROBES-GH
title: "A `GhProbe` read through `json` that timed out throws `GhProbeError`, whatever its exit code, for every caller"
status: merged
branch: T0-TIMEOUT-PROBES-GH
worktree: D:\wt\AIDLC\T0-TIMEOUT-PROBES-GH
allow_paths:
  - src/probes/gh.ts
  - src/delivery/github-ship.ts
  - tests/infra/gh.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-TIMEOUT-PROBES-GH.md
  - specs/tasks/T0-TIMEOUT-PROBES-GH.md
dod_command: npm run typecheck && node --test tests/infra/gh.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/pr-summary.test.ts tests/surface/verifier.test.ts tests/scenarios/audit.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/ci-rerun.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/followup-issue.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/narration-quote.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/infra/exec.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/stray-processes.test.ts tests/surface/module-map.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the gh call of `prsForBranch`, `resolvePr`, `prView`, `prFacts`, `prMergeState`, `runView` or `checkRuns` times out, the method shall throw `GhProbeError` with that receipt, whatever its exit code and output.
  - R2. When none of these calls times out, these methods shall behave as on main.
  - R3. `docs/ARCHITECTURE.md`, the `src/probes/` paragraph, shall state that (a) a read through `GhProbe.json` throws `GhProbeError` when its call timed out, whatever its exit code.
  - R4. `changelog.d/T0-TIMEOUT-PROBES-GH.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/gh.test.ts`, new describe block `T0-TIMEOUT-PROBES-GH`, one subtest per method row. Each call times out with exit 0 and stderr `killed`, and prints JSON its method parses. Rows: `prsForBranch`, its search listing after a full page, `resolvePr`, `prView`, `prFacts`, `prMergeState`, `runView`, `checkRuns`. Each throws `GhProbeError` holding that receipt, message `gh <its arguments> failed (exit 0): killed`. RED on main. [R1] [dod arm 2]
  - 2. Every other test of the DoD files passes with no line changed, among them `gh.test.ts:92-124` and the `failed (exit 0): killed` rows of `github-ship.test.ts`. [R2] [dod arm 2]
  - 3. Reviewer-verified against the diff: the `refuseTimedOut` comment (`github-ship.ts:297`) no longer says that `GhProbe` reads the exit code alone; the wrapper stays. [R2]
  - 4. Doc text (reviewer-verified against the diff): `docs/ARCHITECTURE.md` makes statement (a) of R3. The pins of that paragraph in `exec.test.ts`, `exec-sync-tree.test.ts` and `stray-processes.test.ts` pass. [R3] [dod arm 2]
  - 5. The fragment of R4 states the deliverable (reviewer-verified against the diff); `tests/surface/changelog-fragments.test.ts` passes. [R4] [dod arm 2]
depends_on: [T0-TIMEOUT-PROBES-GIT]
budget: 45
tdd: true
diagnosis:
  root_cause: "`GhProbe.json` (src/probes/gh.ts:87-95) reads the exit code and never `timedOut`."
  same_class: "The ship path wraps its `json` reads in `refuseTimedOut` (github-ship.ts:297-301). The other gh.ts reads already check `timedOut`. `GitProbe`: card T0-TIMEOUT-PROBES-GIT."
sweep: "Main 5882b793. gh.ts: `json` :87-95; callers :98-168; `GhProbeError` :265-271. Callers outside the ship path read a throw as no answer: card-runner.ts:3563, :3809, :3917-3919; audit/verifier.ts:250. Ship path: github-ship.ts:422, :438, :516, :581, :644. Docs: ARCHITECTURE.md:22."
non_goals:
  - "the `GhProbeError` message: `failed (exit <code>)` as on main, which ship lines hold"
  - "the `GitProbe` reads (card T0-TIMEOUT-PROBES-GIT), a repeat of a timed-out call, or another bound"
hygiene: "Issue 853, card 2 of 2; after T0-TIMEOUT-PROBES-GIT, which edits the same docs line. Fifteen newest lessons of docs/LESSONS.md checked on 2026-12-07: guard-sweep every row (T0-JOURNAL-PAYLOAD-AUDIT); adopt-merge.test.ts in the DoD (T0-LEASE-RULES-LOOP); run the DoD in the background before card attempt (T0-SHIP-READ-TIMEOUTS); check `loopDod.timedOut` (T0-JOURNAL-PAYLOAD-GOAL). DoD tests on main: 123 s, 668 tests, 0 fail. No new module, export or directory scan. No verify-card-run-writes file; no busy file edited. Estimate: gh.ts 4, github-ship.ts 2, gh.test.ts 28, docs 2, changelog 1; 37."
doc_sync: docs/ARCHITECTURE.md
---

# T0-TIMEOUT-PROBES-GH

From issue 853, group 2. Card 2 of 2.

## Deliverable
A `GhProbe` read through `json` that timed out throws `GhProbeError`, whatever its exit code, for every caller.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/gh.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/pr-summary.test.ts tests/surface/verifier.test.ts tests/scenarios/audit.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/ci-rerun.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/followup-issue.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/narration-quote.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/infra/exec.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/stray-processes.test.ts tests/surface/module-map.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the rows of item 1 fail on main and pass after; every other DoD test passes with no line changed.
