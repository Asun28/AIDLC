---
id: T1-TEXT-PILOT-BOUNDARY
title: "T1-TEXT-PILOT-BOUNDARY: the text-audit pilot worker runs unprivileged in WSL2 namespaces that show it, of the host files, only its run directory, a read-only tools directory, the distro's /usr and an /etc allowlist"
status: todo
branch: T1-TEXT-PILOT-BOUNDARY
worktree: D:\wt\AIDLC\T1-TEXT-PILOT-BOUNDARY
plan_ref: plans/agent-text-audit.md#pilot-owner-ruling-p3-2026-12-12
allow_paths:
  - eval/text-ablation/scripts/pilot-boundary.ts
  - eval/text-ablation/scripts/pilot-boundary.sh
  - tests/surface/pilot-boundary.test.ts
  - specs/tasks/T1-TEXT-PILOT-BOUNDARY.md
dod_command: npm run typecheck && node --test tests/surface/pilot-boundary.test.ts && node eval/text-ablation/scripts/pilot-boundary.ts Ubuntu
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `boundaryCommand` shall return a `wsl.exe` argv that starts `pilot-boundary.sh` in the named distro under `unshare` with new user, mount, pid and IPC namespaces, followed by the run, tools, passed names, fixed values and worker argv.
  - R2. `pilot-boundary.sh` shall run the worker in a new root that holds, of the host files, only `/work` (the run), `/tools` read-only, `/usr` without `/usr/local`, ten `/etc` entries, six device nodes and the WSL `resolv.conf`.
  - R3. `pilot-boundary.sh` shall give the worker its own `/tmp`, `/dev/shm`, pty instance and a `/proc` of its own pid namespace.
  - R4. `pilot-boundary.sh` shall run the worker as uid 1000 of a nested user namespace, so that the worker holds no capability over the boundary mounts.
  - R5. `boundaryCommand` shall give `wsl.exe` only `SystemRoot`, `WSLENV` and the passed names that the host holds, with their host values.
  - R6. `pilot-boundary.sh` shall give the worker only the fixed values and the passed names.
  - R7. When the run directory holds or lies in the checkout, or is not an absolute drive path, or the tools path is not absolute, or a variable name is malformed, `boundaryCommand` shall throw.
  - R8. `node eval/text-ablation/scripts/pilot-boundary.ts <distro>` shall exit 0 only when a probe behind the boundary exits 0 and prints the frozen expected lines.
  - R9. The candidate shall change no file outside allow_paths, and no src file, existing test, agent-facing text or `pilot.ts`.
acceptance:
  - 1. A new test in `tests/surface/pilot-boundary.test.ts` asserts the `wsl.exe` argv of R1, with the run `D:\k\runs\A-1` as `/mnt/d/k/runs/A-1` and `E:\runs\A-1` as `/mnt/e/runs/A-1`. [R1] [dod arm 2]
  - 2. The same file asserts that the `wsl.exe` environment is exactly `SystemRoot`, `WSLENV` and the passed names present on the host, while the host also holds `GH_TOKEN`. [R5] [dod arm 2]
  - 3. The same file asserts each refusal of R7. The run cases are inside the checkout (also in other letter case), equal to it, its parent, a UNC path and a relative path. [R7] [dod arm 2]
  - 4. DoD arm 3 builds a run, a copy of `whoami.exe` in it, an empty tools directory and, beside the run, a synthetic credential file and a synthetic reference test under TEMP. The probe reads the run. It cannot read either canary, `<checkout>/package.json` or `/etc/shadow`, or run the Windows program. [R2] [R8] [dod arm 3]
  - 5. The probe cannot write `/tools`, remount it read-write, or remount it from a nested `unshare -rm` shell. It runs as uid 1000. [R4] [R8] [dod arm 3]
  - 6. The probe's pid 1 is its own shell. `/tmp` and `/dev/shm` are empty, and `/dev/shm` is no separate mount. [R3] [R8] [dod arm 3]
  - 7. The probe lists the root as exactly `bin dev etc lib lib64 mnt proc sbin tmp tools usr work` and `/mnt` as only `wsl/resolv.conf`. `/etc` holds exactly the allowlist and `resolv.conf`, and `/usr/local` is empty. A traversal of `/usr` and `/etc` meets no unreadable entry and no regular file with the host user's uid. The worker variables are `HOME PILOT_CHECK PWD`, without the host's synthetic `PILOT_TOKEN_CANARY`. [R2] [R6] [R8] [dod arm 3]
  - 8. Reviewer-verified against the diff: the candidate meets R9. The typecheck covers the module through the test import. [R9] [dod arm 1]
