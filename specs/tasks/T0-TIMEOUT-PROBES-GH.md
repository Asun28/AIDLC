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

## PR summary

### What
A `GhProbe` read through `json` that timed out now throws `GhProbeError` for every caller. This holds whatever the exit code and output of the killed call.

### Why / Intent
Issue 853, card 2 of 2: a killed `gh` read with exit 0 and plausible JSON was trusted as an answer. The ship path already refused such reads through its `refuseTimedOut` wrapper, but card-runner and audit callers did not. Card T0-TIMEOUT-PROBES-GIT did the same for `GitProbe`.

### How / Behaviour
`GhProbe.json` checks `timedOut` beside the exit code and throws `GhProbeError` with the receipt. `prsForBranch`, `resolvePr`, `prView`, `prFacts`, `prMergeState`, `runView` and `checkRuns` read through it. The ship path keeps its wrapper; only its comment changes.

### System impact
CLI/API/state compatibility: No command, option, configuration key or stored record changes. A read that did not time out behaves as before, and the error text keeps `failed (exit <code>)`.
Performance and resource lifetime: No new process, file or wait. A timed-out read is not repeated.
Concurrency and locking: Not applicable: the change adds no lock and no shared state.

### Security
Permissions and trust boundaries: Not applicable: no new path, permission or command.
Untrusted input: The output of a timed-out gh read is no longer parsed.
Secrets and personal data: Not applicable: the error text is the same as for a failed read.
Dependency changes: Not applicable: no package changes.

### Tests and review
Eight new subtests in `tests/infra/gh.test.ts` time out each read with exit 0, stderr `killed` and JSON the method parses. Each expects `GhProbeError` with that receipt and the exact message. A guard sweep removed the new check, and all eight failed.
Evidence and verification limits: The DoD ran on Windows with scripted runners only; see Attempt evidence. The full suite runs in CI only.

### Risk
Low: a timed-out read now ends as a failed read of that method already ends.
Failure and detection: A missing guard would show as an answer from a killed read; the new tests fail on it.
Rollback and state recovery: Revert the commit. The change leaves no stored state.

### Ownership
Card T0-TIMEOUT-PROBES-GH, goal g-20261207015522-ac38b0, issue 853.

### Docs
`docs/ARCHITECTURE.md`, the `src/probes/` paragraph, and `changelog.d/T0-TIMEOUT-PROBES-GH.md`.

## Attempt evidence

Sites checked on main eeb3d02f: gh.ts `json` :87-95, `GhProbeError` :265; github-ship.ts `refuseTimedOut` comment :297; card-runner.ts :3563, :3809, :3919; audit/verifier.ts :250; ARCHITECTURE.md :22. No site moved. The ARCHITECTURE.md text of T0-TIMEOUT-PROBES-GIT is kept; the new sentence follows the `gh.ts` sentence.

RED receipt: commit 2b3c8dc5 (tests only, main code), `node --test --test-name-pattern "T0-TIMEOUT-PROBES-GH" tests/infra/gh.test.ts`: tests 8, pass 0, fail 8, each `Missing expected exception.` Complete TAP below.

Guard sweep: G1, the added `|| r.timedOut` in `GhProbe.json`. Loosened form (the check removed) is the RED run: all eight acceptance 1 rows failed. No other guard was added.

| Item | Proof | Result |
|---|---|---|
| 1 | gh.test.ts, `T0-TIMEOUT-PROBES-GH` block, eight acceptance 1 rows | pass (RED on main) |
| 2 | DoD files, no existing line changed (`git diff origin/main -- tests/` adds the block and one type import only) | pass (DoD) |
| 3 | github-ship.ts:297 comment no longer says `GhProbe` reads the exit code alone; wrapper unchanged | diff, reviewer |
| 4 | ARCHITECTURE.md probes paragraph, new `GhProbe.json` sentence; exec, exec-sync-tree, stray-processes tests in the DoD | pass (DoD) |
| 5 | changelog.d/T0-TIMEOUT-PROBES-GH.md, one line; changelog-fragments.test.ts in the DoD | pass (DoD) |

