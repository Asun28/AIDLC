---
id: T1-SHIP-DRAFT-READY
title: The pull request listing of GhProbe asks for isDraft and resolvePr reports an open draft; ship marks a draft pull request ready after the CI gate and before the merge, ends with [SHIP-MERGE-FAIL] when that call fails, and checks mergeBy again before the merge
status: merged
branch: T1-SHIP-DRAFT-READY
worktree: D:\wt\AIDLC\T1-SHIP-DRAFT-READY
plan_ref: plans/execution-gate.md#7-task-split-dependencies-and-parallel-windows
allow_paths:
  - src/probes/gh.ts
  - src/delivery/github-ship.ts
  - tests/infra/github-ship-draft-ready.test.ts
  - tests/infra/gh.test.ts
  - tests/infra/github-ship.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T1-SHIP-DRAFT-READY.md
  - specs/tasks/T1-SHIP-DRAFT-READY.md
dod_command: npm run typecheck && node --test tests/infra/github-ship-draft-ready.test.ts tests/infra/gh.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-scan.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/pr-summary.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/surface/budget-doc.test.ts tests/infra/update-json.test.ts tests/surface/prose.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
requirements:
  - R1. `GhProbe.prsForBranch` (src/probes/gh.ts:99-109) shall pass `number,state,headRefOid,baseRefName,mergedAt,url,isDraft` after `--json` in both of its `gh pr list` calls, and `PrListEntry` (gh.ts:12-19) shall gain the optional field `isDraft?: boolean`.
  - R2. `GhProbe.resolvePr` (gh.ts:112) shall return `draft: true` beside `pr` when it resolves the one open pull request of the listing and that entry has `isDraft` true; every other result has no `draft` key, and `PrInfo` (src/core/types.ts:852-861) does not change.
  - R3. WHEN the reconciliation of `ship` (`views.resolvePr`, src/delivery/github-ship.ts:469) gave `draft: true`, `ship` shall run `gh pr ready <number> --repo <repository>` once in the worktree (120 s bound capped as its other `gh` calls by `limit`, tree kill, no retry) after `[CI-GATE-PASS]` (:581) and the `mergeBy` check after it (:585), and before the first merge call (:586); a ship whose pull request is no draft, a ship that created its pull request itself, and `resumeCi` run no `gh pr ready`.
  - R4. IF that `gh pr ready` exits non-zero, times out or ends without an exit code, THEN `ship` shall fail with `[SHIP-MERGE-FAIL]` and a detail that names the pull request, `gh pr ready` and what the call gave (its stderr, the timeout, or the missing exit code), run no merge call, write no merge token and return the pull request number.
  - R5. IF `mergeBy` is reached when that `gh pr ready` has exited 0, THEN `ship` shall end through `tooLate` (:584) with the detail suffix `; gh pr ready exited 0`, so the failure line is `[CI-GATE-TIMEOUT] mergeBy <mergeBy> reached before gh pr merge <number>; gh pr ready exited 0` (class `ci-timeout`), with the pull request number, no merge call and no merge token.
  - R6. docs/ARCHITECTURE.md (Ship path adapters), docs/OPERATIONS.md (Ship gates) and the new changelog.d/T1-SHIP-DRAFT-READY.md shall carry the texts of Acceptance detail 2.
  - R7. The five existing test lines that pin the old `--json` value of `gh pr list` (tests/infra/gh.test.ts:302, tests/infra/github-ship.test.ts:1906, :2089, :2217 and :2218) shall each change only by `,isDraft` inserted directly after `mergedAt,url`; every other line of an existing test file stays as it is.
