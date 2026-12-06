---
id: T0-SWEEP3-METHODS
title: "`GitProbe.currentBranch`, `GhProbe.rerunFailed`, `GhProbe.createIssue` and `LeaseStore.isCurrent` are removed: only their unit tests called them"
status: merged
branch: T0-SWEEP3-METHODS
worktree: D:\wt\AIDLC\T0-SWEEP3-METHODS
allow_paths:
  - src/probes/git.ts
  - src/probes/gh.ts
  - src/coordination/lease.ts
  - tests/infra/git.test.ts
  - tests/infra/gh.test.ts
  - tests/infra/lease.test.ts
  - tests/surface/removed-surface.test.ts
  - changelog.d/T0-SWEEP3-METHODS.md
  - specs/tasks/T0-SWEEP3-METHODS.md
dod_command: npm run typecheck && node --test tests/surface/removed-surface.test.ts tests/infra/git.test.ts tests/infra/gh.test.ts tests/infra/lease.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `GitProbe` shall have no member `currentBranch`, `GhProbe` no member `rerunFailed` or `createIssue`, and `LeaseStore` no member `isCurrent`.
  - R2. Every other member of `GitProbe`, `GhProbe` and `LeaseStore` shall keep the behaviour of the base.
  - R3. `tests/infra/gh.test.ts` shall assert through `ensureLabel` and `submitIssue` every label, issue and URL case that the removed `createIssue` tests asserted.
  - R4. `tests/infra/lease.test.ts` shall assert through `LeaseStore.read` the generation and the `released` flag that the removed `isCurrent` assertions read.
  - R5. `changelog.d/T0-SWEEP3-METHODS.md` shall equal the line of `## Changelog line`.
acceptance:
  - 1. `tests/surface/removed-surface.test.ts`, new test `T0-SWEEP3-METHODS acceptance 1`. `currentBranch` is not in `lib.GitProbe.prototype`, `rerunFailed` and `createIssue` are not in `lib.GhProbe.prototype`, and `isCurrent` is not in `lib.LeaseStore.prototype`. `head`, `ensureLabel`, `submitIssue`, `issuesWithLabel`, `login` and `read` are each in their prototype. Fails on the base. [R1] [R2] [dod arm 2]
  - 2. Same file, new test `T0-SWEEP3-METHODS acceptance 2`. `fragmentEntry(root, 'T0-SWEEP3-METHODS')` equals the line of `## Changelog line`. Fails on the base. [R5] [dod arm 2]
  - 3. `tests/infra/gh.test.ts` holds the changes of `## Test cases`, rows G1 to G4, and no other change. The `submitIssue` failure list of the test at `:305` holds the pull-request URL row. [R3] [dod arm 2]
  - 4. `tests/infra/lease.test.ts` and `tests/infra/git.test.ts` hold the changes of `## Test cases`, rows L1, L2 and T1, and no other change. [R4] [dod arm 2]
  - 5. RED receipt, raw TAP lines. On the base, items 1 and 2 fail and every other test of the four test files passes. [R1] [R5]
  - 6. Reviewer-verified against the diff. Each removed assertion called a removed member. The check that no issue call follows a failed label call tested `createIssue` alone and leaves with it. No other test assertion changes. [R2] [R3] [R4]
  - 7. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. No import of the three source files changes. `tests/surface/changelog-fragments.test.ts` passes. [R2] [R5] [dod arm 1] [dod arm 2]
