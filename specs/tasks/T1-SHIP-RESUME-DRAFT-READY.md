---
id: T1-SHIP-RESUME-DRAFT-READY
title: The view of the retained pull request asks for isDraft, and resumeCi marks a draft ready with the ready step of T1-SHIP-DRAFT-READY, its failure rule and its mergeBy re-check
status: merged
branch: T1-SHIP-RESUME-DRAFT-READY
worktree: D:\wt\AIDLC\T1-SHIP-RESUME-DRAFT-READY
plan_ref: plans/execution-gate.md#7-task-split-dependencies-and-parallel-windows
allow_paths:
  - src/probes/gh.ts
  - src/delivery/github-ship.ts
  - tests/infra/github-ship-resume-draft-ready.test.ts
  - tests/infra/gh.test.ts
  - tests/infra/github-ship.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T1-SHIP-RESUME-DRAFT-READY.md
  - specs/tasks/T1-SHIP-RESUME-DRAFT-READY.md
dod_command: npm run typecheck && node --test tests/infra/github-ship-resume-draft-ready.test.ts tests/infra/github-ship-draft-ready.test.ts tests/infra/gh.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-scan.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/pr-summary.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/narration-quote.test.ts tests/scenarios/audit.test.ts tests/scenarios/followup-issue.test.ts tests/surface/verifier.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/surface/budget-doc.test.ts tests/infra/update-json.test.ts tests/surface/prose.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
requirements:
  - R1. `GhProbe.prView` (src/probes/gh.ts:129-135) shall pass `number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url,isDraft` after `--json`, and the value it returns shall not change - it carries no `draft` or `isDraft` key, so `PrInfo` (src/core/types.ts:852) and every caller of `prView` read the same value as before.
  - R2. `GhProbe` shall gain the method `prViewDraft(repo, number, cwd?)`, which makes the one call of `prView` and returns `{ pr, draft: true }` when the view has `isDraft` exactly `true`, else `{ pr }` with no `draft` key, `pr` being the value `prView` returns for that view; `prView` returns the `pr` of `prViewDraft`.
  - R3. `resumeCi` shall read the retained pull request (src/delivery/github-ship.ts:508) with `prViewDraft` through the same `views` probe (:461, the same repeats and the same refusal of a timed-out read), parse its `pr` as today (:512), and WHEN that view gave `draft: true` and the resume reaches the merge, run the ready step of T1-SHIP-DRAFT-READY R3 at the same place as `ship` - after `[CI-GATE-PASS]` (:636) and the `mergeBy` check after it (:640), before the first merge call (:641); a resume whose view gave no `draft` key, and one that ends at a MERGED view (:515-518), runs no `gh pr ready`.
  - R4. IF that `gh pr ready` of a resume exits non-zero, times out or ends without an exit code, THEN `resumeCi` shall end as T1-SHIP-DRAFT-READY R4 ends `ship` - `[SHIP-MERGE-FAIL]` with a detail that names the pull request, `gh pr ready` and what the call gave, no merge call, no merge token, and the pull request number.
  - R5. IF `mergeBy` is reached when that `gh pr ready` of a resume has exited 0, THEN `resumeCi` shall end through the re-check of T1-SHIP-DRAFT-READY R5 - the line `[CI-GATE-TIMEOUT] mergeBy <mergeBy> reached before gh pr merge <number>; gh pr ready exited 0`, class `ci-timeout`, the pull request number, no merge call and no merge token.
  - R6. docs/ARCHITECTURE.md (the `resumeCi` sentences of the `GitHubShipPath` bullet), docs/OPERATIONS.md (the paragraph `Draft pull requests at the merge (card T1-SHIP-DRAFT-READY).` of Ship gates) and the new changelog.d/T1-SHIP-RESUME-DRAFT-READY.md shall carry the texts of Acceptance detail 2.
  - R7. The five existing test lines that pin the old `--json` value of `prView` (tests/infra/gh.test.ts:309, tests/infra/github-ship.test.ts:1939, :1983, :2114 and :2184) shall each change only by `,isDraft` inserted directly after `mergeCommit,url`; every other line of an existing test file stays as it is.
