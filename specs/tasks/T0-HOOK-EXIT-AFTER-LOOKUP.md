---
id: T0-HOOK-EXIT-AFTER-LOOKUP
title: "bin/aidlc-hook.js ends its process only when the git lookup it started has ended, so no git process outlives a hook event"
status: merged
branch: T0-HOOK-EXIT-AFTER-LOOKUP
worktree: D:\wt\AIDLC\T0-HOOK-EXIT-AFTER-LOOKUP
allow_paths:
  - src/hooks/entry.ts
  - tests/surface/hook-exit-after-lookup.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-HOOK-EXIT-AFTER-LOOKUP.md
  - specs/tasks/T0-HOOK-EXIT-AFTER-LOOKUP.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/hook-exit-after-lookup.test.ts tests/infra/bin-entry.test.ts tests/surface/bench.test.ts tests/surface/hook-cwd-fail-closed.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/hook-wiring-local.test.ts tests/surface/init-no-package.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/mirror.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `main` (`src/hooks/entry.ts`) shall end by setting `process.exitCode` to the exit code of its result and returning, and shall hold no call of `process.exit`, so that the process of `node bin/aidlc-hook.js` ends only when the repository lookup that entry started (`prefetchRepoIdentity`, `bin/aidlc-hook.js:19`) has ended, which is when its git process has exited and its two output streams are closed, or when the lookup has been ended at its bound of 120 seconds.
  - R2. For every event the exit code, stdout and stderr of `bin/aidlc-hook.js` shall stay what they are on main. `aidlc hook auto` and `aidlc hook <name>` (`src/cli/main.ts`), which start no asynchronous lookup, shall not change.
  - R3. `docs/OPERATIONS.md`, Hooks section, a new paragraph placed right after the paragraph that starts `When the hook entry asks git (card T0-HOOK-GIT-PREFETCH)`, which stays as on main word for word (`tests/surface/hook-git-prefetch.test.ts`, acceptance 5 of T0-HOOK-GIT-PREFETCH, requires it unchanged), shall state (a) that the process of `bin/aidlc-hook.js` ends only when that lookup has ended, on every event, because `main` sets the exit code and returns (card T0-HOOK-EXIT-AFTER-LOOKUP); (b) that before this card the process could end while git was still running with the event's directory as its working directory, and that on Windows that directory then could not be removed for some tens of milliseconds (issue 645); (c) that an event whose guards do not use that lookup therefore waits until it has ended, at most the 120 seconds of the Setup section when git does not answer; (d) that `aidlc hook auto` and `aidlc hook <name>` start no early lookup and end as before.
  - R4. `changelog.d/T0-HOOK-EXIT-AFTER-LOOKUP.md` shall state that the process of `bin/aidlc-hook.js` ends only when the git lookup it started has ended, where before it could end first and leave git running in the working directory, which on Windows kept that directory from being removed for a short time, and that the exit code, stdout and stderr of every event are unchanged.
