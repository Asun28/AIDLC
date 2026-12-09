---
id: T0-ALLOW-URL-NODE24
title: "The web-devtools allow-url row for the host xn--zz follows the running URL parser, so the file passes on Node 22 and on Node 24"
status: merged
branch: T0-ALLOW-URL-NODE24
worktree: D:\wt\AIDLC\T0-ALLOW-URL-NODE24
allow_paths:
  - tests/infra/web-devtools-allow-url.test.ts
  - specs/tasks/T0-ALLOW-URL-NODE24.md
dod_command: npm run typecheck && node --test tests/infra/web-devtools-allow-url.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The test file shall assert that `URL.canParse('http://xn--zz/')` is false on Node 22 and true on Node 24, the two majors CI runs, and assert nothing about it on another major.
  - R2. WHERE the running URL parser refuses the host `xn--zz`, the test shall assert that the pattern `http://xn--zz/` is refused before any call or record, as on main.
  - R3. WHERE the running URL parser accepts the host `xn--zz`, the test shall assert that the pattern `http://xn--zz/` is probed at 127.0.0.2 and recorded after the two default patterns.
  - R4. `tests/infra/web-devtools-allow-url.test.ts` shall pass on Node 22 and on Node 24.22.3 with no file under `src/` changed.
acceptance:
  - 1. New test `T0-ALLOW-URL-NODE24 acceptance 1` makes the R1 assertion from `process.versions.node`. [R1] [dod arm 2]
  - 2. New test `T0-ALLOW-URL-NODE24 acceptance 2` takes the `xn--zz` row out of the F1 refusal loop. Where the parser refuses the host it makes that row's refusal assertion unchanged; where it accepts the host it asserts the probes `127.0.0.2` then `127.0.0.1` and the recorded patterns `*://localhost:*/*`, `*://127.0.0.1:*/*`, `http://xn--zz/`. [R2] [R3] [dod arm 2]
  - 3. The `a.0.0.1` and `0x7g.0.0.1` rows and every other test of the file pass with no line changed; the loop line loses only `'xn--zz'`. [R2] [dod arm 2]
  - 4. The attempt evidence holds three runs of the file, each with the executable path, `node --version`, host OS, command, revision, exit code and raw TAP. RED is the base file under Node 24.22.3, where the original `xn--zz` F1 row fails. GREEN is the candidate under Node 22 and under Node 24.22.3, `fail 0`, `skipped 0`. [R4]
  - 5. The typecheck is clean. [R1] [dod arm 1]
depends_on: []
budget: 20
tdd: true
diagnosis:
  root_cause: "The `xn--zz` row (`tests/infra/web-devtools-allow-url.test.ts:553`) assumes the URL parser refuses that host. Node 24.22.3 accepts it, so `urlHost` (`src/delivery/web-devtools.ts:134`) returns a host and `probeAddress` probes the pattern. The code is right: it refuses only a host it cannot compare with the probe address, and `xn--zz` is never `127.0.0.<n>`."
  same_class: "`a.0.0.1` and `0x7g.0.0.1` are refused on both versions. None of the tested `xn--` hosts (`xn--zz`, `xn--a`, `xn--`, `xn--0`, `xn--abc`, `xn--9`, `xn--ab`, `xn--4`, `xn--xn--a`, `a-b.xn--q`) is refused on both, so the IDNA case has no version-independent row."
sweep: "Prototype and RED base: main 772b6b81 (no file the card reads changed up to 72ffe41c). CI evidence: run 48269816892, job 148184476843 (`check (ubuntu-latest, 24)`, Node 24.22.3), on main b65d80df, fails this row only (pass 7921, fail 1). `git grep -n 'xn--zz'` gives the row, docs/LESSONS.md:412 and two card files. The check-node24 job runs on pushes only (`.github/workflows/ci.yml:142`)."
forbid: [credentials, a change under src/, deleting or weakening an existing assertion]
non_goals:
  - "an own rule that refuses `xn--` labels in the allow-url check: a change to the allow-list's closed form, a policy choice; on Node 24 such a pattern is probed and recorded, as the code does today"
  - "a change to the `check-node24` job or to the required checks (issue 781)"
hygiene: "Prototype `git diff --numstat`: 15 lines; budget 20. The Node 24.22.3 binary is the official zip from nodejs.org, its SHA-256 checked against SHASUMS256.txt, unpacked outside the worktree; network is needed only for that download. Mutants: a refusal-only acceptance 2 fails on Node 24; a probe-only one fails on Node 22; a flipped acceptance 1 fails on either. Lessons checked (docs/LESSONS.md, 2026-12-09): like T0-HOOK-CWD-NODE24-WORDING, the test reads the running Node's behaviour."
---

# T0-ALLOW-URL-NODE24

Issue: 920

## Deliverable
The `xn--zz` row of `tests/infra/web-devtools-allow-url.test.ts` follows the URL parser of the running Node, so the file passes on Node 22 and on Node 24.

## Context
The Node 24 job has failed this one row on every push run since PR 917. Node 22 refuses the host `xn--zz`; Node 24 accepts it. The test premise changed, not the code. On Node 22 the refusal assertion stays as it is.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/web-devtools-allow-url.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3 and 5 pass on Node 22; item 4 holds the Node 24.22.3 runs.

## Draft evidence
| Check | Result |
|---|---|
| `new URL('http://xn--zz/')` | Node 22.23.1 throws `ERR_INVALID_URL`; Node 24.22.3 gives hostname `xn--zz` |
| Base file under Node 24.22.3 at 772b6b81 | the `xn--zz` F1 row fails |
| Prototype at 772b6b81 under Node 22.23.1 and Node 24.22.3 | pass 87, fail 0, skipped 0 on each |
| Codex agreement | round 1 OBJECT: not a test weakening and no `xn--` ban needed (accepted); three changes (pin only majors 22 and 24, exact run evidence, shorter text), all accepted; round 2 AGREE |

## PR summary

### What
The `xn--zz` row of `tests/infra/web-devtools-allow-url.test.ts` now follows the URL parser of the running Node. The file passes on Node 22 and on Node 24.

### Why / Intent
The Node 24 push job failed this one row since PR 917 (issue 920). Node 22 refuses the host `xn--zz`, and Node 24.22.3 accepts it. The code is correct, so the test premise changed. A rule that refuses all `xn--` labels was the option not taken: it changes the allow-list policy.

### How / Behaviour
Acceptance 1 asserts that `URL.canParse('http://xn--zz/')` is false on Node 22 and true on Node 24. It asserts nothing on another major. Acceptance 2 asserts the refusal where the parser refuses the host. Where the parser accepts it, acceptance 2 asserts the two probes and the three recorded patterns.

### System impact
Only a test file changes. No file under `src/` changes.
CLI/API/state compatibility: Not applicable: no interface change.
Performance and resource lifetime: Not applicable: no new resource.
Concurrency and locking: Not applicable: no lock.

### Security
Permissions and trust boundaries: Not applicable: test code only.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none handled.
Dependency changes: Not applicable: none.

### Tests and review
Two new tests hold acceptance 1 and 2. The `a.0.0.1` and `0x7g.0.0.1` rows keep their refusal assertion unchanged.
Failure cases: the refusal branch runs on Node 22, and the probe branch runs on Node 24.
Evidence and verification limits: RED and GREEN ran on Windows with Node 22.23.1 and Node 24.22.3. The full suite and Linux run in CI only.

### Risk
Low: the change is in one test file.
Failure and detection: a third parser behaviour fails acceptance 1 or 2 with the major named.
Rollback and state recovery: revert the commit; no state is left.

### Ownership
Card T0-ALLOW-URL-NODE24, goal g-20261209121217-a2da8e, issue 920.

### Docs
Not applicable: no behaviour of the tool changes.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-ALLOW-URL-NODE24 acceptance 1` under Node 22.23.1 and Node 24.22.3 | ok on each (GREEN runs below) |
| 2 | `T0-ALLOW-URL-NODE24 acceptance 2` under Node 22.23.1 (refusal branch) and Node 24.22.3 (probe branch) | ok on each |
| 3 | the F1 loop keeps `a.0.0.1` and `0x7g.0.0.1`; `git diff` shows only `'xn--zz'` removed from that line | 85 other tests ok on each Node |
| 4 | RED: base c05c15a9 under Node 24.22.3; GREEN: candidate under Node 22.23.1 and Node 24.22.3 | RED fail 1 (row `xn--zz`); GREEN pass 87, fail 0, skipped 0 on each |
| 5 | `npm run typecheck` | exit 0 |

Base c05c15a9 holds the same test file as 772b6b81. The GREEN runs ran at the commit that adds the test change. The later card-only commit leaves the test file unchanged.

Guard sweep (each mutant run under Node 22.23.1 and Node 24.22.3):
| Guard | Loosened form | Result |
|---|---|---|
| version table entry 22 | `22: true` | acceptance 1 fails on Node 22 |
| version table entry 24 | `24: false` | acceptance 1 fails on Node 24 |
| version table entry 24 | entry removed | survives: acceptance 1 then asserts nothing on Node 24; a run cannot detect a missing assertion; acceptance 2 still checks the Node 24 behaviour |
| fallback for another major | `?? !xnParses` | survives on 22 and 24: it changes only another major, where R1 asserts nothing; no Node 23 or 25 run |
| branch `if (xnParses)` | `if (false)` (refusal only) | acceptance 2 fails on Node 24 |
| branch `if (xnParses)` | `if (true)` (probe only) | acceptance 2 fails on Node 22 |
| branch `if (xnParses)` | `if (!xnParses)` | acceptance 2 fails on both |

### Raw run: RED, base under Node 24.22.3
```text
executable: C:\Users\Admin\AppData\Local\Temp\claude\s\788118187628\scratchpad\node24\node-v24.22.3-win-x64\node.exe
node --version: v24.22.3
host OS: Microsoft Windows [Version 10.0.26300.9974]
command: C:\Users\Admin\AppData\Local\Temp\claude\s\788118187628\scratchpad\node24\node-v24.22.3-win-x64\node.exe --test --test-reporter=tap tests/infra/web-devtools-allow-url.test.ts
revision: c05c15a9954d1f6a6c2276d1dfdb3ba8ec047b27 dirty: 
TAP version 13
# Subtest: acceptance 1: a startSession with no pattern launches with the two loopback patterns and no other, and the record holds those two [R32]
ok 1 - acceptance 1: a startSession with no pattern launches with the two loopback patterns and no other, and the record holds those two [R32]
  ---
  duration_ms: 113.0365
  type: 'test'
  ...
