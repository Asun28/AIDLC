---
id: T0-TIMEOUT-PROBES-GIT
title: "A timed-out read of `noHookOptions` or of ten `GitProbe` methods outside `must` is a failed read of that method, whatever its exit code"
status: merged
branch: T0-TIMEOUT-PROBES-GIT
worktree: D:\wt\AIDLC\T0-TIMEOUT-PROBES-GIT
allow_paths:
  - src/probes/git.ts
  - src/probes/base-sync.ts
  - tests/infra/git.test.ts
  - tests/infra/base-sync.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-TIMEOUT-PROBES-GIT.md
  - specs/tasks/T0-TIMEOUT-PROBES-GIT.md
dod_command: npm run typecheck && node --test tests/infra/git.test.ts tests/infra/base-sync.test.ts tests/infra/git-drift.test.ts tests/surface/card-impact.test.ts tests/surface/lesson-match.test.ts tests/surface/review-bench.test.ts tests/surface/verifier.test.ts tests/scenarios/t0-flow.test.ts tests/infra/exec.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/stray-processes.test.ts tests/surface/module-map.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the `git config` read of `noHookOptions` times out, `noHookOptions` shall throw an Error whose message starts `git config failed (timed out)`, whatever its exit code and output.
  - R2. When the git read of `commitOf`, `divergence` or `changedPaths` times out, the method shall throw `GitProbeError` with that receipt, whatever its exit code and output.
  - R3. When the git read of `contains`, `objectType`, `treeOf`, `lastCommitOf` or `changedBetween` times out, the method shall return undefined, whatever its exit code and output.
  - R4. When the git read of `commitFiles` times out, `commitFiles` shall return no commits, whatever its exit code and output.
  - R5. When a git read of `userIdentity` times out, `userIdentity` shall return undefined and make no later git call, whatever its exit code and output.
  - R6. When `baseSyncReport` catches a `GitProbeError` whose receipt timed out, it shall return `UNREADABLE: git <command> failed (UNREADABLE)`, whatever the exit code.
  - R7. When none of these reads times out, `noHookOptions`, the `GitProbe` methods of R2 to R5 and `baseSyncReport` shall behave as on main.
  - R8. `docs/ARCHITECTURE.md`, the `src/probes/` paragraph, shall state that (a) a timed-out read of `noHookOptions` or a `GitProbe` method of R2 to R5 fails as a failed read, and (b) `resolveBase`, `removeWorktree`, `removeTemporaryCheckout` and `fetchBase` callers still read exit codes alone.
  - R9. `changelog.d/T0-TIMEOUT-PROBES-GIT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/git.test.ts`, new describe block `T0-TIMEOUT-PROBES-GIT`, one subtest per row, each read timed out with stderr `killed`. Rows: `commitOf` with exit 0 and an oid, and with exit 1; `divergence` with exit 0 and `2\t3`; `changedPaths` with exit 0 and `a.ts\0`. Each throws `GitProbeError` holding that receipt, its message ending `failed (timed out): killed`. RED on main. [R2] [dod arm 2]
  - 2. Same block. The `git config` read of `noHookOptions` times out with exit 1, and with exit 0 and `hook.x.event\0`. Each throws an Error whose message starts `git config failed (timed out)`. RED on main. [R1] [dod arm 2]
  - 3. Same block, exit 0 unless named. `contains` (exit 0 and exit 1), `objectType` with `commit`, `treeOf` and `lastCommitOf` with an oid, and `changedBetween` with `a.ts\0` each return undefined. `commitFiles` with one commit record returns `[]`. RED on main. [R3] [R4] [dod arm 2]
  - 4. Same block. `user.email` times out with exit 0 and an address, and with exit 1 while `user.name` answers. In each row `userIdentity` returns undefined after one git call. RED on main. [R5] [dod arm 2]
  - 5. `tests/infra/base-sync.test.ts`, two rows in the `cases` table of T0-DOCTOR-BASE-SYNC acceptance 2. `rev-parse` times out with exit 0 and an oid: `UNREADABLE: git rev-parse failed (UNREADABLE)`. `rev-list` times out with exit 0 and `0\t0`: `UNREADABLE: git rev-list failed (UNREADABLE)`. RED on main. [R6] [dod arm 2]
  - 6. Every other test of the DoD files passes with no line changed, among them `git.test.ts:65-144`, `base-sync.test.ts:149-155` and the T0-PROBE-STOP-TEXT tests of `t0-flow.test.ts`. [R7] [dod arm 2]
  - 7. Doc text (reviewer-verified against the diff): `docs/ARCHITECTURE.md` makes statements (a) and (b) of R8. `exec.test.ts`, `exec-sync-tree.test.ts` and `stray-processes.test.ts` pin other sentences of that paragraph and pass. [R8] [dod arm 2]
  - 8. The fragment of R9 states the deliverable (reviewer-verified against the diff); `tests/surface/changelog-fragments.test.ts` passes. [R9] [dod arm 2]
