---
id: T1-WEB-CACHE
title: "The adapter module src/delivery/web.ts with its failure classes, a record lock on updateJson, and a verified install in the OS cache published by one rename"
status: merged
branch: T1-WEB-CACHE
worktree: D:\wt\AIDLC\T1-WEB-CACHE
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/delivery/web.ts
  - tests/infra/web-cache.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T1-WEB-CACHE.md
  - specs/tasks/T1-WEB-CACHE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/web-cache.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R5. WHEN the selected version has no complete install, the adapter shall install it with `npm install --prefix . --ignore-scripts <package>@<version>` in a staging directory given as the working directory, under an install lock, and publish it by one rename after it verified the package version and the bin file.
  - R6. The adapter shall keep installs in an OS cache directory that repositories share, in one directory per registry host, package and version, and run a directory only when it is a complete install.
acceptance:
  - 1. `tests/infra/web-cache.test.ts`, new file, with a recording runner and an empty temporary cache root: `ensureInstall` runs `npm config get registry` and then npm once with the argv `install --prefix . --ignore-scripts <package>@<version>`; the `cwd` of that install is a staging directory under `<root>/<registry host>/<package>/`, no argv entry of either call holds the cache root, and afterwards the version directory holds the marker `aidlc-complete.json`. RED on main: the module `src/delivery/web.ts` does not exist. [R5] [R6]
  - 2. A registry URL of another host (`https://npm.example.test/`) puts the install under a directory named for that host. [R6]
  - 3. With a holder record whose pid the injected probe reports as alive, a second `ensureInstall` ends with a `WebError` of class `timeout` at the injected lock bound and makes no install call, however long ago the holder was written. [R5]
  - 4. With a holder record whose pid the probe reports as ended, the holder is replaced and the install runs. [R5]
  - 5. A release with another nonce than the holder record holds leaves the record unchanged. [R5]
  - 6. A version directory without the marker is not listed by `completeInstalls`, is not returned by `ensureInstall` as it is, and is replaced by the next install. [R6]
  - 7. A version directory whose `node_modules/<package>/package.json` holds another version is treated as the directory of item 6. [R6]
  - 8. A complete version directory is reused with no install call, and `completeInstalls` lists 1.10.0 before 1.9.0. [R6]
  - 9. An npm install that exits 1 gives class `install-failed` and leaves no version directory and no staging directory. [R5]
  - 10. A receipt of the production shape for a command that could not be started (`exitCode` null, `timedOut` false, `[spawn error] spawn npm ENOENT` in its stderr) gives class `npm-missing`, and so does a runner rejection with code `ENOENT` (one test each). [R5]
  - 11. A receipt with `timedOut` true gives class `timeout`, and a rename that throws gives class `install-failed` with no version directory left (one test each). [R5]
  - 12. `WEB_FAILURE_CLASSES` holds exactly the eleven class names of spec R9, in its order. [R5]
  - 13. `npm run check:tree` passes: `docs/ARCHITECTURE.md` names `web.ts` in the paragraph of `src/delivery/`, and the layer and update-json checks hold. [R5] [dod arm 2]
depends_on: []
budget: 150
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "version selection and the dist-tag check (T1-WEB-VERSION)"
  - "running a bin (T1-WEB-RUN-BIN)"
  - "pruning the cache or stale staging directories"
  - "a doctor probe and any CLI command"
hygiene: "Main at c56da31c. `src/probes/exec.ts:418-426`: npm runs through cmd.exe on win32 and `quoteForShell` does not escape a percent sign, so every npm argument is a constant, a name of the bin table or a version that matched three dot-separated numbers, and the cache path goes only as cwd. The production runner resolves a receipt for a command that could not be started and does not reject (`src/probes/exec.ts:198-212` for the synchronous form, `createRun` at `:290-392` for the async one): `exitCode` null, `timedOut` false and `[spawn error] <message>` at the end of its stderr; a run that passed its bound has `timedOut` true. `src/state/store.ts:183` (`updateJson`, a synchronous change, 2 s default wait) and `:273` (`processAlive`). `tests/infra/update-json.test.ts:221-233` refuses `wx`, `sleepSync` and `Atomics.wait` outside store.ts. `scriptedRunner` is synchronous (`exec.ts:395-408`); wrap it for the async runner. The probes paragraph of `docs/ARCHITECTURE.md` is pinned at its end by `tests/infra/stray-processes.test.ts:662`, so the sentence goes in the `src/delivery/` paragraph, which no test pins. `tests/surface/test-temp.test.ts:84` refuses `mkdtemp` outside `tests/infra/helpers.ts`; use `tmpDir`. `tests/surface/layers.test.ts:12`: delivery may import probes, state, coordination and core. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run."
doc_sync: docs/ARCHITECTURE.md
---

