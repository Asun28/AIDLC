---
id: T1-TEXT-PILOT-EGRESS
title: "T1-TEXT-PILOT-EGRESS: the text-audit pilot worker runs in a network namespace with loopback only and reaches one allowlisted host and port through a proxy outside it"
status: todo
branch: T1-TEXT-PILOT-EGRESS
plan_ref: plans/agent-text-audit.md#pilot-owner-ruling-p3-2026-12-12
allow_paths:
  - eval/text-ablation/scripts/pilot-boundary.ts
  - eval/text-ablation/scripts/pilot-boundary.sh
  - eval/text-ablation/scripts/pilot-egress.py
  - tests/surface/pilot-boundary.test.ts
  - specs/tasks/T1-TEXT-PILOT-EGRESS.md
dod_command: npm run typecheck && node --test tests/surface/pilot-boundary.test.ts && node eval/text-ablation/scripts/pilot-boundary.ts Ubuntu
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `boundaryCommand` shall pass its new input `egress`, one `host:port`, to `pilot-boundary.sh` as the argument after the passed names. [plan 322-324]
  - R2. When `egress` is not one name of lower-case letters, digits, dots and hyphens, starting and ending with a letter or digit, then `:` and a port from 1 to 65535 without leading zero, `boundaryCommand` shall throw. [plan 322-324]
  - R3. `pilot-boundary.sh` shall run the worker in a new network namespace that holds only the loopback interface. [plan 322-324]
  - R4. `pilot-boundary.sh` shall start `pilot-egress.py` as a proxy in the network namespace of the distro, listening on the unix socket `/egress/proxy.sock` of the boundary root. [plan 322-324]
  - R5. When a request names exactly the allowlisted `host:port`, the proxy shall tunnel it to that host and port; it shall answer 403 to every other request. [plan 322-324]
  - R6. In the worker's network namespace, a relay of `pilot-egress.py` shall listen on `127.0.0.1:3128` and forward each connection to the proxy socket. [plan 322-324]
  - R7. `pilot-boundary.sh` shall give the worker the fixed value `HTTPS_PROXY=http://127.0.0.1:3128` in addition to the values of the boundary card. [plan 322-324]
  - R8. The proxy and the relay shall run as root of the outer user namespace, in the boundary's pid namespace, so the worker cannot read their `/proc/<pid>/environ` or trace them. [plan 322-324]
  - R9. `node eval/text-ablation/scripts/pilot-boundary.ts <distro>` shall exit 0 only when the probe exits 0 and prints the frozen expected lines, the egress lines included. [plan 319-321]
  - R10. The candidate shall change no file outside allow_paths, and no src file, other test, agent-facing text or `pilot.ts`. [plan 366-370] [plan 376]
acceptance:
  - 1. `tests/surface/pilot-boundary.test.ts` acceptance 1 asserts the argv with `api.example.test:443` after the passed names, before the fixed values. [R1] [dod arm 2]
  - 2. Acceptance 3 of the same file asserts refusal of an empty value, a host without port, a wildcard, a list, upper case, port 0, port 65536, a leading zero, a leading hyphen and a trailing newline. It asserts that `127.0.0.1:65535` passes. [R2] [dod arm 2]
  - 3. DoD arm 3 starts a stand-in for the allowlisted host: `python3 -m http.server` on `127.0.0.1:47613` in the distro. Through the relay at `127.0.0.1:3128` (`curl -p -x`) the probe gets `200/200` from it, and 403 for `localhost:47613`, `127.0.0.1:47614` and `github.com:443`. [R4] [R5] [R6] [R7] [R9] [dod arm 3]
  - 4. DoD arm 3, past the proxy (`--noproxy`): a TCP connect to `1.1.1.1:443`, a DNS lookup of `github.com`, an HTTPS request to `github.com` and an HTTP request to the stand-in all fail. [R3] [R9] [dod arm 3]
  - 5. DoD arm 3: the root lists `egress` in addition, the worker variables are `HOME HTTPS_PROXY PILOT_CHECK PWD`, and the worker cannot read `/proc/<pid>/environ` of either `python3` process. Every other boundary line is unchanged. [R7] [R8] [R9] [dod arm 3]
  - 6. Reviewer-verified against the diff: the candidate meets R10. The typecheck covers `pilot-boundary.ts` through the test import. [R10] [dod arm 1]
