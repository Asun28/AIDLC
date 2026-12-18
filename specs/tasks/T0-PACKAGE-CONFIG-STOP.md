---
id: T0-PACKAGE-CONFIG-STOP
title: "release next stops a package attempt that has a candidate digest with STOP/release-config when build or package is NOT CONFIGURED or aidlc.ops.json is unreadable, as it stops staging (issue 1123)"
status: todo
branch: T0-PACKAGE-CONFIG-STOP
worktree: D:\wt\AIDLC\T0-PACKAGE-CONFIG-STOP
allow_paths:
  - src/loop/release-runner.ts
  - tests/scenarios/release-package-config.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-PACKAGE-CONFIG-STOP.md
  - specs/tasks/T0-PACKAGE-CONFIG-STOP.md
dod_command: npm run typecheck && node --test tests/scenarios/release-package-config.test.ts tests/scenarios/release.test.ts tests/scenarios/release-report-step.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF an attempt in PREPARE has a non-empty candidate digest and a required operation of its target is NOT CONFIGURED or the ops configuration is unreadable, THEN `ReleaseRunner.next` shall save it as STOP with reason `release-config`, disposition `failed` and `global` false, for every target.
  - R2. The R1 stop shall keep the detail and the next action of the staging stop on the base, the PREPARE needs joined by `; ` and `bind the required operations in aidlc.ops.json (see docs/DELIVERY-OPS.md); an inactive optional target does not require them`.
  - R3. WHILE an attempt in PREPARE has no candidate digest or an empty one, `ReleaseRunner.next` shall return `prepare` with the needs of the base and write no attempt record and no journal event.
  - R4. WHEN both required operations of a package attempt are bound and the ops configuration is readable, `ReleaseRunner.next` shall return the package `prepare` directive of the base, with the needs left or else with `install/run proof`.
  - R5. IF a package attempt in PREPARE holds a stored failed `package-run-proof`, THEN `ReleaseRunner.next` shall stop it with STOP/release-health before it reads the ops configuration, as on the base.
  - R6. WHEN `aidlc release next` stops a package attempt for R1, the command shall exit 0, print the `stop` directive and stop the goal with reason `release-config`, as for a staging goal.
  - R7. `docs/OPERATIONS.md`, Standalone release, shall state after the block of package commands that R1 applies to the package target as to the others once the attempt has a candidate digest, that `release next` lists the needs before that, and that R5 comes first.
  - R8. `changelog.d/T0-PACKAGE-CONFIG-STOP.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/release-package-config.test.ts`, new, the test `T0-PACKAGE-CONFIG-STOP acceptance 1`. A package goal is driven to DELIVER, and its attempt gets digest `c1` and the candidate sha. Four ops loads, one fixture each. `opsNotConfigured` gives the detail `operation build: NOT CONFIGURED; operation package: NOT CONFIGURED`. An unreadable load with error `x` gives `ops config unreadable: x (memory)`. Only `package` bound gives `operation build: NOT CONFIGURED`; only `build` bound gives `operation package: NOT CONFIGURED`. Each time `next` returns `stop`, and the attempt is STOP, `failed`, `release-config`, with that detail, the R2 next action and `global` false. The store holds that record, and the runner gets no command. A `release-result` report then stops the goal with `release-config`. RED on 1074f338, Windows, Node 22.23.1: exit 1, `no ops file: Package target: build/package operations and an identified package are required; report with aidlc release report.` and `'prepare' !== 'stop'`. [R1] [R2] [R6] [dod arm 2]
  - 2. Same file, the test `T0-PACKAGE-CONFIG-STOP acceptance 2`, through `src/cli/main.ts` in a fixture with no `aidlc.ops.json`. `aidlc release candidate <id> --digest c1 --sha <sha>` exits 0. `aidlc release next <id> --json` exits 0 and prints the directive `stop`, the state STOP, the reason `release-config` and the two-role detail of item 1. The goal record then has the stop reason `release-config`. RED on 1074f338: deepStrictEqual, actual `['prepare', 'PREPARE', undefined, undefined]`. [R1] [R6] [dod arm 2]
  - 3. Same file, the test `T0-PACKAGE-CONFIG-STOP acceptance 3`, keep rows. Each row returns `prepare` with exactly the listed needs, and the attempt bytes and the journal length do not change. No candidate with no ops file: the digest need, the sha need and both NOT CONFIGURED needs. An empty digest with an unreadable load: the digest need and the unreadable need. An empty source sha with both roles bound: the sha need. Every need met: `install/run proof`. Passes on 1074f338; fails under M2 and M3 of item 5. [R3] [R4] [dod arm 2]
  - 4. Existing tests, unchanged, pass. `tests/scenarios/release.test.ts`: Q16 (a staging goal stops with `release-config`) and `a package attempt asks for its run proof by the command that records it`. `tests/scenarios/release-report-step.test.ts`: `a failed verification stops the attempt as a failed operation of its state does`, where the failed run proof stops before the needs are read and the ops load is read 0 times, and `a package run proof is refused through aidlc release report until the PREPARE needs are met`. No existing line of a test file changes; reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R4] [R5] [dod arm 2]
  - 5. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named tests fail. M1 the base order, the stop after the package branch: items 1 and 2. M2 `candidateDigest !== undefined` as the digest test: item 3, row 2. M3 a stop on any need once the digest is set: item 3, row 3. M4 the stop before the failed run proof check: release-report-step `a failed verification stops the attempt as a failed operation of its state does`. M5 `unreadable` not matched: item 1, row 2. M6 the STOP returned and not saved: items 1 and 2. M7 the stop for the package target only: release.test.ts Q16. [R1] [R3] [R5]
  - 6. `docs/OPERATIONS.md` meets R7; reviewer-verified against the diff. [R7]
  - 7. The changelog fragment meets R8, and `tests/surface/changelog-fragments.test.ts` passes. [R8] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-HEALTH-SAMPLE-WINDOW]
