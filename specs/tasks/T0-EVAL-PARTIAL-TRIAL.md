---
id: T0-EVAL-PARTIAL-TRIAL
title: "An eval variant run that stops because a temporary checkout cannot be created gives the verdict inconclusive, with its partial counts and the checkout error, not a verdict from an incomplete last trial (issue 1122)"
status: todo
branch: T0-EVAL-PARTIAL-TRIAL
worktree: D:\wt\AIDLC\T0-EVAL-PARTIAL-TRIAL
allow_paths:
  - src/evals/runner.ts
  - tests/surface/evals.test.ts
  - changelog.d/T0-EVAL-PARTIAL-TRIAL.md
  - specs/tasks/T0-EVAL-PARTIAL-TRIAL.md
dod_command: npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `runTrials` with a variant stops because a temporary checkout cannot be created, its report shall carry the verdict `inconclusive` with the reason `a temporary checkout could not be created, so the run stopped before its trials were complete`, in place of the `compareTrials` verdict.
  - R2. The report of a run that R1 names shall keep the per-case and total figures of the runs made, count no run for the checkout that failed, and keep `checkoutError`.
  - R3. A variant run with no checkout error shall keep the `compareTrials` verdict and reason, and the exit codes of `aidlc evals run` shall stay as they are.
  - R4. `changelog.d/T0-EVAL-PARTIAL-TRIAL.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/evals.test.ts`, new, T0-EVAL-PARTIAL-TRIAL acceptance 1. A repository of two commits has an untracked `node_modules` directory, so each temporary checkout links it once. Two cases c0 and c1 pass on `ok`. A MockProvider answers `ok` on HEAD and `no` on the ref, in turn. `runTrials` runs 3 trials against `HEAD~1`, which needs 12 checkouts. `mock.method` on `fs.symlinkSync`, with `syncBuiltinESMExports`, throws `link unavailable` at link 11 in row 1 and at link 12 in row 2. Row 1 gives per-case trials HEAD [3, 2] and ref [3, 2]. Row 2 gives HEAD [3, 3] and ref [3, 2]. Both rows give the R1 verdict and reason and `checkoutError` `link unavailable`. Row 3 throws at no link and gives [3, 3], [3, 3], `better` and no `checkoutError`. The mock is restored after each row. RED on 05bcaac9: row 1 gets `better` with the pass-rate reason beside `link unavailable`. [R1] [R2] [R3] [dod arm 2]
  - 2. Existing tests. The T1-EVAL-VARIANT tests pass unchanged: `better`, `worse`, the model-error and quota-hold reasons, and `--trials 2`. Two existing import lines change, one import line is new, and nothing else of an existing test changes. Line 1 adds `mock` to the `node:test` import. Line 4 adds the default import `fs` to the `node:fs` import. A new line imports `syncBuiltinESMExports` from `node:module`. Every other test of the DoD files passes unchanged. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R3] [dod arm 2]
  - 3. Mutant sweep in the attempt evidence. Each mutant runs alone in a copy, and its named tests fail. M1 no R1 override: item 1 (row 1). M2 the override with no checkout error too: item 1 (row 3) and both T1-EVAL-VARIANT acceptance 1 tests. M3 the override only when the HEAD side's per-case trial counts differ: item 1 (row 2). [R1] [R3]
  - 4. The changelog fragment meets R4, and `tests/surface/changelog-fragments.test.ts` passes. [R4] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 57
tdd: true
diagnosis:
  root_cause: "`runTrials` stops all trials at the first checkout that cannot be created (src/evals/runner.ts:517-520) and records no run for it. `figures` takes the trial count from the longest per-case list (:466) and averages each trial over the runs it has (:467-470). A third trial with one case then counts as a third trial. `compareTrials` gets every case id (:535), sees 3 trials per side with no hold or error, and decides `better` (:536). The checkout error is attached after the verdict (:538)."
  same_class: "Every stop of a trial run before its last case. A quota hold in `runTrials` (:523) is counted in `quotaHolds`, which `compareTrials` reads as no-verdict, so the verdict is `inconclusive` (T1-EVAL-VARIANT acceptance 2). `--trials` without `--variant` gives no verdict; its partial counts stand beside `checkoutError`, and the CLI exits 1 (src/cli/main.ts:1835). The reviewer bench fills every case of every trial and scores a stopped or failed case as no-verdict or error (src/review/bench.ts:249-251, :326), so `compareTrials` there gives `inconclusive`."
