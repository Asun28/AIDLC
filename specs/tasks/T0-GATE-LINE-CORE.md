---
id: T0-GATE-LINE-CORE
title: "The gate-line name encoder and the two gate payload printers live in `src/core/ci-policy.ts`; the gate reader checks payloads against them, and `src/delivery/ship.ts` re-exports `encodeUntrusted`"
status: merged
branch: T0-GATE-LINE-CORE
worktree: D:\wt\AIDLC\T0-GATE-LINE-CORE
allow_paths:
  - src/core/ci-policy.ts
  - src/delivery/ship.ts
  - tests/core/ci-policy.test.ts
  - tests/surface/gate-line-once.test.ts
  - tests/surface/check-tree.test.ts
  - package.json
  - tests/surface/public-surface.txt
  - changelog.d/T0-GATE-LINE-CORE.md
  - specs/tasks/T0-GATE-LINE-CORE.md
dod_command: npm run typecheck && node --test tests/core/ci-policy.test.ts tests/surface/gate-line-once.test.ts tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/scenarios/ci-rerun.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/ci-policy.ts` shall export `encodeUntrusted(text)`, which writes each `%` as `%25`, each `[` as `%5B` and each `]` as `%5D`, and keeps every other character.
  - R2. `src/core/ci-policy.ts` shall export `gateChecksPayload(runs)`, which returns the JSON array of each run's encoded `name`, its `conclusion` or null, and its `status` when set and not `completed`, with U+2028, U+2029 and `/` escaped.
  - R3. `src/core/ci-policy.ts` shall export `gateStepPayload(check, job, step)`, which returns the JSON of the encoded `check`, `job` and `step` (its `number`, encoded `name` and `conclusion`, or null), with U+2028, U+2029 and `/` escaped.
  - R4. For non-blank names, a job id of digits with no leading zero and a failed step whose number is a positive safe integer, `classifyCiFailure` shall read the red and step lines of the core printers as printed, names decoded.
  - R5. For every input, `classifyCiFailure` shall return the classification that it returns on the base.
  - R6. Under `src/`, the only `.ts` file whose text holds `%5B` shall be `src/core/ci-policy.ts`.
  - R7. `src/delivery/ship.ts` shall export the `encodeUntrusted` of `src/core/ci-policy.ts`.
  - R8. `changelog.d/T0-GATE-LINE-CORE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/ci-policy.test.ts`, new test `T0-GATE-LINE-CORE acceptance 1`, through `import * as ci`. It pins the exact output of the three functions for names with `[`, `]`, `%`, U+2028, U+2029 and `/`. The runs cover a null conclusion, status `in_progress` (printed) and `completed` (left out); the steps cover a record and null. [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, new test `T0-GATE-LINE-CORE acceptance 2`. A red scan check line and its step line from the core printers, with those names and the step on `scanSetupSteps`, classify as `unknown`; the last evidence item names the decoded check and step. [R4] [dod arm 2]
  - 3. Same file, new test `T0-GATE-LINE-CORE acceptance 3`, written as literal lines. A red scan check whose step line has an empty step name, with `scanSetupSteps` `['']`, stays `security`; so does one whose step number is `9007199254740992`. The test passes on the base. The existing refusal rows of `ci-policy.test.ts:531-543` (step number `0` and `3.5`, extra or repeated keys, key order, spacing) stay unchanged. [R5] [dod arm 2]
  - 4. `tests/surface/gate-line-once.test.ts`, new, test `T0-GATE-LINE-CORE acceptance 4`. The `.ts` files under `src/` whose text holds `%5B` are `['src/core/ci-policy.ts']`. `package.json` `check:tree` and the `FILES` list of `tests/surface/check-tree.test.ts` name the file. [R6] [dod arm 1] [dod arm 2]
  - 5. The base tests of the DoD files pass with no line changed. [R5] [R7] [dod arm 2]
  - 6. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains `gateChecksPayload` and `gateStepPayload`; `encodeUntrusted` stays one name) and `tests/surface/layers.test.ts`. [R7] [dod arm 1]
  - 7. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R8] [dod arm 2]
  - 8. RED receipt: the complete raw TAP of items 1 to 4 on the base. Items 1, 2 and 4 fail; item 3 passes. [R1] [R2] [R3] [R4] [R6]
  - 9. Reviewer-verified against the diff. `encodeCheckName` and `printedPayload` leave. `isPrintedRed` and `isPrintedStep` compare against the printers and keep every check they make on the base. The `ship.ts` encoder body leaves, and its `failureText` comment no longer spells `%5B`. `github-ship.ts` does not change. [R5] [R7]
depends_on: []
budget: 130
tdd: true
sweep: "Main ebb3326c. The encoder is at `src/delivery/ship.ts:125-127` and `src/core/ci-policy.ts:172-175` (`:172` names the copy). The reader prints at `ci-policy.ts:184` (`printedPayload`) and compares at `:202-211` (`isPrintedRed`) and `:221-232` (`isPrintedStep`); `isPrintedName` (`:178`) refuses a blank name. The writer, `src/delivery/github-ship.ts:241-252`, is card T0-GATE-LINE-SHIP. `%5B` also occurs at `ci-policy.ts:52`, `:177` and the comment `ship.ts:233`; the decoder `ship.ts:240` holds no `%5B`. `src/index.ts:14` and `:37` re-export both modules; one binding through two `export *` paths is one name (tsc checked on a scratch copy). Core may not import delivery (`tests/surface/layers.test.ts`)."
forbid: [network, credentials]
non_goals:
  - "changing `src/delivery/github-ship.ts`: card T0-GATE-LINE-SHIP"
  - "the one-pass decoder of `failureText` (`src/delivery/ship.ts:240`), upper case only, while core `decodeCheckName` also reads lower case; one shared decoder would change one of them"
  - "accepting any payload the base reader refuses, such as a blank name or a step number `0` or `3.5`, or any change to the printed bytes, sentinels or payload keys"
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, to T0-SHIP-CI-MERGE-BY. Names with U+2028 or U+2029 are `\\u` escapes whose values the test asserts (T1-OUTCOME-HISTORY). Namespace import. Complete RED TAP, TEMP and TMP in a lane directory outside the user profile (T0-SWEEP3-METHODS, T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). Generated regexes read back (T0-REVIEW-EVIDENCE-IDS). Item 4 reads text. The base DoD test files took 9 s; time the whole DoD before card attempt. No verify-card-run-writes file changes. Overlap: T1-SHIP-PUBLISH lists `src/delivery/ship.ts`. Issue 551, audit index 532; first card of two."
---

# T0-GATE-LINE-CORE

From issue 551 (audit index 532). First card of two; T0-GATE-LINE-SHIP routes the GitHub ship path through the printers.

## Deliverable
The gate-line encoder and payload printers live in `src/core/ci-policy.ts`, and the gate reader compares each payload against them.

## Design
Delivery imports core, never the reverse. `gateChecksPayload` takes the parameter type of `checksJson`; `gateStepPayload` takes the step `gateStepLine` chooses. Neither adds the space after the sentinel. The reader keeps its own checks and then prints the decoded values again.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/ci-policy.test.ts tests/surface/gate-line-once.test.ts tests/infra/ship.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-sentinels.test.ts tests/scenarios/ci-rerun.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 4 fail on the base and pass after; every other test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/core/ci-policy.ts` | 40 |
| `src/delivery/ship.ts` | 12 |
| `tests/core/ci-policy.test.ts` | 50 |
| `tests/surface/gate-line-once.test.ts` | 15 |
| `package.json`, `tests/surface/check-tree.test.ts` | 3 |
| `tests/surface/public-surface.txt` | 2 |
| Changelog fragment | 1 |
| Margin | 7 |

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22.23.1, base origin/main c34e888a. Effort: medium, as the directive gave. TEMP and TMP: a lane directory outside the user profile.