depends_on: []
budget: 150
tdd: true
sweep: "Main dcf40990. Prototype in a scratch clone: 136 changed lines (sh 31, ts 70, test 35); the budget is 110% of it, the card maximum. Reuse: `runSync` of src/probes/exec.ts for the probe. Host on 2026-12-15: no Docker, no Windows Sandbox, no bwrap. WSL2 distro Ubuntu 24.04, kernel 6.6, util-linux 2.39; unprivileged user namespaces work. Without the boundary the same probe reads every target (control.txt). Behind it, git, awk, the TLS roots and Node from /tools work (tools-diag.txt). /usr/local/bin holds a link into the user's home, and /usr/lib/modules holds the one unreadable entry; the boundary hides both. In the prototype, the shared runner's timeout stop of wsl.exe ended every process in the namespace (kill-tree.txt). The harness branch (b4ed7649) holds no boundary code to reuse."
forbid:
  - "host administration: no change to an OS account, an ACL, /etc/wsl.conf, .wslconfig or a distro, and no package install"
  - "a model call or a paid API"
non_goals:
  - "using the boundary in `pilot.ts launch`: T1-TEXT-PILOT-HARNESS does it after its amendment"
  - "an egress boundary. The worker keeps network access, which the model API needs. The original repository is public, so the plan's 'no access to the original repository' needs an egress boundary before scored runs. That is a separate card or an owner amendment, decided before T1-TEXT-PILOT-RUN starts a scored run"
  - "process cleanup proof: T1-TEXT-PILOT-RUN shows it from observed dry-run evidence, as the plan says"
  - "installing Node or the `claude` CLI in the distro: the owner's precondition for T1-TEXT-PILOT-RUN"
  - "a distro without working unprivileged user namespaces: the probe of arm 3 fails there and nothing runs"
  - "a scan of file contents for secrets: the boundary relies on the /etc allowlist, the hidden /usr/local and the host precondition on /usr"
hygiene: "Owner choice of 2026-12-15 ('Isolation card first', session 462b5ede) after the R3 decision 1 P0 of T1-TEXT-PILOT-HARNESS. Plan section Pilot, Runs paragraph: 'the run has no access to the original repository, sibling runs, reference artifacts or host credentials' (issue 914 constraints 6 and 7). DoD arm 3 needs WSL2 and runs on this host only; CI runs arms 1 and 2, and each candidate keeps its own arm 3 receipt. Host precondition, stated by the owner before T1-TEXT-PILOT-RUN: no credential or pilot artifact was placed under /usr outside /usr/local. This card needs no host change. The plan asks for no changelog fragment."
---

# T1-TEXT-PILOT-BOUNDARY

## Deliverable
The pilot worker gets a filesystem boundary: of the host files it sees only its run directory, a read-only tools directory, the distro's `/usr` and an `/etc` allowlist.

## Context
R3 decision 1 of T1-TEXT-PILOT-HARNESS found a P0. `pilot.ts launch` isolates only the working directory and the environment. A worker shell could read the original checkout, sibling runs, reference artifacts and host credential files. This card builds the boundary as a separate module. The harness card then uses it.