depends_on: []
budget: 110
tdd: true
sweep: "Main ea5bc3a8. The four members and every line that names them: `GitProbe.currentBranch` (`src/probes/git.ts:129-132`; `tests/infra/git.test.ts:63`), `GhProbe.rerunFailed` (`src/probes/gh.ts:245-247`; `tests/infra/gh.test.ts:125`, `:133`), `GhProbe.createIssue` (`src/probes/gh.ts:218-222`; `tests/infra/gh.test.ts:216`, `:221`, `:230`, `:234`, `:238`, and the title at `:305`), `LeaseStore.isCurrent` (`src/coordination/lease.ts:134-137`; `tests/infra/lease.test.ts:37`, `:38`, `:108`). `git grep -n -w -E 'currentBranch|rerunFailed|createIssue|isCurrent' -- src tests templates .claude bin scripts bench evals README.md docs` finds those lines only. Production files an issue through `ensureLabel` and `submitIssue` (`src/loop/card-runner.ts:4151`, `:4158`), never through `createIssue`. `ExecReceipt` keeps its uses at `src/probes/gh.ts:83`, `:275`, `:276`, so the import at `:9` stays. One row of the `createIssue` tests has no copy in the `submitIssue` test: stdout `https://github.com/${REPO}/pull/41` (`tests/infra/gh.test.ts:236`); the list at `:319` holds the other rows. `tests/infra/lease.test.ts:107` already asserts `released` true before `:108`. Records that name `createIssue` and stay: `CHANGELOG.md`, `changelog.d/T1-ARMS-REPORT-2.md`, `changelog.d/T1-REVIEW-FOLLOWUP-CORE.md`, `plans/review-recall.md:86`, and the cards T1-GH-ISSUES, T1-ARMS-REPORT-2, T1-REVIEW-FOLLOWUP-CORE and T1-REVIEW-FOLLOWUP-ISSUE (superseded). Overlap with active cards (status `todo`, no `superseded_by`): `src/probes/gh.ts` is in T1-SHIP-PUBLISH, `src/probes/git.ts` in T1-REVIEW-POLICY-PIN, `tests/surface/removed-surface.test.ts` in T0-SMALL-ISSUES-542-564, T0-SWEEP3-AMEND-ROUTE and T0-SWEEP3-PURE-CHECKS; this card integrates serially with each and runs in no parallel lane beside them. A scan of main 4a3da522 found no export and no class member under `src/` that no other file names (issue 778, trial comment of 2026-12-06)."
forbid: [network, credentials]
non_goals:
  - "`ensureLabel`, `submitIssue`, `issuesWithLabel`, `login`, `head`, `read` or any `git` or `gh` argument"
  - "the members tests use to set up state: `ReviewQueue.updatePool`, `LeaseStore.purgeReleased`, `IncidentLedger.triage`, `scriptedRunner` and the `set...ForTests` functions"
  - "`ReleaseRunner.opsConfigured`: card T0-SMALL-ISSUES-542-564 removes it"
  - "`routeAmendment`, `unattendedMutationAllowed`, `binaryRollbackCompatible` and `reviewerIndependent`: cards T0-SWEEP3-AMEND-ROUTE and T0-SWEEP3-PURE-CHECKS"
  - "`src/cli/main.ts`, and the records that name `createIssue`"
hygiene: "Authority: the owner's instruction of 2026-12-06 in session, to remove the names only tests call with the behaviour unchanged and tests of the same strength (issue 778). The removed assertions are tests of removed code (precedent: card T1-SWEEP2-TEST-ONLY), not weakened tests; the PR summary says so. Paste the raw TAP lines of the RED run into the Attempt evidence. Restore a probe by copy from a backup: the PreToolUse hook refuses `git checkout --`."
doc_sync: "none: no file under docs/ and no README names the four members"
---

# T0-SWEEP3-METHODS

## Deliverable
`GitProbe`, `GhProbe` and `LeaseStore` lose four methods that only their unit tests called. Every command and every other method behaves as on the base.

## Why
Issue 778, owner instruction of 2026-12-06. The owner asked for less code with the same behaviour and tests of the same strength. A scan of `src/` found no dead export and no dead class member. It found names that only tests call. These four reverse no earlier decision. Cards T0-SWEEP3-AMEND-ROUTE and T0-SWEEP3-PURE-CHECKS remove the four pure checks that the sweep of 2026-10-14 kept.

## Test cases
Line numbers are those of main ea5bc3a8.