# T1-WEB-CACHE

## Deliverable
The first file of the adapter: `src/delivery/web.ts` with `WebError`, `WEB_FAILURE_CLASSES` (the eleven classes of spec R9), the injectable `WebDeps` (runner, clock, process probe, cache root, state root, environment), a holder-record lock `recordLock` built on `updateJson`, `ensureInstall` and `completeInstalls`.

## Design
- Bin table: `modern-web-guidance` has the bin `modern-web-guidance`, `chrome-devtools-mcp` the bin `chrome-devtools`. No other package is installed.
- Install: a new staging directory `<root>/<host>/<package>/.staging-<random>`; `npm install --prefix . --ignore-scripts <package>@<x.y.z>` with that directory as `cwd`; then check that `node_modules/<package>/package.json` holds the version and that its `bin[<bin name>]` file exists inside the package directory; write the marker `aidlc-complete.json`; publish with one `renameSync` to `<root>/<host>/<package>/<version>`. A complete target that already exists is reused and the staging directory removed; an incomplete target is removed before the rename.
- Lock (`recordLock`, used here for the install and later for a DevTools session): the holder record `{pid, pidStart, nonce}` at `<root>/<host>/<package>/install.json`, written through `updateJson`. A waiter polls with an async timer up to the injected bound (plan, Defaults: 330000 ms wait, 100 ms poll, 300000 ms install) and then ends with class `timeout`. A holder is replaced only when the probe reports its pid as ended or as another process; a holder whose process is alive is never replaced, whatever its age. Only the holder releases: the release removes the record when its nonce matches and does nothing otherwise.
- Classes: an npm exit other than 0 is `install-failed`; npm that could not be started (a receipt of the spawn-failure shape, or a rejection with `ENOENT`) is `npm-missing`; `timedOut` is `timeout`; a failure of the file system in the cache (create, write, rename, remove) is `install-failed`.
- try/catch: every failure leaves as a `WebError`. The removal of the staging directory in `finally` swallows only its own removal error, after the outcome is set. The lock release in `finally` swallows a release failure and never replaces the result.
- ARCHITECTURE.md: one sentence in the `src/delivery/` paragraph that names `web.ts` and what it owns.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-cache.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
Adds `src/delivery/web.ts`, the first file of the `aidlc web` adapter. It holds the failure classes, the record lock and the verified cache install.

### Why / Intent
Later cards run guidance and DevTools bins from a shared cache. They need an install that is complete before it runs.

### How / Behaviour
`ensureInstall` reads the npm registry at the cache root, takes a holder-record lock and runs `npm install --prefix . --ignore-scripts` in a staging directory. It checks the version and the bin file, writes a marker and publishes by one rename.

### System impact
No command uses the module yet. The CLI wiring, version selection and the bin runner come in later cards.

### Security
Every npm argument is a constant, a bin-table package or a three-number version. The cache path reaches npm only as its working directory. A repository's `.npmrc` never selects the registry or the credentials of a tool install; the user-level npm configuration does, because the cache is shared by repositories and the tool runs with the rights of the session. A registry URL with a user name or password, or a host that is not plain labels, is refused. No error quotes the registry value or npm output.

### Tests and review
`tests/infra/web-cache.test.ts` covers the thirteen acceptance items, the findings of two R3 decisions and each added guard. It uses a recording runner, an injected clock and probe, and temporary roots.

### Risk
A private or mirror registry must be set in the user-level npm configuration, with its credentials. A live lock holder is never replaced, so a stuck holder ends a waiter with `timeout`.

### Ownership
The T1-WEB cards of goal web-platform-tools own this module and extend it.

