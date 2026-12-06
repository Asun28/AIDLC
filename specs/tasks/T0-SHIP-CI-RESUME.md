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

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22, base origin/main 030f09e1. Effort: medium, as the directive gave.

All rows are subtests of the describe block "GitHubShipPath.resumeCi waits on the checks of a retained PR and merges it (T0-SHIP-CI-RESUME)" in `tests/infra/github-ship.test.ts`. The block calls `resumeCi` through a `ShipPath`-typed value over `fixture` and `runnerWith`, and records every call and wait.

| Item | Proof | Result |
|---|---|---|
| 1 | "acceptance 1": `merged`, PR 42, the whole ship output, one wait of `ciPollMs` 7, and the exact call list: account, `git add -A`, staged read, HEAD read, view, two check reads, one `gh pr merge`, view | pass |
| 2 | "acceptance 2": six rows, each with its outcome or `GhProbeError`, its whole failure line and no call R7 names; the red row makes no `gh pr merge`; the failing view after the merge is made three times | pass |
| 3 | "acceptance 3": four rows, each `pr-failed` with its whole `[SHIP-RESUME-REFUSED]` line and the exact call list, which ends at the staged read or the HEAD read; `GITHUB_SHIP_FAILURES` includes the sentinel | pass |
| 4 | "acceptance 4": thirteen rows, each `pr-failed` with its whole `[SHIP-RESUME-REFUSED] PR #42` line, the exact calls (one or three views, no check read) and waits (two 5000 waits for three exits of 1, none otherwise); two rows are views that timed out with exit 0 and valid MERGED or OPEN JSON (R3 decision 1, F1) | pass |
| 5 | "acceptance 5": one failed view then OPEN: `merged`, waits `[5000]`; `origin/main` into `main` and `origin/origin/main` into `origin/main` both `merged` | pass |
| 6 | "acceptance 6": `merged`, PR 42, output lines `PR #42 already MERGED` and `[SAGA-DONE]`, calls end at the view | pass |
| 7 | "acceptance 7": four rows, each `merge-failed` with its whole `[SHIP-MERGE-FAIL] PR #42 mergeable ...` line and no call R7 names | pass |
| 8 | "acceptance 3" includes check; `tests/infra/github-ship-sentinels.test.ts` unchanged and passes in the DoD run | pass |
| 9 | DoD run: every earlier test of the DoD files passes; `git diff origin/main -- tests/` adds lines only (one import line and the new block) | pass |
| 10 | `git grep -n resumeCi -- src` lists `src/delivery/github-ship.ts` and `src/delivery/ship.ts` only | reviewer |
| 11 | `docs/ARCHITECTURE.md`: the `ShipPath` line and the end of the `GitHubShipPath` item | reviewer |
| 12 | `changelog.d/T0-SHIP-CI-RESUME.md`; `tests/surface/changelog-fragments.test.ts` passes in the DoD run | pass |

Budget: 62 changed lines in `src/` (48 added and 10 deleted in `github-ship.ts`, 3 and 1 in `ship.ts`), 126 added test lines, 4 changed lines in `docs/ARCHITECTURE.md` and 1 changelog line: 193, over the budget of 150 by 43. The tests take 124 lines for the 30 rows the acceptance items list, against the card estimate of 95.

A test correction before GREEN: the RED commit 708474c0 built the expected `GhProbeError` text of the view as `VIEW.slice(3)`, which drops the `gh ` that the message starts with. GREEN showed the actual message. The two expected strings now use `VIEW`. The RED reason did not change: every subtest failed on `p.resumeCi is not a function`.

