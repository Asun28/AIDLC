---
id: T0-HOOK-CWD-NODE24-WORDING
title: "T0-HOOK-CWD-NODE24-WORDING: the removed-directory hook tests compare stderr with the running Node's uv_cwd message"
status: merged
branch: T0-HOOK-CWD-NODE24-WORDING
allow_paths:
  - tests/surface/hook-cwd-fail-closed.test.ts
  - changelog.d/T0-HOOK-CWD-NODE24-WORDING.md
  - specs/tasks/T0-HOOK-CWD-NODE24-WORDING.md
dod_command: npm run typecheck && node --test tests/surface/hook-cwd-fail-closed.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. On POSIX, the test file shall read the message that `process.cwd()` throws in a new temporary directory the test process has entered and removed.
  - R2. The read of R1 shall run synchronously, at most once per process, with no other `process.cwd()` call between the change of directory and the read.
  - R3. After the read of R1, the test process shall return to the directory it started in, in a `finally`.
  - R4. The test file shall assert that the message of R1 starts with `ENOENT: ` and ends with `, uv_cwd`.
  - R5. The four tests in item 1 shall compare the whole `{ status, stdout, stderr }` with the object of main, with R1's message in place of `GONE`.
  - R6. Every other test of the file shall stay unchanged, including the in-process tests that inject `GONE`.
  - R7. The delivered diff shall change no file under `src/` or `bin/`.
  - R8. `changelog.d/T0-HOOK-CWD-NODE24-WORDING.md` shall hold one line that states the deliverable.
acceptance:
  - 1. Linux, Node 24.22.3, the version of CI run 48041203908. The four tests are acceptance 3 `auto`, acceptance 3 `production-gate`, acceptance 5 `aidlc-hook.js` and acceptance 5 `verify-before-done`. They fail on main with the stderr of issue 919. After the change they pass. Every other runnable test passes on both. The two Windows-only tests stay skipped on both. Expected totals: main 21 pass, 4 fail, 2 skipped; after 25 pass, 2 skipped. The attempt evidence holds the host, the Node version, the command and the raw TAP of both runs. [R1] [R2] [R4] [R5]
  - 2. Linux, Node 22.23.5, the Node 22 of CI. After the change the file gives 25 pass and 2 skipped. The attempt evidence holds the host, the Node version, the command and the raw TAP. [R1] [R5] [R6]
  - 3. Windows, the DoD. The file passes, and the tests marked `posix` stay skipped as on main. [R6] [dod arm 2]
  - 4. Guard sweep on Linux Node 24.22.3, each edit alone in a disposable copy. M1: the block line of `src/hooks/entry.ts` writes `ENOENT: x, uv_cwd` in place of the message; acceptance 5 `aidlc-hook.js` fails. M2: the same in the block line of `src/cli/main.ts`; both acceptance 3 tests fail. M3: `bin/aidlc.js` writes `aidlc: ENOENT: x, uv_cwd` for every rejection; acceptance 5 `verify-before-done` fails. Each mutant keeps `ENOENT` and `uv_cwd`. The attempt evidence holds the host, the Node version, the command and the raw TAP per mutant. [R5]
  - 5. Reviewer-verified against the diff. Outside this card file, only the test file and the fragment change. The four tests compare the whole object, with no regular expression on stderr. The return of R3 is in a `finally`. [R2] [R3] [R6] [R7]
  - 6. `tests/surface/changelog-fragments.test.ts` passes. The reviewer verifies the line against the diff. [R8] [dod arm 2]
depends_on: []
budget: 45
tdd: true
sweep: "Reviewed at main 6661af15. The cited files are unchanged at aba5f175. tests/surface/hook-cwd-fail-closed.test.ts: `GONE` :14 is the Node 22 text. `inRemovedDirectory` :70-84 lets sh remove the directory, then exec node; `posix` :85. The four tests: :87-90, :92-95, :123-126, :128-131. The in-process tests inject `GONE` through a mock of `process.cwd` (:30-47, :151-177) and pass on Node 24. The hook passes Node's message through: src/cli/main.ts:2049-2050 and src/hooks/entry.ts:79-82 write the PreToolUse block line. bin/aidlc.js:30-33 writes `aidlc: <message>` for a Stop event. CI run 48041203908, job 147390679900, Node 24.22.3: `ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd`. The Node 22 job (22.23.5) and check-macos (22.23.5) of that run passed. Probe on 2026-12-09, WSL Ubuntu, official Linux builds checked against SHASUMS256.txt, plus nvm builds. The message read in process equals the message in the stderr of all four bin runs on Node 22.17.0, 22.23.5, 24.3.0 and 24.22.3. Node 24.3.0 still gives the Node 22 text. macOS was not probed. With the change the file gave 25 pass and 2 skipped on 24.22.3 and 22.23.5. On main, 24.22.3 failed exactly the four tests. M1, M2 and M3 of item 4 failed the named tests. Node caches the directory that `process.cwd()` returns until the next `process.chdir`, so a read between the change and the removal would hide the error (R2). The check (ubuntu-latest, 24) job runs on pushes only (.github/workflows/ci.yml:142-146), so a pull request runs the four tests on Node 22 only. Estimate (added plus deleted): test file 34, changelog 1; total 35."
forbid: [credentials, "network, except downloads of the official Node.js 24.22.3 and 22.23.5 Linux builds from nodejs.org and their SHASUMS256.txt files", a regular expression or substring match in place of the whole stderr]
non_goals:
  - "a fixed hook message that no Node version changes: the hook passes Node's message through by design (T0-HOOK-CWD-FAIL-CLOSED R1). The probe shows the test can read the same text in process."
  - "issue 920: the web-devtools allow-url row `xn--zz` on Node 24"
  - "running the Node 24 job on pull requests or making it required (issue 781)"
  - "the in-process tests that inject `GONE`: their text does not depend on the Node version"
hygiene: "From issue 919. Decision with evidence: a test-only change, and the four tests keep comparing the whole stderr. The lesson of T0-CI-NODE-24 (2026-12-08) proposes the exit status plus a stable part of the message. This card compares the whole message the running Node gives instead, and asserts its stable parts (R4). Item 4 shows why: each mutant keeps ENOENT and uv_cwd, so a check of the stable parts alone passes it. The posix tests skip on Windows, so items 1, 2 and 4 need a Linux host. For example, use WSL with the official builds in a scratch directory and TMPDIR on the Linux file system. Lessons: record the complete raw TAP of the RED items (T0-INTAKE-ROUTE-FACTS); every added and deleted line counts (T0-FOLLOWUP-SECRET-CHECK). No verify-card-run-writes file changes."
---

# T0-HOOK-CWD-NODE24-WORDING

## Deliverable
The four hook tests started in a removed directory pass on Node 22 and Node 24. They still compare the whole stderr, with the uv_cwd message that the running Node gives.

From issue 919.

## Context
Node 24.22.3 words the `process.cwd()` error of a removed directory differently from Node 22. The hook writes that message into its block line. The four tests compared it with the Node 22 text. The exit status was right on both versions. The test reads the message of the running Node in its own process. The Linux probes found the same message in both processes on the four Node versions of the sweep. macOS was not probed.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/hook-cwd-fail-closed.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the file passes on Windows with the posix tests skipped; items 1 and 2 give the Linux proof.

## Budget
| Part | Lines |
|---|---|
| `tests/surface/hook-cwd-fail-closed.test.ts` | 34 |
| Changelog fragment | 1 |
| Margin | 10 |

## Attempt evidence
Linux runs: WSL2 Ubuntu 24.04.2, official nodejs.org builds checked against SHASUMS256.txt, TMPDIR on the Linux file system. `main` is a `git archive` of base edd7bcb4; `after` is the same plus the changed test file. Each mutant is a copy of `after` with one edit.

