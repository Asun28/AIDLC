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