budget: 144
tdd: true
diagnosis:
  root_cause: "`ReleaseRunner.step` handles PREPARE at src/loop/release-runner.ts:319-340 on 1074f338. After the failed run proof check (:320-322) it reads `prepareNeeds` (:323). That list joins the candidate needs (:555-556) and the configuration needs (:559-560). The package branch (:324-327) returns `prepare` whenever the list is not empty (:325). The configuration stop (:328-332) needs a candidate digest and the text `NOT CONFIGURED` or `unreadable` in the list, and only the other targets reach it. The code is wrong and the docs are right. README.md:21: `Package, staging, production and migration targets need their commands bound in aidlc.ops.json; until then a goal for one of them stops with release-config.` docs/OPERATIONS.md:249, in the package block: `aidlc release next <attemptId>  # prepare: needs, or NOT CONFIGURED -> STOP/release-config`. docs/DELIVERY-OPS.md:41-42: `A required role with no binding => STOP/release-config with the exact setup need.` docs/ARCHITECTURE.md:120: `PREPARE --> STOP: NOT CONFIGURED (release-config)`."
  same_class: "The other release-config stops come after PREPARE, which a package attempt never leaves: `issue` stops a STAGE, APPLY or RECOVER step whose role has no binding (src/loop/release-runner.ts:524-526) or whose directory does not exist (:530-532), and the release machine refuses STAGE and APPLY without bound providers (src/core/release-machine.ts:78, :92). A development or operations attempt reads the package roles (:557) and takes the generic branch, so it already stops. `expectedSteps` (:568) reads the same needs to decide whether `package-run-proof` can be reported; it stays, so the report is refused while any need is left. The issue's option B, a typed result shared by `next` and `expectedSteps`, is not taken; option A, which the issue recommends, is."
sweep: "Base: origin/main 1074f338, which merged T0-HEALTH-SAMPLE-WINDOW (PR 1165); its release-runner.ts change is the OBSERVE health evaluation at :393-397, away from PREPARE. origin/main 8f137513 changes docs/OPERATIONS.md at lines 283-289 and 846-860 only, below the insertion point, and no other path of this card. Line numbers read with `git grep -n` on 1074f338. Tests that reach a package attempt: release.test.ts:418 (both roles bound); release-report-step.test.ts (stored attempts with both roles bound; `next` reaches a package attempt in PREPARE after a failed run proof at :245 and with every need met at :394); run-driver.test.ts:651 (a package goal in DELIVER returns `release` with no release step); health-op.test.ts:410 (`opsNotConfigured` in OBSERVE). `aidlc cards impact` lists 12 test files that import release-runner.ts, 3 that name it and 86 that name docs/OPERATIONS.md. On the prototype all 100 and the fragment test ran: 2768 tests, 2741 pass, 27 skipped, 0 fail; the DoD files alone give 31 of 31 passing, and the typecheck exits 0. It lists T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON (todo) on docs/OPERATIONS.md, each in another section; `aidlc orch` serialises them with this card. Overlap: T0-HEALTH-SAMPLE-WINDOW (merged in 1074f338) held src/loop/release-runner.ts, so this card depends on it. The orchestrator removed a dependency on T0-RELEASE-TERMINAL-REPLAY at registration, because that card does not hold release-runner.ts. The T0-RELEASE-TERMINAL-REPLAY card on main lists src/loop/controller.ts, src/core/types.ts, its test and tests/surface/public-surface.txt, not release-runner.ts; if it stays so, the dependency on it only orders the merges. No other open card of the brief (T0-REGISTRY-ID-INDEX, T0-EVAL-CASE-REPLAY, T0-QUOTA-HEADER-DELAY, T0-SHIP-MERGE-QUEUE, T0-PLAN-BOOKKEEPING-STALL, T0-AMBITION-TARGET-DROPPED) shares a path."
forbid:
  - network
  - "a new file under src/"
  - "a change to an existing line of a test file"
