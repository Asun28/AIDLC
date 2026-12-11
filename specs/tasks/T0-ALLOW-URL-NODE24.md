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