## Design
- `wsl.exe -d <distro> --exec unshare --user --map-root-user --mount --pid --ipc --fork --kill-child /bin/sh pilot-boundary.sh ...`.
- The script mounts a tmpfs root and a private `/dev`. It binds the run at `/work` and the tools read-only at `/tools`. It calls `pivot_root` and detaches the old root.
- The worker then runs as uid 1000 of a nested user namespace. It has no capability, and the kernel locks every mount it inherits.
- `/etc` holds ten entries: `passwd group hosts nsswitch.conf ld.so.cache ld.so.conf ld.so.conf.d ssl/certs ca-certificates alternatives`, and a `resolv.conf` link.
- `/usr` is the distro's package tree. Tmpfs mounts hide `/usr/local` (local installs) and `/usr/lib/modules`. Arm 3 traverses `/usr` and `/etc` completely and finds no regular file of the host user.
- `env -i` drops the WSL variables. `WSLENV` forwards only the passed names, such as `ANTHROPIC_API_KEY`.

## Guard sweep
Twenty-one mutants of the prototype each failed a DoD arm (`mutants.txt`).
- Unit arm: `wslPath` passed a path without a drive letter or kept the drive letter's case. The run test dropped either direction, the parent test or the other-drive test.
- Unit arm: the tools test was off. The name test was unanchored or skipped the fixed values. `wsl.exe` got the whole host environment. `--pid` or `--ipc` was gone.
- Probe arm: no `pivot_root`, the old root left mounted, `/tools` writable, `env` without `-i`, or the passed names dropped.
- Probe arm: the worker stayed root of the outer namespace, or the host `/dev/shm` was bound in. `/usr/local` stayed visible, or the `/etc` allowlist took `wsl.conf`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/pilot-boundary.test.ts && node eval/text-ablation/scripts/pilot-boundary.ts Ubuntu
```
- Expected exit code: 0
- Assertion: the three unit tests pass, and the probe prints the frozen expected lines.

## PR summary

### What
The text-audit pilot gets a filesystem boundary for its worker. `boundaryCommand` builds a `wsl.exe` command that starts the worker in new WSL2 namespaces. The worker sees, of the host files, only its run directory, a read-only tools directory, the distro's `/usr` and an `/etc` allowlist.

### Why / Intent
R3 decision 1 of T1-TEXT-PILOT-HARNESS found a P0: a worker shell could read the original checkout, sibling runs, reference files and host credentials. The plan, section Pilot, forbids that access. Docker, Windows Sandbox and bwrap are absent on the host, so the boundary uses `unshare` and `pivot_root` in WSL2.

### How / Behaviour
Read `pilot-boundary.ts`, then `pilot-boundary.sh`, then the test. `boundaryCommand` refuses a run that holds or lies in the checkout, a run off a drive, a relative tools path and a malformed variable name. It gives `wsl.exe` only `SystemRoot`, `WSLENV` and the passed names. `pilot-boundary.sh` builds a tmpfs root, binds the run at `/work` and the tools read-only at `/tools`, calls `pivot_root` and detaches the old root. The worker then runs as uid 1000 of a nested user namespace with `env -i`.

### System impact
Nothing calls the module yet. T1-TEXT-PILOT-HARNESS uses it after its amendment.
CLI/API/state compatibility: Not applicable: no command, option, configuration key or stored record changes.
Performance and resource lifetime: the probe starts one `wsl.exe` under the shared runner with a 120 s bound. It writes a temporary directory under TEMP and removes it on every path.
Concurrency and locking: Not applicable: each run gets its own namespaces and its own temporary directory, and no lock is taken.

### Security
Permissions and trust boundaries: the worker holds no capability over the boundary mounts, and the kernel locks every inherited mount. The worker keeps network access, which the model API needs; an egress boundary is a separate card.
Untrusted input: the run path, the tools path and the variable names are checked before the command is built. The worker argv and fixed values pass as argv entries, never through a shell string.
Secrets and personal data: the probe uses synthetic canary files only and prints no environment value.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/pilot-boundary.test.ts` asserts the `wsl.exe` argv, the exact `wsl.exe` environment and each refusal. DoD arm 3 probes a live boundary in the `Ubuntu` distro and compares 15 output lines with a frozen expectation.
Failure cases: runs inside, equal to and above the checkout, a `..`-named child of the checkout, other letter case, UNC and relative paths, a relative tools path and five malformed names.
Evidence and verification limits: the DoD passed on Windows 11 with WSL2 Ubuntu 24.04. CI runs arms 1 and 2 only, because arm 3 needs WSL2.