non_goals:
  - "the issue's option B: a typed preparation result shared by `next` and `expectedSteps` in place of the text match on `NOT CONFIGURED` and `unreadable`"
  - "a stop with no candidate digest: `release next` still lists the needs, the candidate need first, as for staging"
  - "the stop detail: it joins every need left, a missing source sha too, as the staging stop does"
  - "running the bound build or package operations: the package target still ends in PREPARE with a manual run proof"
hygiene: "Issue 1123, option A of the issue, which it recommends. Prototype on 1074f338: 115 changed lines outside the card file (src 13, the new test file 99, docs 2, the fragment 1). Budget 144 is 125% of 115, rounded up. RED, Windows, Node 22.23.1: `node --test tests/scenarios/release-package-config.test.ts` exits 1; items 1 and 2 fail as they state, item 3 passes. Each mutant of item 5 failed its named tests on the prototype. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T1-RUNNER-SPLIT-ATTEMPT (run the tests `aidlc cards impact` lists for release-runner.ts before R3); T0-EVALS-EXIT-LOAD (mutants in copies with a node_modules junction); T0-BASE-SYNC-CLEAN-MERGE (the CLI test spawns node only, with no git commit or merge). Older: T0-ORCH-AGREE-NO-LANE and T0-DONE-GOAL-CARD-READERS (keep rows beside the moved branch: item 3); T0-FAMILY-CHECK-FORMS (a repro of a row table names the whole test file); T0-SHIP-FAILURE-UNSETTLED (a keep row compares the attempt bytes and the journal length)."
doc_sync: "docs/OPERATIONS.md, Standalone release: a new paragraph after the package commands block (after line 251) with the R7 statements; the block's comment at line 249 already states the stop and stays. README.md:21, docs/DELIVERY-OPS.md:41-42 and docs/ARCHITECTURE.md:120 already state the stop and stay. changelog.d/T0-PACKAGE-CONFIG-STOP.md."
---

# T0-PACKAGE-CONFIG-STOP

Issue: 1123

## Deliverable
`aidlc release next` stops a package attempt that has a candidate digest with STOP/release-config when `build` or `package` is NOT CONFIGURED or `aidlc.ops.json` is unreadable. A staging attempt stops the same way today.

## Context
The docs state one rule for every delivery target: a required operation with no binding stops the release with `release-config`. Staging, production and migration follow it once a candidate digest is set. The package branch of PREPARE returns `prepare` first whenever any need is left, so a package attempt never reaches the stop. An unattended caller then gets the same `prepare` directive on every call, and no command can meet it. The code is wrong, not the docs. The fix moves the existing configuration stop before the package branch and keeps the failed run proof check first.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/release-package-config.test.ts tests/scenarios/release.test.ts tests/scenarios/release-report-step.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on 1074f338 items 1 and 2 fail as each states. Item 4 holds every existing test of the DoD files.

## PR summary

### What
`aidlc release next` now stops a package attempt with STOP/release-config once it has a candidate digest and `build` or `package` is NOT CONFIGURED, or `aidlc.ops.json` is unreadable. Before, the attempt got the same `prepare` directive on every call, and no command could meet it.

### Why / Intent
Issue 1123: the docs state one release-config rule for every delivery target, but the package branch of PREPARE returned `prepare` before the stop. The code was wrong, not the docs. Option B of the issue, a typed preparation result in place of the text match, was not taken; the issue recommends option A.

