---
id: T0-HOOK-COMMAND-ROOT-2
title: "Acceptance 4 of tests/surface/hook-command-root.test.ts runs the rooted command under the Git Bash of the Git install on Windows, not the bash that PATH names first"
status: merged
branch: T0-HOOK-COMMAND-ROOT-2
worktree: D:\wt\AIDLC\T0-HOOK-COMMAND-ROOT-2
allow_paths:
  - tests/surface/hook-command-root.test.ts
  - specs/tasks/T0-HOOK-COMMAND-ROOT-2.md
dod_command: npm run typecheck && node --test tests/surface/hook-command-root.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. On win32 the test of acceptance 4 shall start every bash process it runs (the probe and the two commands) with one executable, the `bin/bash.exe` of the Git install, found from `git --exec-path` as the directory three levels above it; on every other platform it shall use `bash` from PATH.
  - R2. That test shall skip, with a reason that names what is missing, when Git or that bash cannot be found, or when a probe run under that bash with the test's own environment does not print, through `node -e`, a `CLAUDE_PROJECT_DIR` equal to the value the test set. It shall not skip for any other reason, and an assertion failure stays a failure.
  - R3. The three assertions of that test (the rooted command exits 0, the marker file exists, the relative command exits non-zero), its stub entry, its temporary directory whose path holds a space and its subdirectory stay as on main.
acceptance:
  - 1. From a PowerShell session on Windows where `Get-Command bash` names `C:\Users\<user>\AppData\Local\Microsoft\WindowsApps\bash.exe` (the WSL launcher, which has no `node`) and where that launcher's `bash -c 'exit 0'` exits 0, `node --test --test-reporter=tap tests/surface/hook-command-root.test.ts` passes with acceptance 4 run, not skipped (TAP line `ok` with no `# SKIP`). RED on main: the rooted bash child exits 127 with `/bin/bash: line 1: node: command not found` and the test runner exits 1. Output pasted in the attempt evidence. [R1] [dod arm 2]
  - 2. The same command from Git Bash passes with acceptance 4 run. [R1] [dod arm 2]
  - 3. The diff changes only acceptance 4 and the helpers it adds in that file: no other test, assertion or constant of the file changes, and no assertion of R3 is removed or loosened (reviewer-verified against the diff). [R2] [R3] [dod arm 2]
  - 4. Guard sweep in the attempt evidence, baseline and mutant outcome recorded for each. (a) With only the executable selection reverted to `bash` from PATH, in the session of acceptance 1 the node probe fails and acceptance 4 skips, which breaks the execution acceptance 1 requires even if the runner exits 0. (b) Separately, with a probe forced to succeed (status 0, no spawn error) but to print a different project directory, the intact comparison skips acceptance 4, and with only that comparison removed the run reaches the unchanged assertions. [R1] [R2] [dod arm 2]
  - 5. The typecheck is clean. [dod arm 1]
depends_on: []
budget: 40
tdd: true
forbid: [network, a change under src/ or docs/, another test file, skipping a test for a reason R2 does not name]
non_goals:
  - "a change of the wired hook command, init, doctor or .claude/settings.json"
  - "finding Git Bash through CLAUDE_CODE_GIT_BASH_PATH or the registry"
  - "a shared helper for other tests that start bash"
diagnosis:
  root_cause: "Acceptance 4 (`tests/surface/hook-command-root.test.ts:80-92` at db7d12e5) probes `bash -c 'exit 0'` and runs both commands through bare `bash`. From PowerShell on this machine `bash` resolves to the WSL launcher `WindowsApps\\bash.exe`: the probe passes, and the rooted command exits 127 with `node: command not found` before the entry runs. The test passed under Git Bash (the implementer's shell) and on the CI Windows shards, where PATH names Git's bash first."
  same_class: "Claude Code on Windows starts hook commands under Git Bash, which is what acceptance 4 models; the wired command and its behaviour are not at fault. `git --exec-path` is `C:/Program Files/Git/ucrt64/libexec/git-core` here (`mingw64/...` on other installs), so three levels up is the Git root, which holds `bin/bash.exe`."
sweep: "Main at db7d12e5. `git grep -n -E \"spawnSync\\('bash'\" -- tests` finds only `tests/surface/hook-command-root.test.ts` (the probe and the two commands of acceptance 4). `git grep -n -E 'bash\\.exe|exec-path' -- tests src` finds no helper that locates Git Bash."
hygiene: "Found by the integrated verification of goal g-20261130182054-2e3306 after PR 696 merged (goal in VERIFY_ARC at db7d12e5); the coordinator reports arc-failed with this card once it is registered. Codex (read-only, D6) agreed: a stricter skip alone would hide the test on a machine that has Git Bash. Test-only, so no changelog fragment (precedent T0-EXEC-TEST-PID-REUSE)."
doc_sync: none
---

# T0-HOOK-COMMAND-ROOT-2