acceptance:
  - 1. tests/infra/github-ship-draft-ready.test.ts (new), test "T1-SHIP-DRAFT-READY acceptance 1 - resolvePr reports an open draft, and both listing calls ask for isDraft". `resolvePr` on a listing with one `OPEN` entry gives `draft: true` for `isDraft: true` and no `draft` key for `isDraft: false` and for an entry without the field; a `MERGED` entry with `isDraft: true` gives no `draft` key; with a first page of 100 entries both recorded `gh pr list` calls carry `number,state,headRefOid,baseRefName,mergedAt,url,isDraft` after `--json`. Fails on main. [R1] [R2] [dod arm 2]
  - 2. Same file, "T1-SHIP-DRAFT-READY acceptance 2 - ship marks a draft pull request ready after the CI gate and before the merge, and only a draft". The ship of Acceptance detail 1 on a listing with one `OPEN` entry number 7 and `isDraft: true` gives outcome `merged`, and the recorded commands hold `gh pr ready 7 --repo o/r` once, after the last `gh api repos/o/r/commits/` read and before `gh pr merge 7`; the same ship with `isDraft: false`, with no `isDraft`, and with an empty listing (the pull request it creates) records no `gh pr ready`. Fails on main (no such call). [R3] [dod arm 2]
  - 3. Same file, "T1-SHIP-DRAFT-READY acceptance 3 - a gh pr ready that fails or times out ends the ship before the merge". Rows - exit 1 with stderr `not allowed`; `timedOut` true; `exitCode` null. Each gives outcome `merge-failed`, the sentinel `[SHIP-MERGE-FAIL]`, `prNumber` 7 and a failure text that holds `gh pr ready` (and `not allowed` in the first row); no `gh pr merge` is recorded, no merge token is written, and the output holds no `[SHIP-EFFECT-UNKNOWN]`. Fails on main. [R4] [dod arm 2]
  - 4. Same file, "T1-SHIP-DRAFT-READY acceptance 4 - mergeBy is checked again after gh pr ready and before the merge". The ship of Acceptance detail 1 on the draft listing of acceptance 2, with `Date` mocked by `t.mock.timers.enable({ apis: ['Date'], now: T0 })` (T0 `2026-12-06T00:00:00.000Z`, as tests/infra/github-ship.test.ts:2080-2101) and a runner that advances the mocked clock by 90 s on `gh pr ready` only. (a) `mergeBy` T0 plus 60 s - outcome `ci-timeout`, the line `[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached before gh pr merge 7; gh pr ready exited 0` directly before `[SAGA-FAIL]`, `prNumber` 7, one `gh pr ready 7 --repo o/r`, no `gh pr merge` and no merge token. (b) `mergeBy` T0 - the line `[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:00.000Z reached before gh pr merge 7` and no `gh pr ready` recorded. (c) `mergeBy` `2999-01-01T00:00:00.000Z` - outcome `merged`, `gh pr ready` before `gh pr merge 7`. Fails on main for (a) and (c); (b) passes on main and with this card. [R3] [R5] [dod arm 2]
  - 5. tests/infra/gh.test.ts (its :25 deep-equals a resolved open pull request and :30 an empty result; :302 is one of the five lines of R7), tests/infra/github-ship.test.ts (its :1288-1300 pins the header comment of github-ship.ts and the chain text of the docs; :1906, :2089, :2217 and :2218 are lines of R7), tests/infra/github-ship-scan.test.ts, tests/infra/github-ship-merge-refused.test.ts, tests/infra/github-ship-account.test.ts, tests/infra/github-ship-sentinels.test.ts, tests/infra/pr-summary.test.ts, tests/scenarios/ship-effect-unknown.test.ts, tests/scenarios/ship-failure-text.test.ts, tests/scenarios/journal-owed.test.ts, tests/scenarios/review-rule-ship.test.ts, tests/scenarios/t0-flow.test.ts, the two tests that pin the end of the Ship gates section of docs/OPERATIONS.md (tests/scenarios/review-release.test.ts:798-801 and tests/scenarios/review-resolve.test.ts:995-997), tests/surface/budget-doc.test.ts (:31 reads github-ship.ts for budget sentinels), tests/infra/update-json.test.ts (:230-239, the one `Atomics.wait` of github-ship.ts), tests/surface/prose.test.ts and tests/surface/templates.test.ts pass, with the five lines of R7 as the only changed lines of an existing test file. [R1] [R2] [R6] [R7] [dod arm 2]
  - 6. `git diff` against the base shows, in tests/infra/gh.test.ts and tests/infra/github-ship.test.ts, exactly the five changed lines of R7, each equal to its base line with `,isDraft` inserted directly after `mergedAt,url`, and no other change in an existing test file; and no change to `PrInfo`, src/core/types.ts, `prView` or its `--json` list, `ShipOutcomeClass`, `SENTINEL_MAP`, `classifyShipOutput`, the header comment of github-ship.ts, `scanCandidate`, or a `publish` method (reviewer-verified against the diff). [R2] [R3] [R7]
  - 7. docs/ARCHITECTURE.md and docs/OPERATIONS.md carry the texts of Acceptance detail 2, and changelog.d/T1-SHIP-DRAFT-READY.md holds the entry of Acceptance detail 2 followed by one line feed (reviewer-verified against the diff); tests/surface/changelog-fragments.test.ts passes with the new file. [R6] [dod arm 2]
