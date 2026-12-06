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

## PR summary

### What
The GitHub ship path now reads a timed-out PR listing, account lookup or worktree HEAD read as a failed read. This holds whatever the exit code and output. A `GitProbe` call through `must` that timed out now throws `GitProbeError` with `failed (timed out)`.

### Why / Intent
Issue 826: a killed read with exit 0 and plausible output was trusted. A listing could show a merged PR, a lookup could show a login, and a HEAD read could show a sha. We did not change `GhProbe.json` or the `GitProbe` readers outside `must`; they are out of scope.

### How / Behaviour
The PR listing uses `views`, the runner from card T0-SHIP-READ-TIMEOUTS that throws `GhProbeError` on a timed-out receipt. `GhProbe.account` gives no login for a timed-out call. `GitProbe.must` throws on a timed-out receipt, and `GitProbeError` and the doctor claims line read `timedOut` before the exit code.

### System impact
CLI/API/state compatibility: No command, option, configuration key or stored record changes. A timed-out git error message now says `failed (timed out)` in place of `failed (exit <n>)`.
Performance and resource lifetime: No new process, file or wait. A timed-out listing is still not repeated.
Concurrency and locking: Not applicable: the change adds no lock and no shared state.

### Security
Permissions and trust boundaries: Not applicable: no new path, permission or command.
Untrusted input: The output of a timed-out read is no longer parsed. The error text is flattened and encoded as before.
Secrets and personal data: Not applicable: the failure lines hold the command arguments and stderr, as before.
Dependency changes: Not applicable: no package changes.

### Tests and review
Fourteen new subtests time out a read with exit 0 and plausible output. They cover the listing (three rows), the HEAD read, the account lookup, seven `GitProbe` methods and the doctor claims line.
Failure cases: an empty listing, a MERGED entry, a timed-out search after a full page, a sha, a login, and a parsable answer for each method.
Evidence and verification limits: The card DoD ran on Windows; see Attempt evidence. The full suite runs in CI only.

### Risk
Low: each changed read now ends as an existing failed read of that kind ends.
Failure and detection: A wrong guard would show as a ship on a timed-out read; the new tests fail on it.
Rollback and state recovery: Revert the commit. The change leaves no stored state.

### Ownership
Card T0-TIMEOUT-SHIP-READS, goal g-20261206220741-763753, issue 826.

### Docs
`docs/OPERATIONS.md`, the timeout paragraph of card T0-SHIP-TIMEOUT, and `changelog.d/T0-TIMEOUT-SHIP-READS.md`.

## Attempt evidence

Sites checked on main ffc76403: every line of `sweep` holds (github-ship.ts :297, :373, :375, :438; gh.ts :250-257; git.ts :103, :317; claims.ts :346; OPERATIONS.md :859). No site moved.

RED receipt: commit 23cbf38f (tests only, main code), `node --test --test-name-pattern "T0-TIMEOUT-SHIP-READS" tests/infra/github-ship.test.ts tests/infra/github-ship-account.test.ts tests/infra/git.test.ts tests/infra/claims.test.ts`: tests 14, pass 0, fail 14, each `ERR_ASSERTION`. Complete TAP below.

| Item | Proof | Result |
|---|---|---|
| 1 | github-ship.test.ts, T0-TIMEOUT-SHIP-READS block, three "acceptance 1" rows | pass (RED on main) |
| 2 | same block, "acceptance 2" | pass (RED on main) |
| 3 | github-ship-account.test.ts, "T0-TIMEOUT-SHIP-READS acceptance 3", two subtests | pass (RED on main) |
| 4 | git.test.ts, "T0-TIMEOUT-SHIP-READS acceptance 4", seven subtests | pass (RED on main) |
| 5 | claims.test.ts, "T0-TIMEOUT-SHIP-READS acceptance 5" | pass (RED on main) |
| 6 | DoD: every other test of the DoD files, no line changed | pass |
| 7 | docs/OPERATIONS.md:859, sentence after the T0-SHIP-READ-TIMEOUTS sentence | reviewer |
| 8 | changelog.d/T0-TIMEOUT-SHIP-READS.md; changelog-fragments.test.ts in DoD | pass |

