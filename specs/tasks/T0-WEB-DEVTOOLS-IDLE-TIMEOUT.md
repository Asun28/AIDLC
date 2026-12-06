---
id: T0-WEB-DEVTOOLS-IDLE-TIMEOUT
title: "`aidlc web devtools run` refuses the launch option `idleTimeout` of chrome-devtools-mcp 1.15.0 before any process starts"
status: merged
branch: T0-WEB-DEVTOOLS-IDLE-TIMEOUT
worktree: D:\wt\AIDLC\T0-WEB-DEVTOOLS-IDLE-TIMEOUT
allow_paths:
  - src/delivery/web-devtools-checks.ts
  - tests/infra/web-devtools-checks.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-WEB-DEVTOOLS-IDLE-TIMEOUT.md
  - specs/tasks/T0-WEB-DEVTOOLS-IDLE-TIMEOUT.md
dod_command: npm run typecheck && node --test tests/infra/web-devtools-checks.test.ts tests/infra/web-devtools-run.test.ts tests/surface/web-devtools-cli.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a tool call argument names `idleTimeout` in a written form that `refuseToolArgs` refuses for the launch options of the base, `refuseToolArgs` shall refuse it with class `refused` and a detail that names `idleTimeout` and no value text.
  - R2. `LAUNCH_OPTIONS` shall hold `idleTimeout` beside every name of the base, and its comment shall name chrome-devtools-mcp 1.15.0 and the read date 2026-12-06.
  - R3. The paragraph `Sessions and the stop.` of `docs/OPERATIONS.md` shall state the four statements of section Doc text.
  - R4. `changelog.d/T0-WEB-DEVTOOLS-IDLE-TIMEOUT.md` shall state in one line that `aidlc web devtools run` refuses the launch option `idleTimeout`.
acceptance:
  - 1. `tests/infra/web-devtools-checks.test.ts`. `CARD_OPTIONS` gains `idleTimeout`, so the loop of acceptance 2 refuses `--idleTimeout` with a detail that names it, and the list test at `:34` passes. Fails on the base. [R1] [R2] [dod arm 2]
  - 2. Same file, new rows in the style of acceptance 3. `--idle-timeout`, `--idleTimeout=2s`, `--idle-timeout=90s`, `--no-idle-timeout` and `--IDLETIMEOUT` are refused, the detail names `idleTimeout`, and the detail of a form with a value holds neither `2s` nor `90s`. Fails on the base. [R1] [dod arm 2]
  - 3. Same file, new test. `--idleTimeoutMs`, a name that only starts with the option, passes on the base and after. [R1] [dod arm 2]
  - 4. RED receipt, raw TAP lines. On the base, items 1 and 2 fail and every other test of the file passes. [R1]
  - 5. Reviewer-verified against the diff. The paragraph `Sessions and the stop.` states (a) to (d) of section Doc text, and its other sentences and all five existing bullets stay byte-equal. The comment of `LAUNCH_OPTIONS` states R2. The changelog line states R4, and `tests/surface/changelog-fragments.test.ts` passes. [R2] [R3] [R4] [dod arm 2]
  - 6. `npm run typecheck`, which also runs `npm run check:tree`, exits 0, and `tests/infra/web-devtools-run.test.ts` and `tests/surface/web-devtools-cli.test.ts` pass with no line changed. [dod arm 1] [dod arm 2]
depends_on: []
budget: 40
tdd: true
forbid: [network, credentials]
non_goals:
  - "passing `--idleTimeout` when aidlc launches a session, a ceiling on the release `aidlc web` selects, and reading the option names from the installed package"
  - "the comments that name 1.14.0 for the short aliases, the daemon directory name and the status lines: a diff of the 1.14.0 and 1.15.0 packages on 2026-12-06 found each unchanged"
hygiene: "`refuseToolArgs` stays a behavioural check: the new rows call it and assert the class and the detail. Overlap, main 4a3da522: `docs/OPERATIONS.md` is in the allow_paths of 22 active todo cards; run apart from each. No other active todo card names `src/delivery/web-devtools-checks.ts`."
doc_sync: required
---

# T0-WEB-DEVTOOLS-IDLE-TIMEOUT

## Deliverable
`aidlc web devtools run` refuses `--idleTimeout` in a tool call with `web: refused` before any process starts. `docs/OPERATIONS.md` states that aidlc passes no idle timeout.

## Why
`aidlc web` runs the newest release of chrome-devtools-mcp, which is 1.15.0 since 2026-12-02. That release adds one launch option, `idleTimeout`, off unless passed. `LAUNCH_OPTIONS` (`src/delivery/web-devtools-checks.ts:12`) holds the names of 1.14.0, read on 2026-11-30.

Measured on 2026-12-06 on Windows, against 1.15.0, in a scratch repository with its own state directory:

| Command | Result |
|---|---|
| `aidlc web devtools start` | `session <id>`, exit 0 |
| `run <id> list_pages` | the page list, exit 0 |
| `run <id> list_pages --headless` | `web: refused: the argument names the launch option headless, which aidlc fixes` |
| `run <id> list_pages --idleTimeout=2s` | `web: tool-failed: the tool call exited 1` |
| `status`, after the last row | `no devtools sessions` |

An option of the list costs nothing. The one option outside it reaches the tool, fails there, and the guard stops the session and removes its record. No process of the session was left.

Claude and Codex gpt-6-astra agreed this card on 2026-12-06 (`_local/upstream-refresh-consensus/`, not tracked).

## Doc text
R3 and acceptance 5. The paragraph `Sessions and the stop.` of `docs/OPERATIONS.md` (line 951 on main 4a3da522) states, in place of its first sentence:

(a) aidlc passes no `--idleTimeout` when it launches a session.
(b) The option exists from chrome-devtools-mcp 1.15.0 and is off unless passed.
(c) A session therefore stays, with its daemon and browser, until `aidlc web devtools stop <session>` stops it, and `status` lists it until then.
(d) `aidlc web devtools run` refuses `--idleTimeout` in a tool call, as it refuses every launch option.

## Budget
Added plus deleted lines of the lane outside this card file.

| Part | Lines |
|---|---|
| `src/delivery/web-devtools-checks.ts`: the comment line and one list line, each replaced | 4 |
| `tests/infra/web-devtools-checks.test.ts`: `CARD_OPTIONS` and its comment replaced, the new rows, one test | 16 |
| `docs/OPERATIONS.md`: one line replaced | 2 |
| Changelog fragment | 1 |
| Total | 23 |

## Acceptance
```powershell
npm run typecheck && node --test tests/infra/web-devtools-checks.test.ts tests/infra/web-devtools-run.test.ts tests/surface/web-devtools-cli.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on the base and pass after; every test that exists on the base passes with no assertion changed.

## PR summary

### What
`aidlc web devtools run` now refuses the launch option `idleTimeout` in a tool call. Before: `run <id> list_pages --idleTimeout=2s` ended with `web: tool-failed`. After: it ends with `web: refused` and starts no process.

### Why / Intent
chrome-devtools-mcp 1.15.0 adds the launch option `idleTimeout`. The refusal list held only the names of 1.14.0. A tool call with the new option reached the tool, failed there and stopped the session.

### How / Behaviour
`LAUNCH_OPTIONS` in `src/delivery/web-devtools-checks.ts` gains `idleTimeout`. `refuseToolArgs` reads every written form of a listed name, so no new rule is necessary. The refusal detail names `idleTimeout` and holds no value text.

### System impact
CLI/API/state compatibility: one more tool call argument is refused with exit class `refused`. No option, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: the check adds one list entry and starts no process.
Concurrency and locking: Not applicable: the check is a pure function with no lock or state.

### Security
Permissions and trust boundaries: a tool call can no longer set the idle timeout of a session that aidlc launched.
Untrusted input: the tool call arguments, checked by the existing closed shape of `refuseToolArgs`.
Secrets and personal data: the refusal detail names the option only, and never quotes the argument value.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/infra/web-devtools-checks.test.ts` refuses `--idleTimeout` and five other written forms, and passes `--idleTimeoutMs`. The list test compares the module list to an independent list.
Failure cases: each written form and each value form has its own named test row.
Evidence and verification limits: the DoD exited 0 on Windows with Node 22. No browser or chrome-devtools-mcp process ran for this change.

### Risk
Low. The change adds one name to a list that a pure check reads.
Failure and detection: a call that names the option ends with `web: refused`, which names the option.
Rollback and state recovery: revert the commit. The change writes no state.

### Ownership
Card T0-WEB-DEVTOOLS-IDLE-TIMEOUT, goal g-20261206014717-033606. Issue: Not applicable: the card has no issue.

### Docs
`docs/OPERATIONS.md`, paragraph `Sessions and the stop.`, states that aidlc passes no `--idleTimeout` and refuses it in a tool call. The changelog fragment states the refusal.

## Attempt evidence

Attempt 1, effort medium. Base `8602c082`. RED commit `c806a622` holds the test changes alone.

| Item | Proof | Result |
|---|---|---|
| 1 | `CARD_OPTIONS` gains `idleTimeout`; tests `acceptance 2: --idleTimeout is refused [R16]` and `the exported option list holds every name of the card and nothing else` | RED: both `not ok` on the base (TAP 14, 82). After: pass in the DoD. |
| 2 | Five rows `the written form <form> of idleTimeout is refused and its detail holds no value [R1]` for `--idle-timeout`, `--idleTimeout=2s`, `--idle-timeout=90s`, `--no-idle-timeout`, `--IDLETIMEOUT`; each asserts class `refused`, a detail that names `idleTimeout`, and no `2s` or `90s` | RED: all five `not ok` on the base (TAP 106 to 110). After: pass in the DoD. |
| 3 | Test `--idleTimeoutMs, a name that only starts with idleTimeout, passes [R1]` | `ok 111` on the base. After: pass in the DoD. |
| 4 | RED receipt below: 397 tests, 390 pass, 7 fail; the 7 failures are the tests of items 1 and 2 | Exit 1, as expected |
| 5 | `git diff 8602c082 -- docs/OPERATIONS.md`: 1 line added, 1 deleted (line 952). The paragraph text after its first sentence (from ` When \`start\` fails`) has sha256 prefix `5d9411ce26a34262` on the base and after. The five bullets below have sha256 prefix `ae60206420d7ee58` on the base and after. Comment of `LAUNCH_OPTIONS` names 1.15.0 and 2026-12-06. Changelog line in `changelog.d/T0-WEB-DEVTOOLS-IDLE-TIMEOUT.md`; `tests/surface/changelog-fragments.test.ts` passes in the DoD | Pass |
| 6 | `npm run typecheck` (with `check:tree`) exits 0. `git diff --numstat 8602c082` lists no line of `tests/infra/web-devtools-run.test.ts` or `tests/surface/web-devtools-cli.test.ts`; both pass in the DoD | Pass |

DoD: `npm run typecheck && node --test tests/infra/web-devtools-checks.test.ts tests/infra/web-devtools-run.test.ts tests/surface/web-devtools-cli.test.ts tests/surface/changelog-fragments.test.ts`. Exit 0. `check:tree`: 193 tests, 193 pass, 0 fail. Card tests: 590 tests, 590 pass, 0 fail, 0 skipped.

Lines changed outside this card file, against base `8602c082`: `src/delivery/web-devtools-checks.ts` +2 -2, `tests/infra/web-devtools-checks.test.ts` +7 -2, `docs/OPERATIONS.md` +1 -1, changelog fragment +1. Total 16 of a budget of 40.

### Guard sweep

Each mutation changed `src/delivery/web-devtools-checks.ts` once, ran `node --test tests/infra/web-devtools-checks.test.ts`, then restored the file by copy and checked it with `cmp`.

| Guard | Loosened form | Tests that failed |
|---|---|---|
| R2: `idleTimeout` in `LAUNCH_OPTIONS` | `idleTimeout` removed from the list | 7: the item 1 loop row, the list test, and the five item 2 rows |
| R1: no value text in the detail | detail gets the argument text when the option is `idleTimeout` | 2: the rows `--idleTimeout=2s` and `--idle-timeout=90s` |
| R1: exact name match | `lookup` maps every name that starts with `idletimeout` to `idleTimeout` | 1: `--idleTimeoutMs, a name that only starts with idleTimeout, passes [R1]` |
| R1: negation form | `lookup` skips the `no` strip for `noidletimeout` | 1: the row `--no-idle-timeout` |
| R1: letter case | `lookup` keeps `IDLETIMEOUT` in upper case | 1: the row `--IDLETIMEOUT` |
| R2: comment text | equivalent: a comment has no behaviour, so no test input can detect it; the reviewer checks it against the diff | none |

### RED receipt

The `TEMP` and `TMP` prefix makes any temporary path in the output a path outside the user profile, because this repository is public.

Command, run at commit `c806a622` against the base `src/delivery/web-devtools-checks.ts`:

```text
TEMP='D:\wt\_tmp\idle-red' TMP='D:\wt\_tmp\idle-red' node --test --test-reporter=tap tests/infra/web-devtools-checks.test.ts
```

Exit status: 1. Output, complete and unedited (2645 lines, sha256 `fffe8172690e1c8b01b6cc2e676fe912f60fadd72401698990ec9c1cd9ba70d5`):

