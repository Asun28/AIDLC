---
id: T0-STRAY-LISTING-STALL
title: "The real-listing test of stray-processes.test.ts gives the real process listing 240 s instead of 60 s, so it passes in a Windows CI shard where the listing completes within 240 s (issue 973)"
status: merged
branch: T0-STRAY-LISTING-STALL
worktree: D:\wt\AIDLC\T0-STRAY-LISTING-STALL
allow_paths:
  - tests/infra/stray-processes.test.ts
  - specs/tasks/T0-STRAY-LISTING-STALL.md
dod_command: npm run typecheck && node --test tests/infra/stray-processes.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In tests/infra/stray-processes.test.ts, the runner of the test "the real listing shows this process and leaves it out of the report" shall call the real `run` with `timeoutMs` 240 000 and every other option unchanged.
  - R2. That runner shall keep its assertion that the `timeoutMs` `listProcesses` passed equals `PROCESS_LIST_TIMEOUT_MS`, and every other line of that test and every other test of the file shall stay as they are.
  - R3. A comment at that test shall state (a) that in a Windows CI shard the listing ran past 60 s while other rows ran up to 130 times slower than in another shard, with issue 973, and (b) that the test asserts the production budget and the rows, not the listing's time.
acceptance:
  - 1. The real-listing test passes; its runner passes `timeoutMs` 240 000 to `run` and asserts the received `timeoutMs` equals `PROCESS_LIST_TIMEOUT_MS`. [R1] [R2] [dod arm 2]
  - 2. Three runs of the Stall harness section, each with the revision, the SHA-256 of the test file and of the harness, the commands, both exit codes, the harness output and the test's `receipt:` line. RED, base file, hold 90 s - fails with `timedOut true`, about 60 000 ms and 0 output bytes, the CI signature of issue 973. GREEN, candidate, hold 90 s - passes with `timedOut false` and more than 90 000 ms. Bound, candidate, hold 270 s - fails with `timedOut true` at about 240 000 ms. [R1]
  - 3. No line under `src/` changes, and the comment makes statements (a) and (b) (reviewer-verified against the diff). [R2] [R3]
  - 4. The typecheck is clean. [dod arm 1]
depends_on: []
budget: 5
tdd: true
diagnosis:
  root_cause: "The test fails when a Windows shard delays the real listing past the test's 60 s bound; what delays it is not established. In run 48318316555, shard 3, the listing timed out at 60247 ms with 0 output bytes, and `doctor --json` (outside git, so no listing) then took 66870 ms in the same file process. In shard 2 of run 48310663451, which runs the same files from cli-inprocess.test.ts on, they took 533 ms and 1036 ms. Leading hypothesis: a slowdown of process starts and file I/O across the runner. Other rows of the failing run slowed too, with overlap not provable from flush times: web-devtools-guard rows on a scripted runner (most x28 to x132), accept-table acceptance 1 (x36). The two CPU-bound rows directly before the listing in the same process did not slow (x0.7, x0.9). Not excluded: contention from co-running build-atomic.test.ts (whole-project compilations, child starts, file writes) and cli-inprocess.test.ts. Against a WMI-specific block: no co-running file queries WMI or suspends, kills or floods processes; cli-inprocess runs the real doctor, as it does in passing shard 2. Settling evidence would be resource traces of a failing job or controlled Windows runs with and without those files."
  same_class: "The doctor child rows of the same file have 120 s (T0-DOCTOR-CHILD-TIMEOUT); `with --json` took 66.9 s of it in this run and passed, out of scope. A passing run shows a similar slowdown: run 48310663451 shard 3, T0-DONE-GOAL-TERMINAL acceptance 2 took 33392 ms against 1760 ms in run 48313305426 (x19). Other real-time bounds in Windows shards can meet such a delay: tests/infra/exec.test.ts tree-kill rows (issue 341)."