depends_on: [T1-SHIP-SCAN, T1-CHANGELOG-FRAGMENTS]
budget: 150
tdd: true
sweep: "Main at 14d0be5a. Origin - R6 to R8 and acceptance 5 to 7 of T1-SHIP-PUBLISH, split off by the owner on 2026-12-07, with the `mergeBy` check of R5 added (Codex review of the split). Draft state - `PrListEntry` (gh.ts:12-19), `PrInfo` (types.ts:852-861), `resolvePr` (gh.ts:112-127) and `prView` (gh.ts:129-135) carry no `isDraft`; `gh pr list --json` and `gh pr view --json` list the field `isDraft`, and `gh pr ready [<number>] --repo` exists (read from the help of the gh on the owner's machine for T1-SHIP-PUBLISH, 2026-11-17); `mergeStateStatus` has a `DRAFT` value (gh.ts:63) that `ship` reads only after a refused merge. The field is returned as `draft` beside `pr`, so `PrInfo`, the persisted `CardRun.pr` and types.ts do not change, `ship` still parses `resolved.pr` with `PrInfo` (github-ship.ts:479), and gh.test.ts:25 and :30 still deep-equal. Pins - `git grep -n 'mergedAt,url' -- tests` finds exactly the five lines of R7; `scriptedRunner` matches by prefix (src/probes/exec.ts:402-405), so every other scripted `gh pr list` key still matches. Order in `ship` - `[CI-GATE-PASS]` :581, the merge argv :582, `tryMerge` :583, `tooLate` :584, the `mergeBy` check :585, the first merge call :586; the merge retry after a refusal checks `mergeBy` again (:602). Without R5 a `gh pr ready` that ends after `mergeBy` would be followed by a merge, against the rule of T0-SHIP-CI-MERGE-BY that no `gh pr merge` starts once `mergeBy` is reached. The runner sets `mergeBy` only on `resumeCi` (src/loop/card-runner.ts:2021), which runs no `gh pr ready`, so in the loop today R5 guards a `ship` call that sets `mergeBy` itself. What a failed ready becomes - `[SHIP-MERGE-FAIL]` is class `merge-failed` (src/delivery/ship.ts:82); with no conflict diagnostic the runner stops the card with reason `tool` (card-runner.ts:3779-3812), as for a refused merge. `[SHIP-EFFECT-UNKNOWN]` is not used for it: after a `gh pr ready` that did not return no merge call has run, so the merge is known not to have happened, and a pull request the call did mark ready is found as no draft by the next ship. Callers - `git grep -l GitHubShipPath -- tests` finds 11 test files; their listings are `[]` or carry no `isDraft`, so none reaches `gh pr ready`. No path opens a draft today; card T1-SHIP-PUBLISH adds one, and this card does not need it. Doc position - the new OPERATIONS paragraph follows the paragraph `Merge deadline (card T0-SHIP-CI-MERGE-BY).` (:853), away from the end of Ship gates that tests/scenarios/review-release.test.ts:798-801 and tests/scenarios/review-resolve.test.ts:995-997 pin, and away from the place after the paragraph `Secret scan before the push` (:861) where T1-SHIP-PUBLISH adds its paragraph. No test pins the GitHubShipPath chain text of docs/ARCHITECTURE.md:242 that detail 2 changes; tests/infra/github-ship.test.ts:1292 pins `base sync, push, PR` and `read-only PR reconciliation` in it, which stay."
forbid:
  - `gh pr ready` before `[CI-GATE-PASS]` or before the `mergeBy` check at :585, on a pull request that is no draft, in `resumeCi`, with `--undo`, more than once in a ship, or as a shell string
  - a merge call after a `gh pr ready` that failed, timed out or ended without an exit code, or after one that exited 0 without the `mergeBy` check of R5
  - `[SHIP-EFFECT-UNKNOWN]` or a new sentinel for a `gh pr ready` that failed; a new `ShipOutcomeClass`, or a change to `SENTINEL_MAP` or `classifyShipOutput`
  - a change to src/core/types.ts, `PrInfo`, the stored `CardRun`, `prView` or its `--json` list
  - a change to a line of tests/infra/gh.test.ts or tests/infra/github-ship.test.ts other than `,isDraft` inserted directly after `mergedAt,url` on the five lines of R7; a change to any other existing test file
  - a change to `scanCandidate`, a `publish` method, or the header comment of github-ship.ts
  - a change to the R3 policy, REVIEW.md, the review allowances or the card state precedence in src/core/card-machine.ts
  - `Date.now()` or a temporary directory outside `tmpDir` in the new test file, or a process left running