### Docs
`docs/ARCHITECTURE.md` names `web.ts` in the `src/delivery/` paragraph. The changelog fragment is `changelog.d/T1-WEB-CACHE.md`.

## Attempt evidence

Attempt 1 RED: commit 51c82df1, test `acceptance 1: ensureInstall reads the registry, runs one npm install with fixed argv in a staging cwd and leaves a marked version directory [R5] [R6]` failed with ERR_MODULE_NOT_FOUND for `src/delivery/web.ts`.

Attempt 2 RED (R3 decision 1, findings F1 to F8): commit f01cf4a8 holds the regression tests alone. On candidate f971792d, 24 of 60 tests failed: the F6, F2 (`https://../`, `%2e%2e`, `.`, `file:`, trailing dot, empty label, underscore, port, IPv4 with port), F3, F4, F5 and F7 (probe, malformed record, lock directory, plain body error) and F8 tests, and `acceptance 8`, whose `completeInstalls` call now passes the registry URL.

Attempt 3 RED (R3 decision 2, findings F1, F4, F6, F9, F10): commit 57dcc27b holds the new and changed tests alone. On candidate e306c6ca, 46 of 75 tests failed. The fixture now answers `npm config get registry` by working directory (the user registry at the cache root, `https://project-registry.example.test/` elsewhere), so every test that installs failed because the old code read the registry in the project directory. The new F4, F6 (record-update lock), F9 and F10 (`ensureInstall` EACCES, probe failure) tests failed too.

Changed assertions in attempt 3: the fixture answers the registry call by working directory instead of with one value, and a live-holder probe throws after ten calls (F1: a removed deadline check now fails within the run instead of hanging). No assertion of an earlier F4 test said the opposite of the new rule; the earlier F4 tests stand. After the RED commit, `F4: a cache root that does not exist yet ...` gained the assertion that the cache root exists when the registry call runs, because the guard sweep showed the fake runner does not need it.

| Item | Proof | Result |
|---|---|---|
| 1 | `acceptance 1: ensureInstall reads the registry, ...` | pass |
| 2 | `acceptance 2: a registry of another host ...` | pass |
| 3 | `acceptance 3: a holder whose process is alive is never replaced ...`; `F1: an alive holder ends the waiter with timeout once the injected bound has passed ...` | pass |
| 4 | `acceptance 4: a holder whose process has ended ...`; `acceptance 4: a holder whose pid now belongs to another process ...` | pass |
| 5 | `acceptance 5: a release with another nonce ...` | pass |
| 6 | `acceptance 6: a version directory without the marker ...` | pass |
| 7 | `acceptance 7: a version directory whose package.json holds another version ...` | pass |
| 8 | `acceptance 8: a complete version directory is reused ...` | pass |
| 9 | `acceptance 9: an npm install that exits 1 ...` | pass |
| 10 | `acceptance 10: a receipt of a command that could not be started ...`; `acceptance 10: a runner rejection with code ENOENT ...` | pass |
| 11 | `acceptance 11: a receipt with timedOut true ...`; `acceptance 11: a rename that throws ...` | pass |
| 12 | `acceptance 12: WEB_FAILURE_CLASSES holds the eleven classes ...` | pass |
| 13 | `npm run check:tree` inside the DoD | pass |

### Input forms and failure paths of the repair

Values `npm config get registry` can print, each through `registryDir`, the one function `ensureInstall` and `completeInstalls` share:

