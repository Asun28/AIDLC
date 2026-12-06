---
id: T0-SHIP-CI-WAIT-FAULTS
title: "The fault-point check drives two CI WAIT commands, a guard stop and a resume to CLOSE, counts `resumeCi` calls under I5 and compares `ciWait` at rest"
status: merged
branch: T0-SHIP-CI-WAIT-FAULTS
worktree: D:\wt\AIDLC\T0-SHIP-CI-WAIT-FAULTS
allow_paths:
  - tests/scenarios/fault-points.test.ts
  - .claude/skills/verify-card-run-writes/SKILL.md
  - docs/OPERATIONS.md
  - specs/tasks/T0-SHIP-CI-WAIT-FAULTS.md
dod_command: npm run typecheck && node --test tests/scenarios/fault-points.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ci-wait-resume.test.ts tests/surface/agent-text-audit.test.ts tests/surface/templates.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `COVERED` (`tests/scenarios/fault-points.test.ts`) shall gain stage G, `card next` on a CI WAIT whose `ciWait.ownerGeneration` is one higher than the run's, with its own fault-free end: STOP `ci` and the seeded `ciWait`.
  - R2. `COVERED` shall gain stage H, `card next` on a CI WAIT that passes its stops, over a ship path whose `resumeCi` merges, with its own fault-free end: CLOSE, no `ciWait`, no pool request.
  - R3. The observation of each command shall count `resumeCi` calls apart from `ship` requests, so I5 reports two of them over one command and its recovery.
  - R4. The end state the liveness check compares shall include `ciWait`.
  - R5. Each fault point of G and H shall reach its stage's fault-free end or match a `KNOWN_VIOLATIONS` pin with its counterexample, with no invariant violation.
  - R6. The coverage record of `.claude/skills/verify-card-run-writes/SKILL.md` shall name the commands of G and H and their ends.
  - R7. `docs/OPERATIONS.md`, Fault-point check, shall state (a) the count of covered commands; (b) the commands of G and H and their ends; (c) that I5 counts `resumeCi` calls on their own.
acceptance:
  - 1. A new subtest runs stage H's command fault-free and asserts an observation of one `resumeCi` call and no `ship` request, with no violation. Then, against the same baseline, a second call of the stub `resumeCi`: the observation counts `resumeCi` 2 and `ship` 0, and `check` reports exactly one violation, I5. RED before this card: the observation has no `resumeCi` count. [R3] [dod arm 2]
  - 2. The G and H tests pass: each fault-free run rests at its own end within `NEXT_BOUND` calls, G with `ciWait` deep-equal to the seeded one and H with none, and every fault point is driven to rest. [R1] [R2] [R4] [R5] [dod arm 2]
  - 3. The judge test passes with no unpinned and no stale point. A pin for G or H names an end-state difference only, with its hypothesis, counterexample and documented recovery. [R5] [dod arm 2]
  - 4. The PR summary quotes the failing line of the check under a scratch break that drops the stage G STOP write, reverted before the commit. [R5]
  - 5. Stages A to F keep their expected ends, writes and pins. The changed lines of shared code are only: the stage letters widened to A to H, the end each stage selects, the `ciWait` field of the end state, the `resumeCi` count and `DOC_SENTENCES`. [R4] [R5] [dod arm 2]
  - 6. Coverage record and doc text (reviewer-verified against the diff). SKILL.md makes R6's statement and `agent-text-audit.test.ts` passes; `docs/OPERATIONS.md` makes statements (a) to (c) of R7, and `DOC_SENTENCES` holds the changed sentences. [R6] [R7] [dod arm 2]
depends_on: [T0-SHIP-CI-WAIT-RESULTS]
budget: 150
tdd: true
diagnosis:
  root_cause: "T0-SHIP-CI-WAIT-GUARDS and -RESUME give `card next` two write paths that no stage drives (tests/scenarios/fault-points.test.ts:148-176); `observe` (:369) collects no `resumeCi` call, the fault-free end selection (:780) knows only TIME, FOLLOWUPS and CLOSE, and `endState` (:529) has no `ciWait`."
  same_class: "The checkpoint write of T0-SHIP-CI-WAIT-ON gets its stage in that card."