non_goals:
  - `publish` and the draft pull request it opens (T1-SHIP-PUBLISH); this card does not depend on it, and until it lands a draft reaches `ship` only when a person opened one for the branch
  - a draft in `resumeCi`; it reads the retained pull request with `prView`, whose `--json` list has no `isDraft` and is pinned by five more test lines (tests/infra/gh.test.ts:309, tests/infra/github-ship.test.ts:1911, :1955, :2086, :2156), so it runs no `gh pr ready`; how GitHub answers its merge of a draft was not verified for this card, and a follow-up issue records the gap before T1-SHIP-PUBLISH-WIRE makes drafts common
  - a pull request that stops being a draft between the reconciliation and the CI gate; `gh pr ready` runs on what the reconciliation read, and R4 applies to what it returns (what gh answers for a pull request that is already ready was not verified for this card)
  - converting a pull request back to a draft, closing a draft whose card stops, or deleting the pushed branch
  - local mode, which has no pull request
  - the header comment of github-ship.ts (pinned by tests/infra/github-ship.test.ts:1296) and README.md:10, which name no draft step
hygiene: "Line numbers are from main at 14d0be5a; read them again at PREPARE. The new test file has its own fixture (a temporary root with `wt/T1-A/.review` and the verdict file of detail 1, as `fixture` of tests/infra/github-ship.test.ts:36-44, and a scripted runner with the entries of `runnerWith`, :46-70, that a remote ship needs) and records every command as one string. RED first - the new file and the five lines of R7 in one commit; the five lines fail on main by their changed value. If T1-SHIP-PUBLISH merges first, its tests/infra/github-ship-publish.test.ts asserts the `--json` flag of the listing and not its value, so this card changes no line of it; CI runs it. If the candidate goes past 150 changed lines, stop and ask before cutting a test. Revert table before the first review, each a scratch change restored afterwards - `isDraft` dropped from the second listing call (1 red); `draft` returned for a merged entry (1 red); `gh pr ready` moved before the CI gate (2 red); `gh pr ready` run for a pull request that is no draft (2 red); the merge run after a failed ready (3 red); a timed-out ready reported as `[SHIP-EFFECT-UNKNOWN]` (3 red); the `mergeBy` check of R5 dropped (4 red on row a); `gh pr ready` moved before the `mergeBy` check at :585 (4 red on row b)."
---

# T1-SHIP-DRAFT-READY

## Deliverable
The pull request listing reports a draft, and `ship` marks a draft pull request ready after the CI gate passes and before the merge. A ready call that fails ends the ship before any merge call. A `mergeBy` reached during the ready call ends the ship before the merge call.

## Why
GitHub does not merge a draft. Card T1-SHIP-PUBLISH opens a draft pull request at the R3 request (owner decision of 2026-11-16, `intent/execution-gate.md`, proposed outcome 3), so `ship` must mark it ready before its merge, and only after `[CI-GATE-PASS]`: the R3 verdict is still read at the start of `ship` (github-ship.ts:431), before any of this. Spec `specs/execution-gate.md` R5, R6 and R9.