| Row | File and test | Change |
|---|---|---|
| G1 | `tests/infra/gh.test.ts:125`, `rerunFailed and login route through the runner without inheriting tokens` | The title names `login` alone. The `rerunFailed` call and its argv assertion (`:133-134`) leave. The `login` result and the two empty token variables are asserted on the first recorded call. |
| G2 | `tests/infra/gh.test.ts:216`, `T1-GH-ISSUES acceptance 2` | The test leaves. The test at `:305` asserts the same label argv, issue argv, stdin body and issue number through `ensureLabel` and `submitIssue`. |
| G3 | `tests/infra/gh.test.ts:228`, `T1-GH-ISSUES acceptance 3` | The `createIssue` rows (`:229-239`) leave. The `issuesWithLabel` rows (`:241-246`) stay with no changed line. The title names the list output and the failed list call only. |
| G4 | `tests/infra/gh.test.ts:305`, `T1-REVIEW-FOLLOWUP-CORE acceptance 3` | The `submitIssue` failure list gains the row with stdout `https://github.com/${REPO}/pull/41` and a line feed. The title ends `each with its errors`, with no `createIssue`. |
| L1 | `tests/infra/lease.test.ts:37-38` | The two `isCurrent` assertions become `store.read(key)?.generation` equals 0 and `store.read(key)?.released` equals `false`. |
| L2 | `tests/infra/lease.test.ts:108` | The line leaves. Line `:107` asserts `released` true, and `:109` asserts that `fence` throws. |
| T1 | `tests/infra/git.test.ts:63` | The line leaves. The `GitProbeError` assertion of `:62` stays. |

## Changelog line
```
- T0-SWEEP3-METHODS: removed four methods that only their unit tests called: `GitProbe.currentBranch`, `GhProbe.rerunFailed`, `GhProbe.createIssue` and `LeaseStore.isCurrent`. The loop files a follow-up issue through `GhProbe.ensureLabel` and `GhProbe.submitIssue`, which are unchanged. No command changes.
```

## Budget
Added plus deleted lines of the lane outside this card file. By the owner's ruling of 2026-12-05, the `## PR summary` and `## Attempt evidence` sections the lane adds to this file do not count.

| Part | Lines |
|---|---|
| `src/probes/git.ts`: `currentBranch` | 5 |
| `src/probes/gh.ts`: `createIssue`, `rerunFailed` | 10 |
| `src/coordination/lease.ts`: `isCurrent` | 5 |
| `tests/infra/gh.test.ts`: rows G1 to G4 | 38 |
| `tests/infra/lease.test.ts`, `tests/infra/git.test.ts`: rows L1, L2, T1 | 6 |
| `tests/surface/removed-surface.test.ts`: two tests and the `fragmentEntry` import | 18 |
| Changelog fragment | 1 |
| Total | 83 |

The budget of 110 leaves 27 lines.

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/removed-surface.test.ts tests/infra/git.test.ts tests/infra/gh.test.ts tests/infra/lease.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on the base and pass after; every other test that exists on the base passes with no assertion changed except rows G1 to G4, L1, L2 and T1.

## PR summary

### What
`GitProbe.currentBranch`, `GhProbe.rerunFailed`, `GhProbe.createIssue` and `LeaseStore.isCurrent` are removed. Only their unit tests called them. No command and no other method changes.

### Why / Intent
Issue 778: the owner asked on 2026-12-06 for less code with the same behaviour and tests of the same strength. A scan of `src/` found these four names called only by tests. The option not taken: keep them as library surface; no caller needs them.

### How / Behaviour
The four method bodies leave `src/probes/git.ts`, `src/probes/gh.ts` and `src/coordination/lease.ts`. No import changes. The loop still files a follow-up issue through `ensureLabel` and `submitIssue`.

### System impact
The library classes lose four public methods. A caller outside this repository that used them fails at compile time.
CLI/API/state compatibility: No command, option, exit code, key or record changes. The library API loses the four methods.
Performance and resource lifetime: Not applicable: no process, file or loop changes.
Concurrency and locking: Not applicable: no lock changes. `LeaseStore.fence` and `read` are unchanged.

### Security
No trust boundary changes.
Permissions and trust boundaries: Not applicable: no new path. One unused `gh run rerun` call leaves.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.

### Tests and review
Two new tests in `tests/surface/removed-surface.test.ts` check the prototypes and the changelog fragment. The removed assertions are tests of removed code, not weakened tests, on the owner's instruction of 2026-12-06 (issue 778).
Failure cases: The `submitIssue` failure list gains the pull-request URL row from the removed `createIssue` test. The lease test reads `generation` and `released` through `read`.
Evidence and verification limits: The DoD passed on Windows 11 and Node 22 (Attempt evidence). CI runs the full suite and the build.

### Risk
Low: the change removes code that no production path calls.
Failure and detection: A missed caller fails `npm run typecheck` with a missing-property error.
Rollback and state recovery: Revert the commit. The change writes no state.