### How / Behaviour
`ReleaseRunner.step` in `src/loop/release-runner.ts` now checks the configuration stop before the package branch of PREPARE. The stored failed `package-run-proof` check still comes first. Without a candidate digest, `release next` still lists the needs.

### System impact
Only a package attempt in PREPARE with a candidate digest and a configuration need changes. Other targets keep their behaviour.
CLI/API/state compatibility: `aidlc release next` exits 0 and prints a `stop` directive, as for staging. The goal stops with `release-config`. No option, configuration key or record schema changes.
Performance and resource lifetime: Not applicable: no process, file or timer is added.
Concurrency and locking: Not applicable: no lock changes; the stop is saved as the staging stop is.

### Security
Permissions and trust boundaries: Not applicable: no new path; the stop starts no command.
Untrusted input: Not applicable: no new input.
Secrets and personal data: The stop detail holds the role names and the ops load error, as the staging stop does.
Dependency changes: Not applicable: no package changes.

### Tests and review
New file `tests/scenarios/release-package-config.test.ts`. Acceptance 1 stops for four ops loads through `ReleaseRunner`. Acceptance 2 stops through the CLI with no ops file. Acceptance 3 keeps `prepare` with no digest, an empty digest, an empty sha and every need met.
Failure cases: each missing role, an unreadable configuration, and an empty digest; seven mutants each fail their named tests.
Evidence and verification limits: the DoD and the mutants ran on Windows, Node 22; the Attempt evidence holds the results. CI runs the full suite and the build.

### Risk
Low: one condition moves above the package branch, with the same text and stop.
Failure and detection: a package release with an unbound role now stops with `release-config` and its detail names the role.
Rollback and state recovery: revert the commit. A stopped attempt stays STOP; a new release attempt starts after the binding is fixed.

### Ownership
Card T0-PACKAGE-CONFIG-STOP, issue 1123.

### Docs
`docs/OPERATIONS.md`, Standalone release: a paragraph after the package commands. `changelog.d/T0-PACKAGE-CONFIG-STOP.md`.

## Attempt evidence

Base: origin/main 75c046c0. The cited lines hold on this base: PREPARE at src/loop/release-runner.ts:319-340, prepareNeeds at :553. RED commit 5f037f87 (test only): `node --test tests/scenarios/release-package-config.test.ts` exits 1. Item 1 fails with `no ops file: Package target: ...` and `'prepare' !== 'stop'`. Item 2 fails with actual `['prepare', 'PREPARE', undefined, undefined]`. Item 3 passes. Windows, Node 22.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-PACKAGE-CONFIG-STOP acceptance 1` | RED on 75c046c0; passes on the candidate |
| 2 | `T0-PACKAGE-CONFIG-STOP acceptance 2` | RED on 75c046c0; passes on the candidate |
| 3 | `T0-PACKAGE-CONFIG-STOP acceptance 3` | passes on 75c046c0 and on the candidate; fails under M2 and M3 |
| 4 | release.test.ts and release-report-step.test.ts in the DoD; `git diff origin/main...HEAD -U0 -- tests/` adds one new file only | pass; no existing test line changes |
| 5 | mutant sweep below, each mutant alone in a `git archive` copy with a node_modules junction | each mutant fails its named tests |
| 6 | docs/OPERATIONS.md paragraph after the package commands block | states R7 |
| 7 | `tests/surface/changelog-fragments.test.ts` | pass |
| 8 | `npm run typecheck` (`check:tree` included) | exit 0 |

DoD on the candidate, Windows, Node 22: exit 0; typecheck clean; the four DoD test files 35 of 35 pass. The 14 other files `aidlc cards impact` lists for release-runner.ts, with run-driver.test.ts, readme.test.ts and prose.test.ts: 240 tests, 237 pass, 3 skipped, 0 fail.

Guard sweep (the guard the change adds is the moved stop condition; each mutant alone):

| Mutant | Loosened or changed form | Failed tests |
|---|---|---|
| M1 | the base file: the stop after the package branch | items 1 and 2 |
| M2 | `candidateDigest !== undefined` | item 3, row `empty digest, unreadable` |
| M3 | a stop on any need once the digest is set | item 3, row `empty source sha, both bound` |
| M4 | the stop before the failed run proof check | release-report-step `a failed verification stops the attempt as a failed operation of its state does` |
| M5 | `unreadable` not matched | item 1, row `unreadable` |
| M6 | the STOP returned and not saved | items 1 and 2 |
| M7 | the stop for the package target only | release.test.ts Q16 `a staging goal reaches DELIVER and stops with release-config` |