Guard sweep (each loosened form applied, the named file run, then restored):
- G1 listing through `new GhProbe(retrying(3))` in place of `views`: github-ship.test.ts, the three acceptance 1 rows fail.
- G2 `GhProbe.account` login without `!r.timedOut`: github-ship-account.test.ts, both acceptance 3 subtests fail.
- G3a `must` without `|| r.timedOut`: git.test.ts, all seven acceptance 4 subtests fail.
- G3b `must` with `r.timedOut && r.exitCode !== 0`: github-ship.test.ts, acceptance 2 fails (git.test.ts rows also use exit 0).
- G4 `GitProbeError` message always `exit <code>`: git.test.ts, all seven acceptance 4 subtests fail.
- G4b `GitProbeError` message always `timed out`: t0-flow.test.ts, T0-PROBE-STOP-TEXT fails (pins `failed (exit 128)`).
- G5 claims `gitErrorCode` without `!err.receipt.timedOut`: claims.test.ts, acceptance 5 fails.

Budget: 110 of 110 (github-ship.ts 5, gh.ts 5, git.ts 4, claims.ts 4, github-ship.test.ts 43, github-ship-account.test.ts 11, git.test.ts 25, claims.test.ts 10, OPERATIONS.md 2, changelog 1).

DoD (session run on Windows, main ffc76403 + this change, TEMP default): exit 0; tests 763, pass 757, fail 0, skipped 6, 204 s including typecheck.

RED TAP (complete):