## Deliverable
Acceptance 4 of `tests/surface/hook-command-root.test.ts` runs under the Git Bash of the Git install on Windows, so the DoD of T0-HOOK-COMMAND-ROOT passes from PowerShell on a machine where the WSL launcher is the first `bash` on PATH, and the test still runs there instead of skipping.

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/hook-command-root.test.ts
```
- Expected exit code: 0

## PR summary

### What
Acceptance 4 of `tests/surface/hook-command-root.test.ts` now starts the probe and the two commands with one bash executable. On win32 it is the `bin/bash.exe` of the Git install, found three levels above `git --exec-path`; on other platforms it is `bash` from PATH.

### Why / Intent
From PowerShell on Windows the first `bash` on PATH can be the WSL launcher, which has no `node`. The rooted command then exited 127 and the DoD of T0-HOOK-COMMAND-ROOT failed, although the wired hook command is correct.

### How / Behaviour
The test finds the executable, then runs a probe under it with the test's own environment. The probe must print, through `node -e`, the same `CLAUDE_PROJECT_DIR` that the test set. The test skips, with a reason that names what is missing, only when `git --exec-path` prints no path, Git Bash is not at the Git root, or the probe stdout is not that path. An exit status or spawn error does not cause a skip by itself; the three assertions are unchanged.

### System impact
Test-only. No change to `src/`, the wired hook command, init, doctor or `.claude/settings.json`.

### Security
No new input, secret or network access. The test starts only `git` and the bash of the local Git install.

### Tests and review
RED on 88ba9aed from PowerShell: `node: command not found`, 127 !== 0, runner exit 1. The same file now passes from PowerShell and from Git Bash with acceptance 4 run. R3 finding F1 (a skip on a non-zero probe status when the probe printed the correct path) is repaired in a second commit. The guard sweep is in the Attempt evidence table.

### Risk
Low. A Windows machine without Git Bash at the Git root now skips acceptance 4 with a named reason instead of running it under another bash.

### Ownership
Goal g-20261130182054-2e3306, repair card of T0-HOOK-COMMAND-ROOT.

### Docs
None. Test-only, so no changelog fragment.

## Attempt evidence

| Item | Evidence | Outcome |
|---|---|---|
| RED | 88ba9aed, PowerShell, `Get-Command bash` = `C:\Users\Admin\AppData\Local\Microsoft\WindowsApps\bash.exe`, `bash -c 'exit 0'` exit 0: `not ok 4`, `/bin/bash: line 1: node: command not found`, `127 !== 0`, `# fail 1`, runner exit 1 | fails for the right reason |
| 1 | Same PowerShell session, candidate: `ok 4 - acceptance 4: ... [R1]` (no `# SKIP`), `# pass 4`, `# fail 0`, `# skipped 0`, runner exit 0 | pass |
| 2 | Git Bash (`command -v bash` = `/usr/bin/bash`): `ok 4 - acceptance 4: ... [R1]` (no `# SKIP`), `# pass 4`, `# skipped 0`, runner exit 0 | pass |
| 3 | Diff: one file in tests, 16 insertions, 4 deletions against 88ba9aed, all inside acceptance 4 and its helper `bashExe`; the three assertions, stub entry, temp dir with a space and `src/deep` unchanged | for the reviewer |
| 4a | Guard: executable selection. Baseline (PowerShell): `ok 4`, no SKIP. Mutant (selection reverted to `bash` from PATH): `ok 4 ... # SKIP node under bash does not print CLAUDE_PROJECT_DIR`, `# skipped 1`, runner exit 0, so acceptance 1 (run, not skipped) fails | caught |
| 4b | Guard: `probe.stdout !== project`. Mutant probe forced to `{ error: undefined, status: 0, stdout: project + 'x' }`, comparison intact: `# SKIP node under C:\Program Files\Git\bin\bash.exe does not print CLAUDE_PROJECT_DIR`. Same mutant with only the comparison removed: `ok 4`, no SKIP, the assertions ran. With 4a also applied: `not ok 4`, `127 !== 0`, runner exit 1 | caught |
| 4 F1 | R3 F1: the first candidate also skipped on `probe.error` / `probe.status`; it is not equivalent. Counterexample: probe forced to `{ error: undefined, status: 1, stdout: project }` (right path, non-zero status). Baseline 038b3dd6: `# SKIP node under C:\\Program Files\\Git\\bin\\bash.exe does not print CLAUDE_PROJECT_DIR`, `# skipped 1`. Repaired: `ok 4`, no SKIP, the assertions ran | caught, repaired |
| 4 F1 same class | Git helper: `git` forced to the real exec path with `status: 1` and an `error`. Baseline 038b3dd6: `# SKIP git is not on PATH`. Repaired: `ok 4`, no SKIP. The helper now skips only when `git --exec-path` prints no path (`git` forced to `{ stdout: '' }`: `# SKIP git --exec-path printed no path`) or `bash.exe` is missing (not reachable here or on CI windows-latest). Probe with a spawn error and empty stdout still skips through the stdout comparison | caught, repaired |
| 5 | `npm run typecheck` clean (see DoD) | pass |
