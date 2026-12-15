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

## Attempt evidence
Prototype, not the card run: scratch clone D:/k/pilot-egress at 8eb76e5b, files under `_local/issue-cards-2026-12-15/pilot-egress/`.
- RED (`red.txt`): the two test edits fail on main, acceptance 1 on the argv and acceptance 3 with `Missing expected exception`; 1 of 3 tests passes.
- GREEN (`green.txt`): the DoD command exits 0; typecheck and check:tree 470 pass, the unit file 3 pass, and the probe prints the expected lines.
- Kill-tree (`kill-tree.txt`): a worker `sleep 317 & sleep 318` behind the boundary, with the runner's timeout at 8 s. During the run the worker sees the proxy and the relay as pids 66 and 69. After the timeout stop, no proxy, relay or sleep process is in the distro, at 0 ms and at 5000 ms.
- Real public connections: only refusal probes, which failed in GREEN. Mutants E1 and E3, which had to fail, made a TCP connect to 1.1.1.1:443, a DNS lookup and HTTPS requests to github.com.