| Value | Outcome | Test |
|---|---|---|
| `https://registry.npmjs.org/` | `<root>/registry.npmjs.org` | `acceptance 1: ...` |
| `https://registry.npmjs.org:443/` (default port) | `<root>/registry.npmjs.org` | `F2: a registry with the default port of its scheme ...` |
| `http://localhost:4873/` | `<root>/localhost_4873` | `F2: a registry with a port gets the directory <host>_<port>`; `F3: completeInstalls lists the versions of a registry with a port ...` |
| `https://reg.example.test/npm/private/` | `<root>/reg.example.test` (the path does not name the directory) | `F2: a registry URL with a path ...` |
| `https://NPM.Example.TEST/` | `<root>/npm.example.test` (the URL parser lower-cases the host) | `F2: an upper-case registry host ...` |
| `http://127.0.0.1:4873/` | `<root>/127.0.0.1_4873` | `F2: an IPv4 registry host with a port ...` |
| `https://../`, `https://%2e%2e/` | refused, `install-failed`, no file-system change | `F2: registry https://../ ...`; `F2: registry https://%2e%2e/ ...`; `F3: completeInstalls refuses registry https://../ ...` |
| `https://./` | refused | `F2: registry https://./ ...` |
| empty line | refused | `F2: an empty registry line ...` |
| text that is not a URL (`undefined`) | refused | `acceptance 2 guard: a registry setting that is not a URL ...` |
| `file:///c:/registry` | refused | `F2: a file: registry URL ...` |
| `ftp://npm.example.test/` | refused | `F2 guard: a registry URL of another scheme with a plain host ...` |
| `https://npm.example.test./` (trailing dot) | refused | `F2: a registry host with a trailing dot ...` |
| `https://npm..test/` (empty label) | refused | `F2: a registry host with an empty label ...` |
| `https://npm_x.test/` (underscore) | refused | `F2: a registry host with an underscore ...` |
| `http://[::1]:4873/` (bracketed IPv6) | refused | `F2: a bracketed IPv6 registry host ...` |

Failure paths and the class each leaves with:

| Path | Class | Test |
|---|---|---|
| `recordLock`: probe rejects | `internal` | `F7: a probe that rejects ...` |
| `recordLock`: holder record malformed (StoreError) | `internal` | `F7: a malformed holder record ...` |
| `recordLock`: lock directory cannot be created (mkdir ENOTDIR or EEXIST) | `internal` | `F7: a lock directory that cannot be created ...` |
| `recordLock`: body throws a plain error | `internal`, record released | `F7: a body that throws a plain error ...` |
| `recordLock`: body throws a `WebError` | the same object | `F7: a WebError of the body ...` |
| `recordLock`: bound passed after the probe, before the write | `timeout`, body not run | `F6: a holder whose process ends while the waiter probes past the bound ...` |
| `recordLock`: record released during the wait after the bound | `timeout`, body not run | `F6: a holder that releases the record during the wait after the bound ...` |
| `recordLock`: release fails | swallowed; the result stands | unchanged from attempt 1 (Design: try/catch) |
| `ensureInstall`: cache root or package directory cannot be created | `install-failed` | `F7: a cache root that is a file ...` |
| `ensureInstall`: staging mkdir, npm, verify, marker write, target removal or rename throws | `install-failed` (a `WebError` from npm keeps its class) | `acceptance 11: a rename that throws ...`; `acceptance 9: ...` |
| `ensureInstall`: bin missing (realpath ENOENT) | `install-failed` | `acceptance 1 guard: an install without the bin file ...` |
| `ensureInstall`: bin is `.` or a subdirectory | `install-failed` | `F5: a bin of "." ...`; `F5: a bin that names an existing subdirectory ...` |
| `ensureInstall`: bin reached through a link that leaves the package | `install-failed` | `F5: a bin reached through a link ...` |
| `completeInstalls`: package directory cannot be listed (READ_FAILED) | `install-failed` | `F8: a package directory that cannot be listed ...` |
| install registry | `npm_config_registry` in the child environment only, other spellings dropped, argv unchanged | `F4: the install receives the registry ...`; `F4: another spelling of npm_config_registry ...` |
| registry call | runs at the cache root, created first; a project registry reaches no path, environment or call | `F4: the registry call runs at the cache root ...`; `F4: a cache root that does not exist yet ...` |
| `https://user:<canary>@registry.example.test/` | refused, `install-failed`, detail names neither | `F9: a registry URL with a user name and password ...` |
| `https://someone@registry.example.test/` | refused, `install-failed` | `F9: a registry URL with a user name alone ...` |
| `https://user:<canary>@[::1]/` | refused; the canary reaches no error | `F9: a credential-bearing IPv6 registry URL ...` |
| malformed value holding the canary | refused with fixed text | `F9: a malformed registry value that holds a credential ...` |
| npm exits 1 with the canary in stderr | `install-failed`, detail is the exit code only | `F9: an npm failure whose stderr holds a credential ...` |
| spawn failure with the canary in stderr | `npm-missing`, fixed detail | `F9: a spawn failure whose stderr holds a credential ...` |
| runner rejection with the canary in its message | `internal`, detail is the error code only | `F9: a runner rejection whose message holds a credential ...` |
| record-update lock held past the bound, then released | `timeout`, no record written, body not run | `F6: a record-update lock held past the bound and then released ...` |
| EACCES on the lock directory | `install-failed` through `ensureInstall`, `internal` through `recordLock` | `F10: EACCES on the lock directory through ensureInstall ...`; `F10: ... through recordLock alone ...` |
| EACCES on the lock record's lock file | `install-failed` through `ensureInstall` | `F10: EACCES on the lock record through ensureInstall ...` |
| probe failure of the install lock | `internal` through `ensureInstall` (not a file-system failure) | `F10: a probe failure of the install lock stays internal ...` |
| `timeout` of the install lock | `timeout` through `ensureInstall` | `acceptance 3: ...` |