```text
TAP version 13
# Subtest: workingTreeReport: what aidlc doctor prints (acceptance 3)
    # Subtest: T0-TIMEOUT-SHIP-READS acceptance 5: a git status that timed out with exit code 0 is UNREADABLE, not exit 0 [R5]
    not ok 1 - T0-TIMEOUT-SHIP-READS acceptance 5: a git status that timed out with exit code 0 is UNREADABLE, not exit 0 [R5]
      ---
      duration_ms: 2.4169
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\claims.test.ts:330:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        + actual - expected
        
        + 'UNREADABLE: git status failed (exit 0)'
        - 'UNREADABLE: git status failed (UNREADABLE)'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: 'UNREADABLE: git status failed (UNREADABLE)'
      actual: 'UNREADABLE: git status failed (exit 0)'
      operator: 'strictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/claims.test.ts:337:12)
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
    1..1
not ok 1 - workingTreeReport: what aidlc doctor prints (acceptance 3)
  ---
  duration_ms: 3.5075
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\claims.test.ts:285:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T0-TIMEOUT-SHIP-READS acceptance 4: a GitProbe call through must that timed out with exit 0 throws, whatever it printed [R3] [R4]
    # Subtest: worktrees throws GitProbeError with the receipt of its timed-out call and failed (timed out)
    not ok 1 - worktrees throws GitProbeError with the receipt of its timed-out call and failed (timed out)
      ---
      duration_ms: 5.5131
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\git.test.ts:199:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/git.test.ts:203:14)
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
    # Subtest: head throws GitProbeError with the receipt of its timed-out call and failed (timed out)
    not ok 2 - head throws GitProbeError with the receipt of its timed-out call and failed (timed out)
      ---
      duration_ms: 0.9449
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\git.test.ts:199:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/git.test.ts:203:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: ignored throws GitProbeError with the receipt of its timed-out call and failed (timed out)
    not ok 3 - ignored throws GitProbeError with the receipt of its timed-out call and failed (timed out)
      ---
      duration_ms: 0.7553
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\git.test.ts:199:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/git.test.ts:203:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: status throws GitProbeError with the receipt of its timed-out call and failed (timed out)
    not ok 4 - status throws GitProbeError with the receipt of its timed-out call and failed (timed out)
      ---
      duration_ms: 0.7251
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\git.test.ts:199:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/git.test.ts:203:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: commonDir throws GitProbeError with the receipt of its timed-out call and failed (timed out)
    not ok 5 - commonDir throws GitProbeError with the receipt of its timed-out call and failed (timed out)
      ---
      duration_ms: 0.7164
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\git.test.ts:199:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/git.test.ts:203:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: numstat throws GitProbeError with the receipt of its timed-out call and failed (timed out)
    not ok 6 - numstat throws GitProbeError with the receipt of its timed-out call and failed (timed out)
      ---
      duration_ms: 0.5883
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\git.test.ts:199:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/git.test.ts:203:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: pinCandidate throws GitProbeError with the receipt of its timed-out call and failed (timed out)
    not ok 7 - pinCandidate throws GitProbeError with the receipt of its timed-out call and failed (timed out)
      ---
      duration_ms: 0.9929
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\git.test.ts:199:5'
      failureType: 'testCodeFailure'
      error: 'Missing expected exception.'
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/git.test.ts:203:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..7
not ok 2 - T0-TIMEOUT-SHIP-READS acceptance 4: a GitProbe call through must that timed out with exit 0 throws, whatever it printed [R3] [R4]
  ---
  duration_ms: 11.9835
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\git.test.ts:187:1'
  failureType: 'subtestsFailed'
  error: '7 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T0-TIMEOUT-SHIP-READS acceptance 3: a lookup that timed out with exit 0 is gh unavailable, whatever it printed [R2]
    # Subtest: the ship ends with [SHIP-GH-UNAVAILABLE] naming the 60000 ms bound after one lookup
    not ok 1 - the ship ends with [SHIP-GH-UNAVAILABLE] naming the 60000 ms bound after one lookup
      ---
      duration_ms: 9.314
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\github-ship-account.test.ts:168:3'
      failureType: 'testCodeFailure'
      error: |-
        账号校验通过：个人账号 alice ✓
        [SHIP-COMMIT-FAIL] git add -A exit 127: scripted runner: no entry for "git add -A"
        [SAGA-FAIL]
        [SAGA-RESUME] aidlc card next T1-A
        + actual - expected
        
        + '账号校验通过：个人账号 alice ✓'
        - '[SHIP-GH-UNAVAILABLE] gh api user timed out after 60000 ms'
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: '[SHIP-GH-UNAVAILABLE] gh api user timed out after 60000 ms'
      actual: '账号校验通过：个人账号 alice ✓'
      operator: 'strictEqual'
      stack: |-
        assertUnavailable (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/github-ship-account.test.ts:48:10)
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/github-ship-account.test.ts:169:5)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Test.start (node:internal/test_runner/test:944:17)
        node:internal/test_runner/test:1440:71
        node:internal/per_context/primordials:466:82
        new Promise (<anonymous>)
        new SafePromise (node:internal/per_context/primordials:435:3)
        node:internal/per_context/primordials:466:9
      ...
    # Subtest: GhProbe.login returns undefined
    not ok 2 - GhProbe.login returns undefined
      ---
      duration_ms: 1.6503
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\github-ship-account.test.ts:171:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly equal:
        + actual - expected
        
        + 'alice'
        - undefined
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      actual: 'alice'
      operator: 'strictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/github-ship-account.test.ts:172:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    1..2
not ok 3 - T0-TIMEOUT-SHIP-READS acceptance 3: a lookup that timed out with exit 0 is gh unavailable, whatever it printed [R2]
  ---
  duration_ms: 12.3938
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\github-ship-account.test.ts:165:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: GitHubShipPath reads a timed-out PR listing or HEAD read as a failed read (T0-TIMEOUT-SHIP-READS)
    # Subtest: acceptance 1: a PR listing that timed out with exit 0 and prints [] ends with [SHIP-PR-BASE-UNKNOWN], no fetch, push or wait [R1]
    not ok 1 - acceptance 1: a PR listing that timed out with exit 0 and prints [] ends with [SHIP-PR-BASE-UNKNOWN], no fetch, push or wait [R1]
      ---
      duration_ms: 12.5629
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\github-ship.test.ts:2232:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'merged',
        +   undefined,
        -   'pr-failed',
        -   '[SHIP-PR-BASE-UNKNOWN] gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100 failed (exit 0): killed',
            [
              'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100',
        +     'git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main',
        +     'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}',
        +     'git merge-tree --write-tree HEAD refs/remotes/origin/main',
        +     'git push -u origin T1-A',
        +     'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.',
        +     'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1',
        +     'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        +     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
            ],
            []
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'pr-failed'
        1: '[SHIP-PR-BASE-UNKNOWN] gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100 failed (exit 0): killed'
        2:
          0: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
        3:
      actual:
        0: 'merged'
        2:
          0: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          1: 'git fetch --quiet --no-tags origin +refs/heads/main:refs/remotes/origin/main'
          2: 'git rev-parse --verify --quiet refs/remotes/origin/main^{commit}'
          3: 'git merge-tree --write-tree HEAD refs/remotes/origin/main'
          4: 'git push -u origin T1-A'
          5: 'gh pr create --repo o/r --base main --head T1-A --title feat: [T1-A] --body Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-A.md.'
          6: 'gh api repos/o/r/commits/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/check-runs?per_page=100&page=1'
          7: 'gh pr merge 42 --repo o/r --squash --match-head-commit aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
          8: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
        3:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/github-ship.test.ts:2235:14)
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
    # Subtest: acceptance 1: a PR listing that timed out with exit 0 and prints one MERGED entry of the branch ends with [SHIP-PR-BASE-UNKNOWN], no fetch, push or wait [R1]
    not ok 2 - acceptance 1: a PR listing that timed out with exit 0 and prints one MERGED entry of the branch ends with [SHIP-PR-BASE-UNKNOWN], no fetch, push or wait [R1]
      ---
      duration_ms: 7.1522
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\github-ship.test.ts:2232:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   'merged',
        +   undefined,
        -   'pr-failed',
        -   '[SHIP-PR-BASE-UNKNOWN] gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100 failed (exit 0): killed',
            [
              'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
            ],
            []
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'pr-failed'
        1: '[SHIP-PR-BASE-UNKNOWN] gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100 failed (exit 0): killed'
        2:
          0: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
        3:
      actual:
        0: 'merged'
        2:
          0: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
        3:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/github-ship.test.ts:2235:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: acceptance 1: a PR listing that timed out with exit 0 and is the search after a full first page of 100 OPEN entries ends with [SHIP-PR-BASE-UNKNOWN], no fetch, push or wait [R1]
    not ok 3 - acceptance 1: a PR listing that timed out with exit 0 and is the search after a full first page of 100 OPEN entries ends with [SHIP-PR-BASE-UNKNOWN], no fetch, push or wait [R1]
      ---
      duration_ms: 4.3022
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\github-ship.test.ts:2232:5'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
            'pr-failed',
        +   '[SHIP-PR-BASE-UNKNOWN] multiple open PRs for T1-A: 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100',
        -   '[SHIP-PR-BASE-UNKNOWN] gh pr list --repo o/r --state all --search head:T1-A base:main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 500 failed (exit 0): killed',
            [
              'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100',
              'gh pr list --repo o/r --state all --search head:T1-A base:main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 500'
            ],
            []
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'pr-failed'
        1: '[SHIP-PR-BASE-UNKNOWN] gh pr list --repo o/r --state all --search head:T1-A base:main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 500 failed (exit 0): killed'
        2:
          0: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          1: 'gh pr list --repo o/r --state all --search head:T1-A base:main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 500'
        3:
      actual:
        0: 'pr-failed'
        1: '[SHIP-PR-BASE-UNKNOWN] multiple open PRs for T1-A: 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100'
        2:
          0: 'gh pr list --repo o/r --state all --head T1-A --base main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 100'
          1: 'gh pr list --repo o/r --state all --search head:T1-A base:main --json number,state,headRefOid,baseRefName,mergedAt,url --limit 500'
        3:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/github-ship.test.ts:2235:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 2: a worktree HEAD read that timed out with exit 0 and printed the head sha throws GitProbeError, and the calls end there [R3] [R4]
    not ok 4 - acceptance 2: a worktree HEAD read that timed out with exit 0 and printed the head sha throws GitProbeError, and the calls end there [R3] [R4]
      ---
      duration_ms: 4.7341
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\github-ship.test.ts:2239:3'
      failureType: 'testCodeFailure'
      error: |-
        账号校验通过：个人账号 alice ✓
        [SHIP-TIME] commit
        base sync: refs/remotes/origin/main (dddddddddddddddddddddddddddddddddddddddd) merges cleanly into HEAD aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
        PR body: the fixed line (no card file)
        PR #42
        [CI-GATE-PASS]
        [SAGA-DONE]
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-TIMEOUT-SHIP-READS/tests/infra/github-ship.test.ts:2241:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..4
not ok 4 - GitHubShipPath reads a timed-out PR listing or HEAD read as a failed read (T0-TIMEOUT-SHIP-READS)
  ---
  duration_ms: 37.9825
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-TIMEOUT-SHIP-READS\\tests\\infra\\github-ship.test.ts:2204:1'
  failureType: 'subtestsFailed'
  error: '4 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..4
# tests 14
# suites 4
# pass 0
# fail 14
# cancelled 0
# skipped 0
# todo 0
# duration_ms 730.7128
```