### Ownership
Card T0-SWEEP3-METHODS, goal g-20261205220717-fde90d, issue 778.

### Docs
`changelog.d/T0-SWEEP3-METHODS.md`. Not applicable for `docs/` and README: no file there names the four methods.

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22, base origin/main 31cb5f60. Effort: medium, as the directive gave. RED commit 9b232390 holds the two new tests alone.

| Item | Proof | Result |
|---|---|---|
| 1 | test "T0-SWEEP3-METHODS acceptance 1: GitProbe, GhProbe and LeaseStore lose the four test-only methods and keep the others [R1] [R2]" | pass |
| 2 | test "T0-SWEEP3-METHODS acceptance 2: the changelog fragment names the four removed methods [R5]" | pass |
| 3 | `tests/infra/gh.test.ts` rows G1 to G4; the `submitIssue` failure list holds `https://github.com/${REPO}/pull/41\n`; suite "probes/gh" in the DoD | pass |
| 4 | `tests/infra/lease.test.ts` rows L1, L2 and `tests/infra/git.test.ts` row T1; suites "coordination/lease" and "probes/git" in the DoD | pass |
| 5 | the complete RED output below (`# tests 53`, `# pass 51`, `# fail 2`): tests 16 and 17 fail, every other test passes | fail as expected |
| 6 | Diff against 31cb5f60: each removed assertion calls a removed member | reviewer |
| 7 | `npm run typecheck` with `check:tree`: tests 193, pass 193, fail 0, skipped 0; DoD tests: tests 56, pass 56, fail 0, skipped 0; exit 0 | pass |

Budget: added plus deleted lines against 31cb5f60 outside this file: `src/` 20, `gh.test.ts` 38, `lease.test.ts` 5, `git.test.ts` 1, `removed-surface.test.ts` 23, fragment 1. Total 88 against the card's 110.

### RED

The block holds the complete raw output of `node --test tests/surface/removed-surface.test.ts tests/infra/git.test.ts tests/infra/gh.test.ts tests/infra/lease.test.ts` at RED commit 9b232390 (base sources, new tests). It has 390 lines. The captured file has LF line endings, and nothing is changed.