sweep: "git grep at main f43aac8f. `Stage` at fault-points.test.ts:46; `startAt` at :102; `COVERED` at :148; `FAULT_FREE_CLOSE` requests at :220; `observe` at :369; I5 at :408; `endState` at :529; `KNOWN_VIOLATIONS` at :619; end selection at :780; stage patterns at :796 and :823; `DOC_SENTENCES` at :737, read from OPERATIONS.md (:785). Coverage record: SKILL.md:19-41, pinned by agent-text-audit.test.ts:41."
non_goals:
  - "the stage of the checkpoint write: card T0-SHIP-CI-WAIT-ON"
  - "a fix for an invariant violation the new stages find: the skill's Findings section, a T0-bugfix card"
  - "the Sync commit line: it moves at CLOSE to the merge commit, after the check passes there (card-loop.md, SHIP)"
  - "the PR view after the merge, the check-run read and the merge-state read, which accept a timed-out receipt: unchanged, a follow-up issue"
hygiene: "No src change. The stages seed `ciWait` in the store, as no src code creates one before T0-SHIP-CI-WAIT-ON. An invariant violation stops the card for the skill's Findings, never a pin. Ten newest lessons of docs/LESSONS.md checked on 2026-12-07: time the whole DoD, fault-points beside the other scenario files, against the 540 s DoD limit before `card attempt`, and split its run if it exceeds it, keeping every check (T0-LEASE-RELEASED-DIR); complete RED TAP (T0-SWEEP3-METHODS, T0-LABELS-GPT-62-SOL); TEMP and TMP outside the profile in a lane scratch directory (T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE); one subtest per row (T0-GRACE-STORED-GE); the rest do not apply. Estimate (added plus deleted, a changed line counted twice): fault-points.test.ts 132 (stages and seeds 40, ends and selection 26, `resumeCi` count and subtest 20, `endState` 4, pins 30, patterns and sentences 12), SKILL.md 6, OPERATIONS.md 6; 144."
doc_sync: docs/OPERATIONS.md, .claude/skills/verify-card-run-writes/SKILL.md
---

# T0-SHIP-CI-WAIT-FAULTS

From issue 614. Order: T0-SHIP-CI-WAIT and T0-SHIP-CI-MERGE-BY, T0-SHIP-CI-WAIT-GUARDS, -RESUME, -RESULTS, this card, then -ON, -DOCS.

## Deliverable
The fault-point check fails each write of a CI WAIT guard stop and of a CI resume to CLOSE, finds a second resume call, and compares the checkpoint at rest. It runs before any code creates a CI wait.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/fault-points.test.ts tests/scenarios/ci-wait-guards.test.ts tests/scenarios/ci-wait-resume.test.ts tests/surface/agent-text-audit.test.ts tests/surface/templates.test.ts
```
- Expected exit code: 0
- Assertion: stages G and H and the `resumeCi` count subtest pass; every other test passes unchanged.

## PR summary

### What
The fault-point check now drives eight card-run commands. Stage G runs `card next` on a CI WAIT of another owner generation and must end at STOP/ci with the `ciWait` kept. Stage H runs `card next` on a CI WAIT that passes its stops and must end at CLOSE through `resumeCi`. I5 counts `resumeCi` calls on their own, and the liveness end state compares `ciWait`.

### Why / Intent
Issue 614: cards T0-SHIP-CI-WAIT-GUARDS and -RESUME gave `card next` two write paths that no stage failed. The check must cover them before card T0-SHIP-CI-WAIT-ON lets code create a CI wait. The option not taken: wait for -ON and drive the real checkpoint write; that leaves two shipped paths unchecked meanwhile.

### How / Behaviour
Stages G and H start where stage D starts and seed `ciWait` for PR 42 in the store. The fixture ship path gets a `resumeCi` stub that merges through a separate dry-run path, so it adds no `ship` request. `observe` counts its calls, and `endState` records the stored `ciWait`. Two pins on H repeat the known H9 and H10 defects of stage D.

### System impact
CLI/API/state compatibility: Not applicable: test, skill and doc text only; no src file changes.
Performance and resource lifetime: the fault-point file gains 5 tests and 9 fault points. The whole DoD ran in 34.6 s through the loop, and in 424 to 779 s by hand with temporary files on drive D.
Concurrency and locking: Not applicable: each fault run uses its own temporary state directory, as before.

### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: the stages read only fixture data.
Secrets and personal data: Not applicable: no new text reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/fault-points.test.ts` gains stages G and H, each with its fault-free end, and a subtest that a second `resumeCi` call is exactly one I5 violation.
Failure cases: under a scratch break that dropped the stage G STOP write in `CardRunner.act`, stage G failed with `at least one card-run record write`; the break was reverted before the commit.
Evidence and verification limits: the DoD result, the RED receipt and the guard sweep are in the card. CI runs the full suite and the build.

### Risk
Low: no product code changes. The new pins name existing defects with a documented recovery.
Failure and detection: a later change to the CI WAIT write paths fails the G or H tests of the fault-point check in CI.
Rollback and state recovery: revert the commit. No stored state changes.