Owner decision of 2026-12-07: T1-SHIP-PUBLISH is split. The `isDraft` field changes the `--json` list of `gh pr list`, which five existing test lines pin, and T1-SHIP-PUBLISH forbids changing an existing test line. This card holds the field, the ready step and the five pin edits, each limited to `,isDraft`.

The Codex review of the split found that `ship` checks `mergeBy` before the place of the ready call and merges after it without a second check. R5 adds that check, with the outcome the existing check gives.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship-draft-ready.test.ts tests/infra/gh.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-scan.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/github-ship-account.test.ts tests/infra/github-ship-sentinels.test.ts tests/infra/pr-summary.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/surface/budget-doc.test.ts tests/infra/update-json.test.ts tests/surface/prose.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: dod arm 1 is `npm run typecheck`, dod arm 2 is the `node --test` command; every acceptance test above passes, and the five lines of R7 are the only changed lines of an existing test file.

## Acceptance detail

### 1. The ship of acceptance 2 to 4
A `GitHubShipPath` with `repository: 'o/r'`, `sleep: () => {}`, no `secretScan`, a worktree root holding `T1-A` with the verdict file `{ verdict: 'pass', reasons: [], sha: <40 a> }` at `.review/T1-A.json`, and a runner that records each call as `command` and its arguments joined by one space, then answers from a `scriptedRunner`: the login `alice`, the commit and the base sync answers of `runnerWith` (tests/infra/github-ship.test.ts:46-70: `git add -A`, `git diff --cached --quiet`, `git commit`, HEAD 40 `a`, the fetch, the base resolve, the merge-tree), `gh pr list` giving the listing of the test, `git push` exiting 0, `gh pr create` printing `https://github.com/o/r/pull/42`, `gh api repos/o/r/commits` giving one completed successful check run, `gh pr ready` and `gh pr merge` exiting 0, and `gh pr view` giving state `MERGED` with head 40 `a`. The request is `{ cardId: 'T1-A', base: 'main', mode: 'remote' }`, with `mergeBy` in acceptance 4.

### 2. The document texts
docs/ARCHITECTURE.md, Ship path adapters: in the `GitHubShipPath` bullet (:242) the chain "CI check runs green, squash merge matching the head commit, merge token" becomes "CI check runs green, `gh pr ready` for a pull request that is a draft (card T1-SHIP-DRAFT-READY), squash merge matching the head commit, merge token".

docs/OPERATIONS.md, Ship gates: one new paragraph directly after the paragraph that starts `Merge deadline (card T0-SHIP-CI-MERGE-BY).` (:853), with one empty line before and after: "Draft pull requests at the merge (card T1-SHIP-DRAFT-READY). The pull request listing of the reconciliation asks for `isDraft`. A ship whose pull request is a draft runs `gh pr ready <number>` after the CI gate passes and before the merge; when that call fails or times out the ship ends with `[SHIP-MERGE-FAIL]` before any merge call, which stops the card with reason `tool` as a refused merge does. After a `gh pr ready` that exits 0 the ship checks `mergeBy` again, and once it is reached the ship ends with `[CI-GATE-TIMEOUT]` before any merge call. `resumeCi` reads no draft state and runs no `gh pr ready`."

changelog.d/T1-SHIP-DRAFT-READY.md (new), this one line and one line feed: "- T1-SHIP-DRAFT-READY: the `github` ship path asks its pull request listing for `isDraft`, and `ship` runs `gh pr ready` on a pull request that is a draft after the CI gate passes and before the merge; a call that fails or times out ends the ship with `[SHIP-MERGE-FAIL]` before any merge call, and a `mergeBy` reached by the end of the call ends it with `[CI-GATE-TIMEOUT]` before the merge call."

## PR summary

### What
The pull request listing of `GhProbe` now asks GitHub for `isDraft`, and `resolvePr` reports one open draft. `ship` runs `gh pr ready` on a draft after the CI gate passes and before the merge.

### Why / Intent
GitHub does not merge a draft pull request. Card T1-SHIP-PUBLISH opens drafts, so `ship` must mark them ready (spec specs/execution-gate.md R5, R6 and R9).

