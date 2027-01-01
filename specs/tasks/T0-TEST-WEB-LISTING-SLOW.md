---
id: T0-TEST-WEB-LISTING-SLOW
title: "A slow process listing of the machine fails no test of web-devtools-cli.test.ts (issue 1804, first part)"
status: todo
branch: T0-TEST-WEB-LISTING-SLOW
worktree: D:\wt\AIDLC\T0-TEST-WEB-LISTING-SLOW
allow_paths:
  - tests/surface/web-devtools-cli.test.ts
  - specs/tasks/T0-TEST-WEB-LISTING-SLOW.md
dod_command: npm run typecheck && node --test tests/surface/web-devtools-cli.test.ts
requirements:
  - R1. On Windows, each test of tests/surface/web-devtools-cli.test.ts that runs a tool through the CLI shall get the answer to its process listing from the test, without a process.
  - R2. One test of that file shall run the real process listing of the machine with 240 s, assert that the code asked for `PROCESS_LIST_TIMEOUT_MS`, and find its own process in the rows that the run recorded.
  - R3. `PROCESS_LIST_TIMEOUT_MS` and each existing test and assertion shall stay unchanged.
acceptance:
  - 1. Attempt evidence on Windows with the harness below, which starts each listing 12 s later. RED - `acceptance 5` through the CLI fails on main with `the process listing after the tool call failed or could not be read`. GREEN - the whole file passes on the candidate. [R1] [R2]
  - 2. tests/surface/web-devtools-cli.test.ts :: `the real process listing`. It fails when the limit at the call of `listProcesses` changes, and when the run records no row. [R2] [dod arm 2]
  - 3. Each existing test of the file passes. [R3] [dod arm 2]
  - 4. Reviewer-verified against the diff - no existing assertion is removed or changed, and only the test file changes. [R3]
  - 5. Typecheck and tree checks pass. [R1] [dod arm 1]
depends_on: []
budget: 80
tdd: true
diagnosis:
  root_cause: "The first process listing of a CI runner takes about 4 s, and 13 to 14 s in about one run of ten. Until 2027-01-01T14:42Z the file ran in a shard where its listings took about 0.6 s each. A new test file then moved it to shard 5, and PR 1809 to shard 6, where its first listing is a slow first one. There 2 of 21 runs passed the production limit of 10 s."
  same_class: "The real listing of tests/infra/stray-processes.test.ts is as slow, and it has 240 s since issue 973. The probe of the session lock in src/delivery/web.ts also lists processes. Without rows it gives no start time and the command goes on, so it fails no test."
sweep: "On 18fb0838, 23 tests of the file run a tool through the CLI, and each makes two real listings, one for the session lock and one after the tool call. No other test file fails when a real listing is slow."
forbid:
  - a change below src/, .github/ or bench/
  - a change or removal of an existing assertion
non_goals:
  - The reason of a failed listing in the error text. Card T0-WEB-LISTING-REASON adds it.
  - The time of the first listing. The logs do not show whether the start of PowerShell, the CIM module or the query takes it.
  - A status call of a test that takes more than its limit of 15 s.
---

# T0-TEST-WEB-LISTING-SLOW

## Deliverable
A Windows CI runner with a slow first process listing passes tests/surface/web-devtools-cli.test.ts.

## Decisions
Decision D40 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. First part of issue 1804. PR text: `Refs #1804`; the second card closes it.

- The tests through the CLI prove how arguments reach the tool, and none of them reads a row of the listing. So a fixed answer takes nothing from them.
- The answer replaces `spawn` in the test, because the CLI gives `webDeps` no runner of a test. Only node and git still start, so a listing by another program does not start either.
- The real listing keeps one test. It asserts the limit that the code asks for and gives the machine 240 s, as the test of issue 973 does.
- No changelog fragment: only tests change, as in T0-STRAY-LISTING-STALL.

## Slow listing harness
Save the block as `slow-listing.mjs` outside the worktree. RED, with main: `node --import <file URL> --test --test-name-pattern "acceptance 5: through the CLI" tests/surface/web-devtools-cli.test.ts`. GREEN, with the candidate: the same without the pattern.

```js
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
const { spawn } = childProcess;
childProcess.spawn = (c, a, o) => spawn(c, String(c).endsWith('powershell.exe') ? [...a.slice(0, -1), `Start-Sleep -Seconds 12; ${a.at(-1)}`] : a, o);
syncBuiltinESMExports();
```

## Attempt evidence
Windows 11, Node 22.23.1. Harness: `slow-listing.mjs` above, SHA-256 `56c9ff4c337a21b389e6e3323cdebcaa1de13ca377a12e08f11622cfe358fe49`. Test file SHA-256: `a71d2612925321788ea5fc1413b844701b88ccc9fec6f264addd0b0a84e119d5` on main 2e7339b7, `275ebe4745082e0a67669d1640a4ad2796d0f3d0e46b09c61c4a101be0a0afbe` on the candidate (97755834).

| Item | Proof | Result |
|---|---|---|
| 1 | RED: the command of the harness section on 2e7339b7 | exit 1, tests 1, fail 1: `the process listing after the tool call failed or could not be read` |
| 1 | GREEN: the same without the pattern on 97755834 | exit 0, tests 70, pass 70; the real listing test took 25.8 s |
| 1 | a preload that logs each `spawn` of the whole file on c815b2d6 | 72 node, 2 powershell.exe (both of `the real process listing`), no git |
| 2 | `the real process listing` with `2 * PROCESS_LIST_TIMEOUT_MS` at the call in src/probes/processes.ts, then with `[]` for the rows in `callTool` | each fails this test and no other |
| 3 | DoD arm 2 on the candidate | exit 0, tests 70, pass 70 |
| 4 | `git diff origin/main` | reviewer check: 44 added and 10 deleted lines in one test file |
| 5 | DoD arm 1 | exit 0 |

Inherited git settings (finding F1 of R3 decision 1). Three tests of the file ran, `the real process listing` one of them, with one setting at a time:
| Setting | 8faf9912 | 97755834 |
|---|---|---|
| `GIT_DIR`; `git_dir` | git makes a repository outside the fixture | none is made |
| `GIT_CONFIG_COUNT` that git refuses; `HOME` or `XDG_CONFIG_HOME` with an unreadable git config | 3 tests fail | 3 tests pass |

The RED receipt names `acceptance 5` on main. It fails only with the harness: without it a fast PC passes on main and on the candidate.

Guard sweep, each form alone; the forms of the wrapper ran on c815b2d6, and the later change does not touch it:
| Guard | Loosened form | Result |
|---|---|---|
| `c === process.execPath` in the wrapper | removed | 23 tests through the CLI fail |
| `c === 'git'` in the wrapper | removed | equivalent: the CLI starts git with `spawnSync`, which the wrapper does not replace; the log shows no `spawn` of git |
| `process.platform !== 'win32'` in the wrapper | removed | equivalent on Windows; not run on Linux and macOS, where `ps` would get a JSON answer |
| the answer of the wrapper | the real `spawn`, with the harness | `acceptance 5` fails |
| `.finally` that restores `spawn` | removed | `the real process listing` fails |
| `timeoutMs: 240_000` | the limit of the code, with the harness | `the real process listing` fails |
| `/^GIT_/i` | without `i` | with `git_dir` set, git makes a repository outside the fixture |
| `HOME`; `XDG_CONFIG_HOME` | not set, each alone | 3 tests fail with the setting of the table above |