# Subtest: acceptance 2: a startSession given https://staging.example.test/* launches with the two loopback patterns and that one, and no other [R32]
ok 2 - acceptance 2: a startSession given https://staging.example.test/* launches with the two loopback patterns and that one, and no other [R32]
  ---
  duration_ms: 104.3048
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a lone *: class refused [R33]
ok 3 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a lone *: class refused [R33]
  ---
  duration_ms: 0.7873
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a host that is *: class refused [R33]
ok 4 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a host that is *: class refused [R33]
  ---
  duration_ms: 0.1528
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a regular-expression group (a|b): class refused [R33]
ok 5 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a regular-expression group (a|b): class refused [R33]
  ---
  duration_ms: 0.1822
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a named group :port: class refused [R33]
ok 6 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a named group :port: class refused [R33]
  ---
  duration_ms: 0.1345
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a partial IPv4 wildcard: class refused [R33]
ok 7 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a partial IPv4 wildcard: class refused [R33]
  ---
  duration_ms: 0.1051
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a host in brackets: class refused [R33]
ok 8 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a host in brackets: class refused [R33]
  ---
  duration_ms: 0.0824
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a space: class refused [R33]
ok 9 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a space: class refused [R33]
  ---
  duration_ms: 0.1445
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a leading dash: class refused [R33]
ok 10 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a leading dash: class refused [R33]
  ---
  duration_ms: 0.2312
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a control character: class refused [R33]
ok 11 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a control character: class refused [R33]
  ---
  duration_ms: 0.1417
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with 201 characters: class refused [R33]
ok 12 - acceptance 3: checkAllowUrlPatterns refuses a pattern with 201 characters: class refused [R33]
  ---
  duration_ms: 0.1072
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a host with a * and letters: class refused [R33]
ok 13 - checkAllowUrlPatterns refuses a pattern with a host with a * and letters: class refused [R33]
  ---
  duration_ms: 0.1273
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with the scheme ftp: class refused [R33]
ok 14 - checkAllowUrlPatterns refuses a pattern with the scheme ftp: class refused [R33]
  ---
  duration_ms: 0.0723
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with the scheme in upper case: class refused [R33]
ok 15 - checkAllowUrlPatterns refuses a pattern with the scheme in upper case: class refused [R33]
  ---
  duration_ms: 0.0473
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with no path: class refused [R33]
ok 16 - checkAllowUrlPatterns refuses a pattern with no path: class refused [R33]
  ---
  duration_ms: 0.0483
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a host of digits that is not a full IPv4 address (three parts): class refused [R33]
ok 17 - checkAllowUrlPatterns refuses a pattern with a host of digits that is not a full IPv4 address (three parts): class refused [R33]
  ---
  duration_ms: 0.2294
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a host of digits that is not a full IPv4 address (five parts): class refused [R33]
ok 18 - checkAllowUrlPatterns refuses a pattern with a host of digits that is not a full IPv4 address (five parts): class refused [R33]
  ---
  duration_ms: 0.1065
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with an IPv4 part above 255: class refused [R33]
ok 19 - checkAllowUrlPatterns refuses a pattern with an IPv4 part above 255: class refused [R33]
  ---
  duration_ms: 0.1333
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a host of digits only: class refused [R33]
ok 20 - checkAllowUrlPatterns refuses a pattern with a host of digits only: class refused [R33]
  ---
  duration_ms: 0.0664
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a port of letters: class refused [R33]
ok 21 - checkAllowUrlPatterns refuses a pattern with a port of letters: class refused [R33]
  ---
  duration_ms: 0.0674
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a query in the path: class refused [R33]
ok 22 - checkAllowUrlPatterns refuses a pattern with a query in the path: class refused [R33]
  ---
  duration_ms: 0.0579
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a trailing line feed: class refused [R33]
ok 23 - checkAllowUrlPatterns refuses a pattern with a trailing line feed: class refused [R33]
  ---
  duration_ms: 0.0639
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with an empty pattern: class refused [R33]
ok 24 - checkAllowUrlPatterns refuses a pattern with an empty pattern: class refused [R33]
  ---
  duration_ms: 0.0573
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a list whose second pattern is outside the form [R33]
ok 25 - checkAllowUrlPatterns refuses a list whose second pattern is outside the form [R33]
  ---
  duration_ms: 0.0794
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the scheme http [R33]
ok 26 - checkAllowUrlPatterns accepts a pattern with the scheme http [R33]
  ---
  duration_ms: 0.0873
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the scheme https [R33]
ok 27 - checkAllowUrlPatterns accepts a pattern with the scheme https [R33]
  ---
  duration_ms: 0.0425
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the scheme * [R33]
ok 28 - checkAllowUrlPatterns accepts a pattern with the scheme * [R33]
  ---
  duration_ms: 0.033
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a host of one letter [R33]
ok 29 - checkAllowUrlPatterns accepts a pattern with a host of one letter [R33]
  ---
  duration_ms: 0.0627
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a host that is a full IPv4 address [R33]
ok 30 - checkAllowUrlPatterns accepts a pattern with a host that is a full IPv4 address [R33]
  ---
  duration_ms: 0.0622
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the IPv4 parts 0 and 255 [R33]
ok 31 - checkAllowUrlPatterns accepts a pattern with the IPv4 parts 0 and 255 [R33]
  ---
  duration_ms: 0.0875
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a port of digits [R33]
ok 32 - checkAllowUrlPatterns accepts a pattern with a port of digits [R33]
  ---
  duration_ms: 0.0385
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a port that is * [R33]
ok 33 - checkAllowUrlPatterns accepts a pattern with a port that is * [R33]
  ---
  duration_ms: 0.0295
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a host with a dash and a digit [R33]
ok 34 - checkAllowUrlPatterns accepts a pattern with a host with a dash and a digit [R33]
  ---
  duration_ms: 0.0328
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a path of every allowed character [R33]
ok 35 - checkAllowUrlPatterns accepts a pattern with a path of every allowed character [R33]
  ---
  duration_ms: 0.0297
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with an empty path [R33]
ok 36 - checkAllowUrlPatterns accepts a pattern with an empty path [R33]
  ---
  duration_ms: 0.0245
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with 200 characters [R33]
ok 37 - checkAllowUrlPatterns accepts a pattern with 200 characters [R33]
  ---
  duration_ms: 0.0317
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the default *://localhost:*/* [R33]
ok 38 - checkAllowUrlPatterns accepts a pattern with the default *://localhost:*/* [R33]
  ---
  duration_ms: 0.0238
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the default *://127.0.0.1:*/* [R33]
ok 39 - checkAllowUrlPatterns accepts a pattern with the default *://127.0.0.1:*/* [R33]
  ---
  duration_ms: 0.0242
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts an empty list [R33]
ok 40 - checkAllowUrlPatterns accepts an empty list [R33]
  ---
  duration_ms: 0.0586
  type: 'test'
  ...
# Subtest: acceptance 4: a startSession given a refused pattern makes no runner call and writes no record [R33]
ok 41 - acceptance 4: a startSession given a refused pattern makes no runner call and writes no record [R33]
  ---
  duration_ms: 4.6471
  type: 'test'
  ...
# Subtest: acceptance 5: the probe calls fetch 127.0.0.2 then 127.0.0.1, each with --sessionId and the id after its arguments, in the cache root with a bound of 60000 ms; the start completes [R34]
ok 42 - acceptance 5: the probe calls fetch 127.0.0.2 then 127.0.0.1, each with --sessionId and the id after its arguments, in the cache root with a bound of 60000 ms; the start completes [R34]
  ---
  duration_ms: 80.8617
  type: 'test'
  ...
# Subtest: acceptance 6: with the caller pattern http://127.0.0.2:*/* the probe address is 127.0.0.3, and the start completes when that request is blocked [R34]
ok 43 - acceptance 6: with the caller pattern http://127.0.0.2:*/* the probe address is 127.0.0.3, and the start completes when that request is blocked [R34]
  ---
  duration_ms: 92.2843
  type: 'test'
  ...