| Item | Proof | Result |
|---|---|---|
| 1 | Node 24.22.3, `main` and `after`, raw TAP below | main: 21 pass, 4 fail (tests 6, 7, 13, 14), 2 skipped; after: 25 pass, 2 skipped |
| 2 | Node 22.23.5, `after`, raw TAP below | 25 pass, 2 skipped |
| 3 | Windows DoD, Node 22 host | exit 0; hook-cwd file 22 pass, 5 skipped: the five posix tests, as on main |
| 4 | M1 `src/hooks/entry.ts` entryBlock writes `ENOENT: x, uv_cwd`; M2 the block line of `src/cli/main.ts`; M3 `bin/aidlc.js` writes `aidlc: ENOENT: x, uv_cwd\n` | M1 fails test 13; M2 fails tests 6 and 7 (and the in-process tests 1-5); M3 fails test 14 |
| 5 | Diff: test file and fragment only; `process.chdir(start)` in a `finally` | for the reviewer |
| 6 | `tests/surface/changelog-fragments.test.ts` in the DoD | pass |

Guard sweep: the change adds one guard, the `startsWith('ENOENT: ') && endsWith(', uv_cwd')` assertion of R4. Loosened to `true`, no run fails on Node 22 or 24: `equivalent:` on every Node probed the message has both parts, so no available input tells them apart; the guard only refuses a future Node that drops them. The whole-stderr comparison of the four tests is the guard item 4 sweeps (M1-M3 above).

Command per run: `node --test --test-reporter=tap tests/surface/hook-cwd-fail-closed.test.ts`, run in the copy named.

### Raw TAP: main-24.22.3
```text
host: Linux 6.6.87.2-microsoft-standard-WSL2 x86_64 Ubuntu 24.04.2 LTS
node: v24.22.3
command: (cd ~/t919/main) node --test --test-reporter=tap tests/surface/hook-cwd-fail-closed.test.ts
TAP version 13
# Subtest: acceptance 1: aidlc hook auto blocks a PreToolUse event when the read of the process directory throws [R1]
ok 1 - acceptance 1: aidlc hook auto blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 18.310072
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook production-gate blocks a PreToolUse event when the read of the process directory throws [R1]
ok 2 - acceptance 1: aidlc hook production-gate blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 4.741133
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook no-such-guard blocks a PreToolUse event when the read of the process directory throws [R1]
ok 3 - acceptance 1: aidlc hook no-such-guard blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 3.32597
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook production-gate blocks a PreToolUse event with "cwd":null when the read of the process directory throws [R1]
ok 4 - acceptance 1: aidlc hook production-gate blocks a PreToolUse event with "cwd":null when the read of the process directory throws [R1]
  ---
  duration_ms: 2.358778
  type: 'test'
  ...
# Subtest: acceptance 2: the block line joins each kind of line break in the message with " | " [R1]
ok 5 - acceptance 2: the block line joins each kind of line break in the message with " | " [R1]
  ---
  duration_ms: 2.442301
  type: 'test'
  ...
# Subtest: acceptance 3: node bin/aidlc.js hook auto started in a removed directory blocks a PreToolUse event [R1]
not ok 6 - acceptance 3: node bin/aidlc.js hook auto started in a removed directory blocks a PreToolUse event [R1]
  ---
  duration_ms: 439.284516
  type: 'test'
  location: '/home/admin1/t919/main/tests/surface/hook-cwd-fail-closed.test.ts:87:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        status: 2,
    +   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd\n',
    -   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: no such file or directory, uv_cwd\n',
        stdout: ''
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: no such file or directory, uv_cwd
      
  actual:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd
      
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/admin1/t919/main/tests/surface/hook-cwd-fail-closed.test.ts:89:10)
    Test.runInAsyncScope (node:async_hooks:227:14)
    Test.run (node:internal/test_runner/test:1402:25)
    Test.processPendingSubtests (node:internal/test_runner/test:974:18)
    Test.postRun (node:internal/test_runner/test:1542:19)
    Test.run (node:internal/test_runner/test:1467:12)
    process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# Subtest: acceptance 3: node bin/aidlc.js hook production-gate started in a removed directory blocks a PreToolUse event [R1]
not ok 7 - acceptance 3: node bin/aidlc.js hook production-gate started in a removed directory blocks a PreToolUse event [R1]
  ---
  duration_ms: 345.98718
  type: 'test'
  location: '/home/admin1/t919/main/tests/surface/hook-cwd-fail-closed.test.ts:92:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        status: 2,
    +   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd\n',
    -   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: no such file or directory, uv_cwd\n',
        stdout: ''
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: no such file or directory, uv_cwd
      
  actual:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd
      
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/admin1/t919/main/tests/surface/hook-cwd-fail-closed.test.ts:94:10)
    Test.runInAsyncScope (node:async_hooks:227:14)
    Test.run (node:internal/test_runner/test:1402:25)
    Test.processPendingSubtests (node:internal/test_runner/test:974:18)
    Test.postRun (node:internal/test_runner/test:1542:19)
    Test.run (node:internal/test_runner/test:1467:12)
    process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# Subtest: acceptance 4: aidlc hook verify-before-done still exits 1 on a Stop event [R2]
ok 8 - acceptance 4: aidlc hook verify-before-done still exits 1 on a Stop event [R2]
  ---
  duration_ms: 3.30582
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook route-new-work still exits 1 on a UserPromptSubmit event [R2]
ok 9 - acceptance 4: aidlc hook route-new-work still exits 1 on a UserPromptSubmit event [R2]
  ---
  duration_ms: 3.922841
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook auto still exits 1 on a Stop event [R2]
ok 10 - acceptance 4: aidlc hook auto still exits 1 on a Stop event [R2]
  ---
  duration_ms: 3.949575
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook production-gate still exits 1 on stdin that is no JSON [R2]
ok 11 - acceptance 4: aidlc hook production-gate still exits 1 on stdin that is no JSON [R2]
  ---
  duration_ms: 3.657696
  type: 'test'
  ...
# Subtest: acceptance 4: an event whose cwd names a directory is decided without the read of the process directory [R3]
ok 12 - acceptance 4: an event whose cwd names a directory is decided without the read of the process directory [R3]
  ---
  duration_ms: 10.565001
  type: 'test'
  ...
# Subtest: acceptance 5: node bin/aidlc-hook.js started in a removed directory blocks a PreToolUse event, as on main [R3]
not ok 13 - acceptance 5: node bin/aidlc-hook.js started in a removed directory blocks a PreToolUse event, as on main [R3]
  ---
  duration_ms: 174.560142
  type: 'test'
  location: '/home/admin1/t919/main/tests/surface/hook-cwd-fail-closed.test.ts:123:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        status: 2,
    +   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd\n',
    -   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: no such file or directory, uv_cwd\n',
        stdout: ''
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: no such file or directory, uv_cwd
      
  actual:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd
      
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/admin1/t919/main/tests/surface/hook-cwd-fail-closed.test.ts:125:10)
    Test.runInAsyncScope (node:async_hooks:227:14)
    Test.run (node:internal/test_runner/test:1402:25)
    Test.processPendingSubtests (node:internal/test_runner/test:974:18)
    Test.postRun (node:internal/test_runner/test:1542:19)
    Test.run (node:internal/test_runner/test:1467:12)
    process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# Subtest: acceptance 5: node bin/aidlc.js hook verify-before-done started in a removed directory still exits 1 on a Stop event [R2]
not ok 14 - acceptance 5: node bin/aidlc.js hook verify-before-done started in a removed directory still exits 1 on a Stop event [R2]
  ---
  duration_ms: 329.878125
  type: 'test'
  location: '/home/admin1/t919/main/tests/surface/hook-cwd-fail-closed.test.ts:128:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        status: 1,
    +   stderr: 'aidlc: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd\n',
    -   stderr: 'aidlc: ENOENT: no such file or directory, uv_cwd\n',
        stdout: ''
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    status: 1
    stdout: ''
    stderr: |-
      aidlc: ENOENT: no such file or directory, uv_cwd
      
  actual:
    status: 1
    stdout: ''
    stderr: |-
      aidlc: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd
      
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/admin1/t919/main/tests/surface/hook-cwd-fail-closed.test.ts:130:10)
    Test.runInAsyncScope (node:async_hooks:227:14)
    Test.run (node:internal/test_runner/test:1402:25)
    Test.processPendingSubtests (node:internal/test_runner/test:974:18)
    Test.postRun (node:internal/test_runner/test:1542:19)
    Test.run (node:internal/test_runner/test:1467:12)
    process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# Subtest: acceptance 5: node bin/aidlc.js -C <dir> hook production-gate started in a removed directory exits 2 with the --cwd refusal [R3]
ok 15 - acceptance 5: node bin/aidlc.js -C <dir> hook production-gate started in a removed directory exits 2 with the --cwd refusal [R3]
  ---
  duration_ms: 336.504119
  type: 'test'
  ...
# Subtest: acceptance 2: -C <existing dir> hook production-gate on PreToolUse is refused naming the process directory [R1] [R3]
ok 16 - acceptance 2: -C <existing dir> hook production-gate on PreToolUse is refused naming the process directory [R1] [R3]
  ---
  duration_ms: 2.913451
  type: 'test'
  ...
# Subtest: acceptance 2: an EACCES read of the process directory is refused with (EACCES) [R1]
ok 17 - acceptance 2: an EACCES read of the process directory is refused with (EACCES) [R1]
  ---
  duration_ms: 3.368001
  type: 'test'
  ...
# Subtest: acceptance 2: -C sub hook auto is refused naming the process directory, exit 2 [R1] [R3]
ok 18 - acceptance 2: -C sub hook auto is refused naming the process directory, exit 2 [R1] [R3]
  ---
  duration_ms: 2.038611
  type: 'test'
  ...
# Subtest: acceptance 2: -C <dir> hook verify-before-done on Stop is refused naming the process directory, exit 2 [R1] [R3]
ok 19 - acceptance 2: -C <dir> hook verify-before-done on Stop is refused naming the process directory, exit 2 [R1] [R3]
  ---
  duration_ms: 1.874147
  type: 'test'
  ...
# Subtest: acceptance 2: -C <dir> spec validate spec.md is refused naming the process directory, exit 1 [R1] [R3]
ok 20 - acceptance 2: -C <dir> spec validate spec.md is refused naming the process directory, exit 1 [R1] [R3]
  ---
  duration_ms: 1.743937
  type: 'test'
  ...
# Subtest: acceptance 2: an error with no code is refused with (unreadable) [R1]
ok 21 - acceptance 2: an error with no code is refused with (unreadable) [R1]
  ---
  duration_ms: 4.890731
  type: 'test'
  ...
# Subtest: acceptance 3: an empty value for -C is refused naming the process directory, which is read first [R2]
ok 22 - acceptance 3: an empty value for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.842084
  type: 'test'
  ...
# Subtest: acceptance 3: a whitespace-only value for -C is refused naming the process directory, which is read first [R2]
ok 23 - acceptance 3: a whitespace-only value for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.641063
  type: 'test'
  ...
# Subtest: acceptance 3: a path that names nothing for -C is refused naming the process directory, which is read first [R2]
ok 24 - acceptance 3: a path that names nothing for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 2.54877
  type: 'test'
  ...
# Subtest: acceptance 3: a path that names a file for -C is refused naming the process directory, which is read first [R2]
ok 25 - acceptance 3: a path that names a file for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.820859
  type: 'test'
  ...
# Subtest: acceptance 3: a drive-relative value for -C is refused naming the process directory, which is read first [R2]
ok 26 - acceptance 3: a drive-relative value for -C is refused naming the process directory, which is read first [R2] # SKIP a Windows path form
  ---
  duration_ms: 0.121152
  type: 'test'
  ...
# Subtest: acceptance 3: a network path without a share for -C is refused naming the process directory, which is read first [R2]
ok 27 - acceptance 3: a network path without a share for -C is refused naming the process directory, which is read first [R2] # SKIP a Windows path form
  ---
  duration_ms: 0.048825
  type: 'test'
  ...
1..27
# tests 27
# suites 0
# pass 21
# fail 4
# cancelled 0
# skipped 2
# todo 0
# duration_ms 2120.528971
exit: 1
```