### Risk
Low: the module is new and has no caller.
Failure and detection: a distro without unprivileged user namespaces makes the probe exit 1 and print the expected lines.
Rollback and state recovery: revert the commit. The change leaves no state behind.

### Ownership
Card T1-TEXT-PILOT-BOUNDARY, goal g-20261215024020-a6f76a, plan `plans/agent-text-audit.md` section Pilot, issue 914.

### Docs
Not applicable: the plan asks for no changelog fragment, and no command or loop behaviour changes.

## Attempt evidence
RED: commit eada7c64. A stub `boundaryCommand` that throws `not implemented` fails all three unit tests (3 of 3 fail). GREEN: commit ecdcf5ef. The prototype in `_local/issue-cards-2026-12-15/pilot-isolation/proto.diff` was applied, with one change: the parent-directory test of `inside` takes `..` or `..\`, not any name that starts with two dots, and acceptance 3 gains the run `D:\Projects\AIDLC\..runs`.

| Item | Proof | Result |
|---|---|---|
| 1 | `pilot-boundary.test.ts` `acceptance 1` | pass |
| 2 | `pilot-boundary.test.ts` `acceptance 2` | pass |
| 3 | `pilot-boundary.test.ts` `acceptance 3` | pass |
| 4 | DoD arm 3: `run open`, `sibling shut shut`, `checkout shut`, `shadow shut`, `interop shut` | pass |
| 5 | DoD arm 3: `tools shut`, `remount shut`, `nested shut`, `id 1000` | pass |
| 6 | DoD arm 3: `pid1 sh`, `fresh /dev/shm: /tmp:`, `shm private` | pass |
| 7 | DoD arm 3: `root ...`, `mnt ...`, `etc ...`, `owned 0 unread 0`, `env HOME PILOT_CHECK PWD` | pass |
| 8 | `git diff --stat origin/main`: three new files and this card; `npm run typecheck` covers the module through the test import | reviewer |

Guard sweep on candidate ecdcf5ef. Each mutant ran alone in a `git archive` copy under D:/k/pilot-boundary-mut, never in the worktree, and the file was restored after each run. Unit mutants ran the test file; probe mutants ran arm 3. All 22 exited 1.
- M1 `wslPath` passes a path without a drive letter: acceptance 3.
- M2 a run inside the checkout allowed; M3 a run that holds the checkout allowed: acceptance 3.
- M4 the parent-directory test dropped: acceptance 1, 2, 3. M4b any name that starts with `..` read as a parent: acceptance 3.
- M5 the other-drive test dropped; M11 the drive letter keeps its case; M10 no `--pid`; M12 no `--ipc`: acceptance 1.
- M6 a relative tools path allowed; M7 the name test unanchored; M8 fixed-value names unchecked: acceptance 3.
- M9 `wsl.exe` gets the whole host environment: acceptance 2.
- S1 no `pivot_root`: the script stops at `umount /old`. S2 the old root stays: `root` lists `old`.
- S3 `/tools` writable: `tools open`, `nested open`. S4 `env` without `-i`: `env` lists the WSL variables. S5 passed names dropped: `env HOME PWD`.
- S6 the worker stays root of the outer namespace: `remount open`, `nested open`, `id 0`. S7 the host `/dev/shm` bound: `shm mounted`.
- S8 `/usr/local` visible; S9 `wsl.conf` in the allowlist: the `etc` line differs.
No probe process stayed in the distro or in Windows after the DoD and the sweep (`ps -eo pid,ppid,cmd`, `Win32_Process`).