# Subtest: a caller pattern that names 127.0.0.3 leaves 127.0.0.2 the probe address: the first host no pattern names [R34]
ok 44 - a caller pattern that names 127.0.0.3 leaves 127.0.0.2 the probe address: the first host no pattern names [R34]
  ---
  duration_ms: 91.8199
  type: 'test'
  ...
# Subtest: patterns that name 127.0.0.2 up to 127.0.0.253 leave 127.0.0.254 the probe address [R34]
ok 45 - patterns that name 127.0.0.2 up to 127.0.0.253 leave 127.0.0.254 the probe address [R34]
  ---
  duration_ms: 258.2164
  type: 'test'
  ...
# Subtest: a session whose patterns name every host from 127.0.0.2 to 127.0.0.254 is refused before any call or record [R34]
ok 46 - a session whose patterns name every host from 127.0.0.2 to 127.0.0.254 is refused before any call or record [R34]
  ---
  duration_ms: 4.1133
  type: 'test'
  ...
# Subtest: acceptance 7: a second output that also holds net::ERR_INTERNET_DISCONNECTED stops the session with class chrome-missing [R34]
ok 47 - acceptance 7: a second output that also holds net::ERR_INTERNET_DISCONNECTED stops the session with class chrome-missing [R34]
  ---
  duration_ms: 113.851
  type: 'test'
  ...
# Subtest: acceptance 8: a first probe output that holds net::ERR_CONNECTION_REFUSED is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
ok 48 - acceptance 8: a first probe output that holds net::ERR_CONNECTION_REFUSED is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
  ---
  duration_ms: 95.7413
  type: 'test'
  ...
# Subtest: acceptance 8: a first probe output that holds fetched is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
ok 49 - acceptance 8: a first probe output that holds fetched is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
  ---
  duration_ms: 94.3881
  type: 'test'
  ...
# Subtest: acceptance 8: a first probe output that holds net::ERR_NAME_NOT_RESOLVED is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
ok 50 - acceptance 8: a first probe output that holds net::ERR_NAME_NOT_RESOLVED is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
  ---
  duration_ms: 99.7849
  type: 'test'
  ...
# Subtest: acceptance 8: a first probe output that holds only is blocked by blocklist/allowlist rules is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
ok 51 - acceptance 8: a first probe output that holds only is blocked by blocklist/allowlist rules is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
  ---
  duration_ms: 98.1707
  type: 'test'
  ...
# Subtest: a first output that holds net::ERR_INTERNET_DISCONNECTED on standard error proves the block: the start completes [R34]
ok 52 - a first output that holds net::ERR_INTERNET_DISCONNECTED on standard error proves the block: the start completes [R34]
  ---
  duration_ms: 92.6273
  type: 'test'
  ...
# Subtest: a second output that holds net::ERR_INTERNET_DISCONNECTED on standard error stops the session with class chrome-missing [R34]
ok 53 - a second output that holds net::ERR_INTERNET_DISCONNECTED on standard error stops the session with class chrome-missing [R34]
  ---
  duration_ms: 114.0241
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 1 that exits 1 ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 54 - acceptance 9: probe call 1 that exits 1 ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 90.8071
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 1 that exits 0 with a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 55 - acceptance 9: probe call 1 that exits 0 with a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 94.8305
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 1 that ends by a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 56 - acceptance 9: probe call 1 that ends by a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 75.8319
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 1 that passes its bound ends with class timeout and the guard runs the stop once [R34]
ok 57 - acceptance 9: probe call 1 that passes its bound ends with class timeout and the guard runs the stop once [R34]
  ---
  duration_ms: 79.5399
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 2 that exits 1 ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 58 - acceptance 9: probe call 2 that exits 1 ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 101.9495
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 2 that exits 0 with a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 59 - acceptance 9: probe call 2 that exits 0 with a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 100.0217
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 2 that ends by a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 60 - acceptance 9: probe call 2 that ends by a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 106.0866
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 2 that passes its bound ends with class timeout and the guard runs the stop once [R34]
ok 61 - acceptance 9: probe call 2 that passes its bound ends with class timeout and the guard runs the stop once [R34]
  ---
  duration_ms: 95.2568
  type: 'test'
  ...
# Subtest: acceptance 10: after each probe call the record holds every descendant of the daemon pid the listing then shows, once each, as { pid, startMs: null } [R34]
ok 62 - acceptance 10: after each probe call the record holds every descendant of the daemon pid the listing then shows, once each, as { pid, startMs: null } [R34]
  ---
  duration_ms: 103.69
  type: 'test'
  ...
# Subtest: acceptance 10: the record holds the browser pids before the first output is read: a first output that proves no block finds them at the stop [R34]
ok 63 - acceptance 10: the record holds the browser pids before the first output is read: a first output that proves no block finds them at the stop [R34]
  ---
  duration_ms: 92.0238
  type: 'test'
  ...
# Subtest: acceptance 10: the identity holds the browser pids before the record does: an interrupt during the listing leaves them out of the record, and the stop watches them [R34]
ok 64 - acceptance 10: the identity holds the browser pids before the record does: an interrupt during the listing leaves them out of the record, and the stop watches them [R34]
  ---
  duration_ms: 97.7546
  type: 'test'
  ...
# Subtest: acceptance 10: a listing after a probe call that returns text ends the start with class daemon-unreachable, and the guard runs the stop once [R34]
ok 65 - acceptance 10: a listing after a probe call that returns text ends the start with class daemon-unreachable, and the guard runs the stop once [R34]
  ---
  duration_ms: 97.3043
  type: 'test'
  ...
# Subtest: acceptance 10: a listing after a probe call that throws ends the start with class daemon-unreachable, and the guard runs the stop once [R34]
ok 66 - acceptance 10: a listing after a probe call that throws ends the start with class daemon-unreachable, and the guard runs the stop once [R34]
  ---
  duration_ms: 89.2492
  type: 'test'
  ...
# Subtest: acceptance 11: a record write of the browser pids that fails once: the stop watches the pids the guard holds, the session is cleaned up, the start ends internal [R34]
ok 67 - acceptance 11: a record write of the browser pids that fails once: the stop watches the pids the guard holds, the session is cleaned up, the start ends internal [R34]
  ---
  duration_ms: 2108.4208
  type: 'test'
  ...
# Subtest: a record removed before the write of the browser pids: internal, the record is not written again by the start, the stop cleans up from its identity [R34]
ok 68 - a record removed before the write of the browser pids: internal, the record is not written again by the start, the stop cleans up from its identity [R34]
  ---
  duration_ms: 103.2464
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://127.0.0.002:*/* names 127.0.0.2 as a URL host: the probe address is 127.0.0.3, and the argv and the record keep the caller's text [R34]
ok 69 - F1: the caller pattern http://127.0.0.002:*/* names 127.0.0.2 as a URL host: the probe address is 127.0.0.3, and the argv and the record keep the caller's text [R34]
  ---
  duration_ms: 136.9327
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://0x7f.0.0.2:*/* names 127.0.0.2 as a URL host: the probe address is 127.0.0.3, and the argv and the record keep the caller's text [R34]
ok 70 - F1: the caller pattern http://0x7f.0.0.2:*/* names 127.0.0.2 as a URL host: the probe address is 127.0.0.3, and the argv and the record keep the caller's text [R34]
  ---
  duration_ms: 115.1215
  type: 'test'
  ...
# Subtest: F1: the closed form accepts the alias 127.0.0.002 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
ok 71 - F1: the closed form accepts the alias 127.0.0.002 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
  ---
  duration_ms: 106.9405
  type: 'test'
  ...
# Subtest: F1: the closed form accepts the alias 0x7f.0.0.2 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
ok 72 - F1: the closed form accepts the alias 0x7f.0.0.2 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
  ---
  duration_ms: 96.1038
  type: 'test'
  ...
# Subtest: F1: the closed form accepts the alias 0x7f000002 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
ok 73 - F1: the closed form accepts the alias 0x7f000002 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
  ---
  duration_ms: 98.7245
  type: 'test'
  ...
# Subtest: F1: the closed form refuses the alias 127.2 of 127.0.0.2: class refused [R33]
ok 74 - F1: the closed form refuses the alias 127.2 of 127.0.0.2: class refused [R33]
  ---
  duration_ms: 0.2433
  type: 'test'
  ...
# Subtest: F1: the closed form refuses the alias 127.0.0.2. of 127.0.0.2: class refused [R33]
ok 75 - F1: the closed form refuses the alias 127.0.0.2. of 127.0.0.2: class refused [R33]
  ---
  duration_ms: 0.0535
  type: 'test'
  ...
# Subtest: F1: the closed form refuses the alias 0177.0.0.2 of 127.0.0.2: class refused [R33]
ok 76 - F1: the closed form refuses the alias 0177.0.0.2 of 127.0.0.2: class refused [R33]
  ---
  duration_ms: 0.0395
  type: 'test'
  ...
# Subtest: F1: the closed form refuses the alias 2130706434 of 127.0.0.2: class refused [R33]
ok 77 - F1: the closed form refuses the alias 2130706434 of 127.0.0.2: class refused [R33]
  ---
  duration_ms: 0.0389
  type: 'test'
  ...