### How / Behaviour
`resolvePr` returns `draft: true` beside `pr` for an open draft; `PrInfo` does not change. After `[CI-GATE-PASS]` and the `mergeBy` check, `ship` runs `gh pr ready <number> --repo <repository>` once. A call that fails, times out or ends without an exit code ends the ship with `[SHIP-MERGE-FAIL]`. After a call that exits 0, `ship` checks `mergeBy` again. Read `src/probes/gh.ts`, then `src/delivery/github-ship.ts` and the new test file.

### System impact
CLI/API/state compatibility: `resolvePr` gains an optional `draft` key. The stored card run and `PrInfo` do not change.
Performance and resource lifetime: a draft ship makes one more `gh` call, bounded at 120 seconds with a tree kill.
Concurrency and locking: Not applicable: the change adds no shared state and takes no lock.

### Security
Permissions and trust boundaries: `gh pr ready` uses the same account and repository as the merge.
Untrusted input: the stderr of `gh pr ready` is flattened and encoded as every other failure detail.
Secrets and personal data: Not applicable: the change reads and writes no secret.
Dependency changes: Not applicable: no package is added or changed.

### Tests and review
`tests/infra/github-ship-draft-ready.test.ts` adds acceptance tests 1 to 4. Five existing test lines gain `,isDraft` in the pinned `--json` list.
Failure cases: a ready call that exits 1, times out or ends without an exit code, and a `mergeBy` reached during the call.
Evidence and verification limits: the DoD ran green in the card worktree on Windows. The real `gh pr ready` was not run. The full suite and the build run in CI.

### Risk
Low: the new call runs only for an open draft found by the reconciliation.
Failure and detection: a failed ready stops the card with reason `tool` and names `gh pr ready` in the failure text.
Rollback and state recovery: revert the commit. A pull request already marked ready stays ready.

### Ownership
Card T1-SHIP-DRAFT-READY, plan plans/execution-gate.md.

### Docs
`docs/ARCHITECTURE.md` Ship path adapters, `docs/OPERATIONS.md` Ship gates, and `changelog.d/T1-SHIP-DRAFT-READY.md`.

## Attempt evidence

RED commit 2cc63664: acceptance 1 to 4 failed by assertion; the five R7 pin lines failed 4 existing tests by their changed value.

| Item | Proof | Result |
|---|---|---|
| 1 | github-ship-draft-ready.test.ts acceptance 1 | pass |
| 2 | github-ship-draft-ready.test.ts acceptance 2 | pass |
| 3 | github-ship-draft-ready.test.ts acceptance 3 | pass |
| 4 | github-ship-draft-ready.test.ts acceptance 4 | pass |
| 5 | the DoD files, with the five R7 lines as the only changed lines of an existing test file | pass |
| 6 | `git diff origin/main -- tests src/core` read: five lines, each with `,isDraft` after `mergedAt,url` | pass |
| 7 | changelog-fragments.test.ts; doc texts compared with Acceptance detail 2 | pass |

Guard sweep (each loosened form run against github-ship-draft-ready.test.ts, then restored):

| Guard | Loosened form | Red test |
|---|---|---|
| `isDraft` in the search listing call | dropped | acceptance 1 |
| `draft` only for the open entry | also for a merged entry | acceptance 1 |
| `if (draft)` before `gh pr ready` | any pull request | acceptance 2 |
| `draft` from `resolved.draft` | any resolved pull request | acceptance 2 |
| ready after the CI gate | before the CI gate | acceptance 2, 3, 4 |
| ready after the first `mergeBy` check | before it | acceptance 3, 4 |
| return on a failed ready | merge goes on | acceptance 3 |
| timed-out ready is `[SHIP-MERGE-FAIL]` | `[SHIP-EFFECT-UNKNOWN]` | acceptance 3 |
| timed-out ready with exit 0 fails | time-out ignored | acceptance 3 |
| second `mergeBy` check | dropped | acceptance 4 |

equivalent: the `unfinished` check for a missing exit code. Without it, `exitCode !== 0` still fails the ship with `exit null`; only the detail wording differs, and acceptance 3 asserts `gh pr ready` in the text.