### Raw TAP: after-24.22.3
```text
host: Linux 6.6.87.2-microsoft-standard-WSL2 x86_64 Ubuntu 24.04.2 LTS
node: v24.22.3
command: (cd ~/t919/after) node --test --test-reporter=tap tests/surface/hook-cwd-fail-closed.test.ts
TAP version 13
# Subtest: acceptance 1: aidlc hook auto blocks a PreToolUse event when the read of the process directory throws [R1]
ok 1 - acceptance 1: aidlc hook auto blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 19.801991
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook production-gate blocks a PreToolUse event when the read of the process directory throws [R1]
ok 2 - acceptance 1: aidlc hook production-gate blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 3.709763
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook no-such-guard blocks a PreToolUse event when the read of the process directory throws [R1]
ok 3 - acceptance 1: aidlc hook no-such-guard blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 2.786364
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook production-gate blocks a PreToolUse event with "cwd":null when the read of the process directory throws [R1]
ok 4 - acceptance 1: aidlc hook production-gate blocks a PreToolUse event with "cwd":null when the read of the process directory throws [R1]
  ---
  duration_ms: 2.927407
  type: 'test'
  ...
# Subtest: acceptance 2: the block line joins each kind of line break in the message with " | " [R1]
ok 5 - acceptance 2: the block line joins each kind of line break in the message with " | " [R1]
  ---
  duration_ms: 2.965315
  type: 'test'
  ...
# Subtest: acceptance 3: node bin/aidlc.js hook auto started in a removed directory blocks a PreToolUse event [R1]
ok 6 - acceptance 3: node bin/aidlc.js hook auto started in a removed directory blocks a PreToolUse event [R1]
  ---
  duration_ms: 317.317694
  type: 'test'
  ...
# Subtest: acceptance 3: node bin/aidlc.js hook production-gate started in a removed directory blocks a PreToolUse event [R1]
ok 7 - acceptance 3: node bin/aidlc.js hook production-gate started in a removed directory blocks a PreToolUse event [R1]
  ---
  duration_ms: 319.634335
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook verify-before-done still exits 1 on a Stop event [R2]
ok 8 - acceptance 4: aidlc hook verify-before-done still exits 1 on a Stop event [R2]
  ---
  duration_ms: 2.872674
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook route-new-work still exits 1 on a UserPromptSubmit event [R2]
ok 9 - acceptance 4: aidlc hook route-new-work still exits 1 on a UserPromptSubmit event [R2]
  ---
  duration_ms: 1.95872
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook auto still exits 1 on a Stop event [R2]
ok 10 - acceptance 4: aidlc hook auto still exits 1 on a Stop event [R2]
  ---
  duration_ms: 2.134828
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook production-gate still exits 1 on stdin that is no JSON [R2]
ok 11 - acceptance 4: aidlc hook production-gate still exits 1 on stdin that is no JSON [R2]
  ---
  duration_ms: 2.465736
  type: 'test'
  ...
# Subtest: acceptance 4: an event whose cwd names a directory is decided without the read of the process directory [R3]
ok 12 - acceptance 4: an event whose cwd names a directory is decided without the read of the process directory [R3]
  ---
  duration_ms: 8.561488
  type: 'test'
  ...
# Subtest: acceptance 5: node bin/aidlc-hook.js started in a removed directory blocks a PreToolUse event, as on main [R3]
ok 13 - acceptance 5: node bin/aidlc-hook.js started in a removed directory blocks a PreToolUse event, as on main [R3]
  ---
  duration_ms: 169.188764
  type: 'test'
  ...
# Subtest: acceptance 5: node bin/aidlc.js hook verify-before-done started in a removed directory still exits 1 on a Stop event [R2]
ok 14 - acceptance 5: node bin/aidlc.js hook verify-before-done started in a removed directory still exits 1 on a Stop event [R2]
  ---
  duration_ms: 466.907448
  type: 'test'
  ...
# Subtest: acceptance 5: node bin/aidlc.js -C <dir> hook production-gate started in a removed directory exits 2 with the --cwd refusal [R3]
ok 15 - acceptance 5: node bin/aidlc.js -C <dir> hook production-gate started in a removed directory exits 2 with the --cwd refusal [R3]
  ---
  duration_ms: 379.516019
  type: 'test'
  ...
# Subtest: acceptance 2: -C <existing dir> hook production-gate on PreToolUse is refused naming the process directory [R1] [R3]
ok 16 - acceptance 2: -C <existing dir> hook production-gate on PreToolUse is refused naming the process directory [R1] [R3]
  ---
  duration_ms: 3.361705
  type: 'test'
  ...
# Subtest: acceptance 2: an EACCES read of the process directory is refused with (EACCES) [R1]
ok 17 - acceptance 2: an EACCES read of the process directory is refused with (EACCES) [R1]
  ---
  duration_ms: 1.83452
  type: 'test'
  ...
# Subtest: acceptance 2: -C sub hook auto is refused naming the process directory, exit 2 [R1] [R3]
ok 18 - acceptance 2: -C sub hook auto is refused naming the process directory, exit 2 [R1] [R3]
  ---
  duration_ms: 1.907867
  type: 'test'
  ...
# Subtest: acceptance 2: -C <dir> hook verify-before-done on Stop is refused naming the process directory, exit 2 [R1] [R3]
ok 19 - acceptance 2: -C <dir> hook verify-before-done on Stop is refused naming the process directory, exit 2 [R1] [R3]
  ---
  duration_ms: 1.695538
  type: 'test'
  ...
# Subtest: acceptance 2: -C <dir> spec validate spec.md is refused naming the process directory, exit 1 [R1] [R3]
ok 20 - acceptance 2: -C <dir> spec validate spec.md is refused naming the process directory, exit 1 [R1] [R3]
  ---
  duration_ms: 2.095379
  type: 'test'
  ...
# Subtest: acceptance 2: an error with no code is refused with (unreadable) [R1]
ok 21 - acceptance 2: an error with no code is refused with (unreadable) [R1]
  ---
  duration_ms: 8.253172
  type: 'test'
  ...
# Subtest: acceptance 3: an empty value for -C is refused naming the process directory, which is read first [R2]
ok 22 - acceptance 3: an empty value for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.749289
  type: 'test'
  ...
# Subtest: acceptance 3: a whitespace-only value for -C is refused naming the process directory, which is read first [R2]
ok 23 - acceptance 3: a whitespace-only value for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.393611
  type: 'test'
  ...
# Subtest: acceptance 3: a path that names nothing for -C is refused naming the process directory, which is read first [R2]
ok 24 - acceptance 3: a path that names nothing for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.409856
  type: 'test'
  ...
# Subtest: acceptance 3: a path that names a file for -C is refused naming the process directory, which is read first [R2]
ok 25 - acceptance 3: a path that names a file for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.487531
  type: 'test'
  ...
# Subtest: acceptance 3: a drive-relative value for -C is refused naming the process directory, which is read first [R2]
ok 26 - acceptance 3: a drive-relative value for -C is refused naming the process directory, which is read first [R2] # SKIP a Windows path form
  ---
  duration_ms: 0.079877
  type: 'test'
  ...
# Subtest: acceptance 3: a network path without a share for -C is refused naming the process directory, which is read first [R2]
ok 27 - acceptance 3: a network path without a share for -C is refused naming the process directory, which is read first [R2] # SKIP a Windows path form
  ---
  duration_ms: 0.038151
  type: 'test'
  ...
1..27
# tests 27
# suites 0
# pass 25
# fail 0
# cancelled 0
# skipped 2
# todo 0
# duration_ms 2087.959664
exit: 0
```