acceptance:
  - 1. `tests/surface/hook-exit-after-lookup.test.ts`, new file. Each test runs `node bin/aidlc-hook.js` with `spawnSync` in a directory of `tmpDir`, under a preload of the test that replaces the `spawn` of `git` in that process by a stand-in, a `node -e` child that waits 1500 ms, then writes a marker file and exits 128 with no output; a `spawnSync` of `git` is not replaced (`tests/surface/hook-git-prefetch.test.ts` has such a preload). One test for each route by which `main` ends on main without having waited for the lookup, (a) `hookNamesFor` throws, a `PreToolUse` event whose `tool_name` is `{"toString":1,"valueOf":1}`, exit 2 and the block line of card T0-HOOK-ENTRY-FAIL-CLOSED on stderr; (b) the settlement throws on `PreToolUse`, an event with `tool_name` `Read` and `"cwd":{}`, exit 2 and that block line; (c) the settlement throws on another event, a `Stop` event with `"cwd":{}`, exit 0 and one stderr line that starts `[aidlc hook] ` and does not hold `the hook could not decide`; (d) no guard reads the event, `{"hook_event_name":"Notification"}`, exit 0 with no output; (e) the event's directory is not the process directory, a `PreToolUse` Bash event `npm test` whose `cwd` is a second directory of `tmpDir`, exit 0 with no output. Each test asserts the exit code, stdout and stderr named here and then that the marker file exists when `spawnSync` has returned. RED on main for each of the five at the marker assertion, with its other assertions passing there. [R1] [R2] [dod arm 3]
  - 2. Same file, kept behaviour, passing on main too. Under the same preload a `PreToolUse` Bash event `npm test` whose `cwd` is the process directory, for which `main` waits on main (`settleRepoIdentity`), exits 0 with no output, and the marker file exists. [R2] [dod arm 3]
  - 3. `git diff origin/main...HEAD --stat -- tests/` lists only the new file. The thirteen test files that run `bin/aidlc-hook.js`, all named in the DoD, pass with no line changed, and `tests/surface/hook-entry-fail-closed.test.ts` keeps its removal without a retry. [R2] [dod arm 3]
  - 4. Guard sweep in the attempt evidence. With `process.exit(result.exitCode)` put back as the last statement of `main`, the five tests of item 1 fail at the marker assertion and the test of item 2 passes; the statement is then restored. [R1] [dod arm 3]
  - 5. The attempt evidence gives the loop of the diagnosis on the candidate, run by the coordinator with the scripts of the diagnosis beside 16 CPU-bound processes and with `git` resolved to the launcher `Git/cmd/git.exe`. (i) `tests/surface/hook-entry-fail-closed.test.ts` run 8 times, with the number of runs that fail with `EBUSY` (main, 5 of 8). (ii) For the entry runs of its acceptance 4 test and of its acceptance 2 (R3 F1) test, 30 or more runs each, with the number of runs in which a git child was alive when the entry process ended and the number of refused removals (main, alive in 21 of 30 and 20 of 36, refused in 11 and 10). Expected on the candidate, 0 in each. (iii) The median time of an entry run on the machine at rest, 60 runs before and 60 after the change (reviewer-verified). [R1] [R2]
  - 6. `npm run bench -- --check` passes on the candidate, its output pasted in the attempt evidence. [R2]
  - 7. `docs/OPERATIONS.md` states the four statements of R3 in the new paragraph it names, right after the T0-HOOK-GIT-PREFETCH paragraph, with no other sentence of the file changed, and `changelog.d/T0-HOOK-EXIT-AFTER-LOOKUP.md` holds one line in the form of `changelog.d/README.md` that states R4 (reviewer-verified against the diff). [R3] [R4] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 130
tdd: true
diagnosis:
  root_cause: "`main` (`src/hooks/entry.ts:150`) ends the process with `process.exit(result.exitCode)` on every route, also on the routes that never waited for the repository lookup `bin/aidlc-hook.js:19` started (`prefetchRepoIdentity`). Those routes are a throw of `hookNamesFor` (`:130`), a `settleRepoIdentity` that throws on a `cwd` that is not a string or returns at once for a `cwd` that is not the process directory (`:132`, `src/state/paths.ts:190-191`), and an event no guard reads (`:130`). Under load git is then still running, with the event's directory as its working directory, and nothing waits for it. On Windows a caller that sees the entry end and removes that directory at once gets `EBUSY ... rmdir`. Measured beside 16 CPU-bound processes, the removal was refused in 30 of the 66 entry runs in which a git child was alive when the entry ended, and in none of the 196 runs in which none was."
  same_class: "`bin/hook-load-failure.js:35` sets `process.exitCode` for this reason (card T0-HOOK-LOAD-FAIL-CLOSED, lesson of 2026-11-26), so a module load failure on `PreToolUse` already waits for the lookup. One member stays. When the entry module fails to load on any other event, `failHookLoad` rethrows and the uncaught error ends the process at once with exit 1 while the lookup runs (measured, one git child alive at that exit). No test removes a directory right after such a run, `tests/surface/hook-load-fail-closed.test.ts` passed 4 of 4 runs under the load that failed `hook-entry-fail-closed.test.ts` in 5 of 8, and a later end of that process changes what it prints, so it is a non-goal and a follow-up issue. `aidlc hook auto` and `aidlc hook <name>` start no asynchronous lookup (`git grep -n prefetchRepoIdentity -- src bin` finds the one call, in `bin/aidlc-hook.js`), so their `process.exit` (`src/cli/main.ts:1746`, `:1753`) leaves no process."
