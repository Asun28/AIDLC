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