### Raw TAP: after-22.23.5
```text
host: Linux 6.6.87.2-microsoft-standard-WSL2 x86_64 Ubuntu 24.04.2 LTS
node: v22.23.5
command: (cd ~/t919/after) node --test --test-reporter=tap tests/surface/hook-cwd-fail-closed.test.ts
TAP version 13
# Subtest: acceptance 1: aidlc hook auto blocks a PreToolUse event when the read of the process directory throws [R1]
ok 1 - acceptance 1: aidlc hook auto blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 13.695095
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook production-gate blocks a PreToolUse event when the read of the process directory throws [R1]
ok 2 - acceptance 1: aidlc hook production-gate blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 3.776274
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook no-such-guard blocks a PreToolUse event when the read of the process directory throws [R1]
ok 3 - acceptance 1: aidlc hook no-such-guard blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 2.748231
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook production-gate blocks a PreToolUse event with "cwd":null when the read of the process directory throws [R1]
ok 4 - acceptance 1: aidlc hook production-gate blocks a PreToolUse event with "cwd":null when the read of the process directory throws [R1]
  ---
  duration_ms: 5.326698
  type: 'test'
  ...
# Subtest: acceptance 2: the block line joins each kind of line break in the message with " | " [R1]
ok 5 - acceptance 2: the block line joins each kind of line break in the message with " | " [R1]
  ---
  duration_ms: 2.65409
  type: 'test'
  ...
# Subtest: acceptance 3: node bin/aidlc.js hook auto started in a removed directory blocks a PreToolUse event [R1]
ok 6 - acceptance 3: node bin/aidlc.js hook auto started in a removed directory blocks a PreToolUse event [R1]
  ---
  duration_ms: 313.715391
  type: 'test'
  ...
# Subtest: acceptance 3: node bin/aidlc.js hook production-gate started in a removed directory blocks a PreToolUse event [R1]
ok 7 - acceptance 3: node bin/aidlc.js hook production-gate started in a removed directory blocks a PreToolUse event [R1]
  ---
  duration_ms: 311.143938
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook verify-before-done still exits 1 on a Stop event [R2]
ok 8 - acceptance 4: aidlc hook verify-before-done still exits 1 on a Stop event [R2]
  ---
  duration_ms: 3.229992
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook route-new-work still exits 1 on a UserPromptSubmit event [R2]
ok 9 - acceptance 4: aidlc hook route-new-work still exits 1 on a UserPromptSubmit event [R2]
  ---
  duration_ms: 2.364344
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook auto still exits 1 on a Stop event [R2]
ok 10 - acceptance 4: aidlc hook auto still exits 1 on a Stop event [R2]
  ---
  duration_ms: 2.977575
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook production-gate still exits 1 on stdin that is no JSON [R2]
ok 11 - acceptance 4: aidlc hook production-gate still exits 1 on stdin that is no JSON [R2]
  ---
  duration_ms: 3.624063
  type: 'test'
  ...
# Subtest: acceptance 4: an event whose cwd names a directory is decided without the read of the process directory [R3]
ok 12 - acceptance 4: an event whose cwd names a directory is decided without the read of the process directory [R3]
  ---
  duration_ms: 9.73431
  type: 'test'
  ...
# Subtest: acceptance 5: node bin/aidlc-hook.js started in a removed directory blocks a PreToolUse event, as on main [R3]
ok 13 - acceptance 5: node bin/aidlc-hook.js started in a removed directory blocks a PreToolUse event, as on main [R3]
  ---
  duration_ms: 161.680404
  type: 'test'
  ...
# Subtest: acceptance 5: node bin/aidlc.js hook verify-before-done started in a removed directory still exits 1 on a Stop event [R2]
ok 14 - acceptance 5: node bin/aidlc.js hook verify-before-done started in a removed directory still exits 1 on a Stop event [R2]
  ---
  duration_ms: 304.917211
  type: 'test'
  ...
# Subtest: acceptance 5: node bin/aidlc.js -C <dir> hook production-gate started in a removed directory exits 2 with the --cwd refusal [R3]
ok 15 - acceptance 5: node bin/aidlc.js -C <dir> hook production-gate started in a removed directory exits 2 with the --cwd refusal [R3]
  ---
  duration_ms: 320.89662
  type: 'test'
  ...
# Subtest: acceptance 2: -C <existing dir> hook production-gate on PreToolUse is refused naming the process directory [R1] [R3]
ok 16 - acceptance 2: -C <existing dir> hook production-gate on PreToolUse is refused naming the process directory [R1] [R3]
  ---
  duration_ms: 4.192244
  type: 'test'
  ...
# Subtest: acceptance 2: an EACCES read of the process directory is refused with (EACCES) [R1]
ok 17 - acceptance 2: an EACCES read of the process directory is refused with (EACCES) [R1]
  ---
  duration_ms: 2.527798
  type: 'test'
  ...
# Subtest: acceptance 2: -C sub hook auto is refused naming the process directory, exit 2 [R1] [R3]
ok 18 - acceptance 2: -C sub hook auto is refused naming the process directory, exit 2 [R1] [R3]
  ---
  duration_ms: 2.357168
  type: 'test'
  ...
# Subtest: acceptance 2: -C <dir> hook verify-before-done on Stop is refused naming the process directory, exit 2 [R1] [R3]
ok 19 - acceptance 2: -C <dir> hook verify-before-done on Stop is refused naming the process directory, exit 2 [R1] [R3]
  ---
  duration_ms: 1.898489
  type: 'test'
  ...
# Subtest: acceptance 2: -C <dir> spec validate spec.md is refused naming the process directory, exit 1 [R1] [R3]
ok 20 - acceptance 2: -C <dir> spec validate spec.md is refused naming the process directory, exit 1 [R1] [R3]
  ---
  duration_ms: 1.453788
  type: 'test'
  ...
# Subtest: acceptance 2: an error with no code is refused with (unreadable) [R1]
ok 21 - acceptance 2: an error with no code is refused with (unreadable) [R1]
  ---
  duration_ms: 1.544515
  type: 'test'
  ...
# Subtest: acceptance 3: an empty value for -C is refused naming the process directory, which is read first [R2]
ok 22 - acceptance 3: an empty value for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 2.678797
  type: 'test'
  ...
# Subtest: acceptance 3: a whitespace-only value for -C is refused naming the process directory, which is read first [R2]
ok 23 - acceptance 3: a whitespace-only value for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 2.178379
  type: 'test'
  ...
# Subtest: acceptance 3: a path that names nothing for -C is refused naming the process directory, which is read first [R2]
ok 24 - acceptance 3: a path that names nothing for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.778074
  type: 'test'
  ...
# Subtest: acceptance 3: a path that names a file for -C is refused naming the process directory, which is read first [R2]
ok 25 - acceptance 3: a path that names a file for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.88979
  type: 'test'
  ...
# Subtest: acceptance 3: a drive-relative value for -C is refused naming the process directory, which is read first [R2]
ok 26 - acceptance 3: a drive-relative value for -C is refused naming the process directory, which is read first [R2] # SKIP a Windows path form
  ---
  duration_ms: 0.098527
  type: 'test'
  ...
# Subtest: acceptance 3: a network path without a share for -C is refused naming the process directory, which is read first [R2]
ok 27 - acceptance 3: a network path without a share for -C is refused naming the process directory, which is read first [R2] # SKIP a Windows path form
  ---
  duration_ms: 0.057711
  type: 'test'
  ...
1..27
# tests 27
# suites 0
# pass 25
# fail 0
# cancelled 0
# skipped 2
# todo 0
# duration_ms 1835.817089
exit: 0
```