Sweep check on c34e888a: the sites the card names are at the lines it gives (`ship.ts:125-127`, `:233`, `:240`; `ci-policy.ts:52`, `:172-175`, `:177`, `:184`, `:202-211`, `:221-232`; `github-ship.ts:241-252`). No site moved.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-GATE-LINE-CORE acceptance 1` (`tests/core/ci-policy.test.ts`, `import * as ci`): exact texts of `encodeUntrusted`, `gateChecksPayload` (null conclusion, `in_progress` printed, `completed` and an empty status left out) and `gateStepPayload` (a record, null, a step with no name); the names hold `[`, `]`, `%`, U+2028, U+2029 and `/` as `\u` escapes whose code points the test asserts; RED on the base | pass |
| 2 | `T0-GATE-LINE-CORE acceptance 2`: printer lines classify `unknown` with the step on `scanSetupSteps`; the last evidence item names the decoded check and step; RED on the base | pass |
| 3 | `T0-GATE-LINE-CORE acceptance 3`: literal lines; an empty step name with `scanSetupSteps` `['']` and step number 9007199254740992 stay `security`, 9007199254740991 is exempt; passes on the base (RED receipt) and after. The refusal rows of the T0-SCAN-SETUP-STEP-2 block are unchanged | pass |
| 4 | `tests/surface/gate-line-once.test.ts` `T0-GATE-LINE-CORE acceptance 4`: `['src/core/ci-policy.ts']`; RED on the base (`src/delivery/ship.ts` also held `%5B`). `package.json` `check:tree` and the `FILES` list of `tests/surface/check-tree.test.ts` name the file; `check-tree.test.ts` passes in `npm run typecheck` | pass |
| 5 | DoD run below. `git diff c34e888a -- tests/` deletes no line: it adds the namespace import and the new block to `ci-policy.test.ts` and one `FILES` entry to `check-tree.test.ts` | pass |
| 6 | `npm run typecheck` exits 0 in the DoD run, with `public-surface.test.ts` (list gains `gateChecksPayload` and `gateStepPayload`) and `layers.test.ts` in `check:tree` | pass |
| 7 | `changelog.d/T0-GATE-LINE-CORE.md`; `tests/surface/changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |
| 8 | RED receipt below: items 1, 2 and 4 fail, item 3 passes | pass |
| 9 | Diff: `encodeCheckName` and `printedPayload` removed; `isPrintedRed` and `isPrintedStep` keep every base check, then compare with `gateChecksPayload` / `gateStepPayload` of the decoded values; the `ship.ts` encoder body is replaced by an import and re-export; its `failureText` comment no longer spells `%5B`; `github-ship.ts` unchanged | reviewer |