sweep: "Node 22.23.1 lib/internal/test_runner/runner.js:109-126 sorts the glob result of `tests/**/*.test.ts`, and lines 684-685 keep index % 4 === k - 1 for --test-shard=k/4; test.js:594-597 runs availableParallelism() - 1 files at once, 3 on a 4-vCPU runner. With Windows separators: main 9f300a19 has 416 files, stray-processes.test.ts at index 97, shard 2; plus tests/infra/card-family.test.ts (PR 972) at 98, shard 3; plus tests/infra/move-check.test.ts at 99, shard 4. Main shard 2 and PR 972 shard 3 differ only in their first 12 files: shard 3 holds bin-entry.test.ts and build-atomic.test.ts in place of infra/base-sync and infra/bounds. A local run of the first 29 files of PR 972 shard 3 at --test-concurrency=3 (16 cores) took 52 s; a listing every 2 s beside it took 0.5 to 0.9 s, so the CI delay does not reproduce locally."
forbid: [weakening or skipping a test to go green, a change under src/, a change to PROCESS_LIST_TIMEOUT_MS or to any assertion, a change to any other test of the file, a change to .github/workflows]
non_goals:
  - "finding what delays the listing in CI: the logs hold no resource figure, and the local run does not reproduce the delay"
  - "a retry of the listing: no evidence shows a hang that a fresh attempt would clear, and one longer attempt also tolerates a transient hang"
  - "rebalancing the CI shards, a change to ci.yml, and the doctor child bounds of the file"
hygiene: "Issue 973; earlier occurrence issue 359 and card T0-STRAY-LISTING-LOAD (10 s to 60 s). 240 s is a conservative policy choice, not a measured threshold: about 1.9 times the observed sequence of the timed-out listing and the next `doctor --json` (127 s); build-atomic.test.ts gives its child builds 240 s too. Prototype: base 9f300a19 plus 3 added and 1 deleted lines (diff SHA-256 f2cbf9f6...a9bc in the consensus folder); budget 5. Lessons checked (docs/LESSONS.md): T0-STRAY-LISTING-LOAD, T0-DOCTOR-CHILD-TIMEOUT. No behaviour of aidlc changes, so no changelog fragment."
doc_sync: none
---

# T0-STRAY-LISTING-STALL

Issue: 973

## Deliverable
The real-listing test passes when the real PowerShell listing completes within its 240 s allowance, and still asserts the 10 s production budget and the listing's rows; a listing that does not complete in 240 s still fails it.

## Context
PR 972 adds `tests/infra/card-family.test.ts`, which moves `stray-processes.test.ts` from shard 2 to shard 3. There the listing timed out at 60 s with 0 output bytes. The logs point to a delay of the whole runner in that run, not to a test that blocks WMI; the cause is not proven. The scripted rows of the file pin the production budget and the timeout text.

## Stall harness
Save the block below, from its first line to its last, as `stall.ps1` outside the worktree (LF line ends; the draft runs used SHA-256 `953360a730672ec1b0d3c1919edf6c03119bde53bea9ceb6f93c7e8d0cecc3fc`). Start `pwsh -NoProfile -File stall.ps1 -HoldSeconds <h>`, then after 3 s, in the checkout, `node --test --test-reporter=spec --test-name-pattern "the real listing shows" tests/infra/stray-processes.test.ts`. A suspended listing makes no progress and prints nothing. Check after the test that no harness process is left.