acceptance:
  - 1. tests/infra/github-ship-resume-draft-ready.test.ts (new), test "T1-SHIP-RESUME-DRAFT-READY acceptance 1 - the retained pull request view asks for isDraft, and a resume marks a draft ready after the CI gate and before the merge, and only a draft". (a) `new GhProbe(<scripted view with isDraft true>).prView('o/r', 42)` has no `draft` or `isDraft` key, and `prViewDraft` on the same view gives `{ pr: <that value>, draft: true }`; on a view with `isDraft: false` it gives `{ pr }` with no `draft` key. (b) The resume of Acceptance detail 1 with a view that has `isDraft: true` gives outcome `merged`; the recorded commands hold the view `gh pr view 42 --repo o/r --json number,state,mergedAt,headRefOid,baseRefName,mergeCommit,url,isDraft` twice, the first before the first `gh api repos/o/r/commits/` read (github-ship.ts:508) and the second after `gh pr merge 42` (:671), and `gh pr ready 42 --repo o/r` exactly once, after the last `gh api repos/o/r/commits/` read and before `gh pr merge 42`. (c) The same resume with `isDraft: false` and with no `isDraft` gives `merged` and records no `gh pr ready`; a first view `MERGED` with `isDraft: true` gives `merged` with no check read and no `gh pr ready`. Fails on the base, main with T1-SHIP-DRAFT-READY merged (no field, no method, no call). [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, "T1-SHIP-RESUME-DRAFT-READY acceptance 2 - a gh pr ready of a resume that fails or times out ends the resume before the merge". The draft resume of acceptance 1 (b) with `gh pr ready` answering, row by row - exit 1 with stderr `not allowed`; `timedOut` true; `exitCode` null. Each gives outcome `merge-failed`, the sentinel `[SHIP-MERGE-FAIL]`, `prNumber` 42 and a failure text that holds `gh pr ready` (and `not allowed` in the first row); no `gh pr merge` is recorded, no merge token is written, and the output holds no `[SHIP-EFFECT-UNKNOWN]`. Fails on the base. [R3] [R4] [dod arm 2]
  - 3. Same file, "T1-SHIP-RESUME-DRAFT-READY acceptance 3 - a resume checks mergeBy again after gh pr ready and before the merge". The draft resume of acceptance 1 (b), with `Date` mocked by `t.mock.timers.enable({ apis: ['Date'], now: T0 })` (T0 `2026-12-06T00:00:00.000Z`, as tests/infra/github-ship.test.ts:2080 and :2100-2101) and a runner that advances the mocked clock by 90 s on `gh pr ready` only. (a) `mergeBy` T0 plus 60 s - outcome `ci-timeout`, the line `[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:01:00.000Z reached before gh pr merge 42; gh pr ready exited 0` directly before `[SAGA-FAIL]`, `prNumber` 42, one `gh pr ready 42 --repo o/r`, no `gh pr merge` and no merge token. (b) `mergeBy` T0 - the line `[CI-GATE-TIMEOUT] mergeBy 2026-12-06T00:00:00.000Z reached before gh pr merge 42` and no `gh pr ready` recorded. (c) `mergeBy` `2999-01-01T00:00:00.000Z` - outcome `merged`, `gh pr ready` before `gh pr merge 42`. Fails on the base for (a) and (c); (b) passes on the base and with this card. [R3] [R5] [dod arm 2]
  - 4. tests/infra/github-ship-draft-ready.test.ts (the `ship` tests of T1-SHIP-DRAFT-READY), tests/infra/gh.test.ts (:74-89 resolve a retained pull request through `prView`; :309 is a line of R7), tests/infra/github-ship.test.ts (the `resumeCi` tests :1950-2073, :2075-2147 and :2149-2210, whose views carry no `isDraft`; :1939, :1983, :2114 and :2184 are lines of R7), tests/infra/github-ship-scan.test.ts, tests/infra/github-ship-merge-refused.test.ts, tests/infra/pr-summary.test.ts, the scenario tests that script `gh pr view` for the runner's own `prView` calls (src/loop/card-runner.ts:3576 and :3932) - tests/scenarios/ci-wait-resume.test.ts, ci-wait-guards.test.ts, ship-effect-unknown.test.ts, journal-owed.test.ts, merge-unconfirmed.test.ts, adopt-merge.test.ts, adopt-merge-stopped-goal.test.ts, op-clock.test.ts, narration-quote.test.ts, audit.test.ts, followup-issue.test.ts and t0-flow.test.ts, and tests/surface/verifier.test.ts - the two tests that pin the end of Ship gates (tests/scenarios/review-release.test.ts:798-801 and tests/scenarios/review-resolve.test.ts:995-997), tests/surface/budget-doc.test.ts (:31 reads github-ship.ts), tests/infra/update-json.test.ts (:237-239, the one `Atomics.wait` of github-ship.ts), tests/surface/prose.test.ts and tests/surface/templates.test.ts pass, with the five lines of R7 as the only changed lines of an existing test file. [R1] [R3] [R6] [R7] [dod arm 2]
  - 5. `git diff` against the base shows, in tests/infra/gh.test.ts and tests/infra/github-ship.test.ts, exactly the five changed lines of R7, each equal to its base line with `,isDraft` inserted directly after `mergeCommit,url`, and no other change in an existing test file; it shows no change to `PrInfo`, src/core/types.ts, `prsForBranch`, `resolvePr`, `prFacts`, `prMergeState`, the `ship` branch of the reconciliation, `ShipOutcomeClass`, `SENTINEL_MAP`, `classifyShipOutput`, the header comment of github-ship.ts, `scanCandidate`, `publish` or src/loop/card-runner.ts, and one `gh pr ready` call site in github-ship.ts, the ready step of T1-SHIP-DRAFT-READY R3 (reviewer-verified against the diff). [R1] [R3] [R7]
  - 6. docs/ARCHITECTURE.md and docs/OPERATIONS.md carry the texts of Acceptance detail 2, and changelog.d/T1-SHIP-RESUME-DRAFT-READY.md holds the entry of Acceptance detail 2 followed by one line feed (reviewer-verified against the diff); tests/surface/changelog-fragments.test.ts passes with the new file. [R6] [dod arm 2]
depends_on: [T1-SHIP-DRAFT-READY]
budget: 100
tdd: true
sweep: "Main at 730dcbca, before T1-SHIP-DRAFT-READY merges. Origin - issue 869, recorded by the non-goal of T1-SHIP-DRAFT-READY on `resumeCi`; this card lands before T1-SHIP-PUBLISH-WIRE, the first caller of `publish`, which opens draft pull requests (github-ship.ts:410-414, `gh pr create --draft`). Resume path - `resumeCi` (github-ship.ts:421-423) runs `run` with the retained number; the retained view (:503-520) goes through `views` (:461, `refuseTimedOut(retrying(3))`) to `prView` and is parsed with `PrInfo` (:512), a zod object that drops unknown keys, so the draft flag is read beside the parsed value and never through it; the resume then shares the CI gate, `[CI-GATE-PASS]` (:636), the `mergeBy` check (:640) and the merge (:641) with `ship`, so the ready step of T1-SHIP-DRAFT-READY R3 runs for a resume once the resume sets the same draft flag. The runner sets `mergeBy` on every `resumeCi` call to the card deadline (src/loop/card-runner.ts:2021), so the re-check of T1-SHIP-DRAFT-READY R5 applies to the loop here. One call, not two - the field joins the one `--json` list of `prView`; a second `gh pr view --json isDraft` would add a call to every resume command list that tests/infra/github-ship.test.ts pins (:1993, :2043, :2056, the `PRE.resumeCi` list :2090). Callers of the argv - `prView` serves gh.ts:115 (`resolvePr` with a retained number), github-ship.ts:508 and :671, and card-runner.ts:3576 and :3932; each gets `,isDraft` in its argv and the same value back (R1). `gh pr view --json` lists `isDraft` (the gh help read for T1-SHIP-PUBLISH, 2026-11-17, sweep of T1-SHIP-DRAFT-READY). Pins - `git grep -n 'mergeCommit,url' -- tests` finds exactly the five lines of R7; every other test that scripts this view matches by prefix (`scriptedRunner`, src/probes/exec.ts:402-405, and the queue runners of github-ship.test.ts :1973, :2110 and :2169), and the field is appended at the end, so each old key stays a prefix of the new argv. The existing resume tests script views without `isDraft`, so none reaches `gh pr ready` and their command lists stay as they are. Docs - no test pins the `resumeCi` sentences of docs/ARCHITECTURE.md:242; tests/infra/github-ship.test.ts:1292 pins other phrases of that line, which stay. The OPERATIONS paragraph of T1-SHIP-DRAFT-READY stands after `Merge deadline` (:855 on main), away from the end of Ship gates that review-release.test.ts:798-801 and review-resolve.test.ts:995-997 pin. Budget - about 15 lines in src, 10 for the five pins (added plus deleted), 5 in docs and the changelog, and up to 70 for the new test file."
forbid:
  - a second `gh pr ready` call site, a ready step of its own for `resumeCi`, or a `gh pr ready` in a resume before `[CI-GATE-PASS]` or the `mergeBy` check at :640, for a view without `isDraft` true, after a MERGED view, more than once in a resume, with `--undo`, or as a shell string
  - a merge call in a resume after a `gh pr ready` that failed, timed out or ended without an exit code, or after one that exited 0 without the `mergeBy` re-check of T1-SHIP-DRAFT-READY R5
  - a second view call or any other new `gh` call in the resume path besides `gh pr ready`; a change to the repeats or the timed-out refusal of the retained view
  - a change to src/core/types.ts, `PrInfo`, the stored `CardRun`, the value `prView` returns, `prsForBranch`, `resolvePr`, `prFacts`, `prMergeState` or src/loop/card-runner.ts
  - `[SHIP-EFFECT-UNKNOWN]` or a new sentinel for a failed `gh pr ready`; a new `ShipOutcomeClass`, or a change to `SENTINEL_MAP` or `classifyShipOutput`
  - a change to a line of tests/infra/gh.test.ts or tests/infra/github-ship.test.ts other than `,isDraft` inserted directly after `mergeCommit,url` on the five lines of R7; a change to any other existing test file, tests/infra/github-ship-draft-ready.test.ts included
  - a change to the draft step of `ship`, `scanCandidate`, a `publish` method, or the header comment of github-ship.ts
  - a change to the R3 policy, REVIEW.md, the review allowances or the card state precedence in src/core/card-machine.ts
  - `Date.now()` or a temporary directory outside `tmpDir` in the new test file, or a process left running
non_goals:
  - the draft step of `ship` (T1-SHIP-DRAFT-READY) and the caller of `publish` (T1-SHIP-PUBLISH-WIRE)
  - a draft state in the other readers of the view - `resolvePr` with a retained number and the runner's calls at card-runner.ts:3576 and :3932 ask for `isDraft` because they share the argv, and read nothing new
  - a pull request that becomes a draft, or stops being one, between the retained view and the CI gate; `gh pr ready` runs on what the view read, and R4 applies to what it returns (what gh answers for a pull request that is already ready was not verified for this card)
  - converting a pull request back to a draft, closing a draft whose card stops, or deleting the pushed branch
  - local mode, which a resume refuses (github-ship.ts:483)
hygiene: "Refreshed on main a230896a (2026-12-08), after T1-SHIP-DRAFT-READY merged as PR 877 and PR 878 merged: the one `gh pr ready` call (src/delivery/github-ship.ts:648) is in `run`, which `ship` and `resumeCi` share, after `[CI-GATE-PASS]` (:639) and the `mergeBy` check (:643) and before the first merge (:653); the failure line and the `; gh pr ready exited 0` re-check (:651) match R4 and R5; no stop condition below holds; R7 and acceptance 4 carry the current pin lines. Other line numbers are from main at 730dcbca, before T1-SHIP-DRAFT-READY merges; read them again at PREPARE, after it merges - the draft flag it sets in the reconciliation of `ship`, its ready step after `[CI-GATE-PASS]`, its `mergeBy` re-check and the last sentence of its OPERATIONS paragraph all move or appear then. Stop and ask (`aidlc card amend` on the owner's instruction) if the merged T1-SHIP-DRAFT-READY pins the `prView` argv or a resume with no `gh pr ready` in a line this card would have to change, if its OPERATIONS paragraph does not end with the sentence detail 2 replaces, or if its ready step cannot be reached from the resume path without a second call site. The new test file has its own fixture (a temporary root with `wt/T1-A/.review` and the verdict file of detail 1, as `fixture` of tests/infra/github-ship.test.ts:36-44, and the queue runner of the `resume` helper, :1966-1982). RED first - the new file and the five lines of R7 in one commit; the five lines fail on the base by their changed value. If the candidate goes past 100 changed lines, stop and ask before cutting a test. Revert table before the first review, each a scratch change restored afterwards - `isDraft` dropped from the `--json` list of `prView` (1 red, and the five pins); `prView` returning the `draft` key (1 red on row a); the resume not setting the draft flag from the view (1, 2 and 3 red); `gh pr ready` run on a view with `isDraft` false (1 red); the merge run after a failed ready in a resume (2 red); the `mergeBy` re-check skipped for a resume (3 red on row a)."
---

# T1-SHIP-RESUME-DRAFT-READY

## Deliverable
The view of the retained pull request reports a draft. `resumeCi` marks a draft pull request ready at the place `ship` does, after the CI gate passes and before the merge. It uses the ready step of T1-SHIP-DRAFT-READY, with the same failure rule and the same `mergeBy` re-check.

## Why
GitHub does not merge a draft. `resumeCi` reads the retained pull request through `prView`, whose `--json` list has no `isDraft`. A resumed ship of a draft would therefore run `gh pr merge` with no `gh pr ready` before it (issue 869).

T1-SHIP-DRAFT-READY adds the ready step to `ship` only and lists `resumeCi` as a non-goal. T1-SHIP-PUBLISH-WIRE makes draft pull requests common, so this card lands before it.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/github-ship-resume-draft-ready.test.ts tests/infra/github-ship-draft-ready.test.ts tests/infra/gh.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-scan.test.ts tests/infra/github-ship-merge-refused.test.ts tests/infra/pr-summary.test.ts tests/scenarios/ci-wait-resume.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/narration-quote.test.ts tests/scenarios/audit.test.ts tests/scenarios/followup-issue.test.ts tests/surface/verifier.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts tests/surface/budget-doc.test.ts tests/infra/update-json.test.ts tests/surface/prose.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: dod arm 1 is `npm run typecheck`, dod arm 2 is the `node --test` command; every acceptance test above passes, and the five lines of R7 are the only changed lines of an existing test file.

## Acceptance detail

### 1. The resume of acceptance 1 to 3
A `GitHubShipPath` with `repository: 'o/r'`, `sleep: () => {}`, no `secretScan`, and a worktree root holding `T1-A` with the verdict file `{ verdict: 'pass', reasons: [], sha: <40 a> }` at `.review/T1-A.json`. Its runner records each call as `command` and its arguments joined by one space. A call that starts with a queue key takes the queued answers in turn, the last one repeated, as the `resume` helper of tests/infra/github-ship.test.ts:1966-1982 does; every other call is answered by a `scriptedRunner`. The answers are: the login `alice`; `git add -A` exit 0; `git diff --cached --quiet` exit 0; HEAD 40 `a`; `gh pr view 42 --repo o/r --json number` giving first the view of the test (`number` 42, state `OPEN` unless the test says `MERGED`, head 40 `a`, base `main`, and `isDraft` as the test sets it), then state `MERGED` with head 40 `a`; `gh api repos/o/r/commits` giving one completed successful check run; `gh pr ready` and `gh pr merge` exit 0. The call is `resumeCi({ cardId: 'T1-A', base: 'main', mode: 'remote', candidateSha: <40 a> }, 42)`, with `mergeBy` in acceptance 3.

### 2. The document texts
docs/ARCHITECTURE.md, the `GitHubShipPath` bullet: the sentence "Otherwise it waits for the checks and merges as `ship` does." becomes "Otherwise it waits for the checks and merges as `ship` does; a retained PR whose view reads `isDraft` true gets the `gh pr ready` step of `ship`, with its failure rule and its `mergeBy` re-check (card T1-SHIP-RESUME-DRAFT-READY)."

docs/OPERATIONS.md, Ship gates, the paragraph that starts `Draft pull requests at the merge (card T1-SHIP-DRAFT-READY).`: its last sentence "`resumeCi` reads no draft state and runs no `gh pr ready`." becomes "`resumeCi` reads `isDraft` in its view of the retained pull request and, for a draft, runs the same `gh pr ready` with the same failure rule and `mergeBy` re-check (card T1-SHIP-RESUME-DRAFT-READY)."

changelog.d/T1-SHIP-RESUME-DRAFT-READY.md (new), this one line and one line feed: "- T1-SHIP-RESUME-DRAFT-READY: `resumeCi` of the `github` ship path reads `isDraft` in its view of the retained pull request and runs `gh pr ready` on a draft after the CI gate passes and before the merge; a call that fails or times out ends the resume with `[SHIP-MERGE-FAIL]` before any merge call, and a `mergeBy` reached by the end of the call ends it with `[CI-GATE-TIMEOUT]` before the merge call (issue 869)."

## PR summary

### What
`resumeCi` of the `github` ship path now marks a draft pull request ready before it merges it. The view of the retained pull request asks GitHub for `isDraft`.

### Why / Intent
GitHub does not merge a draft. Before this change a resumed ship of a draft ran `gh pr merge` with no `gh pr ready` (issue 869). A second `gh pr view --json isDraft` call was not taken, because it adds a call to every resume.

### How / Behaviour
`GhProbe.prViewDraft` makes the one view call and returns `{ pr, draft: true }` only when `isDraft` is exactly true. `prView` returns its `pr`, so `PrInfo` and every caller read the same value. `resumeCi` sets the draft flag from that view and reuses the ready step of `ship`. Read `src/probes/gh.ts`, then `src/delivery/github-ship.ts`, then the new test file.

### System impact
CLI/API/state compatibility: `GhProbe` gains `prViewDraft`. Every `prView` call asks for `isDraft` too. The stored card run and `PrInfo` do not change.
Performance and resource lifetime: a resume of a draft makes one more `gh` call, bounded at 120 seconds with a tree kill. Other resumes make the same calls as before.
Concurrency and locking: Not applicable: the change adds no shared state and takes no lock.

### Security
Permissions and trust boundaries: `gh pr ready` uses the same account and repository as the merge.
Untrusted input: the view value `isDraft` counts only when it is the boolean true. The stderr of `gh pr ready` is flattened and encoded as every other failure detail.
Secrets and personal data: Not applicable: the change reads and writes no secret.
Dependency changes: Not applicable: no package is added or changed.

### Tests and review
`tests/infra/github-ship-resume-draft-ready.test.ts` adds acceptance tests 1 to 3. Five existing test lines gain `,isDraft` in the pinned `--json` list.
Failure cases: a ready call that exits 1, times out or ends without an exit code, and a `mergeBy` reached during the call.
Evidence and verification limits: the DoD ran green in the card worktree on Windows. The real `gh pr ready` was not run. The full suite and the build run in CI.

### Risk
Low: the new call runs only for a resume whose retained view reads `isDraft` true.
Failure and detection: a failed ready ends the resume with `[SHIP-MERGE-FAIL]` and names `gh pr ready` in the failure text.
Rollback and state recovery: revert the commit. A pull request already marked ready stays ready.

### Ownership
Card T1-SHIP-RESUME-DRAFT-READY, plan plans/execution-gate.md, issue 869.

### Docs
`docs/ARCHITECTURE.md` (the `GitHubShipPath` bullet), `docs/OPERATIONS.md` Ship gates, and `changelog.d/T1-SHIP-RESUME-DRAFT-READY.md`.

## Attempt evidence

RED commit 3dace28d: with the base sources, acceptance 1 failed on the view argv without `isDraft`, and acceptance 2 and 3 failed by assertion (outcome `merged`). The five R7 pin lines failed existing tests in gh.test.ts and github-ship.test.ts by their changed value (RED commit fdb2c4d2).

Budget: 100 changed lines outside the card file (`git diff 0da23c43 --numstat`): src 18, tests 77, docs 4, changelog 1.

| Item | Proof | Result |
|---|---|---|
| 1 | github-ship-resume-draft-ready.test.ts acceptance 1 | pass |
| 2 | github-ship-resume-draft-ready.test.ts acceptance 2 | pass |
| 3 | github-ship-resume-draft-ready.test.ts acceptance 3 | pass |
| 4 | the DoD `node --test` arm: 832 tests, 830 pass, 0 fail, 2 skipped (skips are in existing files) | pass |
| 5 | `git diff 0da23c43 -- tests src/core src/loop` read: five lines, each with `,isDraft` after `mergeCommit,url`; no src/core or src/loop change; one `gh pr ready` call site | pass |
| 6 | changelog-fragments.test.ts; doc texts compared with Acceptance detail 2 | pass |

Guard sweep (each loosened form run against the new test file, G1 also against gh.test.ts, then restored):

| Guard | Loosened form | Red test |
|---|---|---|
| G1 `isDraft` in the `prView` `--json` list | dropped | acceptance 1; gh.test.ts T0-TIMEOUT-PROBES-GH |
| G2 `prView` returns only `pr` | returns `draft` too | acceptance 1 |
| G3 `isDraft === true` | truthy | acceptance 1 (the `'true'` string row) |
| G4 resume sets `draft` from the view | not set | acceptance 1, 2, 3 |
| G5 `draft` only for `draft: true` | set on every view | acceptance 1 |
| G6 return on a failed ready (shared step) | merge goes on | acceptance 2 |
| G7 `mergeBy` re-check after ready (shared step) | dropped | acceptance 3 |