### Raw TAP: M1
```text
host: Linux 6.6.87.2-microsoft-standard-WSL2 x86_64 Ubuntu 24.04.2 LTS
node: v24.22.3
command: (cd ~/t919/M1) node --test --test-reporter=tap tests/surface/hook-cwd-fail-closed.test.ts
TAP version 13
# Subtest: acceptance 1: aidlc hook auto blocks a PreToolUse event when the read of the process directory throws [R1]
ok 1 - acceptance 1: aidlc hook auto blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 18.04828
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook production-gate blocks a PreToolUse event when the read of the process directory throws [R1]
ok 2 - acceptance 1: aidlc hook production-gate blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 4.265621
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook no-such-guard blocks a PreToolUse event when the read of the process directory throws [R1]
ok 3 - acceptance 1: aidlc hook no-such-guard blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 3.197825
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook production-gate blocks a PreToolUse event with "cwd":null when the read of the process directory throws [R1]
ok 4 - acceptance 1: aidlc hook production-gate blocks a PreToolUse event with "cwd":null when the read of the process directory throws [R1]
  ---
  duration_ms: 2.469473
  type: 'test'
  ...
# Subtest: acceptance 2: the block line joins each kind of line break in the message with " | " [R1]
ok 5 - acceptance 2: the block line joins each kind of line break in the message with " | " [R1]
  ---
  duration_ms: 2.458859
  type: 'test'
  ...
# Subtest: acceptance 3: node bin/aidlc.js hook auto started in a removed directory blocks a PreToolUse event [R1]
ok 6 - acceptance 3: node bin/aidlc.js hook auto started in a removed directory blocks a PreToolUse event [R1]
  ---
  duration_ms: 345.347574
  type: 'test'
  ...
# Subtest: acceptance 3: node bin/aidlc.js hook production-gate started in a removed directory blocks a PreToolUse event [R1]
ok 7 - acceptance 3: node bin/aidlc.js hook production-gate started in a removed directory blocks a PreToolUse event [R1]
  ---
  duration_ms: 321.250096
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook verify-before-done still exits 1 on a Stop event [R2]
ok 8 - acceptance 4: aidlc hook verify-before-done still exits 1 on a Stop event [R2]
  ---
  duration_ms: 2.878702
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook route-new-work still exits 1 on a UserPromptSubmit event [R2]
ok 9 - acceptance 4: aidlc hook route-new-work still exits 1 on a UserPromptSubmit event [R2]
  ---
  duration_ms: 3.128048
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook auto still exits 1 on a Stop event [R2]
ok 10 - acceptance 4: aidlc hook auto still exits 1 on a Stop event [R2]
  ---
  duration_ms: 2.562506
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook production-gate still exits 1 on stdin that is no JSON [R2]
ok 11 - acceptance 4: aidlc hook production-gate still exits 1 on stdin that is no JSON [R2]
  ---
  duration_ms: 2.661982
  type: 'test'
  ...
# Subtest: acceptance 4: an event whose cwd names a directory is decided without the read of the process directory [R3]
ok 12 - acceptance 4: an event whose cwd names a directory is decided without the read of the process directory [R3]
  ---
  duration_ms: 7.077889
  type: 'test'
  ...
# Subtest: acceptance 5: node bin/aidlc-hook.js started in a removed directory blocks a PreToolUse event, as on main [R3]
not ok 13 - acceptance 5: node bin/aidlc-hook.js started in a removed directory blocks a PreToolUse event, as on main [R3]
  ---
  duration_ms: 181.152554
  type: 'test'
  location: '/home/admin1/t919/M1/tests/surface/hook-cwd-fail-closed.test.ts:145:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        status: 2,
    +   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd\n',
    -   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd\n',
        stdout: ''
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd
      
  actual:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd
      
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/admin1/t919/M1/tests/surface/hook-cwd-fail-closed.test.ts:147:10)
    Test.runInAsyncScope (node:async_hooks:227:14)
    Test.run (node:internal/test_runner/test:1402:25)
    Test.processPendingSubtests (node:internal/test_runner/test:974:18)
    Test.postRun (node:internal/test_runner/test:1542:19)
    Test.run (node:internal/test_runner/test:1467:12)
    process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# Subtest: acceptance 5: node bin/aidlc.js hook verify-before-done started in a removed directory still exits 1 on a Stop event [R2]
ok 14 - acceptance 5: node bin/aidlc.js hook verify-before-done started in a removed directory still exits 1 on a Stop event [R2]
  ---
  duration_ms: 314.488289
  type: 'test'
  ...
# Subtest: acceptance 5: node bin/aidlc.js -C <dir> hook production-gate started in a removed directory exits 2 with the --cwd refusal [R3]
ok 15 - acceptance 5: node bin/aidlc.js -C <dir> hook production-gate started in a removed directory exits 2 with the --cwd refusal [R3]
  ---
  duration_ms: 316.938386
  type: 'test'
  ...
# Subtest: acceptance 2: -C <existing dir> hook production-gate on PreToolUse is refused naming the process directory [R1] [R3]
ok 16 - acceptance 2: -C <existing dir> hook production-gate on PreToolUse is refused naming the process directory [R1] [R3]
  ---
  duration_ms: 2.944782
  type: 'test'
  ...
# Subtest: acceptance 2: an EACCES read of the process directory is refused with (EACCES) [R1]
ok 17 - acceptance 2: an EACCES read of the process directory is refused with (EACCES) [R1]
  ---
  duration_ms: 3.835414
  type: 'test'
  ...
# Subtest: acceptance 2: -C sub hook auto is refused naming the process directory, exit 2 [R1] [R3]
ok 18 - acceptance 2: -C sub hook auto is refused naming the process directory, exit 2 [R1] [R3]
  ---
  duration_ms: 3.190672
  type: 'test'
  ...
# Subtest: acceptance 2: -C <dir> hook verify-before-done on Stop is refused naming the process directory, exit 2 [R1] [R3]
ok 19 - acceptance 2: -C <dir> hook verify-before-done on Stop is refused naming the process directory, exit 2 [R1] [R3]
  ---
  duration_ms: 2.219812
  type: 'test'
  ...
# Subtest: acceptance 2: -C <dir> spec validate spec.md is refused naming the process directory, exit 1 [R1] [R3]
ok 20 - acceptance 2: -C <dir> spec validate spec.md is refused naming the process directory, exit 1 [R1] [R3]
  ---
  duration_ms: 1.95922
  type: 'test'
  ...
# Subtest: acceptance 2: an error with no code is refused with (unreadable) [R1]
ok 21 - acceptance 2: an error with no code is refused with (unreadable) [R1]
  ---
  duration_ms: 5.593807
  type: 'test'
  ...
# Subtest: acceptance 3: an empty value for -C is refused naming the process directory, which is read first [R2]
ok 22 - acceptance 3: an empty value for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 2.63798
  type: 'test'
  ...
# Subtest: acceptance 3: a whitespace-only value for -C is refused naming the process directory, which is read first [R2]
ok 23 - acceptance 3: a whitespace-only value for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 2.718388
  type: 'test'
  ...
# Subtest: acceptance 3: a path that names nothing for -C is refused naming the process directory, which is read first [R2]
ok 24 - acceptance 3: a path that names nothing for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.610951
  type: 'test'
  ...
# Subtest: acceptance 3: a path that names a file for -C is refused naming the process directory, which is read first [R2]
ok 25 - acceptance 3: a path that names a file for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.736086
  type: 'test'
  ...
# Subtest: acceptance 3: a drive-relative value for -C is refused naming the process directory, which is read first [R2]
ok 26 - acceptance 3: a drive-relative value for -C is refused naming the process directory, which is read first [R2] # SKIP a Windows path form
  ---
  duration_ms: 0.082824
  type: 'test'
  ...
# Subtest: acceptance 3: a network path without a share for -C is refused naming the process directory, which is read first [R2]
ok 27 - acceptance 3: a network path without a share for -C is refused naming the process directory, which is read first [R2] # SKIP a Windows path form
  ---
  duration_ms: 0.039658
  type: 'test'
  ...
1..27
# tests 27
# suites 0
# pass 24
# fail 1
# cancelled 0
# skipped 2
# todo 0
# duration_ms 1942.378614
exit: 1
```