# Subtest: F1: 127.0.0.2 and the alias 127.0.0.003 of 127.0.0.3 make 127.0.0.4 the probe address [R34]
ok 78 - F1: 127.0.0.2 and the alias 127.0.0.003 of 127.0.0.3 make 127.0.0.4 the probe address [R34]
  ---
  duration_ms: 100.3486
  type: 'test'
  ...
# Subtest: F1: 127.0.0.2 and the alias 0x7f.0.0.3 of 127.0.0.3 make 127.0.0.4 the probe address [R34]
ok 79 - F1: 127.0.0.2 and the alias 0x7f.0.0.3 of 127.0.0.3 make 127.0.0.4 the probe address [R34]
  ---
  duration_ms: 97.1934
  type: 'test'
  ...
# Subtest: F1: aliases that name every host from 127.0.0.2 to 127.0.0.254 are refused before any call or record [R34]
ok 80 - F1: aliases that name every host from 127.0.0.2 to 127.0.0.254 are refused before any call or record [R34]
  ---
  duration_ms: 4.111
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://LOCALHOST/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
ok 81 - F1: the caller pattern http://LOCALHOST/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
  ---
  duration_ms: 104.8529
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://127.0.0.001/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
ok 82 - F1: the caller pattern http://127.0.0.001/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
  ---
  duration_ms: 98.7962
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://0x7f000001/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
ok 83 - F1: the caller pattern http://0x7f000001/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
  ---
  duration_ms: 91.545
  type: 'test'
  ...
# Subtest: F1: a pattern whose host a.0.0.1 the closed form accepts and the URL parser refuses is refused before any call or record [R34]
ok 84 - F1: a pattern whose host a.0.0.1 the closed form accepts and the URL parser refuses is refused before any call or record [R34]
  ---
  duration_ms: 3.3058
  type: 'test'
  ...
# Subtest: F1: a pattern whose host 0x7g.0.0.1 the closed form accepts and the URL parser refuses is refused before any call or record [R34]
ok 85 - F1: a pattern whose host 0x7g.0.0.1 the closed form accepts and the URL parser refuses is refused before any call or record [R34]
  ---
  duration_ms: 3.3565
  type: 'test'
  ...