sweep: "Main at 0f82557b. `main` is called by `bin/aidlc-hook.js:31` alone; `tests/infra/bin-entry.test.ts:216` writes a module of its own, and no test or bench file stubs `process.exit` around it. `main` has two `catch` blocks. The one around `settleRepoIdentity` (`src/hooks/entry.ts:133-137`) rethrows on `PreToolUse` and swallows on every other event, and the outer one (`:140-147`) turns every throw into a result, so every route reaches the last statement and none ends the process before it. What keeps the process of `bin/aidlc-hook.js` alive after `main` returns is the lookup's child and its two output streams (`src/state/paths.ts:128-180`). The lookup's timer is unreferenced (`:176`) and ends the child at 120 seconds, stdin has ended or was never read (`readStdin`, `src/hooks/entry.ts:111-120`), and the guards and the lease heartbeat are synchronous. Prototype in a copy of the tree outside the repository, with that one statement changed. The thirteen test files that run `bin/aidlc-hook.js` passed (153 tests, 147 pass, 0 fail, 6 skipped), the six events of items 1 and 2 and stdin that is not JSON gave the exit code, stdout and stderr of main, and with a git stand-in of 1.5 s no removal was refused in 9 entry runs where main refused 7 of 9. Measurements of the diagnosis on Windows 11, Node 22.23.1, git 2.56.1 and 16 logical CPUs. Without added load, 1 refused removal in 380 entry runs of the routes of item 1. Beside 16 CPU-bound processes, with `git` resolved to the launcher `Git/cmd/git.exe` a git child was alive when the entry ended in 55 of 96 runs and the removal was refused in 29, and with `Git/ucrt64/bin/git.exe` it was alive in 11 of 111 and refused in 1. For an event whose lookup `main` waits for, 0 alive and 0 refused in 55 runs. At the commit before PR 644 (4d52b8f3), with the launcher, alive in 14 of 30 and refused in 8, against 21 of 30 and 11 on main in the same window, so PR 644 did not bring the failure. `tests/surface/hook-entry-fail-closed.test.ts` under that load failed with `EBUSY` in 5 of 8 runs on main and in 7 of 8 at 4d52b8f3. A refused removal became possible after 35 to 61 ms at the median and 137 ms at most. Ruled out, a scanner or indexer that holds the new directory (0 refused in 400 removals of a new git repository with no entry run, and 0 in 105 runs of `aidlc hook auto` in one). Docs, `git grep -n -i -E 'prefetch|early lookup' -- docs/OPERATIONS.md docs/ARCHITECTURE.md` finds `docs/OPERATIONS.md:91` and `:431` and `docs/ARCHITECTURE.md:14`, and none says when the entry process ends, so no sentence becomes false. No card of an open goal lists `src/hooks/entry.ts`; T0-RECLAIM-ROOT-FOLDERS and T1-WEB-DOCS also list `docs/OPERATIONS.md`, and the second card to ship syncs its base."
forbid:
  - network
  - "a change of a guard's decision or of what an event prints"
  - "a change of `src/state/paths.ts`, of a file under `bin/` or of an existing test file"
non_goals:
  - "the exit of `bin/aidlc-hook.js` when its entry module fails to load on an event other than `PreToolUse`, where the uncaught error of `failHookLoad` ends the process at once, as on main (follow-up issue)"
  - "the `process.exit` of `aidlc hook auto` and `aidlc hook <name>` (`src/cli/main.ts`), which start no asynchronous lookup"
  - "a retry in the removal of `tests/surface/hook-entry-fail-closed.test.ts`, which would hide a process the entry leaves in the directory"
  - "ending the git of the lookup when `main` returns instead of waiting for it, since through the launcher of Git for Windows the child that would be ended is not the process that holds the directory"
  - "one lookup for each hook process and the time a hook waits when git does not answer (issue 667)"
hygiene: "Issue 645, diagnosed on 2026-11-29 with the `diagnose` skill. The loop is `tests/surface/hook-entry-fail-closed.test.ts` beside 16 CPU-bound processes with `git` resolved to the launcher of Git for Windows. The harness, the stand-ins and the result files of the diagnosis lie outside the repository, in the scratch directory of the session that diagnosed it, and the closing comment of issue 645 gives the method and the numbers. Before the first R3, run every test file that reads `docs/OPERATIONS.md` (lesson of 2026-11-11, T0-RELEASE-OP-REISSUE), read `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md` (lesson of 2026-11-29, T0-CLOSE-LEFTOVER-DIR), and check the sentences of R3 point by point against `src/hooks/entry.ts`, `bin/aidlc-hook.js` and `src/state/paths.ts` (lessons of 2026-11-28, T0-LESSON-ACTIVE-VIEW, and of 2026-11-11, T0-RELEASE-REPORT-STEP). The comment of `main` that says an event no guard handles never waits for the lookup (`src/hooks/entry.ts:128-129`) is corrected with the change, since the process now waits for the lookup to end. If a test of the DoD fails or runs to its timeout with the change, stop and report it, and change no existing test."
doc_sync: none
---