Budget (added plus deleted outside the card file, `git diff --numstat c34e888a`): `ci-policy.ts` 38, `ship.ts` 12, `ci-policy.test.ts` 38, `gate-line-once.test.ts` 16, `package.json` 2, `check-tree.test.ts` 1, `public-surface.txt` 2, changelog 1: 110 of 130.

Attempt 2. CI of candidate d9a7d647 (PR 830, run 47652909933, job `check (ubuntu-latest, 22)`) failed one test outside the DoD: `tests/surface/removed-surface.test.ts:105`, "T1-SWEEP2-TEST-ONLY acceptance 4", message `ship.ts names the decoder`. That test pins the sentence "`classifyCiFailure` in core/ci-policy decodes the check names when it reads the gate lines." in `src/delivery/ship.ts`, and attempt 1 removed it with the encoder comment. The repair keeps that sentence in the comment of the re-export; no test changed. `node --test tests/surface/removed-surface.test.ts`: pass 19, fail 0. A grep of `tests/` finds no other test that reads `ship.ts` or `ci-policy.ts` as text. The guard sweep and RED receipt are unchanged: the repair changes a comment only.

### RED receipt

Commit 5e3206da (tests at their final state, `src/` of c34e888a). Command: `node --test --test-name-pattern "T0-GATE-LINE-CORE" tests/core/ci-policy.test.ts tests/surface/gate-line-once.test.ts`, exit 1. Complete TAP:

```text
TAP version 13
# Subtest: gate-line printers in core (T0-GATE-LINE-CORE)
    # Subtest: T0-GATE-LINE-CORE acceptance 1: the encoder and the two payload printers give these exact texts [R1] [R2] [R3]
    not ok 1 - T0-GATE-LINE-CORE acceptance 1: the encoder and the two payload printers give these exact texts [R1] [R2] [R3]
      ---
      duration_ms: 0.9529
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-GATE-LINE-CORE\\tests\\core\\ci-policy.test.ts:633:3'
      failureType: 'testCodeFailure'
      error: 'ci.encodeUntrusted is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GATE-LINE-CORE/tests/core/ci-policy.test.ts:635:21)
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
    # Subtest: T0-GATE-LINE-CORE acceptance 2: the reader reads the lines of the core printers, names decoded [R4]
    not ok 2 - T0-GATE-LINE-CORE acceptance 2: the reader reads the lines of the core printers, names decoded [R4]
      ---
      duration_ms: 0.1841
      type: 'test'
      location: 'D:\\wt\\AIDLC\\T0-GATE-LINE-CORE\\tests\\core\\ci-policy.test.ts:647:3'
      failureType: 'testCodeFailure'
      error: 'ci.gateChecksPayload is not a function'
      code: 'ERR_TEST_FAILURE'
      name: 'TypeError'
      stack: |-
        TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GATE-LINE-CORE/tests/core/ci-policy.test.ts:648:39)
        Test.runInAsyncScope (node:async_hooks:214:14)
        Test.run (node:internal/test_runner/test:1047:25)
        Suite.processPendingSubtests (node:internal/test_runner/test:744:18)
        Test.postRun (node:internal/test_runner/test:1173:19)
        Test.run (node:internal/test_runner/test:1101:12)
        async Promise.all (index 0)
        async Suite.run (node:internal/test_runner/test:1442:7)
        async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
      ...
    # Subtest: T0-GATE-LINE-CORE acceptance 3: a blank step name and a step number past the safe integers stay security [R5]
    ok 3 - T0-GATE-LINE-CORE acceptance 3: a blank step name and a step number past the safe integers stay security [R5]
      ---
      duration_ms: 3.173
      type: 'test'
      ...
    1..3
not ok 1 - gate-line printers in core (T0-GATE-LINE-CORE)
  ---
  duration_ms: 5.0674
  type: 'suite'
  location: 'D:\\wt\\AIDLC\\T0-GATE-LINE-CORE\\tests\\core\\ci-policy.test.ts:627:1'
  failureType: 'subtestsFailed'
  error: '2 subtests failed'
  code: 'ERR_TEST_FAILURE'
  ...
# Subtest: T0-GATE-LINE-CORE acceptance 4: under src/, only src/core/ci-policy.ts holds the text %5B [R6]
not ok 2 - T0-GATE-LINE-CORE acceptance 4: under src/, only src/core/ci-policy.ts holds the text %5B [R6]
  ---
  duration_ms: 18.1821
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-GATE-LINE-CORE\\tests\\surface\\gate-line-once.test.ts:9:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        'src/core/ci-policy.ts',
    +   'src/delivery/ship.ts'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'src/core/ci-policy.ts'
  actual:
    0: 'src/core/ci-policy.ts'
    1: 'src/delivery/ship.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-GATE-LINE-CORE/tests/surface/gate-line-once.test.ts:15:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..2
# tests 4
# suites 1
# pass 1
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 280.3108
```

### Guard sweep

Each mutant was applied to `src/core/ci-policy.ts` by a pattern edit whose anchor occurs exactly once (checked before each edit), `tests/core/ci-policy.test.ts` was run alone, and the file was restored. M0 is the unchanged control. Script: a scratch file outside the worktree. Failed tests list the failing subtests; suite lines are left out.