F4, what was removed: the registry call no longer runs in the caller's project directory. Both npm calls now run under the cache root and read the same user-level and global npm configuration; no `.npmrc` of a repository is read, copied, parsed or passed. F10: `WebError.fileSystem` marks a failure of a file-system call, so `ensureInstall` maps it to `install-failed` without reading the message.

### Guard sweep

Each guard of `src/delivery/web.ts` was loosened in turn and `tests/infra/web-cache.test.ts` was run, then the guard was restored. Attempt 1 guards:

| Guard | Loosened form | Failing test |
|---|---|---|
| package in the bin table | check removed | `acceptance 1 guard: a package outside the bin table is refused ...` |
| version of three numbers | check removed | `acceptance 1 guard: a version that is not three dot-separated numbers is refused ...` |
| marker in `complete` | check removed | `acceptance 6: a version directory without the marker ...` |
| version in `complete` | any version accepted | `acceptance 7: ...` |
| reuse before the lock | removed | `acceptance 8 guard: ... reused while a live process holds the install lock` |
| reuse under the lock | removed | `acceptance 6 guard: an install another process completed while this one waited ...` |
| holder ended is replaceable | returns false | `acceptance 4: a holder whose process has ended ...` |
| start tolerance 2000 ms | `> 0` | `acceptance 3: a holder whose process is alive ...` |
| holder `pidStart` known | check removed | `acceptance 3 guard: a live holder without a recorded start time ...` |
| probe `startMs` known | equivalent: `undefined - n` is NaN and `NaN > 2000` is false, so no input tells them apart | none |
| replace only the holder read | always replace | `acceptance 3 guard: a live holder that took the record after it was read ...` |
| lock taken only on own nonce | always taken | same test |
| release only on own nonce | always remove | `acceptance 5: ...` |
| release removes the record | never removes | `acceptance 4: a holder whose process has ended ...` |
| rejection `ENOENT` is `npm-missing` | always `internal` | `acceptance 10: a runner rejection with code ENOENT ...` |
| `timedOut` is `timeout` | check removed | `acceptance 11: a receipt with timedOut true ...` |
| spawn-error text for `npm-missing` | any null exit code | `acceptance 10 guard: a receipt ended by a signal without a spawn error ...` |
| exit code other than 0 | check removed | same test |
| staged version check | removed | `acceptance 1 guard: an install that put another version ...` |
| target completed during the install | reuse removed | `acceptance 6 guard: a complete target that appeared during the install ...` |
| incomplete target removed before the rename | removed | `acceptance 6: ...`; `acceptance 7: ...` |
| sort newest first | oldest first | `acceptance 8: ...` |
| staging removal in `finally` | removed | `acceptance 9: ...`; `acceptance 11: a rename that throws ...` |

Repair guards (attempt 2):

