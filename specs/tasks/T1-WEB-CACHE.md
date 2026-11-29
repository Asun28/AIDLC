---
id: T1-WEB-CACHE
title: "The adapter module src/delivery/web.ts with its failure classes, a record lock on updateJson, and a verified install in the OS cache published by one rename"
status: todo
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
Adds `src/delivery/web.ts`, the first file of the `aidlc web` adapter. It holds the failure classes, the lock and the verified cache install.

### Why / Intent
Later cards run guidance and DevTools bins from a shared cache. They need an install that is complete before it runs.

### How / Behaviour
`ensureInstall` reads the npm registry, takes a holder-record lock and runs `npm install --prefix . --ignore-scripts` in a staging directory. It checks the version and bin, writes a marker and publishes by one rename.

### System impact
No command uses the module yet. The CLI wiring, version selection and the bin runner come in later cards.

### Security
Every npm argument is a constant, a bin-table package or a three-number version. The cache path reaches npm only as its working directory.

### Tests and review
`tests/infra/web-cache.test.ts` covers the thirteen acceptance items and each added guard. It uses a recording runner, an injected clock and probe, and temporary roots.

### Risk
Low: the module is new and nothing calls it yet. A live lock holder is never replaced, so a stuck holder ends a waiter with `timeout`.

### Ownership
The T1-WEB cards of goal web-platform-tools own this module and extend it.

### Docs
`docs/ARCHITECTURE.md` names `web.ts` in the `src/delivery/` paragraph. The changelog fragment is `changelog.d/T1-WEB-CACHE.md`.

## Attempt evidence

RED: commit 51c82df1, test `acceptance 1: ensureInstall reads the registry, runs one npm install with fixed argv in a staging cwd and leaves a marked version directory [R5] [R6]` failed with ERR_MODULE_NOT_FOUND for `src/delivery/web.ts`.

| Item | Proof | Result |
|---|---|---|
| 1 | `acceptance 1: ensureInstall reads the registry, ...` | pass |
| 2 | `acceptance 2: a registry of another host ...` | pass |
| 3 | `acceptance 3: a holder whose process is alive is never replaced ...` | pass |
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

### Guard sweep

Each guard of `src/delivery/web.ts` was loosened in turn and `tests/infra/web-cache.test.ts` was run, then the guard was restored.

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
| wait deadline `>=` | `>` | equivalent: one more poll before the same `timeout`; no observable difference at the interface |
| release only on own nonce | always remove | `acceptance 5: ...` |
| release removes the record | never removes | `acceptance 4: a holder whose process has ended ...` |
| rejection `ENOENT` is `npm-missing` | always `internal` | `acceptance 10: a runner rejection with code ENOENT ...` |
| `timedOut` is `timeout` | check removed | `acceptance 11: a receipt with timedOut true ...` |
| spawn-error text for `npm-missing` | any null exit code | `acceptance 10 guard: a receipt ended by a signal without a spawn error ...` |
| exit code other than 0 | check removed | same test |
| staged version check | removed | `acceptance 1 guard: an install that put another version ...` |
| bin inside the package | check removed | `acceptance 1 guard: a bin path outside the package directory ...` |
| bin file exists | check removed | `acceptance 1 guard: an install without the bin file ...` |
| bin named in the bin table (`!file`) | removed | equivalent: the empty path resolves against the process cwd, which is never inside a staging package directory, so the inside check refuses it |
| target completed during the install | reuse removed | `acceptance 6 guard: a complete target that appeared during the install ...` |
| incomplete target removed before the rename | removed | `acceptance 6: ...`; `acceptance 7: ...` |
| registry URL parse | refusal removed | `acceptance 2 guard: a registry setting that is not a URL ...` |
| sort newest first | oldest first | `acceptance 8: ...` |
| staging removal in `finally` | removed | `acceptance 9: ...`; `acceptance 11: a rename that throws ...` |