| Mutant | Loosened form | Exit | Tests that failed |
|---|---|---|---|
| M0 | control: no change | exit 0 | none (control) |
| M1 | status: completed kept | exit 1 | T0-GATE-LINE-CORE acceptance 1: the encoder and the two payload printers give these exact texts [R1] [R2] [R3] |
| M2 | status: empty status printed | exit 1 | T0-GATE-LINE-CORE acceptance 1: the encoder and the two payload printers give these exact texts [R1] [R2] [R3] |
| M3 | step: null printed as a record | exit 1 | acceptance 1: a red check whose failed step is Set up job or Complete job is transient; a project step, a null step or no step line is unknown [R3]; R3 F1: duplicate red names cannot borrow one job’s infrastructure evidence; acceptance 2: a scan check stays security unless every record of it places the failure in a listed setup step [R3]; T0-GATE-LINE-CORE acceptance 1: the encoder and the two payload printers give these exact texts [R1] [R2] [R3] |
| M4 | step name: no empty default | exit 1 | T0-GATE-LINE-CORE acceptance 1: the encoder and the two payload printers give these exact texts [R1] [R2] [R3] |
| M5 | U+2028 not escaped | exit 1 | T0-GATE-LINE-CORE acceptance 1: the encoder and the two payload printers give these exact texts [R1] [R2] [R3] |
| M6 | U+2029 not escaped | exit 1 | T0-GATE-LINE-CORE acceptance 1: the encoder and the two payload printers give these exact texts [R1] [R2] [R3] |
| M7 | slash not escaped | exit 1 | acceptance 2: a scan check stays security unless every record of it places the failure in a listed setup step [R3]; acceptance 3: one gate line in another form than the ship path prints denies every exemption; names in the printed encoding are exempt [R1] [R2] [R3]; T0-GATE-LINE-CORE acceptance 1: the encoder and the two payload printers give these exact texts [R1] [R2] [R3] |
| M8 | encoder: % not encoded | exit 1 | acceptance 2: a scan check stays security unless every record of it places the failure in a listed setup step [R3]; acceptance 3: one gate line in another form than the ship path prints denies every exemption; names in the printed encoding are exempt [R1] [R2] [R3]; T0-GATE-LINE-CORE acceptance 1: the encoder and the two payload printers give these exact texts [R1] [R2] [R3] |
| M9 | encoder: [ not encoded | exit 1 | acceptance 3: one gate line in another form than the ship path prints denies every exemption; names in the printed encoding are exempt [R1] [R2] [R3]; T0-GATE-LINE-CORE acceptance 1: the encoder and the two payload printers give these exact texts [R1] [R2] [R3] |
| M10 | encoder: ] not encoded | exit 1 | acceptance 3: one gate line in another form than the ship path prints denies every exemption; names in the printed encoding are exempt [R1] [R2] [R3]; T0-GATE-LINE-CORE acceptance 1: the encoder and the two payload printers give these exact texts [R1] [R2] [R3] |
| M11 | red reader: names not decoded before printing | exit 1 | acceptance 3: one gate line in another form than the ship path prints denies every exemption; names in the printed encoding are exempt [R1] [R2] [R3]; T0-GATE-LINE-CORE acceptance 2: the reader reads the lines of the core printers, names decoded [R4] |
| M12 | step reader: step name not decoded | exit 1 | acceptance 3: one gate line in another form than the ship path prints denies every exemption; names in the printed encoding are exempt [R1] [R2] [R3]; T0-GATE-LINE-CORE acceptance 2: the reader reads the lines of the core printers, names decoded [R4] |
| M13 | step reader: check not decoded | exit 1 | acceptance 3: one gate line in another form than the ship path prints denies every exemption; names in the printed encoding are exempt [R1] [R2] [R3]; T0-GATE-LINE-CORE acceptance 2: the reader reads the lines of the core printers, names decoded [R4] |
| M14 | step number: integer, not safe integer | exit 1 | T0-GATE-LINE-CORE acceptance 3: a blank step name and a step number past the safe integers stay security [R5] |
| M15 | blank name accepted | exit 1 | acceptance 2: a scan check stays security unless every record of it places the failure in a listed setup step [R3]; T0-GATE-LINE-CORE acceptance 3: a blank step name and a step number past the safe integers stay security [R5] |
| M16 | red reader: printed form not compared | exit 1 | acceptance 2: a scan check stays security unless every record of it places the failure in a listed setup step [R3]; acceptance 3: one gate line in another form than the ship path prints denies every exemption; names in the printed encoding are exempt [R1] [R2] [R3] |
| M17 | step reader: printed form not compared | exit 1 | acceptance 2: a scan check stays security unless every record of it places the failure in a listed setup step [R3]; acceptance 3: one gate line in another form than the ship path prints denies every exemption; names in the printed encoding are exempt [R1] [R2] [R3] |