| Guard | Loosened form | Failing test |
|---|---|---|
| deadline before acquisition outside the record update (attempt 2) | removed in attempt 3: the check inside the record update replaces it | see attempt 3 |
| lock, record and probe failures as `internal` | rethrown raw | `F7: a probe that rejects ...`; `F7: a malformed holder record ...`; `F7: a lock directory that cannot be created ...` |
| body failure as `internal` | rethrown raw | `F7: a body that throws a plain error ...` |
| a `WebError` passes unchanged | always rewrapped | `F7: a WebError of the body ...` and 19 others |
| scheme http or https | check removed | `F2 guard: a registry URL of another scheme with a plain host ...` |
| host labels | check removed | `F2: ... trailing dot`; `... empty label`; `... underscore` |
| label anchors and end characters | `/^[a-z0-9.-]*$/` | `F2: ... trailing dot`; `... empty label` |
| label character set | underscore allowed | `F2: a registry host with an underscore ...` |
| URL that does not parse is refused | parse error rethrown | `acceptance 2 guard: a registry setting that is not a URL ...`; `F2: an empty registry line ...` |
| `<host>_<port>` for a non-default port | host alone | `F2: a registry with a port ...`; `F2: an IPv4 registry host with a port ...`; `F3: ... with a port ...` |
| containment of the registry directory | removed | equivalent: a host of accepted labels, with an optional `_<digits>` suffix, is one path segment other than `.` and `..`, so the join never leaves the root |
| `inside`: not the root itself | removed | equivalent: the registry segment is never empty, and a bin that is the package directory fails `isFile` |
| `inside`: no parent step | removed | `acceptance 1 guard: a bin path outside the package directory ...`; `F5: a bin reached through a link ...` |
| `inside`: not absolute | removed | no portable test: `path.relative` gives an absolute path only across two Windows volumes, which a temporary root cannot set up |
| listing failure as `install-failed` | rethrown raw | `F8: a package directory that cannot be listed ...` |
| other spellings of `npm_config_registry` dropped | kept | `F4: another spelling of npm_config_registry ...` |
| `npm_config_registry` set | not set | both `F4: ...` tests |
| install environment passed | deps environment | both `F4: ...` tests |
| bin is a regular file | check removed | `F5: a bin that names an existing subdirectory ...` |
| bin real path inside the package | check removed | `acceptance 1 guard: a bin path outside the package directory ...`; `F5: a bin reached through a link ...` |
| links followed for the bin | not followed | `F5: a bin reached through a link ...` |
| bin named in the bin table (`typeof bin === 'string'`) | removed | equivalent: `path.resolve` of an absent name throws, which leaves as `install-failed` like the refusal |
| body file-system failures as `install-failed` | rethrown raw (then `internal`) | `acceptance 11: a rename that throws ...` |
| package directory creation as `install-failed` | rethrown raw | `F7: a cache root that is a file ...` |

Removed in the repair: the `existsSync` before `realpathSync` of the bin (a missing bin now fails in `realpathSync`, same class) and the outer catch of `ensureInstall` (the body and the directory creation convert their own failures).

Attempt 3 guards. Every loosened run ended within 3.3 s; none hung, since a live-holder probe throws after ten calls and the sweep ran with `--test-timeout=30000`.

| Guard | Loosened form | Failing test |
|---|---|---|
| deadline inside the record update | removed | all three `F6: ...` tests |
| deadline inside the record update `>=` | `>` | `F6: a holder that releases the record during the wait after the bound ...` |
| deadline after a missed acquisition | removed | `acceptance 3: ...`; `F1: ...`; `acceptance 3 guard: ...` (two); `F6: ... releases the record ...` |
| deadline after a missed acquisition `>=` | `>` | equivalent: one more probe, then the same `timeout` within the probe limit |
| the injected bound (not the default 330000 ms) | default bound | `acceptance 3: ...`; `F1: ...`; all three `F6: ...` tests |
| take only the holder read | check removed | `acceptance 3 guard: a live holder that took the record after it was read ...` |
| lock file-system failures marked `fileSystem` | not marked | `F10: EACCES on the lock directory through ensureInstall ...`; `F10: EACCES on the lock record ...` |
| install boundary maps file-system failures | no mapping | same two tests |
| install boundary maps only file-system failures | every `WebError` mapped | `acceptance 10`, `acceptance 11`, `acceptance 3`, `F1`, `F9: a spawn failure ...`, `F10: a probe failure ...` |
| user name or password refused | check removed | `F9: a registry URL with a user name and password ...`; `F9: ... user name alone ...` |
| user name alone refused | password only | `F9: a registry URL with a user name alone ...` |
| refusal quotes no value | value quoted | `F9: a credential-bearing IPv6 registry URL ...`; `F9: a malformed registry value ...` |
| npm exit detail without stderr | stderr appended | `F9: an npm failure whose stderr holds a credential ...` |
| spawn detail without stderr | stderr appended | `F9: a spawn failure whose stderr holds a credential ...` |
| rejection detail without its message | message appended | `F9: a runner rejection whose message holds a credential ...` |
| registry call at the cache root | caller's directory | every installing test, and the three `F4: ...` tests |
| cache root created before the registry call | removed | `F4: a cache root that does not exist yet ...` |