```text
TAP version 13
# Subtest: probes/gh (PR identity, CI runs, pagination)
    # Subtest: prsForBranch parses the list output
    ok 1 - prsForBranch parses the list output
      ---
      duration_ms: 2.6867
      type: 'test'
      ...
    # Subtest: resolvePr: a single open PR is retained as identity
    ok 2 - resolvePr: a single open PR is retained as identity
      ---
      duration_ms: 1.2087
      type: 'test'
      ...
    # Subtest: resolvePr: nothing found is an empty result, not an error
    ok 3 - resolvePr: nothing found is an empty result, not an error
      ---
      duration_ms: 0.2798
      type: 'test'
      ...
    # Subtest: resolvePr: multiple open PRs are a problem, never a silent pick
    ok 4 - resolvePr: multiple open PRs are a problem, never a silent pick
      ---
      duration_ms: 0.5449
      type: 'test'
      ...
    # Subtest: resolvePr: a single merged PR is reused; multiple merged is a problem
    ok 5 - resolvePr: a single merged PR is reused; multiple merged is a problem
      ---
      duration_ms: 0.319
      type: 'test'
      ...
    # Subtest: resolvePr: closed-unmerged is retained with a problem and is not a new start
    ok 6 - resolvePr: closed-unmerged is retained with a problem and is not a new start
      ---
      duration_ms: 0.2536
      type: 'test'
      ...
    # Subtest: resolvePr: a retained PR number is looked up exactly and a retarget is reported
    ok 7 - resolvePr: a retained PR number is looked up exactly and a retarget is reported
      ---
      duration_ms: 0.6886
      type: 'test'
      ...
    # Subtest: runView returns the run identity fields; failures throw GhProbeError with the receipt
    ok 8 - runView returns the run identity fields; failures throw GhProbeError with the receipt
      ---
      duration_ms: 0.8024
      type: 'test'
      ...
    # Subtest: checkRuns paginates until a page is smaller than 100 and stops requesting further pages
    ok 9 - checkRuns paginates until a page is smaller than 100 and stops requesting further pages
      ---
      duration_ms: 0.7502
      type: 'test'
      ...
    # Subtest: rerunFailed and login route through the runner without inheriting tokens
    ok 10 - rerunFailed and login route through the runner without inheriting tokens
      ---
      duration_ms: 1.0024
      type: 'test'
      ...
    # Subtest: T0-CI-RED-LOGS acceptance 2: jobLog reads one Actions job log through the jobs API and returns nothing when the command fails
    ok 11 - T0-CI-RED-LOGS acceptance 2: jobLog reads one Actions job log through the jobs API and returns nothing when the command fails
      ---
      duration_ms: 0.2912
      type: 'test'
      ...
    # Subtest: T0-CI-RED-LOGS-2 acceptance 2: jobRecord reads the steps of one Actions job and returns nothing when the command fails, times out or prints no JSON
    ok 12 - T0-CI-RED-LOGS-2 acceptance 2: jobRecord reads the steps of one Actions job and returns nothing when the command fails, times out or prints no JSON
      ---
      duration_ms: 0.8526
      type: 'test'
      ...
    1..12
ok 1 - probes/gh (PR identity, CI runs, pagination)
  ---
  duration_ms: 11.2475
  type: 'suite'
  ...
# Subtest: probes/gh (review follow-up issues)
    # Subtest: T1-GH-ISSUES acceptance 1: issuesWithLabel passes the argv of R1 and parses number and body
    ok 1 - T1-GH-ISSUES acceptance 1: issuesWithLabel passes the argv of R1 and parses number and body
      ---
      duration_ms: 2.5781
      type: 'test'
      ...
    # Subtest: T1-GH-ISSUES acceptance 2: createIssue creates the label, then the issue with the body on stdin, and returns the number from the URL
    ok 2 - T1-GH-ISSUES acceptance 2: createIssue creates the label, then the issue with the body on stdin, and returns the number from the URL
      ---
      duration_ms: 0.3558
      type: 'test'
      ...
    # Subtest: T1-GH-ISSUES acceptance 3: a failed label call, a failed issue call, unparsable list output and a missing or foreign URL each throw GhProbeError and stop further calls
    ok 3 - T1-GH-ISSUES acceptance 3: a failed label call, a failed issue call, unparsable list output and a missing or foreign URL each throw GhProbeError and stop further calls
      ---
      duration_ms: 1.8281
      type: 'test'
      ...
    # Subtest: T1-REVIEW-FOLLOWUP-CORE acceptance 2: issuesWithLabel reads pages until one has fewer than 100 entries, pull requests counted and left out
    ok 4 - T1-REVIEW-FOLLOWUP-CORE acceptance 2: issuesWithLabel reads pages until one has fewer than 100 entries, pull requests counted and left out
      ---
      duration_ms: 2.323
      type: 'test'
      ...
    # Subtest: T1-REVIEW-FOLLOWUP-CORE acceptance 2: a second page that fails or is malformed throws GhProbeError naming the call, and no partial list is returned
    ok 5 - T1-REVIEW-FOLLOWUP-CORE acceptance 2: a second page that fails or is malformed throws GhProbeError naming the call, and no partial list is returned
      ---
      duration_ms: 5.5637
      type: 'test'
      ...
    # Subtest: T1-REVIEW-FOLLOWUP-CORE acceptance 2: 1,000 full pages in a row throw after call 1,000, naming the repository and the label
    ok 6 - T1-REVIEW-FOLLOWUP-CORE acceptance 2: 1,000 full pages in a row throw after call 1,000, naming the repository and the label
      ---
      duration_ms: 146.2891
      type: 'test'
      ...
    # Subtest: T1-REVIEW-FOLLOWUP-CORE acceptance 3: ensureLabel makes the label call only and submitIssue the issue call only, each with the errors of createIssue
    ok 7 - T1-REVIEW-FOLLOWUP-CORE acceptance 3: ensureLabel makes the label call only and submitIssue the issue call only, each with the errors of createIssue
      ---
      duration_ms: 0.7085
      type: 'test'
      ...
    1..7
ok 2 - probes/gh (review follow-up issues)
  ---
  duration_ms: 160.0122
  type: 'suite'
  ...
# Subtest: probes/git (evidence probes with a scripted runner)
    # Subtest: parses worktree porcelain including branch, detached, locked and prunable
    ok 1 - parses worktree porcelain including branch, detached, locked and prunable
      ---
      duration_ms: 4.3947
      type: 'test'
      ...
    # Subtest: findWorktree matches exact branch and canonical path; a path mismatch is reported, not adopted
    ok 2 - findWorktree matches exact branch and canonical path; a path mismatch is reported, not adopted
      ---
      duration_ms: 7.463
      type: 'test'
      ...
    # Subtest: a failing git command throws GitProbeError with the receipt (errors are not empty results)
    ok 3 - a failing git command throws GitProbeError with the receipt (errors are not empty results)
      ---
      duration_ms: 1.1747
      type: 'test'
      ...
    # Subtest: userIdentity reads user.email, else user.name, trimmed; a failed or blank read is unset and never throws (T0-APPROVER-IDENTITY acceptance 1)
    ok 4 - userIdentity reads user.email, else user.name, trimmed; a failed or blank read is unset and never throws (T0-APPROVER-IDENTITY acceptance 1)
      ---
      duration_ms: 3.2086
      type: 'test'
      ...
    # Subtest: candidate digest binds HEAD to the working-tree status and input manifest
    ok 5 - candidate digest binds HEAD to the working-tree status and input manifest
      ---
      duration_ms: 2.9705
      type: 'test'
      ...
    # Subtest: resolveBase prefers the remote ref, then local, fully qualified and verified as a commit
    ok 6 - resolveBase prefers the remote ref, then local, fully qualified and verified as a commit
      ---
      duration_ms: 2.4676
      type: 'test'
      ...
    # Subtest: divergence parses left-right counts; contains/numstat/changedPaths read their commands
    ok 7 - divergence parses left-right counts; contains/numstat/changedPaths read their commands
      ---
      duration_ms: 3.7179
      type: 'test'
      ...
    # Subtest: changedPaths splits on NUL only, so a name with a newline stays whole, and a failing listing throws (T1-RENAME-PATHS acceptance 1) [R3]
    ok 8 - changedPaths splits on NUL only, so a name with a newline stays whole, and a failing listing throws (T1-RENAME-PATHS acceptance 1) [R3]
      ---
      duration_ms: 1.8508
      type: 'test'
      ...
    # Subtest: lists a renamed file by its source and its destination, unquoted, in GitProbe and in the review listing (T1-RENAME-PATHS acceptance 1) [R3]
    ok 9 - lists a renamed file by its source and its destination, unquoted, in GitProbe and in the review listing (T1-RENAME-PATHS acceptance 1) [R3]
      ---
      duration_ms: 875.6466
      type: 'test'
      ...
    1..9
ok 3 - probes/git (evidence probes with a scripted runner)
  ---
  duration_ms: 905.149
  type: 'suite'
  ...
# Subtest: coordination/lease (Q23 shared ownership, generations, fencing)
    # Subtest: Q23: two windows claiming one card produce exactly one writer
    ok 1 - Q23: two windows claiming one card produce exactly one writer
      ---
      duration_ms: 35.959
      type: 'test'
      ...
    # Subtest: Q23: an expired lease is reported as expired, never silently taken
    ok 2 - Q23: an expired lease is reported as expired, never silently taken
      ---
      duration_ms: 10.2651
      type: 'test'
      ...
    # Subtest: Q23: takeover is refused until the old owner effects are reconciled
    ok 3 - Q23: takeover is refused until the old owner effects are reconciled
      ---
      duration_ms: 15.5383
      type: 'test'
      ...
    # Subtest: Q23: takeover advances the generation and fences the stale writer
    ok 4 - Q23: takeover advances the generation and fences the stale writer
      ---
      duration_ms: 29.8843
      type: 'test'
      ...
    # Subtest: Q23: a released lease can be re-acquired with generation+1
    ok 5 - Q23: a released lease can be re-acquired with generation+1
      ---
      duration_ms: 34.0572
      type: 'test'
      ...
    # Subtest: T1-STORE-CAS-2 acceptance 3: with a live lease lock, claim, takeover, heartbeat and release each refuse with a locked message and leave the record byte-identical
    ok 6 - T1-STORE-CAS-2 acceptance 3: with a live lease lock, claim, takeover, heartbeat and release each refuse with a locked message and leave the record byte-identical
      ---
      duration_ms: 249.3259
      type: 'test'
      ...
    # Subtest: T1-STORE-CAS-2: releasing a lease that does not exist writes no record and leaves no lock
    ok 7 - T1-STORE-CAS-2: releasing a lease that does not exist writes no record and leaves no lock
      ---
      duration_ms: 3.2711
      type: 'test'
      ...
    # Subtest: T1-STORE-CAS-2: a lease store's lock options reach its lock: a crashed writer's lock is refused at this store's deadline, naming its pid, and stays
    ok 8 - T1-STORE-CAS-2: a lease store's lock options reach its lock: a crashed writer's lock is refused at this store's deadline, naming its pid, and stays
      ---
      duration_ms: 58.4929
      type: 'test'
      ...
    # Subtest: T1-STORE-CAS-2: purging a released lease takes its lock: with the lock held it refuses and the record stays
    ok 9 - T1-STORE-CAS-2: purging a released lease takes its lock: with the lock held it refuses and the record stays
      ---
      duration_ms: 82.2133
      type: 'test'
      ...
    # Subtest: T0-CARD-LEASE-HEARTBEAT acceptance 9: heartbeat refuses a released lease under its lock and leaves the record byte-identical
    ok 10 - T0-CARD-LEASE-HEARTBEAT acceptance 9: heartbeat refuses a released lease under its lock and leaves the record byte-identical
      ---
      duration_ms: 13.0977
      type: 'test'
      ...
    # Subtest: list() returns every parseable lease; resource keys are scoped and case-insensitive
    ok 11 - list() returns every parseable lease; resource keys are scoped and case-insensitive
      ---
      duration_ms: 3.3387
      type: 'test'
      ...
    # Subtest: T0-JOURNAL-READ-ENOENT acceptance 5 - LeaseStore.list refuses a leases directory it cannot list and lists a missing one as empty
    ok 12 - T0-JOURNAL-READ-ENOENT acceptance 5 - LeaseStore.list refuses a leases directory it cannot list and lists a missing one as empty
      ---
      duration_ms: 6.7709
      type: 'test'
      ...
    1..12
ok 4 - coordination/lease (Q23 shared ownership, generations, fencing)
  ---
  duration_ms: 547.8339
  type: 'suite'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 1: the library exports neither MAX_LIFECYCLE_REPAIR_CYCLES nor resetRepoIdentityCache [R1] [R4]
ok 5 - T1-SWEEP-DEAD-CODE acceptance 1: the library exports neither MAX_LIFECYCLE_REPAIR_CYCLES nor resetRepoIdentityCache [R1] [R4]
  ---
  duration_ms: 1.0062
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 3: the README Limits table states the lifecycle repair bound as unenforced [R1] [T0-README-PLAIN R4]
ok 6 - T1-SWEEP-DEAD-CODE acceptance 3: the README Limits table states the lifecycle repair bound as unenforced [R1] [T0-README-PLAIN R4]
  ---
  duration_ms: 0.7116
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 4: a config that still carries cardPolicy parses and drops it [R2]
ok 7 - T1-SWEEP-DEAD-CODE acceptance 4: a config that still carries cardPolicy parses and drops it [R2]
  ---
  duration_ms: 6.9055
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 5: targetSelection config is refused; arg, env and none parse [R3]
ok 8 - T1-SWEEP-DEAD-CODE acceptance 5: targetSelection config is refused; arg, env and none parse [R3]
  ---
  duration_ms: 2.2581
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 6: the obsolete script and the two duplicate plan copies are deleted; the transfer manifest stays [R5]
ok 9 - T1-SWEEP-DEAD-CODE acceptance 6: the obsolete script and the two duplicate plan copies are deleted; the transfer manifest stays [R5]
  ---
  duration_ms: 0.3744
  type: 'test'
  ...
# Subtest: T1-SWEEP-DEAD-CODE acceptance 7: the CHANGELOG names the card, the removed exports, the dropped field and the refused value [R6]
ok 10 - T1-SWEEP-DEAD-CODE acceptance 7: the CHANGELOG names the card, the removed exports, the dropped field and the refused value [R6]
  ---
  duration_ms: 1.6227
  type: 'test'
  ...
# Subtest: T1-SWEEP2-DUPLICATES acceptance 1: the library exports none of the seven copies and keeps the production rules; CardRunner has no classify or newId [R1] [R2]
ok 11 - T1-SWEEP2-DUPLICATES acceptance 1: the library exports none of the seven copies and keeps the production rules; CardRunner has no classify or newId [R1] [R2]
  ---
  duration_ms: 0.1679
  type: 'test'
  ...
# Subtest: T1-SWEEP2-DUPLICATES acceptance 6: the traceability rows cite the production code and the new tests; the CHANGELOG names the card and the nine removed names [R5]
ok 12 - T1-SWEEP2-DUPLICATES acceptance 6: the traceability rows cite the production code and the new tests; the CHANGELOG names the card and the nine removed names [R5]
  ---
  duration_ms: 1.2586
  type: 'test'
  ...
# Subtest: T1-SWEEP2-TEST-ONLY acceptance 1: the library exports none of the eight test-only names and keeps the production entry points; the Claude API provider always omits thinking [R1]
ok 13 - T1-SWEEP2-TEST-ONLY acceptance 1: the library exports none of the eight test-only names and keeps the production entry points; the Claude API provider always omits thinking [R1]
  ---
  duration_ms: 0.4577
  type: 'test'
  ...
# Subtest: T1-SWEEP2-TEST-ONLY acceptance 4: the rows of the uncalled pure checks say the loop does not call them; ship.ts names classifyCiFailure as the decoder; the CHANGELOG names the card [R4] [R5]
ok 14 - T1-SWEEP2-TEST-ONLY acceptance 4: the rows of the uncalled pure checks say the loop does not call them; ship.ts names classifyCiFailure as the decoder; the CHANGELOG names the card [R4] [R5]
  ---
  duration_ms: 1.774
  type: 'test'
  ...
# Subtest: T0-STALE-DOCS-REMOVE acceptance 1: the dated project snapshot and the v3 plan archive are gone, and nothing live names them [R1] [R2]
ok 15 - T0-STALE-DOCS-REMOVE acceptance 1: the dated project snapshot and the v3 plan archive are gone, and nothing live names them [R1] [R2]
  ---
  duration_ms: 0.9812
  type: 'test'
  ...
# Subtest: T0-SWEEP3-METHODS acceptance 1: GitProbe, GhProbe and LeaseStore lose the four test-only methods and keep the others [R1] [R2]
not ok 16 - T0-SWEEP3-METHODS acceptance 1: GitProbe, GhProbe and LeaseStore lose the four test-only methods and keep the others [R1] [R2]
  ---
  duration_ms: 0.8274
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SWEEP3-METHODS\\tests\\surface\\removed-surface.test.ts:137:1'
  failureType: 'testCodeFailure'
  error: |-
    GitProbe.currentBranch
    
    true !== false
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: false
  actual: true
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SWEEP3-METHODS/tests/surface/removed-surface.test.ts:144:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: T0-SWEEP3-METHODS acceptance 2: the changelog fragment names the four removed methods [R5]
not ok 17 - T0-SWEEP3-METHODS acceptance 2: the changelog fragment names the four removed methods [R5]
  ---
  duration_ms: 0.1869
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-SWEEP3-METHODS\\tests\\surface\\removed-surface.test.ts:150:1'
  failureType: 'testCodeFailure'
  error: "ENOENT: no such file or directory, open 'D:\\wt\\AIDLC\\T0-SWEEP3-METHODS\\changelog.d\\T0-SWEEP3-METHODS.md'"
  code: 'ENOENT'
  stack: |-
    readFileSync (node:fs:440:20)
    fragmentEntry (file:///D:/wt/AIDLC/T0-SWEEP3-METHODS/tests/infra/changelog.ts:56:10)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SWEEP3-METHODS/tests/surface/removed-surface.test.ts:152:5)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
1..17
# tests 53
# suites 4
# pass 51
# fail 2
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1264.7153
```

### Guard sweep

This card adds no guard. It removes four methods and adds no bound, comparison, filter or early return.

### Repairs

Attempt 2 repairs R3 decision 1, finding F1 (incomplete-red-tap). The RED block now holds the complete output of the RED run. Rows 1 and 2 quote the full test titles. No source, test, fragment or PR summary line changed. The repair has no input form and no failure path, because it changes evidence text only.
