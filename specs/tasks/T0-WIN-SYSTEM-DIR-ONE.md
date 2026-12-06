---
id: T0-WIN-SYSTEM-DIR-ONE
title: "`windowsSystemDirectory` in `src/probes/exec.ts` is the one Windows system directory rule; `killProcessTree` and `listProcesses` call it"
status: merged
branch: T0-WIN-SYSTEM-DIR-ONE
worktree: D:\wt\AIDLC\T0-WIN-SYSTEM-DIR-ONE
allow_paths:
  - src/probes/exec.ts
  - src/probes/processes.ts
  - tests/surface/windows-system-dir-once.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-WIN-SYSTEM-DIR-ONE.md
  - specs/tasks/T0-WIN-SYSTEM-DIR-ONE.md
dod_command: npm run typecheck && node --test tests/surface/windows-system-dir-once.test.ts tests/infra/env-name.test.ts tests/infra/exec.test.ts tests/infra/stray-processes.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/probes/exec.ts` shall export `windowsSystemDirectory(env, platform)`, which returns the first non-empty of `SystemRoot` and `windir`, each read through `envValue`, else `C:\Windows`, with trailing `\` and `/` removed, followed by `\System32`.
  - R2. Of the `.ts` files directly in `src/probes/`, only `src/probes/exec.ts` shall hold the text `System32`.
  - R3. For the same environment and platform, `killProcessTree` and `listProcesses` shall start the executable path that they start on the base.
  - R4. The library shall export `windowsSystemDirectory`.
  - R5. `changelog.d/T0-WIN-SYSTEM-DIR-ONE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/windows-system-dir-once.test.ts`, new, test `acceptance 1`, through `import * as exec`, on `win32`. `SystemRoot` `D:\Win\\` gives `D:\Win\System32`; `SYSTEMROOT` `D:\Windows/` gives `D:\Windows\System32`; `windir` `E:\W` alone gives `E:\W\System32`; `SystemRoot` `D:\A` beside `windir` `E:\B` gives `D:\A\System32`. Both empty, and neither set, give `C:\Windows\System32`. [R1] [dod arm 2]
  - 2. Same file, test `acceptance 2`. The `.ts` files directly in `src/probes/` whose text holds `System32` are `['src/probes/exec.ts']`. [R2] [dod arm 2]
  - 3. `tests/infra/env-name.test.ts`, `tests/infra/exec.test.ts` and `tests/infra/stray-processes.test.ts` pass with no line changed. [R3] [dod arm 2]
  - 4. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains `windowsSystemDirectory`) and `tests/surface/layers.test.ts`. [R4] [dod arm 1]
  - 5. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R5] [dod arm 2]
  - 6. RED receipt: the complete raw TAP of the new file on the base. Items 1 and 2 fail. [R1] [R2]
  - 7. Reviewer-verified against the diff. Both copies of the expression and the comment naming the copy leave; both functions call `windowsSystemDirectory`. `src/loop/context-pack.ts` does not change. [R3]
budget: 70
tdd: true
sweep: "Main ebb3326c. The expression is at `src/probes/exec.ts:254-255` and `src/probes/processes.ts:134-135`; a third rule is at `src/loop/context-pack.ts:50`. No other file in `src/probes/` holds `System32`, and `src/probes/` has no subdirectory. Path pins: `tests/infra/env-name.test.ts:56-79`, `tests/infra/exec.test.ts:101-105`, `tests/infra/stray-processes.test.ts:127-135`, `:521-558`. `src/index.ts:33` re-exports `exec.ts`. `processes.ts` imports only types from `exec.ts` on main and will import `windowsSystemDirectory`; its run-time importers (`src/cli/main.ts:21`, `src/delivery/web.ts:15`, `src/delivery/web-devtools.ts:16`, loaded with `web.ts` at `main.ts:2058`) already load `exec.ts`, and no hook loads it."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 557: whether `src/loop/context-pack.ts:50` uses `windowsSystemDirectory`. That changes the PowerShell path when `SystemRoot` is empty, or absent while `windir` is set"
  - "a change to the fallback, the variable order or the letter-case rule of `envValue`"
  - "a doc change: `docs/ARCHITECTURE.md:38` stays true"
hygiene: "Checked on 2026-12-07 against the ten newest lessons of docs/LESSONS.md, to T0-SHIP-CI-MERGE-BY. Windows paths in tests use String.raw, with asserted values (T1-OUTCOME-HISTORY). Namespace import. Complete RED TAP, TEMP and TMP in a lane directory outside the user profile (T0-SWEEP3-METHODS, T0-SHIP-SKIPRED-DECLARED, T0-BUDGET-COUNT-RULE). Generated regexes read back (T0-REVIEW-EVIDENCE-IDS). No verify-card-run-writes file changes. No live open card lists either source file; T0-ENV-CASE, T0-EXEC-SYNC-TREE-KILL and T0-DOCTOR-STRAY-PROCESSES read `todo` but were replaced. Issue 557, audit index 532."
---

# T0-WIN-SYSTEM-DIR-ONE

From issue 557 (audit index 532).

## Deliverable
`killProcessTree` and `listProcesses` take the Windows system directory from one exported function, and each starts the same executable as before.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/windows-system-dir-once.test.ts tests/infra/env-name.test.ts tests/infra/exec.test.ts tests/infra/stray-processes.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on the base and pass after; every base test passes with no line changed.

## Budget
| Part | Lines |
|---|---|
| `src/probes/exec.ts` | 10 |
| `src/probes/processes.ts` | 5 |
| `tests/surface/windows-system-dir-once.test.ts` | 35 |
| `tests/surface/public-surface.txt` | 1 |
| Changelog fragment | 1 |
| Margin | 18 |

## Attempt evidence

Attempt 1, 2026-12-06 UTC, Windows 11, Node 22.23.1, base origin/main 313d3f32. Effort: medium, as the directive gave. TEMP and TMP point to a lane scratch directory outside the user profile.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/windows-system-dir-once.test.ts`, test `acceptance 1`, through `import * as exec`, platform `win32`: six rows compared as one array; `SystemRoot` `D:\Win\\` (its run-time value is asserted first), `SYSTEMROOT` `D:\Windows/`, `windir` `E:\W` alone, `SystemRoot` `D:\A` beside `windir` `E:\B`, both empty, neither set. RED on the base (`exec.windowsSystemDirectory is not a function`) | pass |
| 2 | Same file, test `acceptance 2`: the `.ts` files directly in `src/probes/` whose text holds `System32` equal `['src/probes/exec.ts']`. RED on the base (`src/probes/processes.ts` listed as well) | pass |
| 3 | `tests/infra/env-name.test.ts`, `tests/infra/exec.test.ts` and `tests/infra/stray-processes.test.ts` pass in the DoD run; `git diff 313d3f32 -- tests/infra` is empty | pass |
| 4 | `npm run typecheck` exits 0 in the DoD run. `node --test tests/surface/public-surface.test.ts tests/surface/layers.test.ts tests/surface/windows-system-dir-once.test.ts`: `# tests 22`, `# pass 22`, `# fail 0`. The list gains `windowsSystemDirectory` after `windowElapsed` | pass |
| 5 | `changelog.d/T0-WIN-SYSTEM-DIR-ONE.md`, one line; `tests/surface/changelog-fragments.test.ts` passes in the DoD run | reviewer, pass |
| 6 | RED receipt below: the complete TAP of the new file on the base; tests `acceptance 1` and `acceptance 2` fail | pass |
| 7 | Diff: `killProcessTree` and `listProcesses` call `windowsSystemDirectory`; both copies of the expression and the comment "The SystemRoot expression of killProcessTree" leave; `processes.ts` drops its now unused `envValue` import; `src/loop/context-pack.ts` does not change | reviewer, pass |