```powershell
# Stall harness of card T0-STRAY-LISTING-STALL. Usage, from outside the worktree, started before the test:
#   pwsh -NoProfile -File stall.ps1 -HoldSeconds <h>
#   node --test --test-name-pattern "the real listing shows" tests/infra/stray-processes.test.ts
# Finds the node.exe processes whose command line holds stray-processes.test.ts (the test runner) and their node.exe
# descendants (the test file process), waits for the first powershell.exe child of one of them, checks that its command
# line holds Win32_Process, suspends it with NtSuspendProcess for <h> s and resumes it with NtResumeProcess if it still
# runs; the finally block resumes it on any error or interrupt.
param([int]$HoldSeconds = 90, [int]$WaitSeconds = 60)
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public static class NtStall { [DllImport("ntdll.dll")] public static extern int NtSuspendProcess(IntPtr h); [DllImport("ntdll.dll")] public static extern int NtResumeProcess(IntPtr h); }'
$stamp = { (Get-Date).ToString('HH:mm:ss.fff') }
$deadline = (Get-Date).AddSeconds($WaitSeconds)
$tests = @()
while ($tests.Count -eq 0 -and (Get-Date) -lt $deadline) {
  $tests = @(Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" | Where-Object { $_.CommandLine -match 'stray-processes\.test\.ts' } | ForEach-Object { [int]$_.ProcessId })
  if ($tests.Count -eq 0) { Start-Sleep -Milliseconds 50 }
}
if ($tests.Count -eq 0) { "stall: no test process in $WaitSeconds s"; exit 1 }
"stall: test processes $($tests -join ', ') at $(& $stamp)"
$child = $null
while (-not $child -and (Get-Date) -lt $deadline) {
  foreach ($n in @(Get-Process -Name node -ErrorAction SilentlyContinue)) { if ($n.Parent -and $tests -contains $n.Parent.Id -and $tests -notcontains $n.Id) { $tests += $n.Id } }
  $child = Get-Process -Name powershell -ErrorAction SilentlyContinue | Where-Object { $_.Parent -and $tests -contains $_.Parent.Id } | Select-Object -First 1
  if (-not $child) { Start-Sleep -Milliseconds 10 }
}
if (-not $child) { "stall: no powershell child of $($tests -join ', ') in $WaitSeconds s"; exit 1 }
$suspended = $false
try {
  $suspended = [NtStall]::NtSuspendProcess($child.Handle) -eq 0
  $cmd = (Get-CimInstance Win32_Process -Filter "ProcessId = $($child.Id)").CommandLine
  if ($cmd -notmatch 'Win32_Process') { "stall: child $($child.Id) is not the listing"; exit 1 }
  "stall: suspended listing $($child.Id) at $(& $stamp)"
  Start-Sleep -Seconds $HoldSeconds
} finally {
  $child.Refresh()
  if ($child.HasExited) { "stall: listing $($child.Id) ended while suspended at $(& $stamp)" }
  elseif ($suspended) { [void][NtStall]::NtResumeProcess($child.Handle); "stall: resumed listing $($child.Id) at $(& $stamp)" }
}
```

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/stray-processes.test.ts
```
- Expected exit code: 0
- Assertion: every test of the file passes and the typecheck is clean; item 2 holds the harness runs.

## Draft evidence
| Check | Result |
|---|---|
| Run 48318316555, job 148353680094 (shard 3, PR 972) | listing `exit 1, timedOut true, 60247 ms, 0 output bytes`; `doctor --json` 66870 ms; cli-inprocess acceptance 1 158597 ms |
| Run 48310663451, job 148326631952 (shard 2, main) | listing `exit 0, timedOut false, 533 ms`; `doctor --json` 1036 ms; cli-inprocess acceptance 1 18452 ms |
| RED: base 9f300a19, test file SHA-256 20e6b4d0...f06b, harness 953360a7...c3fc, hold 90 s, Node 22.23.1 | test exit 1, `receipt: exit 1, timedOut true, 60195 ms, 0 output bytes`; harness exit 0, "listing ended while suspended" |
| GREEN: prototype (9f300a19 plus the prototype diff), test file df5b0d6e...00e3, same harness, hold 90 s | test exit 0, `receipt: exit 0, timedOut false, 90661 ms, 103759 output bytes`; harness exit 0, "resumed listing" |
| Bound: prototype, same harness, hold 270 s | test exit 1, `receipt: exit 1, timedOut true, 240210 ms, 0 output bytes`; harness exit 0, "listing ended while suspended" |
| Prototype, DoD command | exit 0; tsc clean; tests 22, pass 21, fail 0, skipped 1 (the POSIX-only row) |

## PR summary

### What
The real-listing test of `tests/infra/stray-processes.test.ts` gives the real process listing 240 s instead of 60 s. It still asserts the 10 s production budget and the listing's rows.

### Why / Intent
On Windows CI shard 3 of PR 972 the listing timed out at 60 s with 0 output bytes (issue 973). Other rows of that run also ran up to 130 times slower than in shard 2. The cause of the delay is not established, and it does not reproduce locally. A retry was the option not taken: no evidence shows a hang that a fresh attempt clears.

### How / Behaviour
The test's runner passes `timeoutMs` 240 000 to the real `run`. It keeps the assertion that `listProcesses` passed `PROCESS_LIST_TIMEOUT_MS`. A comment at the test states the CI delay and what the test asserts.

### System impact
Only one test file changes. No file under `src/` changes.
CLI/API/state compatibility: Not applicable: no interface change.
Performance and resource lifetime: a listing that hangs now holds the test file for up to 240 s instead of 60 s.
Concurrency and locking: Not applicable: no lock.

### Security
Permissions and trust boundaries: Not applicable: test code only.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none handled.
Dependency changes: Not applicable: none.

### Tests and review
A stall harness suspends the real PowerShell listing for a set time. With a 90 s hold the base fails at 60 s and the candidate passes. With a 270 s hold the candidate fails at 240 s.
Failure cases: a listing that does not end within 240 s still fails the test.
Evidence and verification limits: the DoD and the harness ran on Windows 11 with Node 22.23.1. The full suite, Linux and the CI shards run in CI only.

### Risk
Low: the change is one bound in one test.
Failure and detection: a listing slower than 240 s fails the test with its `receipt:` diagnostic.
Rollback and state recovery: revert the commit; no state is left.

### Ownership
Card T0-STRAY-LISTING-STALL, goal g-20261209145417-aeb536, issue 973.

### Docs
Not applicable: no behaviour of the tool changes.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | DoD arm 2, `node --test tests/infra/stray-processes.test.ts`; the diff changes `timeoutMs: 60_000` to `240_000` and keeps the `PROCESS_LIST_TIMEOUT_MS` assertion | tests 22, pass 21, fail 0, skipped 1 (POSIX-only row) |
| 2 | Stall harness runs below, harness SHA-256 953360a730672ec1b0d3c1919edf6c03119bde53bea9ceb6f93c7e8d0cecc3fc, Node 22.23.1 | RED, GREEN and Bound as the item states |
| 3 | `git diff dadd093e -- src` is empty; comment lines at the test | reviewer check |
| 4 | DoD arm 1, `npm run typecheck` | exit 0 |

Harness command, each run: `pwsh -NoProfile -File stall.ps1 -HoldSeconds <h>`, then after 3 s `node --test --test-reporter=spec --test-name-pattern "the real listing shows" tests/infra/stray-processes.test.ts`.

| Run | Revision, test file SHA-256 | Test | Harness |
|---|---|---|---|
| RED, hold 90 s | dadd093e (base), 20e6b4d0099180695d5b7bce4d8982fd63f929c074d8d0ac8be9f7e78a65f06b | exit 1, `receipt: exit 1, timedOut true, 60225 ms, 0 output bytes` | exit 0, "listing 32500 ended while suspended" |
| GREEN, hold 90 s | 9be2cd83, df5b0d6ec2df9d078a3a59c12f4338fd7707e1a2c446392c6d9992e82a1800e3 | exit 0, `receipt: exit 0, timedOut false, 90693 ms, 101938 output bytes` | exit 0, "resumed listing 29100" |
| Bound, hold 270 s | 9be2cd83, df5b0d6ec2df9d078a3a59c12f4338fd7707e1a2c446392c6d9992e82a1800e3 | exit 1, `receipt: exit 1, timedOut true, 240214 ms, 0 output bytes` | exit 0, "listing 25428 ended while suspended" |

Revision 9be2cd83 holds the test change. The later card-only commit leaves the test file unchanged.

Guard sweep:
| Guard | Loosened form | Result |
|---|---|---|
| listing bound `timeoutMs: 240_000` | a larger bound or none | the Bound run fails at 240 s; a looser bound would pass it at a 270 s hold |
| listing bound `timeoutMs: 240_000` | the old 60 000 | the RED run fails at 60 s under a 90 s hold |