### Raw TAP: M2
```text
host: Linux 6.6.87.2-microsoft-standard-WSL2 x86_64 Ubuntu 24.04.2 LTS
node: v24.22.3
command: (cd ~/t919/M2) node --test --test-reporter=tap tests/surface/hook-cwd-fail-closed.test.ts
TAP version 13
# Subtest: acceptance 1: aidlc hook auto blocks a PreToolUse event when the read of the process directory throws [R1]
not ok 1 - acceptance 1: aidlc hook auto blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 20.776607
  type: 'test'
  location: '/home/admin1/t919/M2/tests/surface/hook-cwd-fail-closed.test.ts:49:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        status: 2,
    +   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd\n',
    -   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: no such file or directory, uv_cwd\n',
        stdout: ''
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: no such file or directory, uv_cwd
      
  actual:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd
      
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/admin1/t919/M2/tests/surface/hook-cwd-fail-closed.test.ts:50:10)
    process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    async Test.run (node:internal/test_runner/test:1409:7)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:387:3)
  ...
# Subtest: acceptance 1: aidlc hook production-gate blocks a PreToolUse event when the read of the process directory throws [R1]
not ok 2 - acceptance 1: aidlc hook production-gate blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 3.28165
  type: 'test'
  location: '/home/admin1/t919/M2/tests/surface/hook-cwd-fail-closed.test.ts:53:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        status: 2,
    +   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd\n',
    -   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: no such file or directory, uv_cwd\n',
        stdout: ''
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: no such file or directory, uv_cwd
      
  actual:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd
      
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/admin1/t919/M2/tests/surface/hook-cwd-fail-closed.test.ts:54:10)
    process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    async Test.run (node:internal/test_runner/test:1409:7)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# Subtest: acceptance 1: aidlc hook no-such-guard blocks a PreToolUse event when the read of the process directory throws [R1]
not ok 3 - acceptance 1: aidlc hook no-such-guard blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 4.499813
  type: 'test'
  location: '/home/admin1/t919/M2/tests/surface/hook-cwd-fail-closed.test.ts:57:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        status: 2,
    +   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd\n',
    -   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: no such file or directory, uv_cwd\n',
        stdout: ''
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: no such file or directory, uv_cwd
      
  actual:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd
      
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/admin1/t919/M2/tests/surface/hook-cwd-fail-closed.test.ts:58:10)
    process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    async Test.run (node:internal/test_runner/test:1409:7)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# Subtest: acceptance 1: aidlc hook production-gate blocks a PreToolUse event with "cwd":null when the read of the process directory throws [R1]
not ok 4 - acceptance 1: aidlc hook production-gate blocks a PreToolUse event with "cwd":null when the read of the process directory throws [R1]
  ---
  duration_ms: 2.763363
  type: 'test'
  location: '/home/admin1/t919/M2/tests/surface/hook-cwd-fail-closed.test.ts:61:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        status: 2,
    +   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd\n',
    -   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: no such file or directory, uv_cwd\n',
        stdout: ''
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: no such file or directory, uv_cwd
      
  actual:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd
      
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/admin1/t919/M2/tests/surface/hook-cwd-fail-closed.test.ts:62:10)
    process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    async Test.run (node:internal/test_runner/test:1409:7)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# Subtest: acceptance 2: the block line joins each kind of line break in the message with " | " [R1]
not ok 5 - acceptance 2: the block line joins each kind of line break in the message with " | " [R1]
  ---
  duration_ms: 2.381092
  type: 'test'
  location: '/home/admin1/t919/M2/tests/surface/hook-cwd-fail-closed.test.ts:65:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        status: 2,
    +   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd\n',
    -   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: a | b | c | d\n',
        stdout: ''
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: a | b | c | d
      
  actual:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd
      
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/admin1/t919/M2/tests/surface/hook-cwd-fail-closed.test.ts:66:10)
    process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    async Test.run (node:internal/test_runner/test:1409:7)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# Subtest: acceptance 3: node bin/aidlc.js hook auto started in a removed directory blocks a PreToolUse event [R1]
not ok 6 - acceptance 3: node bin/aidlc.js hook auto started in a removed directory blocks a PreToolUse event [R1]
  ---
  duration_ms: 368.614395
  type: 'test'
  location: '/home/admin1/t919/M2/tests/surface/hook-cwd-fail-closed.test.ts:109:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        status: 2,
    +   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd\n',
    -   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd\n',
        stdout: ''
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd
      
  actual:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd
      
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/admin1/t919/M2/tests/surface/hook-cwd-fail-closed.test.ts:111:10)
    Test.runInAsyncScope (node:async_hooks:227:14)
    Test.run (node:internal/test_runner/test:1402:25)
    Test.processPendingSubtests (node:internal/test_runner/test:974:18)
    Test.postRun (node:internal/test_runner/test:1542:19)
    Test.run (node:internal/test_runner/test:1467:12)
    process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# Subtest: acceptance 3: node bin/aidlc.js hook production-gate started in a removed directory blocks a PreToolUse event [R1]
not ok 7 - acceptance 3: node bin/aidlc.js hook production-gate started in a removed directory blocks a PreToolUse event [R1]
  ---
  duration_ms: 332.75491
  type: 'test'
  location: '/home/admin1/t919/M2/tests/surface/hook-cwd-fail-closed.test.ts:114:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        status: 2,
    +   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd\n',
    -   stderr: '[aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd\n',
        stdout: ''
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd
      
  actual:
    status: 2
    stdout: ''
    stderr: |-
      [aidlc hook] the hook could not decide; the tool call is blocked: ENOENT: x, uv_cwd
      
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/admin1/t919/M2/tests/surface/hook-cwd-fail-closed.test.ts:116:10)
    Test.runInAsyncScope (node:async_hooks:227:14)
    Test.run (node:internal/test_runner/test:1402:25)
    Test.processPendingSubtests (node:internal/test_runner/test:974:18)
    Test.postRun (node:internal/test_runner/test:1542:19)
    Test.run (node:internal/test_runner/test:1467:12)
    process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# Subtest: acceptance 4: aidlc hook verify-before-done still exits 1 on a Stop event [R2]
ok 8 - acceptance 4: aidlc hook verify-before-done still exits 1 on a Stop event [R2]
  ---
  duration_ms: 4.09897
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook route-new-work still exits 1 on a UserPromptSubmit event [R2]
ok 9 - acceptance 4: aidlc hook route-new-work still exits 1 on a UserPromptSubmit event [R2]
  ---
  duration_ms: 3.894221
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook auto still exits 1 on a Stop event [R2]
ok 10 - acceptance 4: aidlc hook auto still exits 1 on a Stop event [R2]
  ---
  duration_ms: 4.463236
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook production-gate still exits 1 on stdin that is no JSON [R2]
ok 11 - acceptance 4: aidlc hook production-gate still exits 1 on stdin that is no JSON [R2]
  ---
  duration_ms: 3.72147
  type: 'test'
  ...
# Subtest: acceptance 4: an event whose cwd names a directory is decided without the read of the process directory [R3]
ok 12 - acceptance 4: an event whose cwd names a directory is decided without the read of the process directory [R3]
  ---
  duration_ms: 13.432295
  type: 'test'
  ...
# Subtest: acceptance 5: node bin/aidlc-hook.js started in a removed directory blocks a PreToolUse event, as on main [R3]
ok 13 - acceptance 5: node bin/aidlc-hook.js started in a removed directory blocks a PreToolUse event, as on main [R3]
  ---
  duration_ms: 229.148318
  type: 'test'
  ...
# Subtest: acceptance 5: node bin/aidlc.js hook verify-before-done started in a removed directory still exits 1 on a Stop event [R2]
ok 14 - acceptance 5: node bin/aidlc.js hook verify-before-done started in a removed directory still exits 1 on a Stop event [R2]
  ---
  duration_ms: 379.079966
  type: 'test'
  ...
# Subtest: acceptance 5: node bin/aidlc.js -C <dir> hook production-gate started in a removed directory exits 2 with the --cwd refusal [R3]
ok 15 - acceptance 5: node bin/aidlc.js -C <dir> hook production-gate started in a removed directory exits 2 with the --cwd refusal [R3]
  ---
  duration_ms: 325.422514
  type: 'test'
  ...
# Subtest: acceptance 2: -C <existing dir> hook production-gate on PreToolUse is refused naming the process directory [R1] [R3]
ok 16 - acceptance 2: -C <existing dir> hook production-gate on PreToolUse is refused naming the process directory [R1] [R3]
  ---
  duration_ms: 2.534941
  type: 'test'
  ...
# Subtest: acceptance 2: an EACCES read of the process directory is refused with (EACCES) [R1]
ok 17 - acceptance 2: an EACCES read of the process directory is refused with (EACCES) [R1]
  ---
  duration_ms: 1.831437
  type: 'test'
  ...
# Subtest: acceptance 2: -C sub hook auto is refused naming the process directory, exit 2 [R1] [R3]
ok 18 - acceptance 2: -C sub hook auto is refused naming the process directory, exit 2 [R1] [R3]
  ---
  duration_ms: 1.774404
  type: 'test'
  ...
# Subtest: acceptance 2: -C <dir> hook verify-before-done on Stop is refused naming the process directory, exit 2 [R1] [R3]
ok 19 - acceptance 2: -C <dir> hook verify-before-done on Stop is refused naming the process directory, exit 2 [R1] [R3]
  ---
  duration_ms: 2.315384
  type: 'test'
  ...
# Subtest: acceptance 2: -C <dir> spec validate spec.md is refused naming the process directory, exit 1 [R1] [R3]
ok 20 - acceptance 2: -C <dir> spec validate spec.md is refused naming the process directory, exit 1 [R1] [R3]
  ---
  duration_ms: 2.678235
  type: 'test'
  ...
# Subtest: acceptance 2: an error with no code is refused with (unreadable) [R1]
ok 21 - acceptance 2: an error with no code is refused with (unreadable) [R1]
  ---
  duration_ms: 5.470186
  type: 'test'
  ...
# Subtest: acceptance 3: an empty value for -C is refused naming the process directory, which is read first [R2]
ok 22 - acceptance 3: an empty value for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.806063
  type: 'test'
  ...
# Subtest: acceptance 3: a whitespace-only value for -C is refused naming the process directory, which is read first [R2]
ok 23 - acceptance 3: a whitespace-only value for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.307986
  type: 'test'
  ...
# Subtest: acceptance 3: a path that names nothing for -C is refused naming the process directory, which is read first [R2]
ok 24 - acceptance 3: a path that names nothing for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.330605
  type: 'test'
  ...
# Subtest: acceptance 3: a path that names a file for -C is refused naming the process directory, which is read first [R2]
ok 25 - acceptance 3: a path that names a file for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 3.556549
  type: 'test'
  ...
# Subtest: acceptance 3: a drive-relative value for -C is refused naming the process directory, which is read first [R2]
ok 26 - acceptance 3: a drive-relative value for -C is refused naming the process directory, which is read first [R2] # SKIP a Windows path form
  ---
  duration_ms: 0.059182
  type: 'test'
  ...
# Subtest: acceptance 3: a network path without a share for -C is refused naming the process directory, which is read first [R2]
ok 27 - acceptance 3: a network path without a share for -C is refused naming the process directory, which is read first [R2] # SKIP a Windows path form
  ---
  duration_ms: 0.082377
  type: 'test'
  ...
1..27
# tests 27
# suites 0
# pass 18
# fail 7
# cancelled 0
# skipped 2
# todo 0
# duration_ms 2112.860036
exit: 1
```