sweep: "Base: main 828b45cf. The prototype ran on 05bcaac9; src/evals/runner.ts, src/cli/main.ts and tests/surface/evals.test.ts are the same on both. Lines read with `grep -n` on the base. The DoD passed in the prototype, exit 0. `aidlc cards impact` lists only T0-EVAL-SUITE-QUOTA (issue 1121) and T0-EVAL-DUPLICATE-ID (issue 1126), drafted with this card, on these paths: both also change src/evals/runner.ts and tests/surface/evals.test.ts, so `aidlc orch` runs the three one after another. Each was prototyped alone on 05bcaac9; the first to merge moves the line numbers the others cite. The prototype also ran the tests `cards impact` lists for the two files: tests/infra/exec-sync-tree, tests/surface/enum-once, templates, eval-test-temp and evals-exit, 144 pass; layers, test-git-helper and test-temp pass in `check:tree`. The running lanes T1-TEXT-PILOT-HARNESS, T0-ARC-VERIFIED-EVIDENCE and T0-ASYNC-DEPLOY-NO-ID and the registered T0-ARC-REPAIR-CARDS, T0-HEALTH-SAMPLE-WINDOW and T0-RELEASE-TERMINAL-REPLAY share no path with this card. The doc_sync files stay out of allow_paths; docs/OPERATIONS.md is in the allow_paths of T0-ARC-VERIFIED-EVIDENCE and T0-ARC-REPAIR-CARDS."
forbid:
  - network
  - "a change to an existing line of a test file other than the two import lines that acceptance 2 names"
  - "a new file under src/"
non_goals:
  - "option B of the issue: no filtering to complete paired trials and no planned, complete and excluded trial counts"
  - "the trial count of a side, which stays the longest per-case list"
  - "a run without `--variant`, which has no verdict"
hygiene: "Issue 1122, option A. Prototype on 05bcaac9: 45 changed lines outside the card file (src/evals/runner.ts 4, tests/surface/evals.test.ts 40, the fragment 1). Budget 57 is 125% of 45, rounded up. RED, Windows, Node 22.23.1: `node --test --test-name-pattern T0-EVAL-PARTIAL-TRIAL tests/surface/evals.test.ts` exits 1. Row 1 (`checkout 11`) gets ['better', 'pass rate 1.00 to 1.00 HEAD, 0.00 to 0.00 \"HEAD~1\": the ranges do not overlap', 'link unavailable'], expected the R1 verdict and reason. The issue reproduction gives `[3, 2] 3 better link unavailable` on the base. Each mutant of item 3 failed its named tests in the prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run every test `cards impact` lists for src/evals/runner.ts before R3); T0-CARD-SIZE-PATHS (line numbers read with grep -n on the base); T0-BASE-SYNC-CLEAN-MERGE (the test commits through `twoCommits()`, whose git helper passes user.name and user.email)."
doc_sync: "At CLOSE on main. docs/OPERATIONS.md, Evals, Variant runs, after `inconclusive when either side has fewer than 3 trials or a model error or quota hold in any trial`: also when a temporary checkout cannot be created, which stops the run; the report keeps the partial counts and the error. evals/README.md and templates/evals/README.md (kept identical), the variant bullet: the same rule. changelog.d/T0-EVAL-PARTIAL-TRIAL.md."
---

# T0-EVAL-PARTIAL-TRIAL

Issue: 1122

## Deliverable
`aidlc evals run --variant <ref>` gives the verdict `inconclusive` when a temporary checkout cannot be created. The report keeps the counts of the runs made and the checkout error, and the exit code stays 1.

## Context
A variant run stops at the first checkout it cannot create. The runner counts a trial as complete when one of its cases ran. With two cases, a failure at checkout 11 or 12 leaves a third trial with one case on a side. The verdict is still computed from three trials and can be `better`. The issue's option A makes any checkout interruption give `inconclusive`. The figures and the error stay as they are.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/evals.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 passes; on main 05bcaac9 it fails as it states. Item 2 holds every existing test of the DoD files.