Budget (added plus deleted outside the card file, `git diff --numstat 313d3f32`): `exec.ts` 11, `processes.ts` 6, test 29, `public-surface.txt` 1, changelog 1: 48 of 70.

### Guard sweep

The change adds no new guard: `windowsSystemDirectory` holds the expression both functions held on the base. Each part of that expression was still loosened in turn. Each mutant was a pattern edit inside the function body whose anchor occurs exactly once there; `node --test --test-name-pattern "acceptance 1" tests/surface/windows-system-dir-once.test.ts` ran, and the file was restored. Script: a scratch file outside the worktree.

| Part | Loosened form | Result |
|---|---|---|
| trailing strip | `.replace(...)` removed | exit 1, acceptance 1 fails |
| strip quantifier | `[\\/]$` (one character) | exit 1, acceptance 1 fails |
| strip class | `\\+$` (backslash only) | exit 1, acceptance 1 fails |
| strip class | `\/+$` (slash only) | exit 1, acceptance 1 fails |
| strip anchor | `[\\/]+` (no `$`) | exit 1, acceptance 1 fails |
| variable order | `windir` before `SystemRoot` | exit 1, acceptance 1 fails |
| `windir` fallback | `windir` read removed | exit 1, acceptance 1 fails |
| empty means unset | `??` in place of the first `\|\|` | exit 1, acceptance 1 fails |
| letter case | `env.SystemRoot` in place of `envValue` | exit 1, acceptance 1 fails |
| default | `C:\WINDOWS` | exit 1, acceptance 1 fails |
| suffix | `\System32` removed | exit 1, acceptance 1 fails |