### Raw TAP: M3
```text
host: Linux 6.6.87.2-microsoft-standard-WSL2 x86_64 Ubuntu 24.04.2 LTS
node: v24.22.3
command: (cd ~/t919/M3) node --test --test-reporter=tap tests/surface/hook-cwd-fail-closed.test.ts
TAP version 13
# Subtest: acceptance 1: aidlc hook auto blocks a PreToolUse event when the read of the process directory throws [R1]
ok 1 - acceptance 1: aidlc hook auto blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 19.029066
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook production-gate blocks a PreToolUse event when the read of the process directory throws [R1]
ok 2 - acceptance 1: aidlc hook production-gate blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 3.471496
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook no-such-guard blocks a PreToolUse event when the read of the process directory throws [R1]
ok 3 - acceptance 1: aidlc hook no-such-guard blocks a PreToolUse event when the read of the process directory throws [R1]
  ---
  duration_ms: 3.077284
  type: 'test'
  ...
# Subtest: acceptance 1: aidlc hook production-gate blocks a PreToolUse event with "cwd":null when the read of the process directory throws [R1]
ok 4 - acceptance 1: aidlc hook production-gate blocks a PreToolUse event with "cwd":null when the read of the process directory throws [R1]
  ---
  duration_ms: 2.863614
  type: 'test'
  ...
# Subtest: acceptance 2: the block line joins each kind of line break in the message with " | " [R1]
ok 5 - acceptance 2: the block line joins each kind of line break in the message with " | " [R1]
  ---
  duration_ms: 5.357143
  type: 'test'
  ...
# Subtest: acceptance 3: node bin/aidlc.js hook auto started in a removed directory blocks a PreToolUse event [R1]
ok 6 - acceptance 3: node bin/aidlc.js hook auto started in a removed directory blocks a PreToolUse event [R1]
  ---
  duration_ms: 410.575923
  type: 'test'
  ...
# Subtest: acceptance 3: node bin/aidlc.js hook production-gate started in a removed directory blocks a PreToolUse event [R1]
ok 7 - acceptance 3: node bin/aidlc.js hook production-gate started in a removed directory blocks a PreToolUse event [R1]
  ---
  duration_ms: 374.950323
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook verify-before-done still exits 1 on a Stop event [R2]
ok 8 - acceptance 4: aidlc hook verify-before-done still exits 1 on a Stop event [R2]
  ---
  duration_ms: 3.346578
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook route-new-work still exits 1 on a UserPromptSubmit event [R2]
ok 9 - acceptance 4: aidlc hook route-new-work still exits 1 on a UserPromptSubmit event [R2]
  ---
  duration_ms: 2.491992
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook auto still exits 1 on a Stop event [R2]
ok 10 - acceptance 4: aidlc hook auto still exits 1 on a Stop event [R2]
  ---
  duration_ms: 3.078311
  type: 'test'
  ...
# Subtest: acceptance 4: aidlc hook production-gate still exits 1 on stdin that is no JSON [R2]
ok 11 - acceptance 4: aidlc hook production-gate still exits 1 on stdin that is no JSON [R2]
  ---
  duration_ms: 5.715376
  type: 'test'
  ...
# Subtest: acceptance 4: an event whose cwd names a directory is decided without the read of the process directory [R3]
ok 12 - acceptance 4: an event whose cwd names a directory is decided without the read of the process directory [R3]
  ---
  duration_ms: 8.439511
  type: 'test'
  ...
# Subtest: acceptance 5: node bin/aidlc-hook.js started in a removed directory blocks a PreToolUse event, as on main [R3]
ok 13 - acceptance 5: node bin/aidlc-hook.js started in a removed directory blocks a PreToolUse event, as on main [R3]
  ---
  duration_ms: 203.88581
  type: 'test'
  ...
# Subtest: acceptance 5: node bin/aidlc.js hook verify-before-done started in a removed directory still exits 1 on a Stop event [R2]
not ok 14 - acceptance 5: node bin/aidlc.js hook verify-before-done started in a removed directory still exits 1 on a Stop event [R2]
  ---
  duration_ms: 388.076687
  type: 'test'
  location: '/home/admin1/t919/M3/tests/surface/hook-cwd-fail-closed.test.ts:150:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
      {
        status: 1,
    +   stderr: 'aidlc: ENOENT: x, uv_cwd\n',
    -   stderr: 'aidlc: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd\n',
        stdout: ''
      }
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
    status: 1
    stdout: ''
    stderr: |-
      aidlc: ENOENT: process.cwd failed with error no such file or directory, the current working directory was likely removed without changing the working directory, uv_cwd
      
  actual:
    status: 1
    stdout: ''
    stderr: |-
      aidlc: ENOENT: x, uv_cwd
      
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/admin1/t919/M3/tests/surface/hook-cwd-fail-closed.test.ts:152:10)
    Test.runInAsyncScope (node:async_hooks:227:14)
    Test.run (node:internal/test_runner/test:1402:25)
    Test.processPendingSubtests (node:internal/test_runner/test:974:18)
    Test.postRun (node:internal/test_runner/test:1542:19)
    Test.run (node:internal/test_runner/test:1467:12)
    process.processTicksAndRejections (node:internal/process/task_queues:104:5)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# Subtest: acceptance 5: node bin/aidlc.js -C <dir> hook production-gate started in a removed directory exits 2 with the --cwd refusal [R3]
ok 15 - acceptance 5: node bin/aidlc.js -C <dir> hook production-gate started in a removed directory exits 2 with the --cwd refusal [R3]
  ---
  duration_ms: 365.174335
  type: 'test'
  ...
# Subtest: acceptance 2: -C <existing dir> hook production-gate on PreToolUse is refused naming the process directory [R1] [R3]
ok 16 - acceptance 2: -C <existing dir> hook production-gate on PreToolUse is refused naming the process directory [R1] [R3]
  ---
  duration_ms: 3.495123
  type: 'test'
  ...
# Subtest: acceptance 2: an EACCES read of the process directory is refused with (EACCES) [R1]
ok 17 - acceptance 2: an EACCES read of the process directory is refused with (EACCES) [R1]
  ---
  duration_ms: 2.051951
  type: 'test'
  ...
# Subtest: acceptance 2: -C sub hook auto is refused naming the process directory, exit 2 [R1] [R3]
ok 18 - acceptance 2: -C sub hook auto is refused naming the process directory, exit 2 [R1] [R3]
  ---
  duration_ms: 1.97829
  type: 'test'
  ...
# Subtest: acceptance 2: -C <dir> hook verify-before-done on Stop is refused naming the process directory, exit 2 [R1] [R3]
ok 19 - acceptance 2: -C <dir> hook verify-before-done on Stop is refused naming the process directory, exit 2 [R1] [R3]
  ---
  duration_ms: 1.955336
  type: 'test'
  ...
# Subtest: acceptance 2: -C <dir> spec validate spec.md is refused naming the process directory, exit 1 [R1] [R3]
ok 20 - acceptance 2: -C <dir> spec validate spec.md is refused naming the process directory, exit 1 [R1] [R3]
  ---
  duration_ms: 1.941291
  type: 'test'
  ...
# Subtest: acceptance 2: an error with no code is refused with (unreadable) [R1]
ok 21 - acceptance 2: an error with no code is refused with (unreadable) [R1]
  ---
  duration_ms: 9.738091
  type: 'test'
  ...
# Subtest: acceptance 3: an empty value for -C is refused naming the process directory, which is read first [R2]
ok 22 - acceptance 3: an empty value for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 2.210479
  type: 'test'
  ...
# Subtest: acceptance 3: a whitespace-only value for -C is refused naming the process directory, which is read first [R2]
ok 23 - acceptance 3: a whitespace-only value for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.522026
  type: 'test'
  ...
# Subtest: acceptance 3: a path that names nothing for -C is refused naming the process directory, which is read first [R2]
ok 24 - acceptance 3: a path that names nothing for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.43712
  type: 'test'
  ...
# Subtest: acceptance 3: a path that names a file for -C is refused naming the process directory, which is read first [R2]
ok 25 - acceptance 3: a path that names a file for -C is refused naming the process directory, which is read first [R2]
  ---
  duration_ms: 1.943644
  type: 'test'
  ...
# Subtest: acceptance 3: a drive-relative value for -C is refused naming the process directory, which is read first [R2]
ok 26 - acceptance 3: a drive-relative value for -C is refused naming the process directory, which is read first [R2] # SKIP a Windows path form
  ---
  duration_ms: 0.133453
  type: 'test'
  ...
# Subtest: acceptance 3: a network path without a share for -C is refused naming the process directory, which is read first [R2]
ok 27 - acceptance 3: a network path without a share for -C is refused naming the process directory, which is read first [R2] # SKIP a Windows path form
  ---
  duration_ms: 0.087727
  type: 'test'
  ...
1..27
# tests 27
# suites 0
# pass 24
# fail 1
# cancelled 0
# skipped 2
# todo 0
# duration_ms 2277.141109
exit: 1
```