depends_on: []
budget: 105
tdd: true
diagnosis:
  root_cause: "The `GitProbe` methods that call `this.git` directly read the exit code and never `timedOut` (src/probes/git.ts:161-264, :277, :290). `noHookOptions` (:46-47) reads a timed-out exit 1 as no hook keys. A killed read with exit 0 and plausible output is parsed as an answer."
  same_class: "T0-TIMEOUT-SHIP-READS made `must` throw on a timed-out receipt. `resolveBase`, `fetchBase`, `removeWorktree` and `removeTemporaryCheckout` stay as on main (non_goals). `GhProbe.json`: card T0-TIMEOUT-PROBES-GH."
sweep: "git grep at main 5882b793. src/probes/git.ts: `noHookOptions` :45-52 (read :46, check :47); `removeTemporaryCheckout` :70-80; `removeWorktree` :135-139; `userIdentity` :159-166; `resolveBase` :197-209; `fetchBase` :211-214; `commitOf` :217-223; `divergence` :226-232; `contains` :235-238; `objectType` :241, `treeOf` :246 and `lastCommitOf` :251 through `answer` :262-265; `changedBetween` :256-260; `changedPaths` :275-280; `commitFiles` :286-299. Callers: `noHookOptions` git.ts:112, review/bench.ts:735; `userIdentity` cli/main.ts:255; `resolveBase` cli/main.ts:1173, :1898; `commitOf`, `divergence` probes/base-sync.ts:43-52, whose `unreadable` :65-67 reads the exit code; `contains`, `objectType`, `treeOf` audit/verifier.ts:244-246, loop/card-runner.ts:3587, :3929-3930; `lastCommitOf`, `changedBetween` cli/main.ts:1174; `commitFiles` card-runner.ts:2593, review/bench.ts:402; `changedPaths` no src caller; `fetchBase` card-runner.ts:3586, :3928. Docs: ARCHITECTURE.md:22."
non_goals:
  - "`resolveBase`: the audit caller (cli/main.ts:1898) replaces no answer with the configured base name, which git may resolve to the local branch, so a timed-out read needs a caller decision; a follow-up issue"
  - "`fetchBase`: it returns its receipt, and its callers in card-runner.ts (a busy file) read the exit code alone; a follow-up issue"
  - "`removeWorktree` (an effect with a 300 s bound) and the worktree listing of `removeTemporaryCheckout`: still judged by the exit code; a follow-up issue"
  - "the `GhProbe.json` reads: card T0-TIMEOUT-PROBES-GH"
  - "the `GitProbeError` message, a repeat of a timed-out read, or another bound: as on main"
hygiene: "Issue 853, card 1 of 2; T0-TIMEOUT-PROBES-GH follows. Fifteen newest lessons of docs/LESSONS.md checked on 2026-12-07. Bind receipt literals to a const before a typed parameter (T0-LEASE-RULES-CORE). Guard-sweep each new check on a row its mutant reaches (T0-JOURNAL-PAYLOAD-AUDIT). t0-flow.test.ts pins the `GitProbeError` text (T0-TIMEOUT-SHIP-READS). Pass String.replace a function in any script (T0-CONFIG-DEFAULTS-ONE). Wait for the DoD exit, check `loopDod.timedOut` and cite the loop-run time (T0-JOURNAL-PAYLOAD-GOAL, T0-SHIP-CI-WAIT-FAULTS). The rest do not apply. DoD tests on main 5882b793, without typecheck: 168 s, 416 tests, 0 fail. No new module or export; no whole-directory scan. removed-surface.test.ts pins no sentence of the two src files. No verify-card-run-writes file. No busy file is edited; card-runner.ts and review/bench.ts call changed methods. Estimate: git.ts 27 (nine checks, four doc comments), base-sync.ts 4, git.test.ts 50, base-sync.test.ts 2, ARCHITECTURE.md 2, changelog 1; 86."
doc_sync: docs/ARCHITECTURE.md
---

# T0-TIMEOUT-PROBES-GIT

From issue 853, group 1. Card 1 of 2.

## Deliverable
Timed-out reads of `noHookOptions` and of the `GitProbe` methods of R2 to R5 fail as each method fails, whatever the exit code.

## Design
Each in-scope read checks `timedOut` before its exit code. A method that throws on a failed read throws `GitProbeError`. A method that answers undefined or `[]` on a failed read does so, with no later call. `baseSyncReport` reads `timedOut` before the exit code, as the claims `gitErrorCode` does.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/git.test.ts tests/infra/base-sync.test.ts tests/infra/git-drift.test.ts tests/surface/card-impact.test.ts tests/surface/lesson-match.test.ts tests/surface/review-bench.test.ts tests/surface/verifier.test.ts tests/scenarios/t0-flow.test.ts tests/infra/exec.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/stray-processes.test.ts tests/surface/module-map.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the rows of items 1 to 5 fail on main and pass after; every other DoD test passes with no line changed.