DoD on 455efb41 (Windows, scripted runners only), `dod_command` exit 0 in 116 s: typecheck clean, `check:tree` 237 tests, 237 pass; node --test files 676 tests, 675 pass, 0 fail, 1 skipped (skipped on main too; main had 668 tests). Doc readers outside the DoD also pass: ship, candidate-pins, card-close-cleanup, dispute-running-attempt, mutants-review, op-intent-dup, review-admit-foreign, review-admit-strand, worktree-reclaim, layers, loop-evidence-docs, mutants, pre-review, review-bench and removed-surface tests.

RED TAP (complete):

```
TAP version 13
# Subtest: T0-TIMEOUT-PROBES-GH
    # Subtest: acceptance 1: prsForBranch throws GhProbeError holding the receipt of a call that timed out with exit 0
    not ok 1 - acceptance 1: prsForBranch throws GhProbeError holding the receipt of a call that timed out with exit 0
      ---
      duration_ms: 2.1508
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GH\\tests\\infra\\gh.test.ts:316:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GH/tests/infra/gh.test.ts:324:14)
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
    # Subtest: acceptance 1: prsForBranch search listing after a full page throws GhProbeError holding the receipt of a call that timed out with exit 0
    not ok 2 - acceptance 1: prsForBranch search listing after a full page throws GhProbeError holding the receipt of a call that timed out with exit 0
      ---
      duration_ms: 0.3171
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GH\\tests\\infra\\gh.test.ts:316:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GH/tests/infra/gh.test.ts:324:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: acceptance 1: resolvePr throws GhProbeError holding the receipt of a call that timed out with exit 0
    not ok 3 - acceptance 1: resolvePr throws GhProbeError holding the receipt of a call that timed out with exit 0
      ---
      duration_ms: 0.5438
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GH\\tests\\infra\\gh.test.ts:316:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GH/tests/infra/gh.test.ts:324:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 1: prView throws GhProbeError holding the receipt of a call that timed out with exit 0
    not ok 4 - acceptance 1: prView throws GhProbeError holding the receipt of a call that timed out with exit 0
      ---
      duration_ms: 0.2974
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GH\\tests\\infra\\gh.test.ts:316:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GH/tests/infra/gh.test.ts:324:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 1: prFacts throws GhProbeError holding the receipt of a call that timed out with exit 0
    not ok 5 - acceptance 1: prFacts throws GhProbeError holding the receipt of a call that timed out with exit 0
      ---
      duration_ms: 0.1721
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GH\\tests\\infra\\gh.test.ts:316:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GH/tests/infra/gh.test.ts:324:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 1: prMergeState throws GhProbeError holding the receipt of a call that timed out with exit 0
    not ok 6 - acceptance 1: prMergeState throws GhProbeError holding the receipt of a call that timed out with exit 0
      ---
      duration_ms: 0.2496
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GH\\tests\\infra\\gh.test.ts:316:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GH/tests/infra/gh.test.ts:324:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 1: runView throws GhProbeError holding the receipt of a call that timed out with exit 0
    not ok 7 - acceptance 1: runView throws GhProbeError holding the receipt of a call that timed out with exit 0
      ---
      duration_ms: 0.1381
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GH\\tests\\infra\\gh.test.ts:316:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GH/tests/infra/gh.test.ts:324:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 1: checkRuns throws GhProbeError holding the receipt of a call that timed out with exit 0
    not ok 8 - acceptance 1: checkRuns throws GhProbeError holding the receipt of a call that timed out with exit 0
      ---
      duration_ms: 0.4203
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GH\\tests\\infra\\gh.test.ts:316:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-PROBES-GH/tests/infra/gh.test.ts:324:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..8
not ok 1 - T0-TIMEOUT-PROBES-GH
  ---
  duration_ms: 5.2191
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-PROBES-GH\\tests\\infra\\gh.test.ts:300:1'
  failureType: 'subtestsFailed'
  error: '8 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..1
# tests 8
# suites 1
# pass 0
# fail 8
# cancelled 0
# skipped 0
# todo 0
# duration_ms 229.2718
```