depends_on: [T1-TEXT-PILOT-BOUNDARY]
budget: 140
tdd: true
sweep: "Main 8eb76e5b. Prototype in a scratch clone: 113 changed lines (py 68, sh 11, ts 22, test 12); the budget is 124% of it. Reuse: `boundaryCommand`, `pilot-boundary.sh` and the arm-3 probe of T1-TEXT-PILOT-BOUNDARY; `runSync` of src/probes/exec.ts. Host on 2026-12-15: WSL2 Ubuntu 24.04, kernel 6.6, util-linux 2.39, Python 3.12.3, iproute2 `ip`, curl, OpenBSD nc and getent in /usr; no socat, slirp4netns or pasta; Node only under the user's home. Yama ptrace_scope 1. The installed `claude` CLI 1.0.44 reads HTTPS_PROXY (grep of cli.js; the CLI was not run). Neither the plan nor the harness recipe fixes the API host, so the host is a parameter."
forbid:
  - "host administration: no change to an OS account, an ACL, a firewall rule, /etc/wsl.conf, .wslconfig or a distro, and no package install"
  - "a model call, a `claude` run or a paid API"
  - "naming the allowlisted host in this card's code: the harness pre-registration names it"
non_goals:
  - "using the egress value in `pilot.ts launch` and naming it in prereg.md: T1-TEXT-PILOT-HARNESS after its amendment"
  - "egress through the allowlisted host itself. The proxy cannot see inside TLS. A worker shell that calls the model API directly, for example with a server-side fetch tool, is a leak-audit matter for T1-TEXT-PILOT-RUN"
  - "issue 1100: run-path links and a tools path of `/`"
  - "process cleanup proof for the pilot: T1-TEXT-PILOT-RUN shows it from dry-run evidence; this card's sweep records a kill-tree check"
  - "a proxy for plain HTTP, more than one host, or a host pattern"
hygiene: "Owner choice of 2026-12-15 ('Egress card', session 462b5ede). Plan section Pilot, Runs paragraph, lines 321-324: 'the run has no access to the original repository, sibling runs, reference artifacts or host credentials. Disabling WebSearch and WebFetch does not by itself stop shell network access.' The original repository is public, so the filesystem boundary of T1-TEXT-PILOT-BOUNDARY alone does not meet it. DoD arm 3 needs WSL2 and runs on this host only; CI runs arms 1 and 2. Host precondition, already met on 2026-12-15: the distro has python3 3.8 or later, `ip`, curl, nc and getent in /usr, and port 47613 is free in the distro for the probe. This card needs no host change. The plan asks for no changelog fragment."
---

# T1-TEXT-PILOT-EGRESS

## Deliverable
The pilot worker's network reaches one allowlisted host and port and nothing else. Its network namespace holds only loopback, and a proxy outside the namespace forwards only to the allowlisted host and port.

## Context
T1-TEXT-PILOT-BOUNDARY (PR 1099) gave the worker a filesystem boundary. Its non-goals left the network open, because the model API needs it. The original repository is public, so a worker shell could clone it and read the reference solution. Plan section Pilot forbids that access (lines 321-324, issue 914 constraints 6 and 7).

## Design
- `boundaryCommand` takes `egress`, one `host:port`, and passes it to the script after the passed names. The harness names the value in prereg.md.
- After `pivot_root`, the script starts `python3 -I -c <pilot-egress.py> proxy <host:port> /egress/proxy.sock`. The proxy stays in the distro's network namespace. It binds the unix socket, then forks, so the script continues once the socket listens.
- The script then runs `unshare --net`, sets loopback up and starts the relay on `127.0.0.1:3128`, which forwards to `/egress/proxy.sock`. Then it drops to uid 1000 of a nested user namespace, as before, with `HTTPS_PROXY=http://127.0.0.1:3128`.
- The proxy reads one request head. Only a request target equal to the allowlisted `host:port` gets a tunnel, and the tunnel always goes to the allowlisted host and port, never to a name the worker sends. Every other request gets 403. DNS for the allowlisted host is resolved by the proxy outside the worker's namespace.
- The worker has no route, no DNS and no capability over its network namespace, which the outer user namespace owns.
- The proxy and the relay run as root of the outer user namespace. The kernel lets a process trace or read another only with the target's capabilities in the target's user namespace. So the worker cannot read their `/proc/<pid>/environ`, trace them or take their sockets.
- The proxy and the relay are in the boundary's pid namespace and end with it.
- The script reads `pilot-egress.py` into a variable before `pivot_root` and passes it with `-c`, as an argument, not on standard input.