# Subtest: F1: a pattern whose host xn--zz the closed form accepts and the URL parser refuses is refused before any call or record [R34]
not ok 86 - F1: a pattern whose host xn--zz the closed form accepts and the URL parser refuses is refused before any call or record [R34]
  ---
  duration_ms: 99.7177
  type: 'test'
  location: 'D:\\wt\\AIDLC\\T0-ALLOW-URL-NODE24\\tests\\infra\\web-devtools-allow-url.test.ts:554:3'
  failureType: 'testCodeFailure'
  error: 'the call did not throw'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  operator: 'fail'
  stack: |-
    rejection (file:///D:/wt/AIDLC/T0-ALLOW-URL-NODE24/tests/infra/web-devtools-allow-url.test.ts:185:10)
    async failure (file:///D:/wt/AIDLC/T0-ALLOW-URL-NODE24/tests/infra/web-devtools-allow-url.test.ts:188:15)
    async TestContext.<anonymous> (file:///D:/wt/AIDLC/T0-ALLOW-URL-NODE24/tests/infra/web-devtools-allow-url.test.ts:556:15)
    async Test.run (node:internal/test_runner/test:1409:7)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
1..86
# tests 86
# suites 0
# pass 85
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 6485.9971
exit code: 1
```

### Raw run: GREEN, candidate under Node 22.23.1
```text
executable: C:\Program Files\nodejs\node.exe
node --version: v22.23.1
host OS: Microsoft Windows [Version 10.0.26300.9974]
command: C:\Program Files\nodejs\node.exe --test --test-reporter=tap tests/infra/web-devtools-allow-url.test.ts
revision: a2710eb04e1c6d0ee2c5c8546827f21389ed66af dirty: 
TAP version 13
# Subtest: acceptance 1: a startSession with no pattern launches with the two loopback patterns and no other, and the record holds those two [R32]
ok 1 - acceptance 1: a startSession with no pattern launches with the two loopback patterns and no other, and the record holds those two [R32]
  ---
  duration_ms: 56.4367
  type: 'test'
  ...
# Subtest: acceptance 2: a startSession given https://staging.example.test/* launches with the two loopback patterns and that one, and no other [R32]
ok 2 - acceptance 2: a startSession given https://staging.example.test/* launches with the two loopback patterns and that one, and no other [R32]
  ---
  duration_ms: 45.5514
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a lone *: class refused [R33]
ok 3 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a lone *: class refused [R33]
  ---
  duration_ms: 0.676
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a host that is *: class refused [R33]
ok 4 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a host that is *: class refused [R33]
  ---
  duration_ms: 0.1011
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a regular-expression group (a|b): class refused [R33]
ok 5 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a regular-expression group (a|b): class refused [R33]
  ---
  duration_ms: 0.0879
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a named group :port: class refused [R33]
ok 6 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a named group :port: class refused [R33]
  ---
  duration_ms: 0.1006
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a partial IPv4 wildcard: class refused [R33]
ok 7 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a partial IPv4 wildcard: class refused [R33]
  ---
  duration_ms: 0.0788
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a host in brackets: class refused [R33]
ok 8 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a host in brackets: class refused [R33]
  ---
  duration_ms: 0.0774
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a space: class refused [R33]
ok 9 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a space: class refused [R33]
  ---
  duration_ms: 0.2511
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a leading dash: class refused [R33]
ok 10 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a leading dash: class refused [R33]
  ---
  duration_ms: 0.3314
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a control character: class refused [R33]
ok 11 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a control character: class refused [R33]
  ---
  duration_ms: 0.2017
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with 201 characters: class refused [R33]
ok 12 - acceptance 3: checkAllowUrlPatterns refuses a pattern with 201 characters: class refused [R33]
  ---
  duration_ms: 0.0895
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a host with a * and letters: class refused [R33]
ok 13 - checkAllowUrlPatterns refuses a pattern with a host with a * and letters: class refused [R33]
  ---
  duration_ms: 0.1015
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with the scheme ftp: class refused [R33]
ok 14 - checkAllowUrlPatterns refuses a pattern with the scheme ftp: class refused [R33]
  ---
  duration_ms: 0.0506
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with the scheme in upper case: class refused [R33]
ok 15 - checkAllowUrlPatterns refuses a pattern with the scheme in upper case: class refused [R33]
  ---
  duration_ms: 0.0512
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with no path: class refused [R33]
ok 16 - checkAllowUrlPatterns refuses a pattern with no path: class refused [R33]
  ---
  duration_ms: 0.0452
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a host of digits that is not a full IPv4 address (three parts): class refused [R33]
ok 17 - checkAllowUrlPatterns refuses a pattern with a host of digits that is not a full IPv4 address (three parts): class refused [R33]
  ---
  duration_ms: 0.1668
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a host of digits that is not a full IPv4 address (five parts): class refused [R33]
ok 18 - checkAllowUrlPatterns refuses a pattern with a host of digits that is not a full IPv4 address (five parts): class refused [R33]
  ---
  duration_ms: 0.0702
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with an IPv4 part above 255: class refused [R33]
ok 19 - checkAllowUrlPatterns refuses a pattern with an IPv4 part above 255: class refused [R33]
  ---
  duration_ms: 0.1285
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a host of digits only: class refused [R33]
ok 20 - checkAllowUrlPatterns refuses a pattern with a host of digits only: class refused [R33]
  ---
  duration_ms: 0.051
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a port of letters: class refused [R33]
ok 21 - checkAllowUrlPatterns refuses a pattern with a port of letters: class refused [R33]
  ---
  duration_ms: 0.0486
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a query in the path: class refused [R33]
ok 22 - checkAllowUrlPatterns refuses a pattern with a query in the path: class refused [R33]
  ---
  duration_ms: 0.0473
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a trailing line feed: class refused [R33]
ok 23 - checkAllowUrlPatterns refuses a pattern with a trailing line feed: class refused [R33]
  ---
  duration_ms: 0.0439
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with an empty pattern: class refused [R33]
ok 24 - checkAllowUrlPatterns refuses a pattern with an empty pattern: class refused [R33]
  ---
  duration_ms: 0.0487
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a list whose second pattern is outside the form [R33]
ok 25 - checkAllowUrlPatterns refuses a list whose second pattern is outside the form [R33]
  ---
  duration_ms: 0.0787
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the scheme http [R33]
ok 26 - checkAllowUrlPatterns accepts a pattern with the scheme http [R33]
  ---
  duration_ms: 0.1012
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the scheme https [R33]
ok 27 - checkAllowUrlPatterns accepts a pattern with the scheme https [R33]
  ---
  duration_ms: 0.0464
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the scheme * [R33]
ok 28 - checkAllowUrlPatterns accepts a pattern with the scheme * [R33]
  ---
  duration_ms: 0.1706
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a host of one letter [R33]
ok 29 - checkAllowUrlPatterns accepts a pattern with a host of one letter [R33]
  ---
  duration_ms: 0.0768
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a host that is a full IPv4 address [R33]
ok 30 - checkAllowUrlPatterns accepts a pattern with a host that is a full IPv4 address [R33]
  ---
  duration_ms: 0.0559
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the IPv4 parts 0 and 255 [R33]
ok 31 - checkAllowUrlPatterns accepts a pattern with the IPv4 parts 0 and 255 [R33]
  ---
  duration_ms: 0.0464
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a port of digits [R33]
ok 32 - checkAllowUrlPatterns accepts a pattern with a port of digits [R33]
  ---
  duration_ms: 0.0557
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a port that is * [R33]
ok 33 - checkAllowUrlPatterns accepts a pattern with a port that is * [R33]
  ---
  duration_ms: 0.0875
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a host with a dash and a digit [R33]
ok 34 - checkAllowUrlPatterns accepts a pattern with a host with a dash and a digit [R33]
  ---
  duration_ms: 0.0864
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a path of every allowed character [R33]
ok 35 - checkAllowUrlPatterns accepts a pattern with a path of every allowed character [R33]
  ---
  duration_ms: 0.1829
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with an empty path [R33]
ok 36 - checkAllowUrlPatterns accepts a pattern with an empty path [R33]
  ---
  duration_ms: 0.1074
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with 200 characters [R33]
ok 37 - checkAllowUrlPatterns accepts a pattern with 200 characters [R33]
  ---
  duration_ms: 0.085
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the default *://localhost:*/* [R33]
ok 38 - checkAllowUrlPatterns accepts a pattern with the default *://localhost:*/* [R33]
  ---
  duration_ms: 0.077
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the default *://127.0.0.1:*/* [R33]
ok 39 - checkAllowUrlPatterns accepts a pattern with the default *://127.0.0.1:*/* [R33]
  ---
  duration_ms: 0.0723
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts an empty list [R33]
ok 40 - checkAllowUrlPatterns accepts an empty list [R33]
  ---
  duration_ms: 0.1218
  type: 'test'
  ...
# Subtest: acceptance 4: a startSession given a refused pattern makes no runner call and writes no record [R33]
ok 41 - acceptance 4: a startSession given a refused pattern makes no runner call and writes no record [R33]
  ---
  duration_ms: 5.1738
  type: 'test'
  ...
# Subtest: acceptance 5: the probe calls fetch 127.0.0.2 then 127.0.0.1, each with --sessionId and the id after its arguments, in the cache root with a bound of 60000 ms; the start completes [R34]
ok 42 - acceptance 5: the probe calls fetch 127.0.0.2 then 127.0.0.1, each with --sessionId and the id after its arguments, in the cache root with a bound of 60000 ms; the start completes [R34]
  ---
  duration_ms: 41.9454
  type: 'test'
  ...
# Subtest: acceptance 6: with the caller pattern http://127.0.0.2:*/* the probe address is 127.0.0.3, and the start completes when that request is blocked [R34]
ok 43 - acceptance 6: with the caller pattern http://127.0.0.2:*/* the probe address is 127.0.0.3, and the start completes when that request is blocked [R34]
  ---
  duration_ms: 38.7465
  type: 'test'
  ...
# Subtest: a caller pattern that names 127.0.0.3 leaves 127.0.0.2 the probe address: the first host no pattern names [R34]
ok 44 - a caller pattern that names 127.0.0.3 leaves 127.0.0.2 the probe address: the first host no pattern names [R34]
  ---
  duration_ms: 40.0343
  type: 'test'
  ...
# Subtest: patterns that name 127.0.0.2 up to 127.0.0.253 leave 127.0.0.254 the probe address [R34]
ok 45 - patterns that name 127.0.0.2 up to 127.0.0.253 leave 127.0.0.254 the probe address [R34]
  ---
  duration_ms: 43.6613
  type: 'test'
  ...
# Subtest: a session whose patterns name every host from 127.0.0.2 to 127.0.0.254 is refused before any call or record [R34]
ok 46 - a session whose patterns name every host from 127.0.0.2 to 127.0.0.254 is refused before any call or record [R34]
  ---
  duration_ms: 5.0502
  type: 'test'
  ...
# Subtest: acceptance 7: a second output that also holds net::ERR_INTERNET_DISCONNECTED stops the session with class chrome-missing [R34]
ok 47 - acceptance 7: a second output that also holds net::ERR_INTERNET_DISCONNECTED stops the session with class chrome-missing [R34]
  ---
  duration_ms: 56.9517
  type: 'test'
  ...
# Subtest: acceptance 8: a first probe output that holds net::ERR_CONNECTION_REFUSED is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
ok 48 - acceptance 8: a first probe output that holds net::ERR_CONNECTION_REFUSED is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
  ---
  duration_ms: 39.4794
  type: 'test'
  ...
# Subtest: acceptance 8: a first probe output that holds fetched is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
ok 49 - acceptance 8: a first probe output that holds fetched is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
  ---
  duration_ms: 42.3803
  type: 'test'
  ...
# Subtest: acceptance 8: a first probe output that holds net::ERR_NAME_NOT_RESOLVED is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
ok 50 - acceptance 8: a first probe output that holds net::ERR_NAME_NOT_RESOLVED is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
  ---
  duration_ms: 39.931
  type: 'test'
  ...
# Subtest: acceptance 8: a first probe output that holds only is blocked by blocklist/allowlist rules is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
ok 51 - acceptance 8: a first probe output that holds only is blocked by blocklist/allowlist rules is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
  ---
  duration_ms: 39.3298
  type: 'test'
  ...
# Subtest: a first output that holds net::ERR_INTERNET_DISCONNECTED on standard error proves the block: the start completes [R34]
ok 52 - a first output that holds net::ERR_INTERNET_DISCONNECTED on standard error proves the block: the start completes [R34]
  ---
  duration_ms: 39.7341
  type: 'test'
  ...
# Subtest: a second output that holds net::ERR_INTERNET_DISCONNECTED on standard error stops the session with class chrome-missing [R34]
ok 53 - a second output that holds net::ERR_INTERNET_DISCONNECTED on standard error stops the session with class chrome-missing [R34]
  ---
  duration_ms: 48.0605
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 1 that exits 1 ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 54 - acceptance 9: probe call 1 that exits 1 ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 42.4063
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 1 that exits 0 with a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 55 - acceptance 9: probe call 1 that exits 0 with a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 44.7213
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 1 that ends by a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 56 - acceptance 9: probe call 1 that ends by a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 42.4157
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 1 that passes its bound ends with class timeout and the guard runs the stop once [R34]
ok 57 - acceptance 9: probe call 1 that passes its bound ends with class timeout and the guard runs the stop once [R34]
  ---
  duration_ms: 34.225
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 2 that exits 1 ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 58 - acceptance 9: probe call 2 that exits 1 ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 48.9632
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 2 that exits 0 with a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 59 - acceptance 9: probe call 2 that exits 0 with a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 44.3606
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 2 that ends by a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 60 - acceptance 9: probe call 2 that ends by a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 46.6896
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 2 that passes its bound ends with class timeout and the guard runs the stop once [R34]
ok 61 - acceptance 9: probe call 2 that passes its bound ends with class timeout and the guard runs the stop once [R34]
  ---
  duration_ms: 44.8522
  type: 'test'
  ...
# Subtest: acceptance 10: after each probe call the record holds every descendant of the daemon pid the listing then shows, once each, as { pid, startMs: null } [R34]
ok 62 - acceptance 10: after each probe call the record holds every descendant of the daemon pid the listing then shows, once each, as { pid, startMs: null } [R34]
  ---
  duration_ms: 38.4324
  type: 'test'
  ...
# Subtest: acceptance 10: the record holds the browser pids before the first output is read: a first output that proves no block finds them at the stop [R34]
ok 63 - acceptance 10: the record holds the browser pids before the first output is read: a first output that proves no block finds them at the stop [R34]
  ---
  duration_ms: 41.3513
  type: 'test'
  ...
# Subtest: acceptance 10: the identity holds the browser pids before the record does: an interrupt during the listing leaves them out of the record, and the stop watches them [R34]
ok 64 - acceptance 10: the identity holds the browser pids before the record does: an interrupt during the listing leaves them out of the record, and the stop watches them [R34]
  ---
  duration_ms: 41.2687
  type: 'test'
  ...
# Subtest: acceptance 10: a listing after a probe call that returns text ends the start with class daemon-unreachable, and the guard runs the stop once [R34]
ok 65 - acceptance 10: a listing after a probe call that returns text ends the start with class daemon-unreachable, and the guard runs the stop once [R34]
  ---
  duration_ms: 41.5828
  type: 'test'
  ...
# Subtest: acceptance 10: a listing after a probe call that throws ends the start with class daemon-unreachable, and the guard runs the stop once [R34]
ok 66 - acceptance 10: a listing after a probe call that throws ends the start with class daemon-unreachable, and the guard runs the stop once [R34]
  ---
  duration_ms: 43.2253
  type: 'test'
  ...
# Subtest: acceptance 11: a record write of the browser pids that fails once: the stop watches the pids the guard holds, the session is cleaned up, the start ends internal [R34]
ok 67 - acceptance 11: a record write of the browser pids that fails once: the stop watches the pids the guard holds, the session is cleaned up, the start ends internal [R34]
  ---
  duration_ms: 2056.4997
  type: 'test'
  ...
# Subtest: a record removed before the write of the browser pids: internal, the record is not written again by the start, the stop cleans up from its identity [R34]
ok 68 - a record removed before the write of the browser pids: internal, the record is not written again by the start, the stop cleans up from its identity [R34]
  ---
  duration_ms: 40.3375
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://127.0.0.002:*/* names 127.0.0.2 as a URL host: the probe address is 127.0.0.3, and the argv and the record keep the caller's text [R34]
ok 69 - F1: the caller pattern http://127.0.0.002:*/* names 127.0.0.2 as a URL host: the probe address is 127.0.0.3, and the argv and the record keep the caller's text [R34]
  ---
  duration_ms: 40.7207
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://0x7f.0.0.2:*/* names 127.0.0.2 as a URL host: the probe address is 127.0.0.3, and the argv and the record keep the caller's text [R34]
ok 70 - F1: the caller pattern http://0x7f.0.0.2:*/* names 127.0.0.2 as a URL host: the probe address is 127.0.0.3, and the argv and the record keep the caller's text [R34]
  ---
  duration_ms: 39.6781
  type: 'test'
  ...
# Subtest: F1: the closed form accepts the alias 127.0.0.002 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
ok 71 - F1: the closed form accepts the alias 127.0.0.002 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
  ---
  duration_ms: 37.0709
  type: 'test'
  ...
# Subtest: F1: the closed form accepts the alias 0x7f.0.0.2 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
ok 72 - F1: the closed form accepts the alias 0x7f.0.0.2 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
  ---
  duration_ms: 38.8206
  type: 'test'
  ...
# Subtest: F1: the closed form accepts the alias 0x7f000002 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
ok 73 - F1: the closed form accepts the alias 0x7f000002 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
  ---
  duration_ms: 39.5269
  type: 'test'
  ...
# Subtest: F1: the closed form refuses the alias 127.2 of 127.0.0.2: class refused [R33]
ok 74 - F1: the closed form refuses the alias 127.2 of 127.0.0.2: class refused [R33]
  ---
  duration_ms: 0.3005
  type: 'test'
  ...
# Subtest: F1: the closed form refuses the alias 127.0.0.2. of 127.0.0.2: class refused [R33]
ok 75 - F1: the closed form refuses the alias 127.0.0.2. of 127.0.0.2: class refused [R33]
  ---
  duration_ms: 0.063
  type: 'test'
  ...
# Subtest: F1: the closed form refuses the alias 0177.0.0.2 of 127.0.0.2: class refused [R33]
ok 76 - F1: the closed form refuses the alias 0177.0.0.2 of 127.0.0.2: class refused [R33]
  ---
  duration_ms: 0.0473
  type: 'test'
  ...
# Subtest: F1: the closed form refuses the alias 2130706434 of 127.0.0.2: class refused [R33]
ok 77 - F1: the closed form refuses the alias 2130706434 of 127.0.0.2: class refused [R33]
  ---
  duration_ms: 0.0477
  type: 'test'
  ...
# Subtest: F1: 127.0.0.2 and the alias 127.0.0.003 of 127.0.0.3 make 127.0.0.4 the probe address [R34]
ok 78 - F1: 127.0.0.2 and the alias 127.0.0.003 of 127.0.0.3 make 127.0.0.4 the probe address [R34]
  ---
  duration_ms: 40.2619
  type: 'test'
  ...
# Subtest: F1: 127.0.0.2 and the alias 0x7f.0.0.3 of 127.0.0.3 make 127.0.0.4 the probe address [R34]
ok 79 - F1: 127.0.0.2 and the alias 0x7f.0.0.3 of 127.0.0.3 make 127.0.0.4 the probe address [R34]
  ---
  duration_ms: 36.4243
  type: 'test'
  ...
# Subtest: F1: aliases that name every host from 127.0.0.2 to 127.0.0.254 are refused before any call or record [R34]
ok 80 - F1: aliases that name every host from 127.0.0.2 to 127.0.0.254 are refused before any call or record [R34]
  ---
  duration_ms: 4.1675
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://LOCALHOST/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
ok 81 - F1: the caller pattern http://LOCALHOST/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
  ---
  duration_ms: 40.4293
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://127.0.0.001/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
ok 82 - F1: the caller pattern http://127.0.0.001/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
  ---
  duration_ms: 40.3715
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://0x7f000001/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
ok 83 - F1: the caller pattern http://0x7f000001/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
  ---
  duration_ms: 36.6208
  type: 'test'
  ...
# Subtest: T0-ALLOW-URL-NODE24 acceptance 1: the URL parser refuses xn--zz on Node 22 and accepts it on Node 24
ok 84 - T0-ALLOW-URL-NODE24 acceptance 1: the URL parser refuses xn--zz on Node 22 and accepts it on Node 24
  ---
  duration_ms: 0.1514
  type: 'test'
  ...
# Subtest: F1: a pattern whose host a.0.0.1 the closed form accepts and the URL parser refuses is refused before any call or record [R34]
ok 85 - F1: a pattern whose host a.0.0.1 the closed form accepts and the URL parser refuses is refused before any call or record [R34]
  ---
  duration_ms: 3.8327
  type: 'test'
  ...
# Subtest: F1: a pattern whose host 0x7g.0.0.1 the closed form accepts and the URL parser refuses is refused before any call or record [R34]
ok 86 - F1: a pattern whose host 0x7g.0.0.1 the closed form accepts and the URL parser refuses is refused before any call or record [R34]
  ---
  duration_ms: 4.5015
  type: 'test'
  ...
# Subtest: T0-ALLOW-URL-NODE24 acceptance 2: http://xn--zz/ is refused before any call or record where the URL parser refuses its host, else probed and recorded [R34]
ok 87 - T0-ALLOW-URL-NODE24 acceptance 2: http://xn--zz/ is refused before any call or record where the URL parser refuses its host, else probed and recorded [R34]
  ---
  duration_ms: 4.4536
  type: 'test'
  ...
1..87
# tests 87
# suites 0
# pass 87
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 4184.3332
exit code: 0
```

### Raw run: GREEN, candidate under Node 24.22.3
```text
executable: C:\Users\Admin\AppData\Local\Temp\claude\s\788118187628\scratchpad\node24\node-v24.22.3-win-x64\node.exe
node --version: v24.22.3
host OS: Microsoft Windows [Version 10.0.26300.9974]
command: C:\Users\Admin\AppData\Local\Temp\claude\s\788118187628\scratchpad\node24\node-v24.22.3-win-x64\node.exe --test --test-reporter=tap tests/infra/web-devtools-allow-url.test.ts
revision: a2710eb04e1c6d0ee2c5c8546827f21389ed66af dirty: 
TAP version 13
# Subtest: acceptance 1: a startSession with no pattern launches with the two loopback patterns and no other, and the record holds those two [R32]
ok 1 - acceptance 1: a startSession with no pattern launches with the two loopback patterns and no other, and the record holds those two [R32]
  ---
  duration_ms: 128.5581
  type: 'test'
  ...
# Subtest: acceptance 2: a startSession given https://staging.example.test/* launches with the two loopback patterns and that one, and no other [R32]
ok 2 - acceptance 2: a startSession given https://staging.example.test/* launches with the two loopback patterns and that one, and no other [R32]
  ---
  duration_ms: 91.3696
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a lone *: class refused [R33]
ok 3 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a lone *: class refused [R33]
  ---
  duration_ms: 0.6585
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a host that is *: class refused [R33]
ok 4 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a host that is *: class refused [R33]
  ---
  duration_ms: 0.1146
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a regular-expression group (a|b): class refused [R33]
ok 5 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a regular-expression group (a|b): class refused [R33]
  ---
  duration_ms: 0.1334
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a named group :port: class refused [R33]
ok 6 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a named group :port: class refused [R33]
  ---
  duration_ms: 0.0997
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a partial IPv4 wildcard: class refused [R33]
ok 7 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a partial IPv4 wildcard: class refused [R33]
  ---
  duration_ms: 0.1173
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a host in brackets: class refused [R33]
ok 8 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a host in brackets: class refused [R33]
  ---
  duration_ms: 0.0758
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a space: class refused [R33]
ok 9 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a space: class refused [R33]
  ---
  duration_ms: 0.0993
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a leading dash: class refused [R33]
ok 10 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a leading dash: class refused [R33]
  ---
  duration_ms: 0.1819
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with a control character: class refused [R33]
ok 11 - acceptance 3: checkAllowUrlPatterns refuses a pattern with a control character: class refused [R33]
  ---
  duration_ms: 0.1564
  type: 'test'
  ...
# Subtest: acceptance 3: checkAllowUrlPatterns refuses a pattern with 201 characters: class refused [R33]
ok 12 - acceptance 3: checkAllowUrlPatterns refuses a pattern with 201 characters: class refused [R33]
  ---
  duration_ms: 0.0936
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a host with a * and letters: class refused [R33]
ok 13 - checkAllowUrlPatterns refuses a pattern with a host with a * and letters: class refused [R33]
  ---
  duration_ms: 0.1287
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with the scheme ftp: class refused [R33]
ok 14 - checkAllowUrlPatterns refuses a pattern with the scheme ftp: class refused [R33]
  ---
  duration_ms: 0.0537
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with the scheme in upper case: class refused [R33]
ok 15 - checkAllowUrlPatterns refuses a pattern with the scheme in upper case: class refused [R33]
  ---
  duration_ms: 0.0461
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with no path: class refused [R33]
ok 16 - checkAllowUrlPatterns refuses a pattern with no path: class refused [R33]
  ---
  duration_ms: 0.0535
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a host of digits that is not a full IPv4 address (three parts): class refused [R33]
ok 17 - checkAllowUrlPatterns refuses a pattern with a host of digits that is not a full IPv4 address (three parts): class refused [R33]
  ---
  duration_ms: 0.2317
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a host of digits that is not a full IPv4 address (five parts): class refused [R33]
ok 18 - checkAllowUrlPatterns refuses a pattern with a host of digits that is not a full IPv4 address (five parts): class refused [R33]
  ---
  duration_ms: 0.0757
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with an IPv4 part above 255: class refused [R33]
ok 19 - checkAllowUrlPatterns refuses a pattern with an IPv4 part above 255: class refused [R33]
  ---
  duration_ms: 0.1486
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a host of digits only: class refused [R33]
ok 20 - checkAllowUrlPatterns refuses a pattern with a host of digits only: class refused [R33]
  ---
  duration_ms: 0.0751
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a port of letters: class refused [R33]
ok 21 - checkAllowUrlPatterns refuses a pattern with a port of letters: class refused [R33]
  ---
  duration_ms: 0.0729
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a query in the path: class refused [R33]
ok 22 - checkAllowUrlPatterns refuses a pattern with a query in the path: class refused [R33]
  ---
  duration_ms: 0.0871
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with a trailing line feed: class refused [R33]
ok 23 - checkAllowUrlPatterns refuses a pattern with a trailing line feed: class refused [R33]
  ---
  duration_ms: 0.0567
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a pattern with an empty pattern: class refused [R33]
ok 24 - checkAllowUrlPatterns refuses a pattern with an empty pattern: class refused [R33]
  ---
  duration_ms: 0.0379
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns refuses a list whose second pattern is outside the form [R33]
ok 25 - checkAllowUrlPatterns refuses a list whose second pattern is outside the form [R33]
  ---
  duration_ms: 0.0767
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the scheme http [R33]
ok 26 - checkAllowUrlPatterns accepts a pattern with the scheme http [R33]
  ---
  duration_ms: 0.0962
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the scheme https [R33]
ok 27 - checkAllowUrlPatterns accepts a pattern with the scheme https [R33]
  ---
  duration_ms: 0.0398
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the scheme * [R33]
ok 28 - checkAllowUrlPatterns accepts a pattern with the scheme * [R33]
  ---
  duration_ms: 0.0762
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a host of one letter [R33]
ok 29 - checkAllowUrlPatterns accepts a pattern with a host of one letter [R33]
  ---
  duration_ms: 0.077
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a host that is a full IPv4 address [R33]
ok 30 - checkAllowUrlPatterns accepts a pattern with a host that is a full IPv4 address [R33]
  ---
  duration_ms: 0.0426
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the IPv4 parts 0 and 255 [R33]
ok 31 - checkAllowUrlPatterns accepts a pattern with the IPv4 parts 0 and 255 [R33]
  ---
  duration_ms: 0.0337
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a port of digits [R33]
ok 32 - checkAllowUrlPatterns accepts a pattern with a port of digits [R33]
  ---
  duration_ms: 0.0388
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a port that is * [R33]
ok 33 - checkAllowUrlPatterns accepts a pattern with a port that is * [R33]
  ---
  duration_ms: 0.0528
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a host with a dash and a digit [R33]
ok 34 - checkAllowUrlPatterns accepts a pattern with a host with a dash and a digit [R33]
  ---
  duration_ms: 0.0345
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with a path of every allowed character [R33]
ok 35 - checkAllowUrlPatterns accepts a pattern with a path of every allowed character [R33]
  ---
  duration_ms: 0.0372
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with an empty path [R33]
ok 36 - checkAllowUrlPatterns accepts a pattern with an empty path [R33]
  ---
  duration_ms: 0.0314
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with 200 characters [R33]
ok 37 - checkAllowUrlPatterns accepts a pattern with 200 characters [R33]
  ---
  duration_ms: 0.0311
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the default *://localhost:*/* [R33]
ok 38 - checkAllowUrlPatterns accepts a pattern with the default *://localhost:*/* [R33]
  ---
  duration_ms: 0.0276
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts a pattern with the default *://127.0.0.1:*/* [R33]
ok 39 - checkAllowUrlPatterns accepts a pattern with the default *://127.0.0.1:*/* [R33]
  ---
  duration_ms: 0.0296
  type: 'test'
  ...
# Subtest: checkAllowUrlPatterns accepts an empty list [R33]
ok 40 - checkAllowUrlPatterns accepts an empty list [R33]
  ---
  duration_ms: 0.0557
  type: 'test'
  ...
# Subtest: acceptance 4: a startSession given a refused pattern makes no runner call and writes no record [R33]
ok 41 - acceptance 4: a startSession given a refused pattern makes no runner call and writes no record [R33]
  ---
  duration_ms: 4.4921
  type: 'test'
  ...
# Subtest: acceptance 5: the probe calls fetch 127.0.0.2 then 127.0.0.1, each with --sessionId and the id after its arguments, in the cache root with a bound of 60000 ms; the start completes [R34]
ok 42 - acceptance 5: the probe calls fetch 127.0.0.2 then 127.0.0.1, each with --sessionId and the id after its arguments, in the cache root with a bound of 60000 ms; the start completes [R34]
  ---
  duration_ms: 98.654
  type: 'test'
  ...
# Subtest: acceptance 6: with the caller pattern http://127.0.0.2:*/* the probe address is 127.0.0.3, and the start completes when that request is blocked [R34]
ok 43 - acceptance 6: with the caller pattern http://127.0.0.2:*/* the probe address is 127.0.0.3, and the start completes when that request is blocked [R34]
  ---
  duration_ms: 86.6189
  type: 'test'
  ...
# Subtest: a caller pattern that names 127.0.0.3 leaves 127.0.0.2 the probe address: the first host no pattern names [R34]
ok 44 - a caller pattern that names 127.0.0.3 leaves 127.0.0.2 the probe address: the first host no pattern names [R34]
  ---
  duration_ms: 92.1823
  type: 'test'
  ...
# Subtest: patterns that name 127.0.0.2 up to 127.0.0.253 leave 127.0.0.254 the probe address [R34]
ok 45 - patterns that name 127.0.0.2 up to 127.0.0.253 leave 127.0.0.254 the probe address [R34]
  ---
  duration_ms: 222.3837
  type: 'test'
  ...
# Subtest: a session whose patterns name every host from 127.0.0.2 to 127.0.0.254 is refused before any call or record [R34]
ok 46 - a session whose patterns name every host from 127.0.0.2 to 127.0.0.254 is refused before any call or record [R34]
  ---
  duration_ms: 5.938
  type: 'test'
  ...
# Subtest: acceptance 7: a second output that also holds net::ERR_INTERNET_DISCONNECTED stops the session with class chrome-missing [R34]
ok 47 - acceptance 7: a second output that also holds net::ERR_INTERNET_DISCONNECTED stops the session with class chrome-missing [R34]
  ---
  duration_ms: 96.7169
  type: 'test'
  ...
# Subtest: acceptance 8: a first probe output that holds net::ERR_CONNECTION_REFUSED is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
ok 48 - acceptance 8: a first probe output that holds net::ERR_CONNECTION_REFUSED is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
  ---
  duration_ms: 89.1378
  type: 'test'
  ...
# Subtest: acceptance 8: a first probe output that holds fetched is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
ok 49 - acceptance 8: a first probe output that holds fetched is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
  ---
  duration_ms: 94.5682
  type: 'test'
  ...
# Subtest: acceptance 8: a first probe output that holds net::ERR_NAME_NOT_RESOLVED is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
ok 50 - acceptance 8: a first probe output that holds net::ERR_NAME_NOT_RESOLVED is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
  ---
  duration_ms: 93.2414
  type: 'test'
  ...
# Subtest: acceptance 8: a first probe output that holds only is blocked by blocklist/allowlist rules is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
ok 51 - acceptance 8: a first probe output that holds only is blocked by blocklist/allowlist rules is cleaned up as the guard defines it and ends chrome-missing, Chrome 149 or newer needed [R34]
  ---
  duration_ms: 86.953
  type: 'test'
  ...
# Subtest: a first output that holds net::ERR_INTERNET_DISCONNECTED on standard error proves the block: the start completes [R34]
ok 52 - a first output that holds net::ERR_INTERNET_DISCONNECTED on standard error proves the block: the start completes [R34]
  ---
  duration_ms: 86.7994
  type: 'test'
  ...
# Subtest: a second output that holds net::ERR_INTERNET_DISCONNECTED on standard error stops the session with class chrome-missing [R34]
ok 53 - a second output that holds net::ERR_INTERNET_DISCONNECTED on standard error stops the session with class chrome-missing [R34]
  ---
  duration_ms: 96.2384
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 1 that exits 1 ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 54 - acceptance 9: probe call 1 that exits 1 ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 86.0191
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 1 that exits 0 with a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 55 - acceptance 9: probe call 1 that exits 0 with a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 103.3675
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 1 that ends by a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 56 - acceptance 9: probe call 1 that ends by a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 87.2353
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 1 that passes its bound ends with class timeout and the guard runs the stop once [R34]
ok 57 - acceptance 9: probe call 1 that passes its bound ends with class timeout and the guard runs the stop once [R34]
  ---
  duration_ms: 73.053
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 2 that exits 1 ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 58 - acceptance 9: probe call 2 that exits 1 ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 95.8133
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 2 that exits 0 with a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 59 - acceptance 9: probe call 2 that exits 0 with a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 97.9881
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 2 that ends by a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
ok 60 - acceptance 9: probe call 2 that ends by a signal ends with class tool-failed, after the listing, and the guard runs the stop once [R34]
  ---
  duration_ms: 99.3514
  type: 'test'
  ...
# Subtest: acceptance 9: probe call 2 that passes its bound ends with class timeout and the guard runs the stop once [R34]
ok 61 - acceptance 9: probe call 2 that passes its bound ends with class timeout and the guard runs the stop once [R34]
  ---
  duration_ms: 86.8455
  type: 'test'
  ...
# Subtest: acceptance 10: after each probe call the record holds every descendant of the daemon pid the listing then shows, once each, as { pid, startMs: null } [R34]
ok 62 - acceptance 10: after each probe call the record holds every descendant of the daemon pid the listing then shows, once each, as { pid, startMs: null } [R34]
  ---
  duration_ms: 102.2257
  type: 'test'
  ...
# Subtest: acceptance 10: the record holds the browser pids before the first output is read: a first output that proves no block finds them at the stop [R34]
ok 63 - acceptance 10: the record holds the browser pids before the first output is read: a first output that proves no block finds them at the stop [R34]
  ---
  duration_ms: 91.6144
  type: 'test'
  ...
# Subtest: acceptance 10: the identity holds the browser pids before the record does: an interrupt during the listing leaves them out of the record, and the stop watches them [R34]
ok 64 - acceptance 10: the identity holds the browser pids before the record does: an interrupt during the listing leaves them out of the record, and the stop watches them [R34]
  ---
  duration_ms: 91.3044
  type: 'test'
  ...
# Subtest: acceptance 10: a listing after a probe call that returns text ends the start with class daemon-unreachable, and the guard runs the stop once [R34]
ok 65 - acceptance 10: a listing after a probe call that returns text ends the start with class daemon-unreachable, and the guard runs the stop once [R34]
  ---
  duration_ms: 83.824
  type: 'test'
  ...
# Subtest: acceptance 10: a listing after a probe call that throws ends the start with class daemon-unreachable, and the guard runs the stop once [R34]
ok 66 - acceptance 10: a listing after a probe call that throws ends the start with class daemon-unreachable, and the guard runs the stop once [R34]
  ---
  duration_ms: 91.6705
  type: 'test'
  ...
# Subtest: acceptance 11: a record write of the browser pids that fails once: the stop watches the pids the guard holds, the session is cleaned up, the start ends internal [R34]
ok 67 - acceptance 11: a record write of the browser pids that fails once: the stop watches the pids the guard holds, the session is cleaned up, the start ends internal [R34]
  ---
  duration_ms: 2115.6334
  type: 'test'
  ...
# Subtest: a record removed before the write of the browser pids: internal, the record is not written again by the start, the stop cleans up from its identity [R34]
ok 68 - a record removed before the write of the browser pids: internal, the record is not written again by the start, the stop cleans up from its identity [R34]
  ---
  duration_ms: 106.2371
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://127.0.0.002:*/* names 127.0.0.2 as a URL host: the probe address is 127.0.0.3, and the argv and the record keep the caller's text [R34]
ok 69 - F1: the caller pattern http://127.0.0.002:*/* names 127.0.0.2 as a URL host: the probe address is 127.0.0.3, and the argv and the record keep the caller's text [R34]
  ---
  duration_ms: 99.2262
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://0x7f.0.0.2:*/* names 127.0.0.2 as a URL host: the probe address is 127.0.0.3, and the argv and the record keep the caller's text [R34]
ok 70 - F1: the caller pattern http://0x7f.0.0.2:*/* names 127.0.0.2 as a URL host: the probe address is 127.0.0.3, and the argv and the record keep the caller's text [R34]
  ---
  duration_ms: 88.0356
  type: 'test'
  ...
# Subtest: F1: the closed form accepts the alias 127.0.0.002 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
ok 71 - F1: the closed form accepts the alias 127.0.0.002 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
  ---
  duration_ms: 90.942
  type: 'test'
  ...
# Subtest: F1: the closed form accepts the alias 0x7f.0.0.2 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
ok 72 - F1: the closed form accepts the alias 0x7f.0.0.2 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
  ---
  duration_ms: 88.6589
  type: 'test'
  ...
# Subtest: F1: the closed form accepts the alias 0x7f000002 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
ok 73 - F1: the closed form accepts the alias 0x7f000002 of 127.0.0.2, and a pattern of it makes 127.0.0.3 the probe address [R34]
  ---
  duration_ms: 87.3218
  type: 'test'
  ...
# Subtest: F1: the closed form refuses the alias 127.2 of 127.0.0.2: class refused [R33]
ok 74 - F1: the closed form refuses the alias 127.2 of 127.0.0.2: class refused [R33]
  ---
  duration_ms: 0.2323
  type: 'test'
  ...
# Subtest: F1: the closed form refuses the alias 127.0.0.2. of 127.0.0.2: class refused [R33]
ok 75 - F1: the closed form refuses the alias 127.0.0.2. of 127.0.0.2: class refused [R33]
  ---
  duration_ms: 0.0681
  type: 'test'
  ...
# Subtest: F1: the closed form refuses the alias 0177.0.0.2 of 127.0.0.2: class refused [R33]
ok 76 - F1: the closed form refuses the alias 0177.0.0.2 of 127.0.0.2: class refused [R33]
  ---
  duration_ms: 0.0462
  type: 'test'
  ...
# Subtest: F1: the closed form refuses the alias 2130706434 of 127.0.0.2: class refused [R33]
ok 77 - F1: the closed form refuses the alias 2130706434 of 127.0.0.2: class refused [R33]
  ---
  duration_ms: 0.0354
  type: 'test'
  ...
# Subtest: F1: 127.0.0.2 and the alias 127.0.0.003 of 127.0.0.3 make 127.0.0.4 the probe address [R34]
ok 78 - F1: 127.0.0.2 and the alias 127.0.0.003 of 127.0.0.3 make 127.0.0.4 the probe address [R34]
  ---
  duration_ms: 92.8837
  type: 'test'
  ...
# Subtest: F1: 127.0.0.2 and the alias 0x7f.0.0.3 of 127.0.0.3 make 127.0.0.4 the probe address [R34]
ok 79 - F1: 127.0.0.2 and the alias 0x7f.0.0.3 of 127.0.0.3 make 127.0.0.4 the probe address [R34]
  ---
  duration_ms: 90.5021
  type: 'test'
  ...
# Subtest: F1: aliases that name every host from 127.0.0.2 to 127.0.0.254 are refused before any call or record [R34]
ok 80 - F1: aliases that name every host from 127.0.0.2 to 127.0.0.254 are refused before any call or record [R34]
  ---
  duration_ms: 26.8623
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://LOCALHOST/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
ok 81 - F1: the caller pattern http://LOCALHOST/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
  ---
  duration_ms: 93.373
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://127.0.0.001/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
ok 82 - F1: the caller pattern http://127.0.0.001/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
  ---
  duration_ms: 91.9903
  type: 'test'
  ...
# Subtest: F1: the caller pattern http://0x7f000001/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
ok 83 - F1: the caller pattern http://0x7f000001/, a spelling of a default host, leaves 127.0.0.2 the probe address [R34]
  ---
  duration_ms: 85.8973
  type: 'test'
  ...
# Subtest: T0-ALLOW-URL-NODE24 acceptance 1: the URL parser refuses xn--zz on Node 22 and accepts it on Node 24
ok 84 - T0-ALLOW-URL-NODE24 acceptance 1: the URL parser refuses xn--zz on Node 22 and accepts it on Node 24
  ---
  duration_ms: 0.1564
  type: 'test'
  ...
# Subtest: F1: a pattern whose host a.0.0.1 the closed form accepts and the URL parser refuses is refused before any call or record [R34]
ok 85 - F1: a pattern whose host a.0.0.1 the closed form accepts and the URL parser refuses is refused before any call or record [R34]
  ---
  duration_ms: 3.9919
  type: 'test'
  ...
# Subtest: F1: a pattern whose host 0x7g.0.0.1 the closed form accepts and the URL parser refuses is refused before any call or record [R34]
ok 86 - F1: a pattern whose host 0x7g.0.0.1 the closed form accepts and the URL parser refuses is refused before any call or record [R34]
  ---
  duration_ms: 3.6941
  type: 'test'
  ...
# Subtest: T0-ALLOW-URL-NODE24 acceptance 2: http://xn--zz/ is refused before any call or record where the URL parser refuses its host, else probed and recorded [R34]
ok 87 - T0-ALLOW-URL-NODE24 acceptance 2: http://xn--zz/ is refused before any call or record where the URL parser refuses its host, else probed and recorded [R34]
  ---
  duration_ms: 92.7086
  type: 'test'
  ...
1..87
# tests 87
# suites 0
# pass 87
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 6278.8915
exit code: 0
```