# T0-HOOK-EXIT-AFTER-LOOKUP

## Deliverable
Issue 645. `main` of the hook entry sets the exit code and returns where it called `process.exit`, so the process of `bin/aidlc-hook.js` ends only when the git lookup it started has ended. No git process is left in the event's directory when the entry has ended, which on Windows kept a caller from removing that directory. The exit code, stdout and stderr of every event stay as they are.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/hook-exit-after-lookup.test.ts tests/infra/bin-entry.test.ts tests/surface/bench.test.ts tests/surface/hook-cwd-fail-closed.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/hook-wiring-local.test.ts tests/surface/init-no-package.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/mirror.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
`main` in `src/hooks/entry.ts` now sets `process.exitCode` and returns. It does not call `process.exit`.

### Why / Intent
Issue 645. The hook process could end while its git lookup still ran in the event's directory. On Windows, that directory then could not be removed for a short time.

### How / Behaviour
The process of `bin/aidlc-hook.js` ends only when the git lookup has ended or reached its 120-second bound. The exit code, stdout and stderr of every event do not change.

### System impact
An event whose guards do not use the lookup now waits for git to end. `aidlc hook auto` and `aidlc hook <name>` do not change.

### Security
No guard decision changes. A blocked `PreToolUse` call still exits 2 with the same block line.

### Tests and review
A new test file has five RED routes and one kept route, each with a git stand-in of 1.5 seconds. The thirteen hook test files pass with no line changed. Under CPU load, the issue 645 loop found no `EBUSY` failure and no git process alive at exit.

### Risk
Low. A git that does not answer can hold a hook event for up to 120 seconds, the bound that already applies.

### Ownership
Card T0-HOOK-EXIT-AFTER-LOOKUP, goal g-20261129115353-95efe8.