## Guard sweep
Fifteen mutants of the prototype each failed a DoD arm (`mutants.txt`). The unmutated copy passed all three arms first.
- Unit arm, acceptance 3: any `egress` accepted (U1), any host character (U2), upper case (U3), no port bound (U4), port 0 or a leading zero (U5), no end anchor (U6).
- Unit arm, acceptance 1: the value not passed to the script (U7).
- Probe arm: no network namespace (E1, `direct open open open open`). The proxy tunnels every request to the allowlisted host (E2, `egress 200/200 200/200 200/200 200/000`).
- Probe arm, widened allowlist: the proxy tunnels every request to its own target (E3, `200/200 200/200 502/000 200/200`), checks the host only (E4, `502/000` for the other port), or checks the port only (E5, `200/200` for `localhost`).
- Probe arm: the worker shares the user namespace of the proxy and relay (E6, `trace open open`). The worker gets no `HTTPS_PROXY` (E7). Loopback stays down (E8, `000/000` on every request).
- Removed in the prototype as no-ops on this host: a `PR_SET_DUMPABLE` call (the capability rule already denies the worker), a request-method check and a header size limit. The destination is always the allowlisted host, so no input reaches another host without them.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/pilot-boundary.test.ts && node eval/text-ablation/scripts/pilot-boundary.ts Ubuntu
```
- Expected exit code: 0
- Assertion: the three unit tests pass, and the probe prints the frozen expected lines, the last three of which are `egress 200/200 403/000 403/000 403/000`, `direct shut shut shut shut` and `trace shut shut`.

## PR summary

### What
The text-audit pilot worker gets a network boundary. It runs in a network namespace with loopback only. A proxy outside that namespace tunnels only to one allowlisted `host:port`.

### Why / Intent
The original repository is public, so a worker shell with network access could fetch the reference solution. Plan section Pilot forbids that access. A filesystem boundary alone does not stop it. The host has no slirp4netns or pasta, so a short Python proxy forwards the one allowed destination.

### How / Behaviour
Read `pilot-boundary.ts`, `pilot-boundary.sh`, `pilot-egress.py`, then the test. `boundaryCommand` takes `egress`, refuses any value that is not one lower-case `host:port`, and passes it to the script. The script starts the proxy on `/egress/proxy.sock` in the distro's network namespace. It then runs `unshare --net`, sets loopback up and starts a relay on `127.0.0.1:3128` to that socket. The worker gets `HTTPS_PROXY=http://127.0.0.1:3128`. The proxy tunnels only a request for the allowlisted target, and always to the allowlisted host; every other request gets 403. When one end of a tunnel fails, the proxy shuts down both ends, so the worker gets an end of stream.

### System impact
Nothing calls `boundaryCommand` yet. T1-TEXT-PILOT-HARNESS passes `egress` after its amendment.
CLI/API/state compatibility: `BoundaryInput` gains the required field `egress`. No command, option, configuration key or stored record changes.
Performance and resource lifetime: the proxy and the relay are in the boundary's pid namespace, so they end when the worker ends. The probe starts a stand-in `http.server` in the distro under `timeout 100` and stops it on exit.
Concurrency and locking: Not applicable: each run gets its own namespaces and socket. No lock is taken.

### Security
Permissions and trust boundaries: the worker has no route and no capability over its network namespace. The proxy and the relay run as root of the outer user namespace. The worker therefore cannot read their environment or trace them.
Untrusted input: the `egress` value is checked against one strict pattern before it reaches `wsl.exe`. The proxy never connects to a name that the worker sends. A passed or fixed variable named `HTTPS_PROXY`, in any letter case, is refused, so no caller replaces the fixed value.
Secrets and personal data: the probe uses a local stand-in and prints no environment value.
Dependency changes: Not applicable: the proxy uses the Python standard library of the distro.

### Tests and review
`tests/surface/pilot-boundary.test.ts` asserts the argv with the egress value, ten refused values and the reserved name `HTTPS_PROXY`. DoD arm 3 checks the exact `HTTPS_PROXY` value and sends one HTTPS request that uses it without `-x`. It then probes through the relay and past it.
Failure cases: an empty value, a host without port, a wildcard, a list, upper case, ports 0 and 65536, a leading zero, a leading hyphen, a trailing newline, and the names `HTTPS_PROXY` and `https_proxy`.
Evidence and verification limits: the DoD passed on Windows 11 with WSL2 Ubuntu 24.04. CI runs arms 1 and 2 only, because arm 3 needs WSL2. Seventeen one-at-a-time mutants each failed a DoD arm. A hand repro, not in the DoD, shows that an upstream reset now ends the tunnel.

### Risk
Low: the module has no caller yet.
Failure and detection: a distro without `python3` or `ip` makes the probe exit 1 and print the expected lines.
Rollback and state recovery: revert the commit. The change leaves no state behind.

### Ownership
Card T1-TEXT-PILOT-EGRESS, goal g-20261215041403-d20a8d, plan `plans/agent-text-audit.md` section Pilot, issue 914.

### Docs
Not applicable: the plan asks for no changelog fragment, and no command or loop behaviour changes.