equivalent: `r.conclusion ?? null` in `gateChecksPayload` against `r.conclusion`: the parameter type is `string | null`, so no typed caller passes `undefined`, and both forms print the same text for every typed input.

### DoD run

Command: the card's `dod_command`, in the worktree, before card attempt. Exit 0, 146 s. Summary of `check:tree` (inside `npm run typecheck`, after `tsc` exited 0):

```text
# tests 210
# suites 34
# pass 210
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 13106.7597
```

Top-level results and summary of the DoD test files:

```text
ok 1 - CI classification (Q7)
ok 2 - structured transient evidence (T0-CI-RERUN-STRUCTURED)
ok 3 - T0-CI-RERUN-STRUCTURED acceptance 4: the docs state the rule and the CLI says a log alone cannot be transient [R4] [R5]
ok 4 - successor R4: ci classify marks a complete log receipt as aggregate
ok 5 - successor R4: ci classify applies disabled defaults and custom configured steps
ok 6 - CI rerun allowance (Q7)
ok 7 - security class (T1-LOOP-GATES R7)
ok 8 - scan setup steps (T0-SCAN-SETUP-STEP-2)
ok 9 - gate-line printers in core (T0-GATE-LINE-CORE)
ok 10 - acceptance 1: each member of GITHUB_SHIP_FAILURES gives a class, and a name outside it gives unclassified [R1] [R4]
ok 11 - acceptance 2: a name outside the list is no GitHubShipFailure, for fail and for the base-sync returns [R2] [R3]
ok 12 - GitHubShipPath
ok 13 - GitHubShipPath required checks and config (T1-LOOP-GATES R8)
ok 14 - GitHubShipPath base sync (T0-SHIP-BASE-SYNC)
ok 15 - GitHubShipPath base sync of CHANGELOG entries (T0-BASE-SYNC-CHANGELOG)
ok 16 - GitHubShipPath subprocess timeouts and effects of unknown outcome (T0-SHIP-TIMEOUT)
ok 17 - T1-CI-SHARD shard checks on the ship gate
ok 18 - GitHubShipPath repeats a failed fetch, PR listing, push or view after the merge (T0-SHIP-CALL-RETRY)
ok 19 - GitHubShipPath.resumeCi waits on the checks of a retained PR and merges it (T0-SHIP-CI-RESUME)
ok 20 - GitHubShipPath starts no gh pr merge once the request mergeBy is reached (T0-SHIP-CI-MERGE-BY)
ok 21 - delivery/ship (classification of the scaffold ship saga)
ok 22 - delivery/ship merge contract (T0-EXIT-ZERO-NOT-MERGED)
ok 23 - delivery/ship merge contract rule (T0-EXIT-ZERO-NOT-MERGED-3)
ok 24 - delivery/ship ScaffoldShipPath (file contracts)
ok 25 - delivery/ship ScaffoldShipPath -SkipRed only when task.ps1 declares it (T0-SHIP-SKIPRED-DECLARED)
ok 26 - delivery/ship DryRunShipPath
ok 27 - delivery/ship failing line (T0-SHIP-FAILING-LINE-2)
ok 28 - delivery/ship effect of unknown outcome (T0-SHIP-TIMEOUT)
ok 29 - delivery/ship saga leg report (T0-SHIP-SAGA-LEG)
ok 30 - T0-CI-RERUN-STRUCTURED acceptance 3: a transient failure told by log text alone is STOP/ci with no rerun intent [R3]
ok 31 - Q7: a transient CI failure earns one persisted same-origin rerun, reconciles, and then merges
ok 32 - Q7: the rerun allowance is per candidate; a second transient failure on the same candidate is STOP/ci
ok 33 - Q7: a code-defect CI failure never reruns; it goes back to BUILD with a new candidate
ok 34 - T0-SHIP-REPAIR-ATTEMPT acceptance 1: a CI code defect on a succeeded attempt is a counted failure that reopens the episode; the repair is recorded and ships
ok 35 - T0-SHIP-REPAIR-ATTEMPT acceptance 3: the same CI code defect twice without progress stops the card early; card next returns the stop, never a build directive
ok 36 - R7: a red secret scan is STOP/risk with no rerun intent and no repair attempt
ok 37 - T0-SCAN-SETUP-STEP-2 acceptance 5: a secret scan red at its install step is STOP/ci with no rerun intent, not STOP/risk [R5]
ok 38 - R7: a native secret_scan job with transient noise is STOP/risk, never a rerun
ok 39 - R7: a structured gate line is classified from its checks; transient text next to it never earns the scan a rerun
ok 40 - R7: pending check names in a wait line are no failure evidence; a red build without a log is unknown and never reruns
ok 41 - T1-CHANGELOG-FRAGMENTS acceptance 1 - every file in changelog.d is the README or a well-formed fragment of a registered card
ok 42 - T1-CHANGELOG-FRAGMENTS acceptance 2 - fragmentProblems refuses each malformed name and text and passes the two entry forms
ok 43 - T1-CHANGELOG-FRAGMENTS acceptance 2 - fragmentProblems refuses a nested or empty qualifier and blank text, and reports a text problem after the registry problem
ok 44 - T1-CHANGELOG-FRAGMENTS acceptance 3 - the fragment of this card holds its entry
ok 45 - T0-GATE-LINE-CORE acceptance 4: under src/, only src/core/ci-policy.ts holds the text %5B [R6]
# tests 226
# suites 25
# pass 226
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 128356.7028
```