### Ownership
Card T0-SHIP-CI-WAIT-FAULTS, goal g-20261206194408-c33f93, issue 614.

### Docs
`docs/OPERATIONS.md`, Fault-point check: the eight commands, the ends of G and H, the seeded `ciWait`, the I5 `resumeCi` count and the CI wait in the liveness comparison. `.claude/skills/verify-card-run-writes/SKILL.md`: the coverage record and the run time.

## Attempt evidence

Attempt 1, 2026-12-07, Windows 11, Node 22.23.1, base origin/main 5226cefd. Effort: medium. TEMP and TMP: the lane directory `D:\tmp\aidlc-faults`, outside the user profile. Commits: RED test ab871571, implementation, docs and PR summary ef829986, card evidence after it.

Sites on 5226cefd, as the sweep names them at f43aac8f: `Stage` at fault-points.test.ts:46; `startAt` at :102; `COVERED` at :150 (the card names :148); `FAULT_FREE_CLOSE` requests at :220; `observe` spawned at :369; I5 at :408; `endState` return at :529; `KNOWN_VIOLATIONS` at :619; end selection at :780; stage patterns at :795 and :823; `DOC_SENTENCES` at :737. SKILL.md Coverage at :19-41. Each requirement still held on 5226cefd.

Found during the run: the fixture run holds owner generation 0, so stage G seeds owner generation 1. On the dry-run path the candidate digest is the sha `sha-fp`, so the seeded `ciWait` is a literal. `DryRunShipPath` has no `resumeCi`, so the fixture ship path gets a stub that merges through a second dry-run path; it adds no `ship` request. Stage H's first full run found two unpinned points, `H/append OPERATION_ISSUED` and `H/record 1`, with the end-state difference of D's H9 and H10 pins plus the kept `ciWait`, and no invariant violation. The resume issues its operation through the same `CardRunner.ship` lines as D (card-runner.ts:2022-2027 and `finish` in `applyShipResult`), so both are pinned with H9 and H10, their counterexamples and the recovery `aidlc ops reconcile`.

Scratch break (acceptance 4): `next = write.save(next)` of the `STOP` case of `CardRunner.act` (card-runner.ts:1417) became `next = next.stop?.reason === 'ci' ? next : write.save(next)`. `node --test --test-name-pattern "^G " tests/scenarios/fault-points.test.ts` exited 1; its first failing line: `not ok 1 - G next at a CI WAIT of another owner generation (card next, STOP/ci): the fault-free run has fault points and no violation, and every fault point and its recovery keep I1 to I6 [R1] [R2] [R3]` with `error: 'at least one card-run record write'`; the second test showed `state: 'SHIP'` in place of `'STOP'`. The file was restored from `git show HEAD:src/loop/card-runner.ts`; `git status` showed no src change.

Budget (added plus deleted outside the card file, `git diff --numstat 5226cefd`): fault-points.test.ts 96, SKILL.md 8, OPERATIONS.md 6: 110 of 150.

| Item | Proof | Result |
|---|---|---|
| 1 | `stage H counts one resumeCi call and no ship request, and a second resumeCi call is exactly one I5 violation [R3]`: resumeCi 1, ship 0, no violation; after a second stub call resumeCi 2, ship 0 and one violation starting `I5:`. RED on ab871571: the observation had no `resumeCi` count | pass |
| 2 | The G and H rows of `the fault-free run has fault points ...` and `the fault-free run rests at stop with FAULT_FREE_CI_STOP` / `close with FAULT_FREE_RESUME`; G's end holds `ciWait` deep-equal to `ciWaitAt('G', 0)`, H's holds none; the judge row asserts every counted point of each stage was driven to rest | pass |
| 3 | `every fault point of A to H reaches its command's fault-free end state or matches its pin exactly, and no pin is stale`; `every pin names a fault point, a difference, its hypothesis and a counterexample, and a documented recovery` | pass |
| 4 | Scratch break above; the PR summary quotes its failing line | done, reverted |
| 5 | A to F rows unchanged and passing in the DoD; shared-code diff: `Stage` letters, `endOf`, `ciWait` in `EndState` and `endState`, the `resumeCi` count in `Ctx`, `open`, `observe` and I5, `DOC_SENTENCES`. The two A to F end constants gain `ciWait: null` for the new field | pass, reviewer |
| 6 | SKILL.md Coverage names the G and H commands and ends; OPERATIONS.md Fault-point check states (a) eight commands, (b) G and H with their ends, (c) the I5 `resumeCi` count; `DOC_SENTENCES` holds the changed and new sentences; `agent-text-audit.test.ts` and `templates.test.ts` pass in the DoD | pass, reviewer |