```text
TAP version 13
# Subtest: acceptance 1: the lifecycle tool start is refused [R16]
ok 1 - acceptance 1: the lifecycle tool start is refused [R16]
  ---
  duration_ms: 5.3733
  type: 'test'
  ...
# Subtest: acceptance 1: the lifecycle tool stop is refused [R16]
ok 2 - acceptance 1: the lifecycle tool stop is refused [R16]
  ---
  duration_ms: 0.2081
  type: 'test'
  ...
# Subtest: acceptance 1: the lifecycle tool status is refused [R16]
ok 3 - acceptance 1: the lifecycle tool status is refused [R16]
  ---
  duration_ms: 0.085
  type: 'test'
  ...
# Subtest: a lifecycle tool name written with upper case is refused [R16]
ok 4 - a lifecycle tool name written with upper case is refused [R16]
  ---
  duration_ms: 0.1057
  type: 'test'
  ...
# Subtest: a lifecycle tool name written with mixed case is refused [R16]
ok 5 - a lifecycle tool name written with mixed case is refused [R16]
  ---
  duration_ms: 0.2024
  type: 'test'
  ...
# Subtest: a lifecycle tool name written with spaces around it is refused [R16]
ok 6 - a lifecycle tool name written with spaces around it is refused [R16]
  ---
  duration_ms: 0.163
  type: 'test'
  ...
# Subtest: a lifecycle tool name written with a tab before it is refused [R16]
ok 7 - a lifecycle tool name written with a tab before it is refused [R16]
  ---
  duration_ms: 0.273
  type: 'test'
  ...
# Subtest: a tool name that is empty is refused and its text is not quoted [R16]
ok 8 - a tool name that is empty is refused and its text is not quoted [R16]
  ---
  duration_ms: 0.137
  type: 'test'
  ...
# Subtest: a tool name that is a slash is refused and its text is not quoted [R16]
ok 9 - a tool name that is a slash is refused and its text is not quoted [R16]
  ---
  duration_ms: 0.5782
  type: 'test'
  ...
# Subtest: a tool name that is a backslash is refused and its text is not quoted [R16]
ok 10 - a tool name that is a backslash is refused and its text is not quoted [R16]
  ---
  duration_ms: 0.6559
  type: 'test'
  ...
# Subtest: a tool name that is a leading dash is refused and its text is not quoted [R16]
ok 11 - a tool name that is a leading dash is refused and its text is not quoted [R16]
  ---
  duration_ms: 0.2227
  type: 'test'
  ...
# Subtest: a tool name that begins with a lifecycle name passes: status_report
ok 12 - a tool name that begins with a lifecycle name passes: status_report
  ---
  duration_ms: 0.3457
  type: 'test'
  ...
# Subtest: a tool name with upper case that is not a lifecycle name passes: List_Pages
ok 13 - a tool name with upper case that is not a lifecycle name passes: List_Pages
  ---
  duration_ms: 0.2344
  type: 'test'
  ...
# Subtest: acceptance 2: --idleTimeout is refused [R16]
not ok 14 - acceptance 2: --idleTimeout is refused [R16]
  ---
  duration_ms: 0.9762
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-WEB-DEVTOOLS-IDLE-TIMEOUT\\tests\\infra\\web-devtools-checks.test.ts:33:34'
  failureType: 'testCodeFailure'
  error: 'Missing expected exception.'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  stack: |-
    refused (file:///D:/wt/AIDLC/T0-WEB-DEVTOOLS-IDLE-TIMEOUT/tests/infra/web-devtools-checks.test.ts:11:10)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-WEB-DEVTOOLS-IDLE-TIMEOUT/tests/infra/web-devtools-checks.test.ts:33:89)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 2: --categoryInput is refused [R16]
ok 15 - acceptance 2: --categoryInput is refused [R16]
  ---
  duration_ms: 0.2096
  type: 'test'
  ...
# Subtest: acceptance 2: --categoryNavigation is refused [R16]
ok 16 - acceptance 2: --categoryNavigation is refused [R16]
  ---
  duration_ms: 0.1036
  type: 'test'
  ...
# Subtest: acceptance 2: --categoryEmulation is refused [R16]
ok 17 - acceptance 2: --categoryEmulation is refused [R16]
  ---
  duration_ms: 0.0939
  type: 'test'
  ...
# Subtest: acceptance 2: --categoryPerformance is refused [R16]
ok 18 - acceptance 2: --categoryPerformance is refused [R16]
  ---
  duration_ms: 0.098
  type: 'test'
  ...
# Subtest: acceptance 2: --categoryNetwork is refused [R16]
ok 19 - acceptance 2: --categoryNetwork is refused [R16]
  ---
  duration_ms: 0.1066
  type: 'test'
  ...
# Subtest: acceptance 2: --categoryNetworkMocks is refused [R16]
ok 20 - acceptance 2: --categoryNetworkMocks is refused [R16]
  ---
  duration_ms: 0.1351
  type: 'test'
  ...
# Subtest: acceptance 2: --categoryDebugging is refused [R16]
ok 21 - acceptance 2: --categoryDebugging is refused [R16]
  ---
  duration_ms: 0.0993
  type: 'test'
  ...
# Subtest: acceptance 2: --categoryExtensions is refused [R16]
ok 22 - acceptance 2: --categoryExtensions is refused [R16]
  ---
  duration_ms: 0.1032
  type: 'test'
  ...
# Subtest: acceptance 2: --categoryExperimentalThirdParty is refused [R16]
ok 23 - acceptance 2: --categoryExperimentalThirdParty is refused [R16]
  ---
  duration_ms: 0.1046
  type: 'test'
  ...
# Subtest: acceptance 2: --categoryMemory is refused [R16]
ok 24 - acceptance 2: --categoryMemory is refused [R16]
  ---
  duration_ms: 0.1232
  type: 'test'
  ...
# Subtest: acceptance 2: --categoryExperimentalWebmcp is refused [R16]
ok 25 - acceptance 2: --categoryExperimentalWebmcp is refused [R16]
  ---
  duration_ms: 0.1153
  type: 'test'
  ...
# Subtest: acceptance 2: --categoryPwa is refused [R16]
ok 26 - acceptance 2: --categoryPwa is refused [R16]
  ---
  duration_ms: 0.1159
  type: 'test'
  ...
# Subtest: acceptance 2: --categoryWebauthn is refused [R16]
ok 27 - acceptance 2: --categoryWebauthn is refused [R16]
  ---
  duration_ms: 0.0591
  type: 'test'
  ...
# Subtest: acceptance 2: --autoConnect is refused [R16]
ok 28 - acceptance 2: --autoConnect is refused [R16]
  ---
  duration_ms: 0.05
  type: 'test'
  ...
# Subtest: acceptance 2: --browserUrl is refused [R16]
ok 29 - acceptance 2: --browserUrl is refused [R16]
  ---
  duration_ms: 0.0621
  type: 'test'
  ...
# Subtest: acceptance 2: --wsEndpoint is refused [R16]
ok 30 - acceptance 2: --wsEndpoint is refused [R16]
  ---
  duration_ms: 0.0513
  type: 'test'
  ...
# Subtest: acceptance 2: --wsHeaders is refused [R16]
ok 31 - acceptance 2: --wsHeaders is refused [R16]
  ---
  duration_ms: 0.0568
  type: 'test'
  ...
# Subtest: acceptance 2: --headless is refused [R16]
ok 32 - acceptance 2: --headless is refused [R16]
  ---
  duration_ms: 0.0514
  type: 'test'
  ...
# Subtest: acceptance 2: --executablePath is refused [R16]
ok 33 - acceptance 2: --executablePath is refused [R16]
  ---
  duration_ms: 0.1141
  type: 'test'
  ...
# Subtest: acceptance 2: --isolated is refused [R16]
ok 34 - acceptance 2: --isolated is refused [R16]
  ---
  duration_ms: 0.0761
  type: 'test'
  ...
# Subtest: acceptance 2: --userDataDir is refused [R16]
ok 35 - acceptance 2: --userDataDir is refused [R16]
  ---
  duration_ms: 0.1749
  type: 'test'
  ...
# Subtest: acceptance 2: --channel is refused [R16]
ok 36 - acceptance 2: --channel is refused [R16]
  ---
  duration_ms: 0.0683
  type: 'test'
  ...
# Subtest: acceptance 2: --proxyServer is refused [R16]
ok 37 - acceptance 2: --proxyServer is refused [R16]
  ---
  duration_ms: 0.0504
  type: 'test'
  ...
# Subtest: acceptance 2: --chromeArg is refused [R16]
ok 38 - acceptance 2: --chromeArg is refused [R16]
  ---
  duration_ms: 0.0503
  type: 'test'
  ...
# Subtest: acceptance 2: --ignoreDefaultChromeArg is refused [R16]
ok 39 - acceptance 2: --ignoreDefaultChromeArg is refused [R16]
  ---
  duration_ms: 0.0534
  type: 'test'
  ...
# Subtest: acceptance 2: --acceptInsecureCerts is refused [R16]
ok 40 - acceptance 2: --acceptInsecureCerts is refused [R16]
  ---
  duration_ms: 0.0473
  type: 'test'
  ...
# Subtest: acceptance 2: --blockedUrlPattern is refused [R16]
ok 41 - acceptance 2: --blockedUrlPattern is refused [R16]
  ---
  duration_ms: 0.0568
  type: 'test'
  ...
# Subtest: acceptance 2: --allowedUrlPattern is refused [R16]
ok 42 - acceptance 2: --allowedUrlPattern is refused [R16]
  ---
  duration_ms: 0.0572
  type: 'test'
  ...
# Subtest: acceptance 2: --screenshotFormat is refused [R16]
ok 43 - acceptance 2: --screenshotFormat is refused [R16]
  ---
  duration_ms: 0.06
  type: 'test'
  ...
# Subtest: acceptance 2: --screenshotQuality is refused [R16]
ok 44 - acceptance 2: --screenshotQuality is refused [R16]
  ---
  duration_ms: 0.0629
  type: 'test'
  ...
# Subtest: acceptance 2: --screenshotMaxWidth is refused [R16]
ok 45 - acceptance 2: --screenshotMaxWidth is refused [R16]
  ---
  duration_ms: 0.049
  type: 'test'
  ...
# Subtest: acceptance 2: --screenshotMaxHeight is refused [R16]
ok 46 - acceptance 2: --screenshotMaxHeight is refused [R16]
  ---
  duration_ms: 0.1075
  type: 'test'
  ...
# Subtest: acceptance 2: --logFile is refused [R16]
ok 47 - acceptance 2: --logFile is refused [R16]
  ---
  duration_ms: 0.0485
  type: 'test'
  ...
# Subtest: acceptance 2: --pageIdRouting is refused [R16]
ok 48 - acceptance 2: --pageIdRouting is refused [R16]
  ---
  duration_ms: 0.0452
  type: 'test'
  ...
# Subtest: acceptance 2: --devtoolsComments is refused [R16]
ok 49 - acceptance 2: --devtoolsComments is refused [R16]
  ---
  duration_ms: 0.053
  type: 'test'
  ...
# Subtest: acceptance 2: --experimentalDevtools is refused [R16]
ok 50 - acceptance 2: --experimentalDevtools is refused [R16]
  ---
  duration_ms: 0.0483
  type: 'test'
  ...
# Subtest: acceptance 2: --experimentalVision is refused [R16]
ok 51 - acceptance 2: --experimentalVision is refused [R16]
  ---
  duration_ms: 0.0465
  type: 'test'
  ...
# Subtest: acceptance 2: --memoryDebugging is refused [R16]
ok 52 - acceptance 2: --memoryDebugging is refused [R16]
  ---
  duration_ms: 0.0485
  type: 'test'
  ...
# Subtest: acceptance 2: --experimentalMemory is refused [R16]
ok 53 - acceptance 2: --experimentalMemory is refused [R16]
  ---
  duration_ms: 0.0566
  type: 'test'
  ...
# Subtest: acceptance 2: --experimentalStructuredContent is refused [R16]
ok 54 - acceptance 2: --experimentalStructuredContent is refused [R16]
  ---
  duration_ms: 0.0488
  type: 'test'
  ...
# Subtest: acceptance 2: --experimentalToonFormat is refused [R16]
ok 55 - acceptance 2: --experimentalToonFormat is refused [R16]
  ---
  duration_ms: 0.1921
  type: 'test'
  ...
# Subtest: acceptance 2: --experimentalDataFormat is refused [R16]
ok 56 - acceptance 2: --experimentalDataFormat is refused [R16]
  ---
  duration_ms: 0.1053
  type: 'test'
  ...
# Subtest: acceptance 2: --experimentalIncludeAllPages is refused [R16]
ok 57 - acceptance 2: --experimentalIncludeAllPages is refused [R16]
  ---
  duration_ms: 0.0836
  type: 'test'
  ...
# Subtest: acceptance 2: --experimentalInteropTools is refused [R16]
ok 58 - acceptance 2: --experimentalInteropTools is refused [R16]
  ---
  duration_ms: 0.0947
  type: 'test'
  ...
# Subtest: acceptance 2: --experimentalScreencast is refused [R16]
ok 59 - acceptance 2: --experimentalScreencast is refused [R16]
  ---
  duration_ms: 0.1821
  type: 'test'
  ...
# Subtest: acceptance 2: --experimentalFfmpegPath is refused [R16]
ok 60 - acceptance 2: --experimentalFfmpegPath is refused [R16]
  ---
  duration_ms: 0.1061
  type: 'test'
  ...
# Subtest: acceptance 2: --screencastFps is refused [R16]
ok 61 - acceptance 2: --screencastFps is refused [R16]
  ---
  duration_ms: 0.1234
  type: 'test'
  ...
# Subtest: acceptance 2: --experimentalScreencastFps is refused [R16]
ok 62 - acceptance 2: --experimentalScreencastFps is refused [R16]
  ---
  duration_ms: 0.0968
  type: 'test'
  ...
# Subtest: acceptance 2: --performanceCrux is refused [R16]
ok 63 - acceptance 2: --performanceCrux is refused [R16]
  ---
  duration_ms: 0.0938
  type: 'test'
  ...
# Subtest: acceptance 2: --usageStatistics is refused [R16]
ok 64 - acceptance 2: --usageStatistics is refused [R16]
  ---
  duration_ms: 0.1027
  type: 'test'
  ...
# Subtest: acceptance 2: --javascriptEvaluation is refused [R16]
ok 65 - acceptance 2: --javascriptEvaluation is refused [R16]
  ---
  duration_ms: 0.1002
  type: 'test'
  ...
# Subtest: acceptance 2: --fileNavigations is refused [R16]
ok 66 - acceptance 2: --fileNavigations is refused [R16]
  ---
  duration_ms: 0.0974
  type: 'test'
  ...
# Subtest: acceptance 2: --backgroundNewPages is refused [R16]
ok 67 - acceptance 2: --backgroundNewPages is refused [R16]
  ---
  duration_ms: 0.0983
  type: 'test'
  ...
# Subtest: acceptance 2: --sourceMaps is refused [R16]
ok 68 - acceptance 2: --sourceMaps is refused [R16]
  ---
  duration_ms: 0.0897
  type: 'test'
  ...
# Subtest: acceptance 2: --maxNavigationSaved is refused [R16]
ok 69 - acceptance 2: --maxNavigationSaved is refused [R16]
  ---
  duration_ms: 0.0893
  type: 'test'
  ...
# Subtest: acceptance 2: --clearcutEndpoint is refused [R16]
ok 70 - acceptance 2: --clearcutEndpoint is refused [R16]
  ---
  duration_ms: 0.1333
  type: 'test'
  ...
# Subtest: acceptance 2: --clearcutForceFlushIntervalMs is refused [R16]
ok 71 - acceptance 2: --clearcutForceFlushIntervalMs is refused [R16]
  ---
  duration_ms: 0.0937
  type: 'test'
  ...
# Subtest: acceptance 2: --clearcutIncludePidHeader is refused [R16]
ok 72 - acceptance 2: --clearcutIncludePidHeader is refused [R16]
  ---
  duration_ms: 0.084
  type: 'test'
  ...
# Subtest: acceptance 2: --slim is refused [R16]
ok 73 - acceptance 2: --slim is refused [R16]
  ---
  duration_ms: 0.0972
  type: 'test'
  ...
# Subtest: acceptance 2: --viaCli is refused [R16]
ok 74 - acceptance 2: --viaCli is refused [R16]
  ---
  duration_ms: 0.0872
  type: 'test'
  ...
# Subtest: acceptance 2: --redactNetworkHeaders is refused [R16]
ok 75 - acceptance 2: --redactNetworkHeaders is refused [R16]
  ---
  duration_ms: 0.0875
  type: 'test'
  ...
# Subtest: acceptance 2: --allowUnrestrictedPaths is refused [R16]
ok 76 - acceptance 2: --allowUnrestrictedPaths is refused [R16]
  ---
  duration_ms: 0.1019
  type: 'test'
  ...
# Subtest: acceptance 2: --filesystemRoot is refused [R16]
ok 77 - acceptance 2: --filesystemRoot is refused [R16]
  ---
  duration_ms: 0.1891
  type: 'test'
  ...
# Subtest: acceptance 2: --workspace is refused [R16]
ok 78 - acceptance 2: --workspace is refused [R16]
  ---
  duration_ms: 0.1492
  type: 'test'
  ...
# Subtest: acceptance 2: --config is refused [R16]
ok 79 - acceptance 2: --config is refused [R16]
  ---
  duration_ms: 0.122
  type: 'test'
  ...
# Subtest: acceptance 2: --watchConfig is refused [R16]
ok 80 - acceptance 2: --watchConfig is refused [R16]
  ---
  duration_ms: 0.1396
  type: 'test'
  ...
# Subtest: acceptance 2: --sessionId is refused [R16]
ok 81 - acceptance 2: --sessionId is refused [R16]
  ---
  duration_ms: 0.1322
  type: 'test'
  ...
# Subtest: the exported option list holds every name of the card and nothing else
not ok 82 - the exported option list holds every name of the card and nothing else
  ---
  duration_ms: 4.4867
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-WEB-DEVTOOLS-IDLE-TIMEOUT\\tests\\infra\\web-devtools-checks.test.ts:34:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    ... Skipped lines
    
      [
        'acceptInsecureCerts',
        'allowUnrestrictedPaths',
        'allowedUrlPattern',
        'autoConnect',
    ...
        'headless',
    -   'idleTimeout',
        'ignoreDefaultChromeArg',
        'isolated',
        'javascriptEvaluation',
        'logFile',
        'maxNavigationSaved',
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'acceptInsecureCerts'
    1: 'allowUnrestrictedPaths'
    2: 'allowedUrlPattern'
    3: 'autoConnect'
    4: 'backgroundNewPages'
    5: 'blockedUrlPattern'
    6: 'browserUrl'
    7: 'categoryDebugging'
    8: 'categoryEmulation'
    9: 'categoryExperimentalThirdParty'
    10: 'categoryExperimentalWebmcp'
    11: 'categoryExtensions'
    12: 'categoryInput'
    13: 'categoryMemory'
    14: 'categoryNavigation'
    15: 'categoryNetwork'
    16: 'categoryNetworkMocks'
    17: 'categoryPerformance'
    18: 'categoryPwa'
    19: 'categoryWebauthn'
    20: 'channel'
    21: 'chromeArg'
    22: 'clearcutEndpoint'
    23: 'clearcutForceFlushIntervalMs'
    24: 'clearcutIncludePidHeader'
    25: 'config'
    26: 'devtoolsComments'
    27: 'executablePath'
    28: 'experimentalDataFormat'
    29: 'experimentalDevtools'
    30: 'experimentalFfmpegPath'
    31: 'experimentalIncludeAllPages'
    32: 'experimentalInteropTools'
    33: 'experimentalMemory'
    34: 'experimentalScreencast'
    35: 'experimentalScreencastFps'
    36: 'experimentalStructuredContent'
    37: 'experimentalToonFormat'
    38: 'experimentalVision'
    39: 'fileNavigations'
    40: 'filesystemRoot'
    41: 'headless'
    42: 'idleTimeout'
    43: 'ignoreDefaultChromeArg'
    44: 'isolated'
    45: 'javascriptEvaluation'
    46: 'logFile'
    47: 'maxNavigationSaved'
    48: 'memoryDebugging'
    49: 'pageIdRouting'
    50: 'performanceCrux'
    51: 'proxyServer'
    52: 'redactNetworkHeaders'
    53: 'screencastFps'
    54: 'screenshotFormat'
    55: 'screenshotMaxHeight'
    56: 'screenshotMaxWidth'
    57: 'screenshotQuality'
    58: 'sessionId'
    59: 'slim'
    60: 'sourceMaps'
    61: 'usageStatistics'
    62: 'userDataDir'
    63: 'viaCli'
    64: 'watchConfig'
    65: 'workspace'
    66: 'wsEndpoint'
    67: 'wsHeaders'
  actual:
    0: 'acceptInsecureCerts'
    1: 'allowUnrestrictedPaths'
    2: 'allowedUrlPattern'
    3: 'autoConnect'
    4: 'backgroundNewPages'
    5: 'blockedUrlPattern'
    6: 'browserUrl'
    7: 'categoryDebugging'
    8: 'categoryEmulation'
    9: 'categoryExperimentalThirdParty'
    10: 'categoryExperimentalWebmcp'
    11: 'categoryExtensions'
    12: 'categoryInput'
    13: 'categoryMemory'
    14: 'categoryNavigation'
    15: 'categoryNetwork'
    16: 'categoryNetworkMocks'
    17: 'categoryPerformance'
    18: 'categoryPwa'
    19: 'categoryWebauthn'
    20: 'channel'
    21: 'chromeArg'
    22: 'clearcutEndpoint'
    23: 'clearcutForceFlushIntervalMs'
    24: 'clearcutIncludePidHeader'
    25: 'config'
    26: 'devtoolsComments'
    27: 'executablePath'
    28: 'experimentalDataFormat'
    29: 'experimentalDevtools'
    30: 'experimentalFfmpegPath'
    31: 'experimentalIncludeAllPages'
    32: 'experimentalInteropTools'
    33: 'experimentalMemory'
    34: 'experimentalScreencast'
    35: 'experimentalScreencastFps'
    36: 'experimentalStructuredContent'
    37: 'experimentalToonFormat'
    38: 'experimentalVision'
    39: 'fileNavigations'
    40: 'filesystemRoot'
    41: 'headless'
    42: 'ignoreDefaultChromeArg'
    43: 'isolated'
    44: 'javascriptEvaluation'
    45: 'logFile'
    46: 'maxNavigationSaved'
    47: 'memoryDebugging'
    48: 'pageIdRouting'
    49: 'performanceCrux'
    50: 'proxyServer'
    51: 'redactNetworkHeaders'
    52: 'screencastFps'
    53: 'screenshotFormat'
    54: 'screenshotMaxHeight'
    55: 'screenshotMaxWidth'
    56: 'screenshotQuality'
    57: 'sessionId'
    58: 'slim'
    59: 'sourceMaps'
    60: 'usageStatistics'
    61: 'userDataDir'
    62: 'viaCli'
    63: 'watchConfig'
    64: 'workspace'
    65: 'wsEndpoint'
    66: 'wsHeaders'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-WEB-DEVTOOLS-IDLE-TIMEOUT/tests/infra/web-devtools-checks.test.ts:34:93)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: acceptance 3: the written form --workspace=/ is refused [R16]
ok 83 - acceptance 3: the written form --workspace=/ is refused [R16]
  ---
  duration_ms: 0.2837
  type: 'test'
  ...
# Subtest: acceptance 3: the written form --no-headless is refused [R16]
ok 84 - acceptance 3: the written form --no-headless is refused [R16]
  ---
  duration_ms: 0.0981
  type: 'test'
  ...
# Subtest: acceptance 3: the written form --filesystem-root=/ is refused [R16]
ok 85 - acceptance 3: the written form --filesystem-root=/ is refused [R16]
  ---
  duration_ms: 0.0994
  type: 'test'
  ...
# Subtest: acceptance 3: the written form --allowed-url-pattern=* is refused [R16]
ok 86 - acceptance 3: the written form --allowed-url-pattern=* is refused [R16]
  ---
  duration_ms: 0.1483
  type: 'test'
  ...
# Subtest: the written form "-headless" of a launch option is refused [R16]
ok 87 - the written form "-headless" of a launch option is refused [R16]
  ---
  duration_ms: 0.3782
  type: 'test'
  ...
# Subtest: the written form "--HEADLESS" of a launch option is refused [R16]
ok 88 - the written form "--HEADLESS" of a launch option is refused [R16]
  ---
  duration_ms: 0.0908
  type: 'test'
  ...
# Subtest: the written form "-HEADLESS" of a launch option is refused [R16]
ok 89 - the written form "-HEADLESS" of a launch option is refused [R16]
  ---
  duration_ms: 0.1602
  type: 'test'
  ...
# Subtest: the written form "--noHeadless" of a launch option is refused [R16]
ok 90 - the written form "--noHeadless" of a launch option is refused [R16]
  ---
  duration_ms: 0.128
  type: 'test'
  ...
# Subtest: the written form "--NO-HEADLESS" of a launch option is refused [R16]
ok 91 - the written form "--NO-HEADLESS" of a launch option is refused [R16]
  ---
  duration_ms: 2.124
  type: 'test'
  ...
# Subtest: the written form "--headless=false" of a launch option is refused [R16]
ok 92 - the written form "--headless=false" of a launch option is refused [R16]
  ---
  duration_ms: 0.2359
  type: 'test'
  ...
# Subtest: the written form "--Head-Less" of a launch option is refused [R16]
ok 93 - the written form "--Head-Less" of a launch option is refused [R16]
  ---
  duration_ms: 0.1084
  type: 'test'
  ...
# Subtest: the written form "---headless" of a launch option is refused [R16]
ok 94 - the written form "---headless" of a launch option is refused [R16]
  ---
  duration_ms: 0.0564
  type: 'test'
  ...
# Subtest: the written form " --headless" of a launch option is refused [R16]
ok 95 - the written form " --headless" of a launch option is refused [R16]
  ---
  duration_ms: 0.0503
  type: 'test'
  ...
# Subtest: the written form "\\t-headless" of a launch option is refused [R16]
ok 96 - the written form "\\t-headless" of a launch option is refused [R16]
  ---
  duration_ms: 0.0608
  type: 'test'
  ...
# Subtest: the written form "--headless " of a launch option is refused [R16]
ok 97 - the written form "--headless " of a launch option is refused [R16]
  ---
  duration_ms: 0.0495
  type: 'test'
  ...
# Subtest: the written form "--headless.x=1" of a launch option is refused [R16]
ok 98 - the written form "--headless.x=1" of a launch option is refused [R16]
  ---
  duration_ms: 0.0476
  type: 'test'
  ...
# Subtest: the written form "--sessionid=abc" of a launch option is refused [R16]
ok 99 - the written form "--sessionid=abc" of a launch option is refused [R16]
  ---
  duration_ms: 0.0501
  type: 'test'
  ...
# Subtest: the written form "--session-id" of a launch option is refused [R16]
ok 100 - the written form "--session-id" of a launch option is refused [R16]
  ---
  duration_ms: 0.0437
  type: 'test'
  ...
# Subtest: the written form "--allowedUrlPattern=*" of a launch option is refused [R16]
ok 101 - the written form "--allowedUrlPattern=*" of a launch option is refused [R16]
  ---
  duration_ms: 0.0432
  type: 'test'
  ...
# Subtest: the written form "--FILESYSTEM-ROOT=/" of a launch option is refused [R16]
ok 102 - the written form "--FILESYSTEM-ROOT=/" of a launch option is refused [R16]
  ---
  duration_ms: 0.0457
  type: 'test'
  ...
# Subtest: the written form "--no-filesystem-root" of a launch option is refused [R16]
ok 103 - the written form "--no-filesystem-root" of a launch option is refused [R16]
  ---
  duration_ms: 0.0432
  type: 'test'
  ...
# Subtest: the written form "--Config=x.json" of a launch option is refused [R16]
ok 104 - the written form "--Config=x.json" of a launch option is refused [R16]
  ---
  duration_ms: 0.0446
  type: 'test'
  ...
# Subtest: the written form "-config" of a launch option is refused [R16]
ok 105 - the written form "-config" of a launch option is refused [R16]
  ---
  duration_ms: 0.0465
  type: 'test'
  ...
# Subtest: the written form --idle-timeout of idleTimeout is refused and its detail holds no value [R1]
not ok 106 - the written form --idle-timeout of idleTimeout is refused and its detail holds no value [R1]
  ---
  duration_ms: 0.1885
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-WEB-DEVTOOLS-IDLE-TIMEOUT\\tests\\infra\\web-devtools-checks.test.ts:46:3'
  failureType: 'testCodeFailure'
  error: 'Missing expected exception.'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  stack: |-
    refused (file:///D:/wt/AIDLC/T0-WEB-DEVTOOLS-IDLE-TIMEOUT/tests/infra/web-devtools-checks.test.ts:11:10)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-WEB-DEVTOOLS-IDLE-TIMEOUT/tests/infra/web-devtools-checks.test.ts:46:103)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: the written form --idleTimeout=2s of idleTimeout is refused and its detail holds no value [R1]
not ok 107 - the written form --idleTimeout=2s of idleTimeout is refused and its detail holds no value [R1]
  ---
  duration_ms: 0.0857
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-WEB-DEVTOOLS-IDLE-TIMEOUT\\tests\\infra\\web-devtools-checks.test.ts:46:3'
  failureType: 'testCodeFailure'
  error: 'Missing expected exception.'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  stack: |-
    refused (file:///D:/wt/AIDLC/T0-WEB-DEVTOOLS-IDLE-TIMEOUT/tests/infra/web-devtools-checks.test.ts:11:10)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-WEB-DEVTOOLS-IDLE-TIMEOUT/tests/infra/web-devtools-checks.test.ts:46:103)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: the written form --idle-timeout=90s of idleTimeout is refused and its detail holds no value [R1]
not ok 108 - the written form --idle-timeout=90s of idleTimeout is refused and its detail holds no value [R1]
  ---
  duration_ms: 0.0783
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-WEB-DEVTOOLS-IDLE-TIMEOUT\\tests\\infra\\web-devtools-checks.test.ts:46:3'
  failureType: 'testCodeFailure'
  error: 'Missing expected exception.'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  stack: |-
    refused (file:///D:/wt/AIDLC/T0-WEB-DEVTOOLS-IDLE-TIMEOUT/tests/infra/web-devtools-checks.test.ts:11:10)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-WEB-DEVTOOLS-IDLE-TIMEOUT/tests/infra/web-devtools-checks.test.ts:46:103)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: the written form --no-idle-timeout of idleTimeout is refused and its detail holds no value [R1]
not ok 109 - the written form --no-idle-timeout of idleTimeout is refused and its detail holds no value [R1]
  ---
  duration_ms: 0.086
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-WEB-DEVTOOLS-IDLE-TIMEOUT\\tests\\infra\\web-devtools-checks.test.ts:46:3'
  failureType: 'testCodeFailure'
  error: 'Missing expected exception.'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  stack: |-
    refused (file:///D:/wt/AIDLC/T0-WEB-DEVTOOLS-IDLE-TIMEOUT/tests/infra/web-devtools-checks.test.ts:11:10)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-WEB-DEVTOOLS-IDLE-TIMEOUT/tests/infra/web-devtools-checks.test.ts:46:103)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: the written form --IDLETIMEOUT of idleTimeout is refused and its detail holds no value [R1]
not ok 110 - the written form --IDLETIMEOUT of idleTimeout is refused and its detail holds no value [R1]
  ---
  duration_ms: 0.0785
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-WEB-DEVTOOLS-IDLE-TIMEOUT\\tests\\infra\\web-devtools-checks.test.ts:46:3'
  failureType: 'testCodeFailure'
  error: 'Missing expected exception.'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  stack: |-
    refused (file:///D:/wt/AIDLC/T0-WEB-DEVTOOLS-IDLE-TIMEOUT/tests/infra/web-devtools-checks.test.ts:11:10)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-WEB-DEVTOOLS-IDLE-TIMEOUT/tests/infra/web-devtools-checks.test.ts:46:103)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:744:7)
  ...
# Subtest: --idleTimeoutMs, a name that only starts with idleTimeout, passes [R1]
ok 111 - --idleTimeoutMs, a name that only starts with idleTimeout, passes [R1]
  ---
  duration_ms: 0.0713
  type: 'test'
  ...
# Subtest: a refusal of a written form with a value never quotes the value
ok 112 - a refusal of a written form with a value never quotes the value
  ---
  duration_ms: 0.0709
  type: 'test'
  ...
# Subtest: acceptance 4: the short alias form -u is refused [R16]
ok 113 - acceptance 4: the short alias form -u is refused [R16]
  ---
  duration_ms: 0.0715
  type: 'test'
  ...
# Subtest: acceptance 4: the short alias form --u is refused [R16]
ok 114 - acceptance 4: the short alias form --u is refused [R16]
  ---
  duration_ms: 0.0502
  type: 'test'
  ...
# Subtest: acceptance 4: the short alias form -u=http://x is refused [R16]
ok 115 - acceptance 4: the short alias form -u=http://x is refused [R16]
  ---
  duration_ms: 0.045
  type: 'test'
  ...
# Subtest: acceptance 4: the short alias form --u=http://x is refused [R16]
ok 116 - acceptance 4: the short alias form --u=http://x is refused [R16]
  ---
  duration_ms: 0.0416
  type: 'test'
  ...
# Subtest: acceptance 4: the short alias form -w is refused [R16]
ok 117 - acceptance 4: the short alias form -w is refused [R16]
  ---
  duration_ms: 0.0505
  type: 'test'
  ...
# Subtest: acceptance 4: the short alias form --w is refused [R16]
ok 118 - acceptance 4: the short alias form --w is refused [R16]
  ---
  duration_ms: 0.0419
  type: 'test'
  ...
# Subtest: acceptance 4: the short alias form -w=http://x is refused [R16]
ok 119 - acceptance 4: the short alias form -w=http://x is refused [R16]
  ---
  duration_ms: 0.0428
  type: 'test'
  ...
# Subtest: acceptance 4: the short alias form --w=http://x is refused [R16]
ok 120 - acceptance 4: the short alias form --w=http://x is refused [R16]
  ---
  duration_ms: 0.0447
  type: 'test'
  ...
# Subtest: acceptance 4: the short alias form -e is refused [R16]
ok 121 - acceptance 4: the short alias form -e is refused [R16]
  ---
  duration_ms: 0.1281
  type: 'test'
  ...
# Subtest: acceptance 4: the short alias form --e is refused [R16]
ok 122 - acceptance 4: the short alias form --e is refused [R16]
  ---
  duration_ms: 0.0661
  type: 'test'
  ...
# Subtest: acceptance 4: the short alias form -e=http://x is refused [R16]
ok 123 - acceptance 4: the short alias form -e=http://x is refused [R16]
  ---
  duration_ms: 0.0577
  type: 'test'
  ...
# Subtest: acceptance 4: the short alias form --e=http://x is refused [R16]
ok 124 - acceptance 4: the short alias form --e=http://x is refused [R16]
  ---
  duration_ms: 0.0447
  type: 'test'
  ...
# Subtest: the short alias inside -U is refused [R16]
ok 125 - the short alias inside -U is refused [R16]
  ---
  duration_ms: 0.0701
  type: 'test'
  ...
# Subtest: the short alias inside --W=http://x is refused [R16]
ok 126 - the short alias inside --W=http://x is refused [R16]
  ---
  duration_ms: 0.0517
  type: 'test'
  ...
# Subtest: the short alias inside -xu=http://x is refused [R16]
ok 127 - the short alias inside -xu=http://x is refused [R16]
  ---
  duration_ms: 0.0472
  type: 'test'
  ...
# Subtest: the short alias inside -hu is refused [R16]
ok 128 - the short alias inside -hu is refused [R16]
  ---
  duration_ms: 0.046
  type: 'test'
  ...
# Subtest: the short alias inside -e5 is refused [R16]
ok 129 - the short alias inside -e5 is refused [R16]
  ---
  duration_ms: 0.0453
  type: 'test'
  ...
# Subtest: the short alias inside -pageId is refused [R16]
ok 130 - the short alias inside -pageId is refused [R16]
  ---
  duration_ms: 0.0443
  type: 'test'
  ...
# Subtest: the short group -1u=http://x is refused for its alias u [R16]
ok 131 - the short group -1u=http://x is refused for its alias u [R16]
  ---
  duration_ms: 0.0705
  type: 'test'
  ...
# Subtest: the short group -_w=/tmp is refused for its alias w [R16]
ok 132 - the short group -_w=/tmp is refused for its alias w [R16]
  ---
  duration_ms: 0.0524
  type: 'test'
  ...
# Subtest: the short group -?e=/tmp/chrome is refused for its alias e [R16]
ok 133 - the short group -?e=/tmp/chrome is refused for its alias e [R16]
  ---
  duration_ms: 0.0568
  type: 'test'
  ...
# Subtest: the short group -5u is refused for its alias u [R16]
ok 134 - the short group -5u is refused for its alias u [R16]
  ---
  duration_ms: 0.0475
  type: 'test'
  ...
# Subtest: the short group -u5 is refused for its alias u [R16]
ok 135 - the short group -u5 is refused for its alias u [R16]
  ---
  duration_ms: 0.055
  type: 'test'
  ...
# Subtest: the short group -1e5 is refused for its alias e [R16]
ok 136 - the short group -1e5 is refused for its alias e [R16]
  ---
  duration_ms: 0.044
  type: 'test'
  ...
# Subtest: the short group -1e=x is refused for its alias e [R16]
ok 137 - the short group -1e=x is refused for its alias e [R16]
  ---
  duration_ms: 0.0507
  type: 'test'
  ...
# Subtest: the short group -0x1e is refused for its alias e [R16]
ok 138 - the short group -0x1e is refused for its alias e [R16]
  ---
  duration_ms: 0.0492
  type: 'test'
  ...
# Subtest: the short group -=u is refused for its alias u [R16]
ok 139 - the short group -=u is refused for its alias u [R16]
  ---
  duration_ms: 0.0822
  type: 'test'
  ...
# Subtest: the short group -u.x=1 is refused for its alias u [R16]
ok 140 - the short group -u.x=1 is refused for its alias u [R16]
  ---
  duration_ms: 0.0503
  type: 'test'
  ...
# Subtest: the short group -x.u is refused for its alias u [R16]
ok 141 - the short group -x.u is refused for its alias u [R16]
  ---
  duration_ms: 0.045
  type: 'test'
  ...
# Subtest: the short group -5.u is refused for its alias u [R16]
ok 142 - the short group -5.u is refused for its alias u [R16]
  ---
  duration_ms: 0.0442
  type: 'test'
  ...
# Subtest: the short group -1.5e is refused for its alias e [R16]
ok 143 - the short group -1.5e is refused for its alias e [R16]
  ---
  duration_ms: 0.0441
  type: 'test'
  ...
# Subtest: the short group -/w is refused for its alias w [R16]
ok 144 - the short group -/w is refused for its alias w [R16]
  ---
  duration_ms: 0.0669
  type: 'test'
  ...
# Subtest: the short group -x/u is refused for its alias u [R16]
ok 145 - the short group -x/u is refused for its alias u [R16]
  ---
  duration_ms: 0.0538
  type: 'test'
  ...
# Subtest: the short group -W is refused for its alias w [R16]
ok 146 - the short group -W is refused for its alias w [R16]
  ---
  duration_ms: 0.0469
  type: 'test'
  ...
# Subtest: the short group -.e is refused for its alias e [R16]
ok 147 - the short group -.e is refused for its alias e [R16]
  ---
  duration_ms: 0.0452
  type: 'test'
  ...
# Subtest: the short group -xU is refused for its alias u [R16]
ok 148 - the short group -xU is refused for its alias u [R16]
  ---
  duration_ms: 0.0444
  type: 'test'
  ...
# Subtest: the short group -1W=x is refused for its alias w [R16]
ok 149 - the short group -1W=x is refused for its alias w [R16]
  ---
  duration_ms: 0.0459
  type: 'test'
  ...
# Subtest: the written form --u.x=1 is refused for u [R16]
ok 150 - the written form --u.x=1 is refused for u [R16]
  ---
  duration_ms: 0.074
  type: 'test'
  ...
# Subtest: the written form --u= is refused for u [R16]
ok 151 - the written form --u= is refused for u [R16]
  ---
  duration_ms: 0.0505
  type: 'test'
  ...
# Subtest: the written form --no-u is refused for u [R16]
ok 152 - the written form --no-u is refused for u [R16]
  ---
  duration_ms: 0.0459
  type: 'test'
  ...
# Subtest: the written form --U is refused for u [R16]
ok 153 - the written form --U is refused for u [R16]
  ---
  duration_ms: 0.044
  type: 'test'
  ...
# Subtest: the written form -headless= is refused for headless [R16]
ok 154 - the written form -headless= is refused for headless [R16]
  ---
  duration_ms: 0.0448
  type: 'test'
  ...
# Subtest: a unicode minus before u passes: the parser reads no launch alias in it [R16]
ok 155 - a unicode minus before u passes: the parser reads no launch alias in it [R16]
  ---
  duration_ms: 0.0612
  type: 'test'
  ...
# Subtest: an en dash before w passes: the parser reads no launch alias in it [R16]
ok 156 - an en dash before w passes: the parser reads no launch alias in it [R16]
  ---
  duration_ms: 0.0364
  type: 'test'
  ...
# Subtest: a value after a real option that holds u passes: the parser reads no launch alias in it [R16]
ok 157 - a value after a real option that holds u passes: the parser reads no launch alias in it [R16]
  ---
  duration_ms: 0.0353
  type: 'test'
  ...
# Subtest: the value -.5 passes: the parser reads no launch alias in it [R16]
ok 158 - the value -.5 passes: the parser reads no launch alias in it [R16]
  ---
  duration_ms: 0.0401
  type: 'test'
  ...
# Subtest: a full-width u after a dash is refused: a one-dash group is not one of the three accepted shapes [R16]
ok 159 - a full-width u after a dash is refused: a one-dash group is not one of the three accepted shapes [R16]
  ---
  duration_ms: 0.1521
  type: 'test'
  ...
# Subtest: a value after an equals sign that holds u is refused: a one-dash group is not one of the three accepted shapes [R16]
ok 160 - a value after an equals sign that holds u is refused: a one-dash group is not one of the three accepted shapes [R16]
  ---
  duration_ms: 0.0568
  type: 'test'
  ...
# Subtest: F2: a session override with LF inside the option name is refused [R16]
ok 161 - F2: a session override with LF inside the option name is refused [R16]
  ---
  duration_ms: 0.0742
  type: 'test'
  ...
# Subtest: F2: a launch option with LF inside the option name is refused [R16]
ok 162 - F2: a launch option with LF inside the option name is refused [R16]
  ---
  duration_ms: 0.0451
  type: 'test'
  ...
# Subtest: F2: a configuration file with LF inside the option name is refused [R16]
ok 163 - F2: a configuration file with LF inside the option name is refused [R16]
  ---
  duration_ms: 0.0499
  type: 'test'
  ...
# Subtest: F2: a negation with LF inside the option name is refused [R16]
ok 164 - F2: a negation with LF inside the option name is refused [R16]
  ---
  duration_ms: 0.0493
  type: 'test'
  ...
# Subtest: F2: a session override with CR inside the option name is refused [R16]
ok 165 - F2: a session override with CR inside the option name is refused [R16]
  ---
  duration_ms: 0.045
  type: 'test'
  ...
# Subtest: F2: a launch option with CR inside the option name is refused [R16]
ok 166 - F2: a launch option with CR inside the option name is refused [R16]
  ---
  duration_ms: 0.0473
  type: 'test'
  ...
# Subtest: F2: a configuration file with CR inside the option name is refused [R16]
ok 167 - F2: a configuration file with CR inside the option name is refused [R16]
  ---
  duration_ms: 0.0421
  type: 'test'
  ...
# Subtest: F2: a negation with CR inside the option name is refused [R16]
ok 168 - F2: a negation with CR inside the option name is refused [R16]
  ---
  duration_ms: 0.0442
  type: 'test'
  ...
# Subtest: F2: a session override with U+2028 inside the option name is refused [R16]
ok 169 - F2: a session override with U+2028 inside the option name is refused [R16]
  ---
  duration_ms: 0.0543
  type: 'test'
  ...
# Subtest: F2: a launch option with U+2028 inside the option name is refused [R16]
ok 170 - F2: a launch option with U+2028 inside the option name is refused [R16]
  ---
  duration_ms: 0.0507
  type: 'test'
  ...
# Subtest: F2: a configuration file with U+2028 inside the option name is refused [R16]
ok 171 - F2: a configuration file with U+2028 inside the option name is refused [R16]
  ---
  duration_ms: 0.0477
  type: 'test'
  ...
# Subtest: F2: a negation with U+2028 inside the option name is refused [R16]
ok 172 - F2: a negation with U+2028 inside the option name is refused [R16]
  ---
  duration_ms: 0.0788
  type: 'test'
  ...
# Subtest: F2: a session override with U+2029 inside the option name is refused [R16]
ok 173 - F2: a session override with U+2029 inside the option name is refused [R16]
  ---
  duration_ms: 0.0481
  type: 'test'
  ...
# Subtest: F2: a launch option with U+2029 inside the option name is refused [R16]
ok 174 - F2: a launch option with U+2029 inside the option name is refused [R16]
  ---
  duration_ms: 0.0434
  type: 'test'
  ...
# Subtest: F2: a configuration file with U+2029 inside the option name is refused [R16]
ok 175 - F2: a configuration file with U+2029 inside the option name is refused [R16]
  ---
  duration_ms: 0.0729
  type: 'test'
  ...
# Subtest: F2: a negation with U+2029 inside the option name is refused [R16]
ok 176 - F2: a negation with U+2029 inside the option name is refused [R16]
  ---
  duration_ms: 0.0447
  type: 'test'
  ...
# Subtest: F2: LF before the option name is refused [R16]
ok 177 - F2: LF before the option name is refused [R16]
  ---
  duration_ms: 0.068
  type: 'test'
  ...
# Subtest: F2: LF before the option name, with =value, is refused [R16]
ok 178 - F2: LF before the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.064
  type: 'test'
  ...
# Subtest: F2: LF inside the option name is refused [R16]
ok 179 - F2: LF inside the option name is refused [R16]
  ---
  duration_ms: 0.0435
  type: 'test'
  ...
# Subtest: F2: LF inside the option name, with =value, is refused [R16]
ok 180 - F2: LF inside the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0861
  type: 'test'
  ...
# Subtest: F2: LF after the option name is refused [R16]
ok 181 - F2: LF after the option name is refused [R16]
  ---
  duration_ms: 0.0585
  type: 'test'
  ...
# Subtest: F2: LF after the option name, with =value, is refused [R16]
ok 182 - F2: LF after the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0523
  type: 'test'
  ...
# Subtest: F2: CR before the option name is refused [R16]
ok 183 - F2: CR before the option name is refused [R16]
  ---
  duration_ms: 0.051
  type: 'test'
  ...
# Subtest: F2: CR before the option name, with =value, is refused [R16]
ok 184 - F2: CR before the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0441
  type: 'test'
  ...
# Subtest: F2: CR inside the option name is refused [R16]
ok 185 - F2: CR inside the option name is refused [R16]
  ---
  duration_ms: 0.0436
  type: 'test'
  ...
# Subtest: F2: CR inside the option name, with =value, is refused [R16]
ok 186 - F2: CR inside the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0431
  type: 'test'
  ...
# Subtest: F2: CR after the option name is refused [R16]
ok 187 - F2: CR after the option name is refused [R16]
  ---
  duration_ms: 0.0474
  type: 'test'
  ...
# Subtest: F2: CR after the option name, with =value, is refused [R16]
ok 188 - F2: CR after the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0408
  type: 'test'
  ...
# Subtest: F2: CRLF before the option name is refused [R16]
ok 189 - F2: CRLF before the option name is refused [R16]
  ---
  duration_ms: 0.0426
  type: 'test'
  ...
# Subtest: F2: CRLF before the option name, with =value, is refused [R16]
ok 190 - F2: CRLF before the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0471
  type: 'test'
  ...
# Subtest: F2: CRLF inside the option name is refused [R16]
ok 191 - F2: CRLF inside the option name is refused [R16]
  ---
  duration_ms: 0.0467
  type: 'test'
  ...
# Subtest: F2: CRLF inside the option name, with =value, is refused [R16]
ok 192 - F2: CRLF inside the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0444
  type: 'test'
  ...
# Subtest: F2: CRLF after the option name is refused [R16]
ok 193 - F2: CRLF after the option name is refused [R16]
  ---
  duration_ms: 0.0481
  type: 'test'
  ...
# Subtest: F2: CRLF after the option name, with =value, is refused [R16]
ok 194 - F2: CRLF after the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0504
  type: 'test'
  ...
# Subtest: F2: U+2028 before the option name is refused [R16]
ok 195 - F2: U+2028 before the option name is refused [R16]
  ---
  duration_ms: 0.0821
  type: 'test'
  ...
# Subtest: F2: U+2028 before the option name, with =value, is refused [R16]
ok 196 - F2: U+2028 before the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0643
  type: 'test'
  ...
# Subtest: F2: U+2028 inside the option name is refused [R16]
ok 197 - F2: U+2028 inside the option name is refused [R16]
  ---
  duration_ms: 0.0587
  type: 'test'
  ...
# Subtest: F2: U+2028 inside the option name, with =value, is refused [R16]
ok 198 - F2: U+2028 inside the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0527
  type: 'test'
  ...
# Subtest: F2: U+2028 after the option name is refused [R16]
ok 199 - F2: U+2028 after the option name is refused [R16]
  ---
  duration_ms: 0.0598
  type: 'test'
  ...
# Subtest: F2: U+2028 after the option name, with =value, is refused [R16]
ok 200 - F2: U+2028 after the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0503
  type: 'test'
  ...
# Subtest: F2: U+2029 before the option name is refused [R16]
ok 201 - F2: U+2029 before the option name is refused [R16]
  ---
  duration_ms: 0.054
  type: 'test'
  ...
# Subtest: F2: U+2029 before the option name, with =value, is refused [R16]
ok 202 - F2: U+2029 before the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0566
  type: 'test'
  ...
# Subtest: F2: U+2029 inside the option name is refused [R16]
ok 203 - F2: U+2029 inside the option name is refused [R16]
  ---
  duration_ms: 0.0512
  type: 'test'
  ...
# Subtest: F2: U+2029 inside the option name, with =value, is refused [R16]
ok 204 - F2: U+2029 inside the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0606
  type: 'test'
  ...
# Subtest: F2: U+2029 after the option name is refused [R16]
ok 205 - F2: U+2029 after the option name is refused [R16]
  ---
  duration_ms: 5.7487
  type: 'test'
  ...
# Subtest: F2: U+2029 after the option name, with =value, is refused [R16]
ok 206 - F2: U+2029 after the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.3225
  type: 'test'
  ...
# Subtest: F2: a vertical tab before the option name is refused [R16]
ok 207 - F2: a vertical tab before the option name is refused [R16]
  ---
  duration_ms: 0.1289
  type: 'test'
  ...
# Subtest: F2: a vertical tab before the option name, with =value, is refused [R16]
ok 208 - F2: a vertical tab before the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0947
  type: 'test'
  ...
# Subtest: F2: a vertical tab inside the option name is refused [R16]
ok 209 - F2: a vertical tab inside the option name is refused [R16]
  ---
  duration_ms: 0.1078
  type: 'test'
  ...
# Subtest: F2: a vertical tab inside the option name, with =value, is refused [R16]
ok 210 - F2: a vertical tab inside the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0928
  type: 'test'
  ...
# Subtest: F2: a vertical tab after the option name is refused [R16]
ok 211 - F2: a vertical tab after the option name is refused [R16]
  ---
  duration_ms: 0.2191
  type: 'test'
  ...
# Subtest: F2: a vertical tab after the option name, with =value, is refused [R16]
ok 212 - F2: a vertical tab after the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0922
  type: 'test'
  ...
# Subtest: F2: a form feed before the option name is refused [R16]
ok 213 - F2: a form feed before the option name is refused [R16]
  ---
  duration_ms: 0.0877
  type: 'test'
  ...
# Subtest: F2: a form feed before the option name, with =value, is refused [R16]
ok 214 - F2: a form feed before the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0851
  type: 'test'
  ...
# Subtest: F2: a form feed inside the option name is refused [R16]
ok 215 - F2: a form feed inside the option name is refused [R16]
  ---
  duration_ms: 0.0749
  type: 'test'
  ...
# Subtest: F2: a form feed inside the option name, with =value, is refused [R16]
ok 216 - F2: a form feed inside the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0846
  type: 'test'
  ...
# Subtest: F2: a form feed after the option name is refused [R16]
ok 217 - F2: a form feed after the option name is refused [R16]
  ---
  duration_ms: 0.0908
  type: 'test'
  ...
# Subtest: F2: a form feed after the option name, with =value, is refused [R16]
ok 218 - F2: a form feed after the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0897
  type: 'test'
  ...
# Subtest: F2: NUL before the option name is refused [R16]
ok 219 - F2: NUL before the option name is refused [R16]
  ---
  duration_ms: 0.08
  type: 'test'
  ...
# Subtest: F2: NUL before the option name, with =value, is refused [R16]
ok 220 - F2: NUL before the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0799
  type: 'test'
  ...
# Subtest: F2: NUL inside the option name is refused [R16]
ok 221 - F2: NUL inside the option name is refused [R16]
  ---
  duration_ms: 0.092
  type: 'test'
  ...
# Subtest: F2: NUL inside the option name, with =value, is refused [R16]
ok 222 - F2: NUL inside the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.083
  type: 'test'
  ...
# Subtest: F2: NUL after the option name is refused [R16]
ok 223 - F2: NUL after the option name is refused [R16]
  ---
  duration_ms: 0.0989
  type: 'test'
  ...
# Subtest: F2: NUL after the option name, with =value, is refused [R16]
ok 224 - F2: NUL after the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.1415
  type: 'test'
  ...
# Subtest: F2: a tab before the option name is refused [R16]
ok 225 - F2: a tab before the option name is refused [R16]
  ---
  duration_ms: 0.1014
  type: 'test'
  ...
# Subtest: F2: a tab before the option name, with =value, is refused [R16]
ok 226 - F2: a tab before the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.1051
  type: 'test'
  ...
# Subtest: F2: a tab inside the option name is refused [R16]
ok 227 - F2: a tab inside the option name is refused [R16]
  ---
  duration_ms: 0.1448
  type: 'test'
  ...
# Subtest: F2: a tab inside the option name, with =value, is refused [R16]
ok 228 - F2: a tab inside the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.1206
  type: 'test'
  ...
# Subtest: F2: a tab after the option name is refused [R16]
ok 229 - F2: a tab after the option name is refused [R16]
  ---
  duration_ms: 0.098
  type: 'test'
  ...
# Subtest: F2: a tab after the option name, with =value, is refused [R16]
ok 230 - F2: a tab after the option name, with =value, is refused [R16]
  ---
  duration_ms: 0.0855
  type: 'test'
  ...
# Subtest: the dash-led argument "--1a" is outside the accepted shapes and refused [R16]
ok 231 - the dash-led argument "--1a" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.7223
  type: 'test'
  ...
# Subtest: the dash-led argument "--a--b" is outside the accepted shapes and refused [R16]
ok 232 - the dash-led argument "--a--b" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.1214
  type: 'test'
  ...
# Subtest: the dash-led argument "--a-" is outside the accepted shapes and refused [R16]
ok 233 - the dash-led argument "--a-" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0844
  type: 'test'
  ...
# Subtest: the dash-led argument "--a_b" is outside the accepted shapes and refused [R16]
ok 234 - the dash-led argument "--a_b" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0683
  type: 'test'
  ...
# Subtest: the dash-led argument "--a.b" is outside the accepted shapes and refused [R16]
ok 235 - the dash-led argument "--a.b" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0671
  type: 'test'
  ...
# Subtest: the dash-led argument "--é" is outside the accepted shapes and refused [R16]
ok 236 - the dash-led argument "--é" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0806
  type: 'test'
  ...
# Subtest: the dash-led argument "--a b" is outside the accepted shapes and refused [R16]
ok 237 - the dash-led argument "--a b" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0668
  type: 'test'
  ...
# Subtest: the dash-led argument "--=x" is outside the accepted shapes and refused [R16]
ok 238 - the dash-led argument "--=x" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0666
  type: 'test'
  ...
# Subtest: the dash-led argument "---" is outside the accepted shapes and refused [R16]
ok 239 - the dash-led argument "---" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0767
  type: 'test'
  ...
# Subtest: the dash-led argument "---headless" is outside the accepted shapes and refused [R16]
ok 240 - the dash-led argument "---headless" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.1432
  type: 'test'
  ...
# Subtest: the dash-led argument "-a" is outside the accepted shapes and refused [R16]
ok 241 - the dash-led argument "-a" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.1126
  type: 'test'
  ...
# Subtest: the dash-led argument "-xy=1" is outside the accepted shapes and refused [R16]
ok 242 - the dash-led argument "-xy=1" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0688
  type: 'test'
  ...
# Subtest: the dash-led argument "-5." is outside the accepted shapes and refused [R16]
ok 243 - the dash-led argument "-5." is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0641
  type: 'test'
  ...
# Subtest: the dash-led argument "-1e5" is outside the accepted shapes and refused [R16]
ok 244 - the dash-led argument "-1e5" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0773
  type: 'test'
  ...
# Subtest: the dash-led argument "-5\\n" is outside the accepted shapes and refused [R16]
ok 245 - the dash-led argument "-5\\n" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0656
  type: 'test'
  ...
# Subtest: the dash-led argument "-0x10" is outside the accepted shapes and refused [R16]
ok 246 - the dash-led argument "-0x10" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0666
  type: 'test'
  ...
# Subtest: the dash-led argument "--5" is outside the accepted shapes and refused [R16]
ok 247 - the dash-led argument "--5" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0609
  type: 'test'
  ...
# Subtest: the dash-led argument "-\\n5" is outside the accepted shapes and refused [R16]
ok 248 - the dash-led argument "-\\n5" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0693
  type: 'test'
  ...
# Subtest: the dash-led argument "-u-5" is outside the accepted shapes and refused [R16]
ok 249 - the dash-led argument "-u-5" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.2954
  type: 'test'
  ...
# Subtest: the dash-led argument "-u--a" is outside the accepted shapes and refused [R16]
ok 250 - the dash-led argument "-u--a" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.1665
  type: 'test'
  ...
# Subtest: the dash-led argument "--a\\nx" is outside the accepted shapes and refused [R16]
ok 251 - the dash-led argument "--a\\nx" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0954
  type: 'test'
  ...
# Subtest: the dash-led argument "--a x" is outside the accepted shapes and refused [R16]
ok 252 - the dash-led argument "--a x" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.099
  type: 'test'
  ...
# Subtest: the dash-led argument "--a\\r\\nx=v" is outside the accepted shapes and refused [R16]
ok 253 - the dash-led argument "--a\\r\\nx=v" is outside the accepted shapes and refused [R16]
  ---
  duration_ms: 0.0946
  type: 'test'
  ...
# Subtest: the dash-led argument "--a" has the shape --<name>[=<value>] and passes [R16]
ok 254 - the dash-led argument "--a" has the shape --<name>[=<value>] and passes [R16]
  ---
  duration_ms: 0.2037
  type: 'test'
  ...
# Subtest: the dash-led argument "--a1-b2" has the shape --<name>[=<value>] and passes [R16]
ok 255 - the dash-led argument "--a1-b2" has the shape --<name>[=<value>] and passes [R16]
  ---
  duration_ms: 0.1073
  type: 'test'
  ...
# Subtest: the dash-led argument "--a=" has the shape --<name>[=<value>] and passes [R16]
ok 256 - the dash-led argument "--a=" has the shape --<name>[=<value>] and passes [R16]
  ---
  duration_ms: 0.099
  type: 'test'
  ...
# Subtest: the dash-led argument "--a=x\\ny" has the shape --<name>[=<value>] and passes [R16]
ok 257 - the dash-led argument "--a=x\\ny" has the shape --<name>[=<value>] and passes [R16]
  ---
  duration_ms: 0.0783
  type: 'test'
  ...
# Subtest: the dash-led argument "--a=--headless" has the shape --<name>[=<value>] and passes [R16]
ok 258 - the dash-led argument "--a=--headless" has the shape --<name>[=<value>] and passes [R16]
  ---
  duration_ms: 0.0728
  type: 'test'
  ...
# Subtest: the dash-led argument "--a==" has the shape --<name>[=<value>] and passes [R16]
ok 259 - the dash-led argument "--a==" has the shape --<name>[=<value>] and passes [R16]
  ---
  duration_ms: 0.071
  type: 'test'
  ...
# Subtest: the dash-led argument "--Z9= " has the shape --<name>[=<value>] and passes [R16]
ok 260 - the dash-led argument "--Z9= " has the shape --<name>[=<value>] and passes [R16]
  ---
  duration_ms: 0.0614
  type: 'test'
  ...
# Subtest: a value that does not start with a dash passes whatever it holds: a line break then --headless [R16]
ok 261 - a value that does not start with a dash passes whatever it holds: a line break then --headless [R16]
  ---
  duration_ms: 0.1918
  type: 'test'
  ...
# Subtest: a value that does not start with a dash passes whatever it holds: a unicode dash then headless [R16]
ok 262 - a value that does not start with a dash passes whatever it holds: a unicode dash then headless [R16]
  ---
  duration_ms: 0.0845
  type: 'test'
  ...
# Subtest: a value that does not start with a dash passes whatever it holds: a line break only [R16]
ok 263 - a value that does not start with a dash passes whatever it holds: a line break only [R16]
  ---
  duration_ms: 0.1326
  type: 'test'
  ...
# Subtest: a value that does not start with a dash passes whatever it holds: text then a space and --sessionId [R16]
ok 264 - a value that does not start with a dash passes whatever it holds: text then a space and --sessionId [R16]
  ---
  duration_ms: 0.4572
  type: 'test'
  ...
# Subtest: a value with leading white space before a dash is refused as before: a space then --headless [R16]
ok 265 - a value with leading white space before a dash is refused as before: a space then --headless [R16]
  ---
  duration_ms: 0.2363
  type: 'test'
  ...
# Subtest: a value with leading white space before a dash is refused as before: a line break then --headless [R16]
ok 266 - a value with leading white space before a dash is refused as before: a line break then --headless [R16]
  ---
  duration_ms: 0.1378
  type: 'test'
  ...
# Subtest: a value with leading white space before a dash is refused as before: U+2028 then -u [R16]
ok 267 - a value with leading white space before a dash is refused as before: U+2028 then -u [R16]
  ---
  duration_ms: 0.0961
  type: 'test'
  ...
# Subtest: a tool name with a line break after a lifecycle name is refused [R16]
ok 268 - a tool name with a line break after a lifecycle name is refused [R16]
  ---
  duration_ms: 0.1432
  type: 'test'
  ...
# Subtest: acceptance 5: the value "-5" passes [R16]
ok 269 - acceptance 5: the value "-5" passes [R16]
  ---
  duration_ms: 0.1238
  type: 'test'
  ...
# Subtest: acceptance 5: the value "-0.5" passes [R16]
ok 270 - acceptance 5: the value "-0.5" passes [R16]
  ---
  duration_ms: 0.0876
  type: 'test'
  ...
# Subtest: acceptance 5: the value "-" passes [R16]
ok 271 - acceptance 5: the value "-" passes [R16]
  ---
  duration_ms: 0.0879
  type: 'test'
  ...
# Subtest: acceptance 5: the value "" passes [R16]
ok 272 - acceptance 5: the value "" passes [R16]
  ---
  duration_ms: 0.0784
  type: 'test'
  ...
# Subtest: acceptance 6: select_page --pageId 1 passes [R16]
ok 273 - acceptance 6: select_page --pageId 1 passes [R16]
  ---
  duration_ms: 0.1388
  type: 'test'
  ...
# Subtest: acceptance 6: navigate_page --url http://localhost:3000/ passes [R16]
ok 274 - acceptance 6: navigate_page --url http://localhost:3000/ passes [R16]
  ---
  duration_ms: 0.0864
  type: 'test'
  ...
# Subtest: acceptance 6: take_screenshot --filePath shot.png passes [R16]
ok 275 - acceptance 6: take_screenshot --filePath shot.png passes [R16]
  ---
  duration_ms: 0.0557
  type: 'test'
  ...
# Subtest: acceptance 6: list_console_messages --types error passes [R16]
ok 276 - acceptance 6: list_console_messages --types error passes [R16]
  ---
  duration_ms: 0.0609
  type: 'test'
  ...
# Subtest: acceptance 6: emulate --viewport 390x844x3 passes [R16]
ok 277 - acceptance 6: emulate --viewport 390x844x3 passes [R16]
  ---
  duration_ms: 0.056
  type: 'test'
  ...
# Subtest: acceptance 6: navigate_page --url http://x/?headless=1 passes [R16]
ok 278 - acceptance 6: navigate_page --url http://x/?headless=1 passes [R16]
  ---
  duration_ms: 0.0583
  type: 'test'
  ...
# Subtest: acceptance 6: take_screenshot --filePath ./workspace/shot.png passes [R16]
ok 279 - acceptance 6: take_screenshot --filePath ./workspace/shot.png passes [R16]
  ---
  duration_ms: 0.0459
  type: 'test'
  ...
# Subtest: acceptance 6: take_screenshot --filePath=./config.png passes [R16]
ok 280 - acceptance 6: take_screenshot --filePath=./config.png passes [R16]
  ---
  duration_ms: 0.0553
  type: 'test'
  ...
# Subtest: acceptance 6: fill --value -5 passes [R16]
ok 281 - acceptance 6: fill --value -5 passes [R16]
  ---
  duration_ms: 0.2855
  type: 'test'
  ...
# Subtest: acceptance 6: fill --value headless passes [R16]
ok 282 - acceptance 6: fill --value headless passes [R16]
  ---
  duration_ms: 0.0615
  type: 'test'
  ...
# Subtest: acceptance 6: fill --value config passes [R16]
ok 283 - acceptance 6: fill --value config passes [R16]
  ---
  duration_ms: 0.0602
  type: 'test'
  ...
# Subtest: -- is refused: the tool would read what follows it as values the check cannot place [R16]
ok 284 - -- is refused: the tool would read what follows it as values the check cannot place [R16]
  ---
  duration_ms: 0.1534
  type: 'test'
  ...
# Subtest: an argument of 200000 characters is checked and ends
ok 285 - an argument of 200000 characters is checked and ends
  ---
  duration_ms: 5.2848
  type: 'test'
  ...
# Subtest: acceptance 7: parseStatus of the genuine 1.14.0 output gives its fields [R18]
ok 286 - acceptance 7: parseStatus of the genuine 1.14.0 output gives its fields [R18]
  ---
  duration_ms: 1.9921
  type: 'test'
  ...
# Subtest: acceptance 7: parseStatus of the not-running line gives a not-running result [R18]
ok 287 - acceptance 7: parseStatus of the not-running line gives a not-running result [R18]
  ---
  duration_ms: 0.3777
  type: 'test'
  ...
# Subtest: parseStatus reads the genuine output with CRLF line ends [R18]
ok 288 - parseStatus reads the genuine output with CRLF line ends [R18]
  ---
  duration_ms: 0.2827
  type: 'test'
  ...
# Subtest: parseStatus reads the genuine output with blank lines around it [R18]
ok 289 - parseStatus reads the genuine output with blank lines around it [R18]
  ---
  duration_ms: 0.1412
  type: 'test'
  ...
# Subtest: parseStatus reads the genuine output with a notice line before it [R18]
ok 290 - parseStatus reads the genuine output with a notice line before it [R18]
  ---
  duration_ms: 0.0897
  type: 'test'
  ...
# Subtest: parseStatus reads the genuine output with a warning line between the lines [R18]
ok 291 - parseStatus reads the genuine output with a warning line between the lines [R18]
  ---
  duration_ms: 0.0776
  type: 'test'
  ...
# Subtest: parseStatus reads the genuine output with no final line end [R18]
ok 292 - parseStatus reads the genuine output with no final line end [R18]
  ---
  duration_ms: 0.0906
  type: 'test'
  ...
# Subtest: parseStatus reads the genuine output with CR line ends [R18]
ok 293 - parseStatus reads the genuine output with CR line ends [R18]
  ---
  duration_ms: 0.0797
  type: 'test'
  ...
# Subtest: parseStatus reads the genuine output with spaces around each line [R18]
ok 294 - parseStatus reads the genuine output with spaces around each line [R18]
  ---
  duration_ms: 0.229
  type: 'test'
  ...
# Subtest: parseStatus keeps a socket path with spaces
ok 295 - parseStatus keeps a socket path with spaces
  ---
  duration_ms: 0.2043
  type: 'test'
  ...
# Subtest: parseStatus of output with an empty text is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 296 - parseStatus of output with an empty text is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.6135
  type: 'test'
  ...
# Subtest: parseStatus of output with only blank lines is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 297 - parseStatus of output with only blank lines is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.1432
  type: 'test'
  ...
# Subtest: parseStatus of output with no args= line is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 298 - parseStatus of output with no args= line is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.0616
  type: 'test'
  ...
# Subtest: parseStatus of output with an args= line that is not JSON is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 299 - parseStatus of output with an args= line that is not JSON is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.1293
  type: 'test'
  ...
# Subtest: parseStatus of output with JSON that is not an array is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 300 - parseStatus of output with JSON that is not an array is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.0796
  type: 'test'
  ...
# Subtest: parseStatus of output with an array with a number is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 301 - parseStatus of output with an array with a number is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.0632
  type: 'test'
  ...
# Subtest: parseStatus of output with a pid of zero is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 302 - parseStatus of output with a pid of zero is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.0551
  type: 'test'
  ...
# Subtest: parseStatus of output with a negative pid is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 303 - parseStatus of output with a negative pid is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.0473
  type: 'test'
  ...
# Subtest: parseStatus of output with a pid that is not a number is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 304 - parseStatus of output with a pid that is not a number is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.0485
  type: 'test'
  ...
# Subtest: parseStatus of output with a pid beyond a safe integer is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 305 - parseStatus of output with a pid beyond a safe integer is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.0649
  type: 'test'
  ...
# Subtest: parseStatus of output with no socket= is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 306 - parseStatus of output with no socket= is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.0461
  type: 'test'
  ...
# Subtest: parseStatus of output with no start-date= is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 307 - parseStatus of output with no start-date= is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.0438
  type: 'test'
  ...
# Subtest: parseStatus of output with no version= is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 308 - parseStatus of output with no version= is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.0463
  type: 'test'
  ...
# Subtest: parseStatus of output with no pid= line is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 309 - parseStatus of output with no pid= line is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.0412
  type: 'test'
  ...
# Subtest: parseStatus of output with two args= lines is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 310 - parseStatus of output with two args= lines is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.0435
  type: 'test'
  ...
# Subtest: parseStatus of output with both the running and the not-running line is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 311 - parseStatus of output with both the running and the not-running line is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.0359
  type: 'test'
  ...
# Subtest: parseStatus of output with an empty socket= is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 312 - parseStatus of output with an empty socket= is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.058
  type: 'test'
  ...
# Subtest: parseStatus of output with a start-date= with a space is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 313 - parseStatus of output with a start-date= with a space is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.0555
  type: 'test'
  ...
# Subtest: parseStatus of output with an empty version= is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 314 - parseStatus of output with an empty version= is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.06
  type: 'test'
  ...
# Subtest: parseStatus of output with neither line is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 315 - parseStatus of output with neither line is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.045
  type: 'test'
  ...
# Subtest: parseStatus of output with a pid line of 200000 characters is an unparsed result that verifyLaunch reports as a mismatch [R18]
ok 316 - parseStatus of output with a pid line of 200000 characters is an unparsed result that verifyLaunch reports as a mismatch [R18]
  ---
  duration_ms: 0.6847
  type: 'test'
  ...
# Subtest: acceptance 8: verifyLaunch accepts the genuine output for its session and settings [R18]
ok 317 - acceptance 8: verifyLaunch accepts the genuine output for its session and settings [R18]
  ---
  duration_ms: 0.3824
  type: 'test'
  ...
# Subtest: acceptance 8: verifyLaunch accepts the arguments in any order [R18]
ok 318 - acceptance 8: verifyLaunch accepts the arguments in any order [R18]
  ---
  duration_ms: 0.1911
  type: 'test'
  ...
# Subtest: verifyLaunch accepts the POSIX socket /run/user/1000/chrome-devtools-mcp-376b9e26-5724-4e1e-89c2-9b4a52b11e61/server.sock [R18]
ok 319 - verifyLaunch accepts the POSIX socket /run/user/1000/chrome-devtools-mcp-376b9e26-5724-4e1e-89c2-9b4a52b11e61/server.sock [R18]
  ---
  duration_ms: 0.1037
  type: 'test'
  ...
# Subtest: verifyLaunch accepts the POSIX socket /tmp/chrome-devtools-mcp-376b9e26-5724-4e1e-89c2-9b4a52b11e61-1000/server.sock [R18]
ok 320 - verifyLaunch accepts the POSIX socket /tmp/chrome-devtools-mcp-376b9e26-5724-4e1e-89c2-9b4a52b11e61-1000/server.sock [R18]
  ---
  duration_ms: 0.0729
  type: 'test'
  ...
# Subtest: acceptance 9: a socket= value without the session id is a mismatch that names it [R18]
ok 321 - acceptance 9: a socket= value without the session id is a mismatch that names it [R18]
  ---
  duration_ms: 0.0767
  type: 'test'
  ...
# Subtest: acceptance 9: the one-entry array --viaCli is a mismatch that names it [R18]
ok 322 - acceptance 9: the one-entry array --viaCli is a mismatch that names it [R18]
  ---
  duration_ms: 0.0587
  type: 'test'
  ...
# Subtest: acceptance 9: no --headless is a mismatch that names it [R18]
ok 323 - acceptance 9: no --headless is a mismatch that names it [R18]
  ---
  duration_ms: 0.0569
  type: 'test'
  ...
# Subtest: acceptance 9: no --isolated is a mismatch that names it [R18]
ok 324 - acceptance 9: no --isolated is a mismatch that names it [R18]
  ---
  duration_ms: 0.0554
  type: 'test'
  ...
# Subtest: acceptance 9: no --no-performance-crux is a mismatch that names it [R18]
ok 325 - acceptance 9: no --no-performance-crux is a mismatch that names it [R18]
  ---
  duration_ms: 0.0549
  type: 'test'
  ...
# Subtest: acceptance 9: no --no-usage-statistics is a mismatch that names it [R18]
ok 326 - acceptance 9: no --no-usage-statistics is a mismatch that names it [R18]
  ---
  duration_ms: 0.0508
  type: 'test'
  ...
# Subtest: acceptance 9: one --filesystem-root= entry missing is a mismatch that names it [R18]
ok 327 - acceptance 9: one --filesystem-root= entry missing is a mismatch that names it [R18]
  ---
  duration_ms: 0.054
  type: 'test'
  ...
# Subtest: acceptance 9: a third --filesystem-root= entry is a mismatch that names it [R18]
ok 328 - acceptance 9: a third --filesystem-root= entry is a mismatch that names it [R18]
  ---
  duration_ms: 0.056
  type: 'test'
  ...
# Subtest: acceptance 9: one --allowed-url-pattern= entry missing is a mismatch that names it [R18]
ok 329 - acceptance 9: one --allowed-url-pattern= entry missing is a mismatch that names it [R18]
  ---
  duration_ms: 0.0579
  type: 'test'
  ...
# Subtest: acceptance 9: an extra --allowed-url-pattern= entry is a mismatch that names it [R18]
ok 330 - acceptance 9: an extra --allowed-url-pattern= entry is a mismatch that names it [R18]
  ---
  duration_ms: 0.051
  type: 'test'
  ...
# Subtest: acceptance 9: an args= line that is not a JSON array of strings is a mismatch that names it [R18]
ok 331 - acceptance 9: an args= line that is not a JSON array of strings is a mismatch that names it [R18]
  ---
  duration_ms: 0.046
  type: 'test'
  ...
# Subtest: acceptance 9: a not-running result is a mismatch that names it [R18]
ok 332 - acceptance 9: a not-running result is a mismatch that names it [R18]
  ---
  duration_ms: 0.0447
  type: 'test'
  ...
# Subtest: verifyLaunch reports no --viaCli as a mismatch [R18]
ok 333 - verifyLaunch reports no --viaCli as a mismatch [R18]
  ---
  duration_ms: 0.0667
  type: 'test'
  ...
# Subtest: verifyLaunch reports a duplicate --headless as a mismatch [R18]
ok 334 - verifyLaunch reports a duplicate --headless as a mismatch [R18]
  ---
  duration_ms: 0.0526
  type: 'test'
  ...
# Subtest: verifyLaunch reports --headless=true as a mismatch [R18]
ok 335 - verifyLaunch reports --headless=true as a mismatch [R18]
  ---
  duration_ms: 0.0628
  type: 'test'
  ...
# Subtest: verifyLaunch reports --headless=false as a mismatch [R18]
ok 336 - verifyLaunch reports --headless=false as a mismatch [R18]
  ---
  duration_ms: 0.0708
  type: 'test'
  ...
# Subtest: verifyLaunch reports --no-headless beside --headless as a mismatch [R18]
ok 337 - verifyLaunch reports --no-headless beside --headless as a mismatch [R18]
  ---
  duration_ms: 0.1047
  type: 'test'
  ...
# Subtest: verifyLaunch reports --no-isolated beside --isolated as a mismatch [R18]
ok 338 - verifyLaunch reports --no-isolated beside --isolated as a mismatch [R18]
  ---
  duration_ms: 0.0728
  type: 'test'
  ...
# Subtest: verifyLaunch reports --performance-crux beside --no-performance-crux as a mismatch [R18]
ok 339 - verifyLaunch reports --performance-crux beside --no-performance-crux as a mismatch [R18]
  ---
  duration_ms: 0.0694
  type: 'test'
  ...
# Subtest: verifyLaunch reports --usage-statistics beside --no-usage-statistics as a mismatch [R18]
ok 340 - verifyLaunch reports --usage-statistics beside --no-usage-statistics as a mismatch [R18]
  ---
  duration_ms: 0.0626
  type: 'test'
  ...
# Subtest: verifyLaunch reports an entry that names no launch option as a mismatch [R18]
ok 341 - verifyLaunch reports an entry that names no launch option as a mismatch [R18]
  ---
  duration_ms: 0.0578
  type: 'test'
  ...
# Subtest: verifyLaunch reports a workspace that differs only in letter case as a mismatch [R18]
ok 342 - verifyLaunch reports a workspace that differs only in letter case as a mismatch [R18]
  ---
  duration_ms: 0.1193
  type: 'test'
  ...
# Subtest: verifyLaunch reports a workspace that differs only in slash direction as a mismatch [R18]
ok 343 - verifyLaunch reports a workspace that differs only in slash direction as a mismatch [R18]
  ---
  duration_ms: 0.0516
  type: 'test'
  ...
# Subtest: verifyLaunch reports a socket that holds a longer id starting with the session id as a mismatch [R18]
ok 344 - verifyLaunch reports a socket that holds a longer id starting with the session id as a mismatch [R18]
  ---
  duration_ms: 0.0537
  type: 'test'
  ...
# Subtest: verifyLaunch reports a socket that holds a dash-continued id starting with the session id as a mismatch [R18]
ok 345 - verifyLaunch reports a socket that holds a dash-continued id starting with the session id as a mismatch [R18]
  ---
  duration_ms: 0.0523
  type: 'test'
  ...
# Subtest: verifyLaunch reports a socket that holds the id only in a parent directory as a mismatch [R18]
ok 346 - verifyLaunch reports a socket that holds the id only in a parent directory as a mismatch [R18]
  ---
  duration_ms: 0.0486
  type: 'test'
  ...
# Subtest: verifyLaunch reports a socket whose file is not server.sock as a mismatch [R18]
ok 347 - verifyLaunch reports a socket whose file is not server.sock as a mismatch [R18]
  ---
  duration_ms: 0.0458
  type: 'test'
  ...
# Subtest: a mismatch reason quotes no text of the status output
ok 348 - a mismatch reason quotes no text of the status output
  ---
  duration_ms: 0.1754
  type: 'test'
  ...
# Subtest: verifyLaunch refuses an empty session id in the expected settings, never a match [R18]
ok 349 - verifyLaunch refuses an empty session id in the expected settings, never a match [R18]
  ---
  duration_ms: 0.1871
  type: 'test'
  ...
# Subtest: verifyLaunch refuses an empty workspace list in the expected settings, never a match [R18]
ok 350 - verifyLaunch refuses an empty workspace list in the expected settings, never a match [R18]
  ---
  duration_ms: 0.0825
  type: 'test'
  ...
# Subtest: verifyLaunch refuses an empty pattern list in the expected settings, never a match [R18]
ok 351 - verifyLaunch refuses an empty pattern list in the expected settings, never a match [R18]
  ---
  duration_ms: 0.0637
  type: 'test'
  ...
# Subtest: verifyLaunch refuses an empty workspace in the expected settings, never a match [R18]
ok 352 - verifyLaunch refuses an empty workspace in the expected settings, never a match [R18]
  ---
  duration_ms: 0.0557
  type: 'test'
  ...
# Subtest: verifyLaunch refuses an empty pattern in the expected settings, never a match [R18]
ok 353 - verifyLaunch refuses an empty pattern in the expected settings, never a match [R18]
  ---
  duration_ms: 0.0645
  type: 'test'
  ...
# Subtest: verifyLaunch refuses a session id that is a prefix of the reported one in the expected settings, never a match [R18]
ok 354 - verifyLaunch refuses a session id that is a prefix of the reported one in the expected settings, never a match [R18]
  ---
  duration_ms: 0.0677
  type: 'test'
  ...
# Subtest: verifyLaunch refuses a session id one dash group short of the reported one in the expected settings, never a match [R18]
ok 355 - verifyLaunch refuses a session id one dash group short of the reported one in the expected settings, never a match [R18]
  ---
  duration_ms: 0.0591
  type: 'test'
  ...
# Subtest: verifyLaunch refuses a session id with a suffix after the UUID in the expected settings, never a match [R18]
ok 356 - verifyLaunch refuses a session id with a suffix after the UUID in the expected settings, never a match [R18]
  ---
  duration_ms: 0.0727
  type: 'test'
  ...
# Subtest: verifyLaunch refuses a session id in upper case in the expected settings, never a match [R18]
ok 357 - verifyLaunch refuses a session id in upper case in the expected settings, never a match [R18]
  ---
  duration_ms: 0.0718
  type: 'test'
  ...
# Subtest: verifyLaunch refuses a session id with a non-hex letter in the expected settings, never a match [R18]
ok 358 - verifyLaunch refuses a session id with a non-hex letter in the expected settings, never a match [R18]
  ---
  duration_ms: 0.0833
  type: 'test'
  ...
# Subtest: verifyLaunch refuses a session id with a leading space in the expected settings, never a match [R18]
ok 359 - verifyLaunch refuses a session id with a leading space in the expected settings, never a match [R18]
  ---
  duration_ms: 0.2
  type: 'test'
  ...
# Subtest: verifyLaunch refuses a session id with a prefix before the UUID in the expected settings, never a match [R18]
ok 360 - verifyLaunch refuses a session id with a prefix before the UUID in the expected settings, never a match [R18]
  ---
  duration_ms: 0.1122
  type: 'test'
  ...
# Subtest: verifyLaunch refuses an empty user name in the expected settings, never a match [R18]
ok 361 - verifyLaunch refuses an empty user name in the expected settings, never a match [R18]
  ---
  duration_ms: 0.0901
  type: 'test'
  ...
# Subtest: verifyLaunch refuses a user name with a slash in the expected settings, never a match [R18]
ok 362 - verifyLaunch refuses a user name with a slash in the expected settings, never a match [R18]
  ---
  duration_ms: 0.0897
  type: 'test'
  ...
# Subtest: verifyLaunch refuses a user name with a backslash in the expected settings, never a match [R18]
ok 363 - verifyLaunch refuses a user name with a backslash in the expected settings, never a match [R18]
  ---
  duration_ms: 0.0597
  type: 'test'
  ...
# Subtest: verifyLaunch refuses a uid that is not an integer in the expected settings, never a match [R18]
ok 364 - verifyLaunch refuses a uid that is not an integer in the expected settings, never a match [R18]
  ---
  duration_ms: 0.0589
  type: 'test'
  ...
# Subtest: verifyLaunch refuses a uid below -1 in the expected settings, never a match [R18]
ok 365 - verifyLaunch refuses a uid below -1 in the expected settings, never a match [R18]
  ---
  duration_ms: 0.0536
  type: 'test'
  ...
# Subtest: verifyLaunch reports an unparsed status as a mismatch
ok 366 - verifyLaunch reports an unparsed status as a mismatch
  ---
  duration_ms: 0.1155
  type: 'test'
  ...
# Subtest: verifyLaunch matches the socket of a user name with one dash, mary-ann [R18]
ok 367 - verifyLaunch matches the socket of a user name with one dash, mary-ann [R18]
  ---
  duration_ms: 0.1332
  type: 'test'
  ...
# Subtest: verifyLaunch matches the socket of a user name with several dashes, a-b-c [R18]
ok 368 - verifyLaunch matches the socket of a user name with several dashes, a-b-c [R18]
  ---
  duration_ms: 0.2401
  type: 'test'
  ...
# Subtest: verifyLaunch matches the socket of a user name that looks like an id suffix, 7 [R18]
ok 369 - verifyLaunch matches the socket of a user name that looks like an id suffix, 7 [R18]
  ---
  duration_ms: 0.1054
  type: 'test'
  ...
# Subtest: verifyLaunch matches the socket of a user name that looks like an id suffix, abc-def [R18]
ok 370 - verifyLaunch matches the socket of a user name that looks like an id suffix, abc-def [R18]
  ---
  duration_ms: 0.1073
  type: 'test'
  ...
# Subtest: verifyLaunch matches the socket of the genuine Windows socket for user Admin with no uid (-1) [R18]
ok 371 - verifyLaunch matches the socket of the genuine Windows socket for user Admin with no uid (-1) [R18]
  ---
  duration_ms: 0.0856
  type: 'test'
  ...
# Subtest: verifyLaunch matches the socket of the POSIX runtime-directory form [R18]
ok 372 - verifyLaunch matches the socket of the POSIX runtime-directory form [R18]
  ---
  duration_ms: 0.0871
  type: 'test'
  ...
# Subtest: verifyLaunch matches the socket of the POSIX /tmp form with the uid [R18]
ok 373 - verifyLaunch matches the socket of the POSIX /tmp form with the uid [R18]
  ---
  duration_ms: 0.0761
  type: 'test'
  ...
# Subtest: verifyLaunch matches the socket of the POSIX os tmpdir form [R18]
ok 374 - verifyLaunch matches the socket of the POSIX os tmpdir form [R18]
  ---
  duration_ms: 0.0797
  type: 'test'
  ...
# Subtest: verifyLaunch reports the socket of user 7 checked as user alice as a mismatch [R18]
ok 375 - verifyLaunch reports the socket of user 7 checked as user alice as a mismatch [R18]
  ---
  duration_ms: 0.1092
  type: 'test'
  ...
# Subtest: verifyLaunch reports the socket of user abc-def checked as user abc as a mismatch [R18]
ok 376 - verifyLaunch reports the socket of user abc-def checked as user abc as a mismatch [R18]
  ---
  duration_ms: 0.0597
  type: 'test'
  ...
# Subtest: verifyLaunch reports the socket of user abc-def checked as user def as a mismatch [R18]
ok 377 - verifyLaunch reports the socket of user abc-def checked as user def as a mismatch [R18]
  ---
  duration_ms: 0.0895
  type: 'test'
  ...
# Subtest: verifyLaunch reports the socket of another user, bob, checked as alice as a mismatch [R18]
ok 378 - verifyLaunch reports the socket of another user, bob, checked as alice as a mismatch [R18]
  ---
  duration_ms: 0.05
  type: 'test'
  ...
# Subtest: verifyLaunch reports the socket of session <id>-7 of user alice checked as session <id> of user alice as a mismatch [R18]
ok 379 - verifyLaunch reports the socket of session <id>-7 of user alice checked as session <id> of user alice as a mismatch [R18]
  ---
  duration_ms: 0.0558
  type: 'test'
  ...
# Subtest: verifyLaunch reports the socket of user Admin checked as admin (letter case is compared as given) as a mismatch [R18]
ok 380 - verifyLaunch reports the socket of user Admin checked as admin (letter case is compared as given) as a mismatch [R18]
  ---
  duration_ms: 0.0535
  type: 'test'
  ...
# Subtest: verifyLaunch reports the socket of the /tmp uid form with no uid (-1) as a mismatch [R18]
ok 381 - verifyLaunch reports the socket of the /tmp uid form with no uid (-1) as a mismatch [R18]
  ---
  duration_ms: 0.0577
  type: 'test'
  ...
# Subtest: verifyLaunch reports the socket of the /tmp uid form with no uid given as a mismatch [R18]
ok 382 - verifyLaunch reports the socket of the /tmp uid form with no uid given as a mismatch [R18]
  ---
  duration_ms: 0.0471
  type: 'test'
  ...
# Subtest: verifyLaunch reports the socket of the /tmp form with another uid as a mismatch [R18]
ok 383 - verifyLaunch reports the socket of the /tmp form with another uid as a mismatch [R18]
  ---
  duration_ms: 0.0495
  type: 'test'
  ...
# Subtest: verifyLaunch reports the socket of a uid of -1 written into the name as a mismatch [R18]
ok 384 - verifyLaunch reports the socket of a uid of -1 written into the name as a mismatch [R18]
  ---
  duration_ms: 0.0522
  type: 'test'
  ...
# Subtest: verifyLaunch reports the socket of the POSIX runtime-directory form with a wrong id as a mismatch [R18]
ok 385 - verifyLaunch reports the socket of the POSIX runtime-directory form with a wrong id as a mismatch [R18]
  ---
  duration_ms: 0.0475
  type: 'test'
  ...
# Subtest: verifyLaunch reports the socket of the POSIX /tmp form with a wrong id as a mismatch [R18]
ok 386 - verifyLaunch reports the socket of the POSIX /tmp form with a wrong id as a mismatch [R18]
  ---
  duration_ms: 0.0457
  type: 'test'
  ...
# Subtest: verifyLaunch reports the socket of the POSIX os tmpdir form with a wrong id as a mismatch [R18]
ok 387 - verifyLaunch reports the socket of the POSIX os tmpdir form with a wrong id as a mismatch [R18]
  ---
  duration_ms: 0.0568
  type: 'test'
  ...
# Subtest: an args= entry --headless with a line break is not --headless: a mismatch [R18]
ok 388 - an args= entry --headless with a line break is not --headless: a mismatch [R18]
  ---
  duration_ms: 0.1172
  type: 'test'
  ...
# Subtest: an args= entry --headless with a trailing space is not --headless: a mismatch [R18]
ok 389 - an args= entry --headless with a trailing space is not --headless: a mismatch [R18]
  ---
  duration_ms: 0.0548
  type: 'test'
  ...
# Subtest: an args= entry --headless with another letter case is not --headless: a mismatch [R18]
ok 390 - an args= entry --headless with another letter case is not --headless: a mismatch [R18]
  ---
  duration_ms: 0.0736
  type: 'test'
  ...
# Subtest: an args= entry --headless with U+2028 is not --headless: a mismatch [R18]
ok 391 - an args= entry --headless with U+2028 is not --headless: a mismatch [R18]
  ---
  duration_ms: 0.23
  type: 'test'
  ...
# Subtest: a --filesystem-root= entry with a line break after the workspace is a mismatch [R18]
ok 392 - a --filesystem-root= entry with a line break after the workspace is a mismatch [R18]
  ---
  duration_ms: 0.129
  type: 'test'
  ...
# Subtest: a socket= value with U+2028 inside the session directory is a mismatch [R18]
ok 393 - a socket= value with U+2028 inside the session directory is a mismatch [R18]
  ---
  duration_ms: 0.0964
  type: 'test'
  ...
# Subtest: a socket= value broken by a line feed leaves the pid= line without its fields: unparsed [R18]
ok 394 - a socket= value broken by a line feed leaves the pid= line without its fields: unparsed [R18]
  ---
  duration_ms: 0.1193
  type: 'test'
  ...
# Subtest: a notice line that holds pid= after other text is not a pid= line [R18]
ok 395 - a notice line that holds pid= after other text is not a pid= line [R18]
  ---
  duration_ms: 0.249
  type: 'test'
  ...
# Subtest: a second pid= line makes the output unparsed [R18]
ok 396 - a second pid= line makes the output unparsed [R18]
  ---
  duration_ms: 0.148
  type: 'test'
  ...
# Subtest: the running line joined to the pid= line by U+2028 is unparsed [R18]
ok 397 - the running line joined to the pid= line by U+2028 is unparsed [R18]
  ---
  duration_ms: 0.1219
  type: 'test'
  ...
1..397
# tests 397
# suites 0
# pass 390
# fail 7
# cancelled 0
# skipped 0
# todo 0
# duration_ms 559.4581
```