## Attempt evidence
Card run, goal g-20261215041403-d20a8d, base f8e45083. Files under `_local/lanes/T1-TEXT-PILOT-EGRESS/`.
- RED: commit a9894c99, the test edits of the prototype. Acceptance 1 fails on the argv and acceptance 3 with `Missing expected exception`; 1 of 3 tests passes (`red.txt`).
- GREEN: commit 0944f974, the rest of the prototype unchanged. The DoD exits 0 on the first run (`green-1.txt`).
- Guard sweep (`mutants.txt`): the fifteen mutants of the Guard sweep section, one at a time, in a `git archive` copy of 0944f974. Each failed its arm; none survived. Mutants E1 and E3 made a TCP connect to 1.1.1.1:443, a DNS lookup and HTTPS requests to github.com. The other mutants made no public connection.
- Kill-tree (`kill-tree.txt`): the worker sees the proxy and the relay as pids 66 and 69. After the 8 s runner timeout, no proxy, relay or sleep process is in the distro, at 0 ms and at 5000 ms.
- R3 decision 1 blocked on two findings: a caller name could replace `HTTPS_PROXY`, and the probe did not check its value. Repair d04e24bd: the name check refuses `https_proxy` in any case, and the probe requests use `-x "$HTTPS_PROXY"`. Without the code change, acceptance 3 fails (`red-2.txt`).
- Final sweep (`mutants-2.txt` on d04e24bd, `mutants-3.txt` on 1d36849b): the fifteen mutants, and U8 (the name not reserved) and E9 (`HTTPS_PROXY` names port 3129). Each failed its arm; none survived.
- Input forms of the repair hunks. Name check: `HTTPS_PROXY` and `https_proxy`, in `pass` and in `env`, refused (acceptance 3, U8); other letter cases share the existing `i` flag. Probe requests: the fixed value passes (DoD arm 3); a wrong port (E9) and no value (E7) give `000/000` on every request.
- Left as is: `NO_PROXY` and `ALL_PROXY` are not reserved. They cannot widen egress, because the namespace has no other route; a caller that sets them only breaks its own run.
- R3 decision 2 blocked on two findings. F2 again: the probe did not check the exact value or a request that relies on the environment. New F3: an upstream reset left the worker waiting. Repair 1d36849b: the probe line `proxy fixed 200` checks the value and sends `curl https://127.0.0.1:47613/` through the environment proxy. On a transport error, `pipe` shuts down both sockets.
- F3 repro (`reset-repro.py`, `mutant-E10.txt`): a server on 127.0.0.1:47615 sends 7 bytes and then a reset; a client tunnels to it through the proxy and waits 5 s for an end of stream. Before the repair it times out (exit 1); after it, it gets the end of stream (exit 0). Mutant E10, the repair removed, exits 1.
- Not in the DoD: the F3 reset case. Acceptance 3 fixes the stand-in as `python3 -m http.server`, which always sends FIN before close, so DoD arm 3 cannot make a reset. A probe stand-in that resets needs an amendment; this is a follow-up.
- Not tested by an arm: `python3 -I`. It keeps the distro's `PYTHON*` variables away from the proxy and relay; the probe passes no such variable.

| Item | Proof | Result |
|---|---|---|
| 1 | `pilot-boundary.test.ts` acceptance 1 (DoD arm 2); mutant U7 | pass; U7 failed |
| 2 | `pilot-boundary.test.ts` acceptance 3 (DoD arm 2); mutants U1 to U6 and U8 | pass; each failed |
| 3 | DoD arm 3 line `egress 200/200 403/000 403/000 403/000`; mutants E2 to E5, E8 and E9 | pass; each failed |
| 4 | DoD arm 3 line `direct shut shut shut shut`; mutant E1 | pass; E1 failed with `direct open open open open` |
| 5 | DoD arm 3 lines `root`, `env`, `proxy fixed 200` and `trace shut shut`, all other lines equal; mutants E6, E7 and E9 | pass; E6 failed with `trace open open`, E7 with `env HOME PILOT_CHECK PWD` |
| 6 | `git diff --stat f8e45083` lists only allow_paths; `npm run typecheck` (DoD arm 1) | pass; reviewer check at R3 |

Prototype, not the card run: scratch clone D:/k/pilot-egress at 8eb76e5b, files under `_local/issue-cards-2026-12-15/pilot-egress/`.
- RED (`red.txt`): the two test edits fail on main, acceptance 1 on the argv and acceptance 3 with `Missing expected exception`; 1 of 3 tests passes.
- GREEN (`green.txt`): the DoD command exits 0; typecheck and check:tree 470 pass, the unit file 3 pass, and the probe prints the expected lines.
- Kill-tree (`kill-tree.txt`): a worker `sleep 317 & sleep 318` behind the boundary, with the runner's timeout at 8 s. During the run the worker sees the proxy and the relay as pids 66 and 69. After the timeout stop, no proxy, relay or sleep process is in the distro, at 0 ms and at 5000 ms.
- Real public connections: only refusal probes, which failed in GREEN. Mutants E1 and E3, which had to fail, made a TCP connect to 1.1.1.1:443, a DNS lookup and HTTPS requests to github.com.