### Docs
`docs/OPERATIONS.md`, Hooks section, gets a new paragraph right after the paragraph on the early git lookup. That paragraph stays as on main. A changelog fragment records the change.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/hook-exit-after-lookup.test.ts`, routes (a) to (e). RED at 330c135073fdd7a6a08528c022956d23e6168516 (the fix of `src/hooks/entry.ts` reverted in the working tree): 5 of 5 failed at the marker assertion (`the git lookup was still running when the hook entry process ended`, expected true, actual false), so the exit code, stdout and stderr assertions passed before it | pass |
| 2 | Same file, acceptance 2 test: passed on the pre-fix code in the same RED run (1 pass, 5 fail) and passes on the candidate | pass |
| 3 | `git diff --stat origin/main...HEAD -- tests/` lists only `tests/surface/hook-exit-after-lookup.test.ts` (120 insertions). The thirteen hook test files of the DoD pass unchanged; DoD run: exit 0; typecheck clean, check:tree 102 pass, card tests 163: 157 pass, 0 fail, 6 skipped | pass |
| 4 | Guard sweep, below | pass |
| 5 | Diagnosis loop on the candidate fa243152, run by the coordinator on 2026-11-30 beside 16 CPU-bound processes with `git` resolved to `Git/cmd/git.exe`, section "Acceptance 5" below. (i) `EBUSY` in 0 of 8 runs of `tests/surface/hook-entry-fail-closed.test.ts` (main 5 of 8). (ii) Acceptance 4 route: a git child alive at the exit in 0 of 60 runs, 0 refused removals (main 21 of 30, 11). Acceptance 2 (R3 F1) route: 0 of 60, 0 refused (main 20 of 36, 10). (iii) Median entry time at rest, 60 runs before and 60 after: 239 ms and 242 ms on the acceptance 4 route, 233 ms and 235 ms on the acceptance 2 (R3 F1) route. Repeated with 32 CPU-bound processes: the before code failed on each measure and the candidate gave 0 on each | (i) and (ii) pass, 0 on each; (iii) reviewer verifies |
| 6 | `npm run bench -- --check`, output below | pass |
| 7 | `docs/OPERATIONS.md`: a new paragraph right after the T0-HOOK-GIT-PREFETCH paragraph, which is as on origin/main word for word, states R3 (a) to (d). `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md` shows one added paragraph and one added blank line, no other line. `changelog.d/T0-HOOK-EXIT-AFTER-LOOKUP.md` holds one line that states R4 | reviewer reads the diff |
| 8 | `npm run typecheck` and `npm run check:tree` in the DoD | pass |

Guard sweep. The change adds one guard: `process.exitCode = result.exitCode` in place of `process.exit(result.exitCode)` as the last statement of `main`. Loosened form: `process.exit(result.exitCode)` put back as the last statement, which is the pre-fix code of the RED run above. The five tests of item 1 failed at the marker assertion, and the test of item 2 passed. The statement was then restored (`git apply` of the fix diff), and the working tree was clean.

Item 6, `npm run bench -- --check` on the candidate (exit 0):

```
ok   hook.pre-bash        [src] modules 114/109  depBytes 854k/853k  startFsCalls 1/113 (other entry)  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.pre-edit        [src] modules 114/109  depBytes 854k/853k  startFsCalls 1/113 (other entry)  fsCalls 9/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.prompt          [src] modules 115/110  depBytes 854k/853k  startFsCalls 1/113 (other entry)  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 258/258  | deps zod 854k
ok   hook.stop            [src] modules 118/113  depBytes 854k/853k  startFsCalls 1/113 (other entry)  fsCalls 8/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.stop.200-goals  [src] modules 118/113  depBytes 854k/853k  startFsCalls 1/113 (other entry)  fsCalls 208/409  fsBytesRead 310k/307k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   cli.start            [src] modules 260/254  depBytes 1.27M/1.27M  startFsCalls 1/113 (other entry)  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet
```

Amendment (revision 1, commit b2ed5bcd, `aidlc card amend`, owner's choice of option a). Attempt 1 failed because R3 put the four sentences at the end of the T0-HOOK-GIT-PREFETCH paragraph. `tests/surface/hook-git-prefetch.test.ts` acceptance 5 requires that paragraph unchanged. The amended R3 and acceptance 7 put the sentences in a new paragraph right after it, and attempt 2 does so. The branch took origin/main by a merge, with no conflict. The 83 test files that read `docs/OPERATIONS.md`: 2135 tests, 2122 pass, 0 fail, 13 skipped.

### Acceptance 5, the diagnosis loop on the candidate

Run by the coordinator on 2026-11-30 from 09:37Z to 09:51Z. Windows 11 Pro 10.0.26300, Intel i7-11850H (8 cores, 16 logical CPUs), mains power, Balanced power plan, Node 22.23.1, git 2.56.1.windows.1. Other agent sessions ran on the machine: before each window the CPU load was 11 % to 31 %, with 6 to 9 other node processes.

Code that ran:
- Candidate: fa243152df93b3c62c59e12c3216b5e4a5a0a00e. (i) and (ii) ran the worktree `D:\wt\AIDLC\T0-HOOK-EXIT-AFTER-LOOKUP`, clean at that commit. (iii) ran a `git archive` copy of that commit.
- Before: b2ed5bcd6af3fd45bd10b3994a5f3a1e79557f02, the origin/main commit the candidate merged (`git merge-base HEAD origin/main`), as a `git archive` copy. `git diff b2ed5bcd fa243152 --stat -- src bin` lists only `src/hooks/entry.ts`.
- The copies have a junction `node_modules` to `D:\Projects\AIDLC\node_modules` and no `dist/`. `AIDLC_ENTRY_DEBUG=1` printed `target=...\src\hooks\entry.ts reason=no-dist` for the worktree and for each copy.

Git check. Each window put `C:\Program Files\Git\cmd` first on `PATH`. `harness.cjs --path cmd` and `loop-testfile.cjs ... cmd` then drop the `Git/ucrt64`, `Git/usr` and `Git/mingw64` entries, as in the diagnosis. `gitcheck.cjs`, run in each window with that environment, printed `where git` with one line, `C:\Program Files\Git\cmd\git.exe`. Each of the 264 harness result lines reports `"git":"C:\\Program Files\\Git\\cmd\\git.exe"`. `probe-check.cjs` showed that the exit probe counts the lookup: 1 git start in each of 4 entry runs of the before code under load.

Burners. Window B is the result of record: 16 `node burn.cjs 900` started from Git Bash in the background, as `window4.sh` and `window5.sh` of the diagnosis start them (Windows pids 30588 25524 2272 28952 1124 12844 30540 7828 30216 27704 6400 25768 30692 29212 28860 9744). The CPU load was 100 % during the window. After (ii) the window checked that each pid was `node.exe` running `burn.cjs` of the scratch folder, then stopped it by pid: 16 stopped, 0 `burn.cjs` processes left. Window A ran before it, with 16 burners started by PowerShell `Start-Process -WindowStyle Hidden`. Window C ran after it, with 32 burners started from Git Bash. Both were stopped the same way: 16 and 32 stopped, 0 left.

Results of (i) and (ii). "Before" is b2ed5bcd run in the same window, a control the card does not ask for. "Main" is the number in the card, from the diagnosis of 2026-11-29.

| Measure | Main (card) | Candidate, B, 16 burners | Before, B, 16 burners | Candidate, C, 32 burners | Before, C, 32 burners |
|---|---|---|---|---|---|
| (i) test file runs that fail with `EBUSY` | 5 of 8 | 0 of 8 | not run | 0 of 8 | 2 of 8 |
| (i) time of one test file run | 7 to 10 s | 3 s | not run | 5 to 8 s | 5 to 6 s |
| (ii) acceptance 4 route (`acc4`): git child alive at the exit | 21 of 30 | 0 of 60 | 0 of 60 | 0 of 60 | 29 of 60 |
| (ii) `acc4`: refused removals | 11 | 0 | 0 | 0 | 8 |
| (ii) acceptance 2 (R3 F1) route (`r3f1`): git child alive at the exit | 20 of 36 | 0 of 60 | 5 of 60 | 0 of 60 | 33 of 60 |
| (ii) `r3f1`: refused removals | 10 | 0 | 4 | 0 | 6 |
| (ii) median entry time of each 30-run block, `acc4` / `r3f1` | 1395 / 1220 ms | 455, 490 / 477, 476 ms | 478, 454 / 508, 488 ms | 740, 720 / 756, 882 ms | 755, 801 / 754, 820 ms |

Window A, 16 hidden burners: (i) 0 of 8 on the candidate; (ii) candidate 0 of 60 alive and 0 refused on each route, before 0 of 60 alive and 0 refused on each route. Every refused removal of the before code was `rmdir .`, the working directory of the entry, in a run with a git child alive at the exit. The candidate's exit codes were those of main on every run: 0 on `acc4`, 2 on `r3f1`.

The 16-burner load of this machine on 2026-11-30 slowed the entry less than the load of the diagnosis: a test file run took 3 s against 7 to 10 s, and the median entry run 454 to 508 ms against 1220 to 1395 ms. Under it the before code had a git child alive at the exit in 5 of 240 runs (windows A and B), so 16 burners alone did not bring back the rates of main. With 32 burners a test file run took 5 to 8 s, as in the diagnosis. The before code then failed on each measure, and the candidate gave 0 on each.

Results of (iii), at rest with no burner. One entry run per `harness.cjs` call, 60 runs of each version on each route, before and candidate in ABBA order, `git` through the launcher, no probe. The CPU load samples, every 10 rounds, were 10 % to 37 %, with 6 other node processes throughout.

| Route | Before b2ed5bcd: median (p10, p90), min, max | Candidate fa243152: median (p10, p90), min, max |
|---|---|---|
| `acc4`, Stop with `"cwd":{}`, exit 0 | 239 ms (216, 287), 207, 426 | 242 ms (220, 291), 208, 404 |
| `r3f1`, PreToolUse Read with `"cwd":{}`, exit 2 | 233 ms (216, 305), 209, 395 | 235 ms (219, 303), 210, 425 |

Commands. `S` is the scratch folder `C:\Users\Admin\AppData\Local\Temp\claude\ba6303180ca8049b\225a5b1e-5bbd-4f9b-8464-6a207244122b\scratchpad\diag645-candidate`, outside the worktree.

```
git -C D:/wt/AIDLC/T0-HOOK-EXIT-AFTER-LOOKUP archive b2ed5bcd6af3fd45bd10b3994a5f3a1e79557f02 | tar -x -C $S/before
git -C D:/wt/AIDLC/T0-HOOK-EXIT-AFTER-LOOKUP archive fa243152df93b3c62c59e12c3216b5e4a5a0a00e | tar -x -C $S/cand
cmd /c "mklink /J before\node_modules D:\Projects\AIDLC\node_modules"    (the same for cand, in S)
pwsh -NoProfile -File $S\load-window.ps1          (window A)
bash $S/window-b.sh b                             (window B)
bash $S/window-c.sh c32 32                        (window C)
pwsh -NoProfile -File $S\rest-timing.ps1 a        (iii)
```

Inside each window, with `PATH` as above (`<root>` is the worktree or `$S/before`):

```
node $S/gitcheck.cjs D:/wt/AIDLC/T0-HOOK-EXIT-AFTER-LOOKUP $S/before
node $S/loop-testfile.cjs <root> tests/surface/hook-entry-fail-closed.test.ts 8 cmd "<label>"
node $S/harness.cjs <root> acc4 30 --seconds 240 --path cmd --probe --label "<label>"    (2 rounds, then r3f1 the same)
node $S/harness.cjs $S/before|$S/cand acc4|r3f1 1 --path cmd --label "<before|cand> rest a i=<n>"    ((iii), 60 rounds)
```

sha256 of each script. The first four are byte for byte the scripts of the diagnosis given in the issue 645 comment.

| Script | sha256 |
|---|---|
| `harness.cjs` | 8c7ad5b4ac6abdd7b35993ca77096be6aa03cba9aa0f088846df3962e226b468 |
| `exit-probe.cjs` | d7c93fe75e5b00eb6c5c68464e1797ef3e887a1ae3d0288bb75a1bc458f8049f |
| `loop-testfile.cjs` | 3501602f8d0b081eb10950404d849322faec0aa07d8a6c2cf0a8ecf951cc440a |
| `burn.cjs` | d8ea6bd9886fd6880b87bcb6e5fd018c05eea556d9874b8a6c1dc19daf43770d |
| `gitcheck.cjs` | 864663d703ebc64eae94ee7cec2eff1da35e080f786c357cbfb82ae70fdafad9 |
| `window-b.sh` | 6e4f5d6f8df4d7d13d757a2aaea38360f7cba49c469a7d78f8142e1820d54c16 |
| `window-c.sh` | 49e355a4aaa53b652e1782281d86bbc53298eaa6acf9ff557479cbb955c658a4 |
| `load-window.ps1` | 328d4e03705137db4bd2487bc384463cb80a8b9c84ad380e8288cf9dae7e475f |
| `load.ps1` | eff6632da416b024b6ef998425c0d05373f035e79aeb84c6f0ba3b396bedf4f5 |
| `stop-burners.ps1` | 3ed0ebcfa730baeca56956ea79d1fc2361c891fa30cdbd3c7ac3aa9ef4c727fd |
| `rest-timing.ps1` | 354bb6f86a913e9441ac39bcfc81df6ce6549855beac597519563214ac97231f |
| `summarize.cjs` | 48b48bd0cd40318d9906fef53d44d3a0056d8690bd157457135cd21b1e9d5271 |
| `probe-check.cjs` | f0349bd954772bd2e19b9fa9404fbe3f4cffc103c0b55733ff3d2dbb85008ecb |

Retained evidence, goal g-20261129115353-95efe8, each with `--candidate fa243152df93b3c62c59e12c3216b5e4a5a0a00e`. Each file holds the summary lines and then the raw result files and window log, each under a header with its sha256.

| Evidence id | Kind | What it holds | sha256 |
|---|---|---|---|
| `hook-exit-a5-load16` | test-output | window B: (i) and (ii), 16 burners from Git Bash, candidate and before | dcb9abb39a319ad6d707573ee320dbd857c4cd10b81ccdc8ceafed2aa711fb7b |
| `hook-exit-a5-load16-hidden` | test-output | window A: (i) and (ii), 16 hidden burners from PowerShell, candidate and before | a56c9f6550d1b719d2e17b5371b81229fc294c751dfa739f7003ac641d16e7fc |
| `hook-exit-a5-load32` | test-output | window C: (i) and (ii), 32 burners from Git Bash, candidate and before; the probe check, run during window B | 557f26c25b96ce4d132446ee71326f392784c4d6e189a8a67c4e0976a96ecabf |
| `hook-exit-a5-rest` | test-output | (iii): 240 single-run results and the load log | e4e3a7af2c6f656c26d6e2f9711ecf8b4f438ea936a2ab2e5e3e3e0df4720f68 |
| `hook-exit-a5-scripts` | artifact | the scripts above, with `bundle.sh`, which built the files | 71147f7469edf2d760dcf4343c797d6fa797947b4ac7e4f80fab8207ff326f31 |