## PR summary

### What
`aidlc evals run --variant <ref>` now gives the verdict `inconclusive` when a temporary checkout cannot be created. Before, a run that stopped in its last trial could still get `better` or `worse`.

### Why / Intent
Issue 1122: a stop at checkout 11 of 12 left a third trial with one case, and the verdict counted it as a full trial. This change takes option A of the issue. Option B, which filters to complete paired trials, is not taken; it changes the counts and needs more code.

### How / Behaviour
`runTrials` in `src/evals/runner.ts` still computes the `compareTrials` verdict. When the run recorded a checkout error, it then sets the verdict to `inconclusive` with a fixed reason. The per-case and total figures and `checkoutError` stay as before.

### System impact
Only the verdict and reason of a variant run with a checkout error change.
CLI/API/state compatibility: the exit codes of `aidlc evals run` do not change; a checkout error still exits 1. No option, key or stored record changes.
Performance and resource lifetime: Not applicable: the change adds one comparison and starts nothing.
Concurrency and locking: Not applicable: no lock or shared state changes.

### Security
Permissions and trust boundaries: Not applicable: no new path, command or permission.
Untrusted input: Not applicable: the change reads no new input.
Secrets and personal data: Not applicable: the reason is a fixed text, and the checkout error was already in the report.
Dependency changes: Not applicable: no package changes.

### Tests and review
A new test in `tests/surface/evals.test.ts` mocks `fs.symlinkSync` to fail at link 11, link 12 and no link. The first two rows expect `inconclusive`, the partial counts and the error. The third row expects `better`.
Failure cases: a checkout failure on the HEAD side and on the ref side of the last trial.
Evidence and verification limits: the DoD ran on Windows 11 with Node 22. CI runs the full suite and the build.

### Risk
Low: one guarded assignment after the verdict, in one function.
Failure and detection: a wrong guard shows as a wrong verdict in the report and in the new test.
Rollback and state recovery: revert the commit. The change writes no state.

### Ownership
Card T0-EVAL-PARTIAL-TRIAL, goal g-20261218061618-e24247, issue 1122.

### Docs
`changelog.d/T0-EVAL-PARTIAL-TRIAL.md`. The card's doc_sync updates `docs/OPERATIONS.md` and both `evals/README.md` copies on main at CLOSE.

## Attempt evidence
Base: main 6b3dc7d5, after PR 1151 (T0-EVAL-DUPLICATE-ID). The card's premises hold there: `runTrials` still stops at the first failed checkout and attaches `checkoutError` after the `compareTrials` verdict. The lines moved: the stop is at src/evals/runner.ts:521-524, the verdict at :540 and `checkoutError` at :542.
RED: commit 16f5d4e0. `node --test --test-name-pattern T0-EVAL-PARTIAL-TRIAL tests/surface/evals.test.ts` exits 1. Row 1 (link 11) gets `better` with the pass-rate reason beside `link unavailable`; row 2 fails the same way; row 3 passes.
GREEN: one guarded assignment after `compareTrials` in `runTrials`, and the doc comment.

Guard sweep, each mutant alone in a `git archive` copy with a node_modules junction:
- M1, the guard removed (`if (false)`): item 1 rows 1 and 2 fail.
- M2, the guard always true (`if (true)`): item 1 row 3 and both T1-EVAL-VARIANT acceptance 1 tests fail.
- M3, the guard only when HEAD's per-case trial counts differ: item 1 row 2 fails.

| Item | Proof | Result |
|---|---|---|
| 1 | `evals.test.ts` T0-EVAL-PARTIAL-TRIAL acceptance 1, rows link 11, link 12 and none | pass |
| 2 | DoD arm 2: every T1-EVAL-VARIANT test passes; `git diff origin/main...HEAD -U0 -- tests/` changes only lines 1 and 4, adds the `node:module` import at line 6 and appends the new test | pass, reviewer |
| 3 | Mutants M1, M2 and M3 above, each failing its named tests | pass |
| 4 | `changelog.d/T0-EVAL-PARTIAL-TRIAL.md`; DoD arm 2 runs `changelog-fragments.test.ts` | pass |
| 5 | DoD arm 1: `npm run typecheck`, `check:tree` included | pass |
