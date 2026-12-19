---
id: T0-TEXT-PILOT-EGRESS-RESET
title: "DoD arm 3 of the pilot boundary proves that an upstream reset gives the worker an end of stream within 10 s (issue 1102)"
status: todo
branch: T0-TEXT-PILOT-EGRESS-RESET
worktree: D:\wt\AIDLC\T0-TEXT-PILOT-EGRESS-RESET
plan_ref: plans/agent-text-audit.md#pilot-owner-ruling-p3-2026-12-12
allow_paths:
  - eval/text-ablation/scripts/pilot-boundary.ts
  - specs/tasks/T0-TEXT-PILOT-EGRESS-RESET.md
dod_command: npm run typecheck && node --test tests/surface/pilot-boundary.test.ts tests/surface/text-pilot.test.ts && node eval/text-ablation/scripts/pilot-boundary.ts Ubuntu
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The arm-3 stand-in for the allowlisted host shall answer 200 to each request except `GET /reset`, which it shall end with a TCP reset and no FIN.
  - R2. The probe shall send `GET /reset` through `HTTPS_PROXY` with a 10 s bound and print the CONNECT code, HTTP code and curl exit code as a `reset` line.
  - R3. `pilot-boundary.ts <distro>` shall exit 0 only when the probe prints the frozen expected lines, `reset 200/000 52` after the `egress` line.
  - R4. The candidate shall change no file outside allow_paths.
acceptance:
  - 1. DoD arm 3 prints `reset 200/000 52`: the tunnel opened, and curl read an empty reply within 10 s. RED before the stand-in change: `reset 200/404 0`. [R1] [R2] [R3] [dod arm 3]
  - 2. DoD arm 3 prints every other line unchanged. [R1] [R3] [dod arm 3]
  - 3. Run evidence: with the `except` body of `pipe` in `pilot-egress.py` set back to `pass`, as before repair 1d36849b, arm 3 prints `reset 200/000 28` and exits 1. [R1] [R2] [R3]
  - 4. Reviewer-verified against the diff: the candidate meets R4. Arm 2 passes unchanged. [R4] [dod arm 1] [dod arm 2]
depends_on: [T1-TEXT-PILOT-EGRESS]
budget: 30
tdd: true
forbid:
  - "host administration: no package install, and no change to an OS account, a firewall rule or the WSL configuration"
  - "a model call or a paid API"
non_goals:
  - "a reset from the worker's end of the tunnel"
  - "a CI run of arm 3: it needs WSL2"
  - "a change to `pilot-egress.py`"
hygiene: "Prototype at a5cbbb4f: 13 changed lines. Host precondition as for T1-TEXT-PILOT-EGRESS, port 47613 free in the distro. The distro has no node in /usr, so the stand-in is Python. No changelog fragment: only a DoD probe changes."
---

# T0-TEXT-PILOT-EGRESS-RESET

Issue: 1102

## Deliverable
DoD arm 3 proves that an upstream reset gives the worker an end of stream within 10 s.

## Context
F3 of T1-TEXT-PILOT-EGRESS: an upstream reset left the worker waiting. Repair 1d36849b shuts down both tunnel ends. That card's stand-in, `python3 -m http.server`, closes with FIN, so its DoD could not show F3.

## Design
- The allowlist holds one `host:port`, so one stand-in on 127.0.0.1:47613 serves both cases.
- The stand-in is an inline `socketserver` program, passed to the `listen` shell as `$0`. It reads until it has at least 11 bytes or the peer closes, then classifies the request.
- For `GET /reset` it sets `SO_LINGER` 0 and closes, so the kernel sends RST.
- The `reset` line reuses `q()`, whose `-m 10` is the bound. Exit 28 is a timeout.

## Guard sweep (`mutants.txt`)
- E10, the `except` body `pass`: `reset 200/000 28`, exit 1.
- E11, shutdown of the failed end only: `reset 200/000 28`, exit 1.
- E12, shutdown of the other end only: passes; it suffices for the upstream case.
- S1, no `SO_LINGER` 0: passes. S1 with E10 also passes, so only the reset exposes F3.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/pilot-boundary.test.ts tests/surface/text-pilot.test.ts && node eval/text-ablation/scripts/pilot-boundary.ts Ubuntu
```
- Expected exit code: 0
- Assertion: the 15 tests of arm 2 pass, and the probe prints the frozen expected lines.

## Attempt evidence
| Check | Result |
|---|---|
| RED: expected line and probe line added, `http.server` stand-in kept | `reset 200/404 0`, exit 1 |
| GREEN: inline `socketserver` stand-in | `reset 200/000 52`, exit 0; every other line equals the base run |
| Guard sweep E10: `except` body of `pipe` set to `pass` | `reset 200/000 28`, exit 1 after 30 s |
| Guard: the `GET /reset ` prefix test, loosened to always reset | equivalent in effect: the `egress` 200/200 line would fail; not run |