DoD (the card's `dod_command`), attempts 1 and 2: exit 0. The typecheck printed no diagnostic; the test files gave `# tests 385`, `# pass 385`, `# fail 0`, `# skipped 0`.

Other test files that read `docs/ARCHITECTURE.md`, `tests/infra/update-json.test.ts` and `tests/surface/pr-template.test.ts`: exit 0, `# tests 1194`, `# pass 1185`, `# fail 0`, `# skipped 9`.

Attempt 2 (R3 decision 1, finding F1, class timed-out-pr-view-accepted). `GhProbe.json` reads the exit code alone, so a retained-PR view that timed out with exit 0 and valid JSON was accepted. The resume now reads the view through a runner that throws `GhProbeError` on any timed-out receipt, so the view is refused before its JSON is read. On the attempt 1 code the two new rows gave `merged` for the MERGED JSON. Input forms of the repaired read and their rows in "acceptance 4": time-out with exit 0 and MERGED JSON, time-out with exit 0 and OPEN JSON, time-out with exit 1, exit 127, no exit code, exit 1 three times, exit 0 with no JSON, and JSON that does not parse as `PrInfo`. Sites of the same class left as `ship` has them (R9, non-goals): the view after the merge, the check-run read and the merge-state read.

### Guard sweep

Each guard was loosened in turn, the block was run, and the guard was restored.

| Guard | Loosened form | Test that failed |
|---|---|---|
| staged refusal before the commit | `if (false)` | acceptance 3 |
| `req.mode !== 'remote'` | `false` | acceptance 3 |
| `!req.candidateSha` | `false` | acceptance 3 (the line changes to `candidate undefined is not HEAD`) |
| `req.candidateSha !== head` | `false` | acceptance 3 |
| `!viewed.success` | `false` | acceptance 4 |
| `pr.number !== resumePr` | `false` | acceptance 4 |
| `pr.state === 'MERGED'` early end | `false` | acceptance 6 |
| `pr.state !== 'OPEN'` | removed | acceptance 4 |
| `pr.headRefOid !== head` | removed | acceptance 4 |
| `pr.baseRefName !== base` | removed | acceptance 4 |
| view through the repeating runner (`retrying(3)`) | `this.runner` | acceptance 4 and 5 |
| base sync skipped on a resume | sync always | acceptance 1, 2, 5 and 7 |
| push skipped on a resume | push always | acceptance 1, 2 and 7 |
| PR text skipped on a resume | `rewriteBody` always | acceptance 1, 2 and 7 |
| second base sync skipped on a resume | `if (settled.sync)` | acceptance 7 |
| timed-out view refused before its JSON is read (attempt 2) | `if (false)` | acceptance 4, the two exit-0 time-out rows |

### RED receipt

Commit 708474c0, `node --test --test-reporter=tap --test-name-pattern "T0-SHIP-CI-RESUME" tests/infra/github-ship.test.ts` on the base code, TEMP and TMP set to `D:\tmp\aidlc-red`, exit 1. The complete TAP output:

```text
TAP version 13
# Subtest: GitHubShipPath.resumeCi waits on the checks of a retained PR and merges it (T0-SHIP-CI-RESUME)
    # Subtest: acceptance 1: an OPEN PR at the candidate waits one poll for pending checks and merges, with no commit, sync, push or PR text call [R1] [R2] [R7] [R9]
    not ok 1 - acceptance 1: an OPEN PR at the candidate waits one poll for pending checks and merges, with no commit, sync, push or PR text call [R1] [R2] [R7] [R9]
      ---
      duration_ms: 4.8002
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-RESUME\\tests\\infra\\github-ship.test.ts:1968:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   undefined,
        +   undefined,
        +   undefined,
        +   []
        -   'merged',
        -   42,
        -   [
        -     '账号校验通过：个人账号 alice ✓',
        -     'PR #42',
        -     '[CI-GATE-WAIT] 1 pending: [{"name":"ci","conclusion":null,"status":"in_progress"}]',
        -     '[CI-GATE-PASS]',
        -     '[SAGA-DONE]'
        -   ],
        -   [
        -     7
        -   ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'merged'
        1: 42
        2:
          0: '账号校验通过：个人账号 alice ✓'
          1: 'PR #42'
          2: '[CI-GATE-WAIT] 1 pending: [{"name":"ci","conclusion":null,"status":"in_progress"}]'
          3: '[CI-GATE-PASS]'
          4: '[SAGA-DONE]'
        3:
          0: 7
      actual:
        3:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-RESUME/tests/infra/github-ship.test.ts:1970:12)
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
    # Subtest: acceptance 2: the CI gate, the merge and the view after it end as ship ends them [R9]
    not ok 2 - acceptance 2: the CI gate, the merge and the view after it end as ship ends them [R9]
      ---
      duration_ms: 4.962
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-RESUME\\tests\\infra\\github-ship.test.ts:1974:3'
      failureType: 'testCodeFailure'
      error: |-
        pending
        + actual - expected
        
          [
        +   'not a GhProbeError: TypeError: p.resumeCi is not a function',
        -   [
        -     'ci-timeout',
        -     '[CI-GATE-TIMEOUT] 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]'
        -   ],
            []
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          0: 'ci-timeout'
          1: '[CI-GATE-TIMEOUT] 1 pending checks: [{"name":"ci","conclusion":null,"status":"in_progress"}]'
        1:
      actual:
        0: 'not a GhProbeError: TypeError: p.resumeCi is not a function'
        1:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-RESUME/tests/infra/github-ship.test.ts:1983:52)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: acceptance 3: staged changes, mode local and a missing or other candidate refuse the resume with no commit and no later call [R3] [R10]
    not ok 3 - acceptance 3: staged changes, mode local and a missing or other candidate refuse the resume with no commit and no later call [R3] [R10]
      ---
      duration_ms: 3.2041
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-RESUME\\tests\\infra\\github-ship.test.ts:1988:3'
      failureType: 'testCodeFailure'
      error: |-
        The expression evaluated to a falsy value:
        
          assert.ok(ship.GITHUB_SHIP_FAILURES.includes('[SHIP-RESUME-REFUSED]'))
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected: true
      actual: false
      operator: '=='
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-RESUME/tests/infra/github-ship.test.ts:1989:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 4: an unreadable, closed or other retained PR refuses the resume naming PR 42 before any check read [R4] [R5] [R10]
    not ok 4 - acceptance 4: an unreadable, closed or other retained PR refuses the resume naming PR 42 before any check read [R4] [R5] [R10]
      ---
      duration_ms: 1.3355
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-RESUME\\tests\\infra\\github-ship.test.ts:2002:3'
      failureType: 'testCodeFailure'
      error: |-
        PR #42 unreadable: pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url failed (exit 1): fail
        + actual - expected
        
          [
        +   'not a GhProbeError: TypeError: p.resumeCi is not a function',
        +   [],
        +   []
        -   [
        -     'pr-failed',
        -     '[SHIP-RESUME-REFUSED] PR #42 unreadable: pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url failed (exit 1): fail'
        -   ],
        -   [
        -     'gh api user -q .login',
        -     'git add -A',
        -     'git diff --cached --quiet',
        -     'git rev-parse --verify HEAD',
        -     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url',
        -     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url',
        -     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
        -   ],
        -   [
        -     5000,
        -     5000
        -   ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          0: 'pr-failed'
          1: '[SHIP-RESUME-REFUSED] PR #42 unreadable: pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url failed (exit 1): fail'
        1:
          0: 'gh api user -q .login'
          1: 'git add -A'
          2: 'git diff --cached --quiet'
          3: 'git rev-parse --verify HEAD'
          4: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          5: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
          6: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
        2:
          0: 5000
          1: 5000
      actual:
        0: 'not a GhProbeError: TypeError: p.resumeCi is not a function'
        1:
        2:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-RESUME/tests/infra/github-ship.test.ts:2019:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 5: a view repeated once resumes after one 5000 wait, and the base is normalised as ship normalises it [R4] [R5] [R9]
    not ok 5 - acceptance 5: a view repeated once resumes after one 5000 wait, and the base is normalised as ship normalises it [R4] [R5] [R9]
      ---
      duration_ms: 1.1272
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-RESUME\\tests\\infra\\github-ship.test.ts:2023:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   undefined,
        +   []
        -   'merged',
        -   [
        -     5000
        -   ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'merged'
        1:
          0: 5000
      actual:
        1:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-RESUME/tests/infra/github-ship.test.ts:2025:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 6: a MERGED retained PR ends the resume as merged with no check read and no merge [R6]
    not ok 6 - acceptance 6: a MERGED retained PR ends the resume as merged with no check read and no merge [R6]
      ---
      duration_ms: 1.2146
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-RESUME\\tests\\infra\\github-ship.test.ts:2030:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   undefined,
        +   undefined,
        +   undefined,
        +   []
        -   'merged',
        -   42,
        -   [
        -     '账号校验通过：个人账号 alice ✓',
        -     'PR #42 already MERGED',
        -     '[SAGA-DONE]'
        -   ],
        -   [
        -     'gh api user -q .login',
        -     'git add -A',
        -     'git diff --cached --quiet',
        -     'git rev-parse --verify HEAD',
        -     'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
        -   ]
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 'merged'
        1: 42
        2:
          0: '账号校验通过：个人账号 alice ✓'
          1: 'PR #42 already MERGED'
          2: '[SAGA-DONE]'
        3:
          0: 'gh api user -q .login'
          1: 'git add -A'
          2: 'git diff --cached --quiet'
          3: 'git rev-parse --verify HEAD'
          4: 'gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url'
      actual:
        3:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-RESUME/tests/infra/github-ship.test.ts:2032:12)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    # Subtest: acceptance 7: a refused merge for which ship syncs the base again ends with [SHIP-MERGE-FAIL] naming PR 42 and the state, without the sync [R8]
    not ok 7 - acceptance 7: a refused merge for which ship syncs the base again ends with [SHIP-MERGE-FAIL] naming PR 42 and the state, without the sync [R8]
      ---
      duration_ms: 1.3822
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-RESUME\\tests\\infra\\github-ship.test.ts:2035:3'
      failureType: 'testCodeFailure'
      error: |-
        PR #42 mergeable CONFLICTING: refused
        + actual - expected
        
          [
        +   'not a GhProbeError: TypeError: p.resumeCi is not a function',
        -   [
        -     'merge-failed',
        -     '[SHIP-MERGE-FAIL] PR #42 mergeable CONFLICTING: refused'
        -   ],
            []
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0:
          0: 'merge-failed'
          1: '[SHIP-MERGE-FAIL] PR #42 mergeable CONFLICTING: refused'
        1:
      actual:
        0: 'not a GhProbeError: TypeError: p.resumeCi is not a function'
        1:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-RESUME/tests/infra/github-ship.test.ts:2046:14)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Suite.processPendingSubtests (node:internal/test_runner/test:744:7)
      ...
    1..7
not ok 1 - GitHubShipPath.resumeCi waits on the checks of a retained PR and merges it (T0-SHIP-CI-RESUME)
  ---
  duration_ms: 54.4885
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-RESUME\\tests\\infra\\github-ship.test.ts:1928:1'
  failureType: 'subtestsFailed'
  error: '7 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..1
# tests 7
# suites 1
# pass 0
# fail 7
# cancelled 0
# skipped 0
# todo 0
# duration_ms 507.1059
```

## PR summary

### What
`GitHubShipPath` gets `resumeCi(req, prNumber)`. It waits again for the checks of a retained pull request and merges it. It makes no commit, push, PR creation or PR text edit.

### Why / Intent
Issue 614: a CI wait that ends with checks still pending stops the card, and the card is replaced. This is card 1 of 2; card 2 stores a CI wait and calls this entry. Raising `github.ciTimeoutMs` was the option not taken.

### How / Behaviour
`ship` and `resumeCi` both call one private `run`; `resumeCi` passes the PR number. Read `src/delivery/github-ship.ts` first, then `src/delivery/ship.ts`, then the new test block.
The resume refuses staged changes, a mode other than remote and a candidate that is not HEAD, with `[SHIP-RESUME-REFUSED]`. It reads the PR with `gh pr view` and the repeats of card T0-SHIP-CALL-RETRY. It refuses an unreadable, CLOSED or other PR, and ends a MERGED one as merged. It skips the base sync, the push and the PR text. A refused merge that `ship` would sync again ends with `[SHIP-MERGE-FAIL]`.

### System impact
No caller uses `resumeCi` yet, so the loop behaves as before. `ship` makes the same calls and returns the same results.
CLI/API/state compatibility: `ShipPath` gets an optional member. `classifyShipOutput` reads `[SHIP-RESUME-REFUSED]` as `pr-failed`. No command, option or stored record changes.
Performance and resource lifetime: a resume makes fewer calls than a ship. It starts no new process kind.
Concurrency and locking: Not applicable: the method takes no lock, and no caller runs it yet.

### Security
Permissions and trust boundaries: the resume uses the same `gh` and `git` calls as `ship`, with fewer remote effects.
Untrusted input: the PR view is parsed with the `PrInfo` schema. Every failure detail is flattened and encoded once, as in `ship`.
Secrets and personal data: none reach the output. The output names the PR number, the head and the base.
Dependency changes: Not applicable: no package changes.

### Tests and review
Seven new subtests cover acceptance items 1 to 8. They use scripted `gh` and `git` runners and never call GitHub.
Failure cases: pending, unreadable and red checks, a merge time-out, an open or failing view after the merge, each refusal and each refused-merge state.
Evidence and verification limits: the card's DoD passed on Windows 11 with Node 22. The full suite and the build run in CI.

### Risk
Low. The new path has no caller, and the existing tests of `ship` pass unchanged.
Failure and detection: a wrong refusal prints `[SHIP-RESUME-REFUSED]` with its reason, classified as `pr-failed`.
Rollback and state recovery: revert the commit. The change writes no new state.

### Ownership
Card T0-SHIP-CI-RESUME, goal g-20261206061214-6479a4, issue 614.

### Docs
`docs/ARCHITECTURE.md`, the `ShipPath` line and the `GitHubShipPath` item. `changelog.d/T0-SHIP-CI-RESUME.md`.