Attempt 2 DoD run, after the repair, before card attempt. Exit 0, 225 s; the same 45 top-level results, all `ok`. `check:tree` summary, then the DoD test files summary:

```text
# tests 210
# suites 34
# pass 210
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 21447.7167
# tests 226
# suites 25
# pass 226
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 192278.78
```

## PR summary

### What
The gate-line encoder and the two gate payload printers now live in `src/core/ci-policy.ts`. The gate reader compares each red and step payload with those printers. The printed bytes do not change.

### Why / Intent
Issue 551 found two copies of the encoder and of the payload format, one in delivery and one in core. A change to one copy could make the reader refuse every line the writer prints. This is the first card of two; T0-GATE-LINE-SHIP routes `src/delivery/github-ship.ts` through the printers.

### How / Behaviour
`encodeUntrusted`, `gateChecksPayload` and `gateStepPayload` are exported from core. `isPrintedRed` and `isPrintedStep` keep every check they made and then print the decoded values again with the core printers. `src/delivery/ship.ts` imports and re-exports the core `encodeUntrusted`. Read `src/core/ci-policy.ts`, then `src/delivery/ship.ts`, then the tests.

### System impact
Callers of `encodeUntrusted` from `src/delivery/ship.ts` get the same function. The reader accepts and refuses the same payloads as before.
CLI/API/state compatibility: the public surface gains `gateChecksPayload` and `gateStepPayload`; `encodeUntrusted` stays one name. No command, option, exit code or stored record changes.
Performance and resource lifetime: Not applicable: no new process, file or source file under `src/`.
Concurrency and locking: Not applicable: pure functions, no lock.

### Security
Permissions and trust boundaries: Not applicable: no new path, command or permission.
Untrusted input: check and step names stay encoded and escaped exactly as before. A blank name and a step number outside the safe integers stay refused.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
`tests/core/ci-policy.test.ts` pins the exact output of the three functions and reads printer lines back through `classifyCiFailure`. A literal-line test keeps a blank step name and step number 9007199254740992 `security`. `tests/surface/gate-line-once.test.ts` keeps `%5B` in one source file.
Failure cases: the blank step name, the unsafe step number, and the existing refusal rows (step number 0 and 3.5, extra or repeated keys, key order, spacing) pass unchanged.
Evidence and verification limits: the DoD passed on Windows 11 with Node 22.23.1 (see Attempt evidence). The full suite and the build run in CI only.

### Risk
Low: a behaviour-preserving move, and the base tests of the DoD files pass with no line changed.
Failure and detection: a drift between reader and printer would make a red scan check `security`; the DoD tests show it.
Rollback and state recovery: revert the commit. No state is written.

### Ownership
Card T0-GATE-LINE-CORE, goal g-20261206124830-305809, issue 551.

### Docs
Not applicable: no command, flag or loop behaviour changes; the changelog fragment records the move.