DoD (the card's `dod_command`), attempt 1: exit 0 in 118 s. `npm run typecheck`: tsc printed no diagnostic, and `check:tree` gave `# tests 209`, `# pass 209`, `# fail 0`. The DoD test files gave `# tests 122`, `# pass 121`, `# fail 0`, `# cancelled 0`, `# skipped 1`. The skipped row is `tests/infra/stray-processes.test.ts` "elsewhere: ps and the root resolved against the process directory", `# SKIP POSIX only`, as on the base.

### RED receipt

RED commit d1efbfb5 (the new test file only, `src/` as on 313d3f32). Command: `node --test tests/surface/windows-system-dir-once.test.ts`. Exit 1: both tests fail, each on its own cause. Complete output:

```text
TAP version 13
# Subtest: acceptance 1
not ok 1 - acceptance 1
  ---
  duration_ms: 0.8645
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-WIN-SYSTEM-DIR-ONE\\tests\\surface\\windows-system-dir-once.test.ts:10:1'
  failureType: 'testCodeFailure'
  error: 'exec.windowsSystemDirectory is not a function'
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    file:///D:/wt/AIDLC/T0-WIN-SYSTEM-DIR-ONE/tests/surface/windows-system-dir-once.test.ts:20:45
    Array.map (<anonymous>)
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-WIN-SYSTEM-DIR-ONE/tests/surface/windows-system-dir-once.test.ts:20:25)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
# Subtest: acceptance 2
not ok 2 - acceptance 2
  ---
  duration_ms: 4.932
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-WIN-SYSTEM-DIR-ONE\\tests\\surface\\windows-system-dir-once.test.ts:23:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      [
        'src/probes/exec.ts',
    +   'src/probes/processes.ts'
      ]
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    0: 'src/probes/exec.ts'
  actual:
    0: 'src/probes/exec.ts'
    1: 'src/probes/processes.ts'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-WIN-SYSTEM-DIR-ONE/tests/surface/windows-system-dir-once.test.ts:28:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.processPendingSubtests (node:internal/test_runner/test:744:18)
    Test.postRun (node:internal/test_runner/test:1173:19)
    Test.run (node:internal/test_runner/test:1101:12)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
1..2
# tests 2
# suites 0
# pass 0
# fail 2
# cancelled 0
# skipped 0
# todo 0
# duration_ms 122.6291
```

## PR summary

### What
A new exported function, `windowsSystemDirectory`, returns the Windows system directory. `killProcessTree` and `listProcesses` now call it and start the same executables as before.

### Why / Intent
Issue 557: two copies of the same expression lived in `src/probes/exec.ts` and `src/probes/processes.ts`. A change to one copy could miss the other. The third rule in `src/loop/context-pack.ts` stays as it is, because changing it is an owner decision.

### How / Behaviour
`windowsSystemDirectory(env, platform)` reads `SystemRoot`, then `windir`, each through `envValue`, else `C:\Windows`. It removes trailing slashes and backslashes and adds `\System32`. `killProcessTree` appends `\taskkill.exe`, and `listProcesses` appends the PowerShell path.

### System impact
Callers see one new library export. The executable paths do not change.
CLI/API/state compatibility: The library export list gains `windowsSystemDirectory`. No command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: Not applicable: the same processes start with the same arguments.
Concurrency and locking: Not applicable: the function is pure and takes no lock.

### Security
Permissions and trust boundaries: Not applicable: the same executables start, without a shell.
Untrusted input: `SystemRoot` and `windir` come from the environment, as before. The rule that reads them does not change.
Secrets and personal data: Not applicable: the function writes nothing.
Dependency changes: Not applicable: no package changes.

### Tests and review
The new file `tests/surface/windows-system-dir-once.test.ts` checks six environment rows and that only `exec.ts` in `src/probes/` holds `System32`.
Failure cases: Trailing separators, upper-case names, `windir` alone, both variables set, both empty and neither set have rows. Eleven loosened forms of the expression each fail the test.
Evidence and verification limits: The card DoD passed on Windows 11 with Node 22. The existing path tests of `env-name`, `exec` and `stray-processes` pass unchanged. CI runs the full suite and the build; they were not run locally.

### Risk
Low. The change moves one expression into a function, and the existing path tests pin both callers.
Failure and detection: A wrong path makes taskkill or the process listing fail to start. `listProcesses` then returns an `unknown:` reason, and `killProcessTree` sends SIGKILL to the root alone.
Rollback and state recovery: Revert the commit. The change leaves no stored state.

### Ownership
Card T0-WIN-SYSTEM-DIR-ONE, goal g-20261206122330-3f2607, issue 557.

### Docs
Not applicable: `docs/ARCHITECTURE.md` stays true. `changelog.d/T0-WIN-SYSTEM-DIR-ONE.md` holds the changelog line.