### Contention on the record-update lock (open point after R3 decision 2)

RED: commit 49129d9d holds the tests alone. On candidate 52ca3588, three failed: `LOCKED: a record-update lock held for the whole wait ends recordLock with timeout ...`, `LOCKED: ... ends ensureInstall with timeout and no install` (both ended `internal` or `install-failed` from the store's LOCKED) and `LOCKED: a record-update lock freed after two polls ...` (the LOCKED left as `internal`). After the RED commit, the sweep added the real-time bound of the two-poll test and the test `LOCKED guard: a store error with another code inside the record update ...`.

Rule: while `recordLock` waits to become the holder, a `StoreError` with the code `LOCKED` from `updateJson`, and only that code, is a missed acquisition; the waiter polls again and ends with `timeout` at the injected bound. Every other store or file-system error keeps its class (`internal` through `recordLock`, `install-failed` through `ensureInstall`).

Store wait: `recordLock` passes `timeoutMs` equal to the poll interval to `updateJson`, so one poll waits for the store lock about one poll interval (production 100 ms, tests 1 ms) and never the store's default 2000 ms. A writer holds the store lock only for one read and at most one write, which takes milliseconds, so 100 ms takes in normal contention within the same poll, and a longer hold costs one more poll under the injected clock.

| Path | Class | Test |
|---|---|---|
| store lock held for the whole wait, through `recordLock` | `timeout` at the injected bound, body not run | `LOCKED: a record-update lock held for the whole wait ends recordLock ...` |
| store lock held for the whole wait, through `ensureInstall` | `timeout`, no install | `LOCKED: ... ends ensureInstall with timeout and no install` |
| store lock freed after two polls, before the bound | holder, body run once, under 1500 ms of real time | `LOCKED: a record-update lock freed after two polls ...` |
| another store code inside the record update (MALFORMED_JSON) | `internal`, at once, even when a retry would succeed | `LOCKED guard: a store error with another code ...` |
| a holder record that cannot be read (READ_FAILED) | `internal` | `LOCKED: a store error with another code during acquisition ...` |
| EACCES on the store lock | `internal` through `recordLock`, `install-failed` through `ensureInstall` | `LOCKED: EACCES on the record-update lock ...`; `F10: EACCES on the lock record through ensureInstall ...` |

| Guard | Loosened form | Failing test |
|---|---|---|
| LOCKED is a missed acquisition | rethrown | the three `LOCKED:` contention tests and `F6: a record-update lock held past the bound ...` (run 3.3 s) |
| only the code LOCKED | any `StoreError` | `LOCKED guard: a store error with another code ...` (run 3.7 s) |
| only a `StoreError` | any error | `LOCKED: EACCES on the record-update lock ...`; `F10: EACCES on the lock record ...`; `LOCKED guard: ...` (run 2.9 s) |
| store wait of one poll interval | store default 2000 ms | `LOCKED: a record-update lock freed after two polls ...` by its real-time bound (run 27.5 s; no test hung) |

Release path: the release calls `updateJson` with the store's default wait of 2000 ms and swallows any failure, `LOCKED` included, so the result of the body stands. After a `LOCKED` the holder record stays, naming this live process, and no other caller replaces it while the process runs; waiters end with `timeout`. No retry is added: a waiter holds the store lock for one read and at most one write, and with this change at most one poll interval, so a 2000 ms wait already covers every live writer. A `LOCKED` after 2000 ms means a store lock left by a writer that crashed; the store never removes such a lock, so a retry would fail the same way, and every writer of that record stops until the operator removes it, as the store's `LOCKED` message says.