Other checks run: every `tests/surface` file that names `docs/OPERATIONS.md` (36 files, 1071 tests, 1061 pass, 0 fail, 10 skipped), at ef829986 before the DoD.

### Guard sweep

Each mutant is one replacement in `tests/scenarios/fault-points.test.ts` at ef829986, run with `--test-name-pattern "^(G |H |stage H)"` and then restored. Script: `D:\tmp\aidlc-faults\sweep.mjs`.

| Guard | Loosened form | Failing rows |
|---|---|---|
| M1 the `resumeCi` count in `observe` | `resumeCi: 0` | stage H counts one resumeCi call |
| M2 `endOf` selects G's end | never selected | G rests at stop with FAULT_FREE_CI_STOP |
| M3 `endOf` selects H's end | never selected | H rests at close with FAULT_FREE_RESUME |
| M4 G's seed one owner generation above the run | `generation + 0` | G has fault points and no violation; G rests at stop |
| M5 `ciWait` in `endState` | `ciWait: null` | G rests at stop with FAULT_FREE_CI_STOP |
| M6 `startAt` seeds G | H only | G has fault points and no violation; G rests at stop |
| M7 `startAt` seeds H | G only | H has fault points and no violation; H rests at close |

The H pins are no guard: without them the judge row failed with the two unpinned points named above (the first full run).

### DoD

Timing against the 540 s limit of the loop-run DoD (R3 decision 2, F1). Three runs of the unchanged `dod_command` exited 0:

| Run | Commit | TEMP and TMP | Duration | Limit |
|---|---|---|---|---|
| By hand, while the guard sweep and the other lane's DoD had just run | ef829986 | lane directory | 779 s | over |
| Loop-run DoD of `card attempt` (attempt 1 `loopDod`: exitCode 0, timedOut false, 171 tests pass) | 04ee9996 | the CLI's default | 34.6 s | under |
| By hand, after R3 decision 2 | 04ee9996 | lane directory | 424 s | under |

The loop run is the one the 540 s limit applies to, and it ended in 34.6 s. The slow runs used the lane directory on drive D for the fixtures' temporary state. No split is needed, so the DoD keeps its single command and every check. Attempt 2 records the loop-run DoD again on the repaired candidate.

The first run below: the card's `dod_command` on commit ef829986, TEMP and TMP in the lane directory, 779 s. The first block is `npm run typecheck` (tsc, then its check:tree tests); the second is the node --test run of the five DoD files.

```text
# tests 228
# suites 34
# pass 228
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 17625.5808
# tests 171
# suites 15
# pass 171
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 756678.9065
DOD-EXIT 0 after 779 s at ef829986
```

### RED receipt

Commit ab871571 (test only). Command: `node --test --test-name-pattern "stage H counts" tests/scenarios/fault-points.test.ts`, exit 1, tests 1, fail 1: the observation has no `resumeCi` count (`undefined` where 1 is expected), while `ship` is 0 and `check` reports nothing. Complete TAP:

```text
TAP version 13
# Subtest: fault-point check: each card-run write and journal append of six commands fails in turn (T1-VERIFY-FAULT-POINTS)
    # Subtest: stage H counts one resumeCi call and no ship request, and a second resumeCi call is exactly one I5 violation [R3]
    not ok 1 - stage H counts one resumeCi call and no ship request, and a second resumeCi call is exactly one I5 violation [R3]
      ---
      duration_ms: 5789.9839
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-FAULTS\\tests\\scenarios\\fault-points.test.ts:908:3'
      failureType: 'testCodeFailure'
      error: |-
        Expected values to be strictly deep-equal:
        + actual - expected
        
          [
        +   undefined,
        -   1,
            0,
            []
          ]
        
      code: 'ERR_ASSERTION'
      name: 'AssertionError'
      expected:
        0: 1
        1: 0
        2:
      actual:
        1: 0
        2:
      operator: 'deepStrictEqual'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-SHIP-CI-WAIT-FAULTS/tests/scenarios/fault-points.test.ts:914:14)
        async Test.run (node:internal/test_runner/test:1054:7)
        async Promise.all (index 19)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    1..1
not ok 1 - fault-point check: each card-run write and journal append of six commands fails in turn (T1-VERIFY-FAULT-POINTS)
  ---
  duration_ms: 5791.304
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-SHIP-CI-WAIT-FAULTS\\tests\\scenarios\\fault-points.test.ts:767:1'
  failureType: 'subtestsFailed'
  error: '1 subtest failed'
  code: 'ERR_TEST_FAILURE'
  ...
1..1
# tests 1
# suites 1
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 6224.1451
```
