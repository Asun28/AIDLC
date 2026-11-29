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
  - 3. With a holder record of a live pid whose `until` is in the future, a second `ensureInstall` ends with a `WebError` of class `timeout` at the injected lock bound and makes no install call. [R5]
  - 4. With the same record and a pid the injected probe reports as ended, the holder is replaced and the install runs. [R5]
  - 5. A version directory without the marker is not listed by `completeInstalls`, is not returned by `ensureInstall` as it is, and is replaced by the next install. [R6]
  - 6. A version directory whose `node_modules/<package>/package.json` holds another version is treated as the directory of item 5. [R6]
  - 7. A complete version directory is reused with no install call, and `completeInstalls` lists 1.10.0 before 1.9.0. [R6]
  - 8. An npm install that exits 1 gives class `install-failed` and leaves no version directory and no staging directory. [R5]
  - 9. A runner failure with code `ENOENT` on npm gives class `npm-missing`. [R5]
  - 10. `WEB_FAILURE_CLASSES` holds exactly the ten class names of spec R9, in its order. [R5]
  - 11. `npm run check:tree` passes: `docs/ARCHITECTURE.md` names `web.ts` in the paragraph of `src/delivery/`, and the layer and update-json checks hold. [R5] [dod arm 2]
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
hygiene: "Main at 126f485c. `src/probes/exec.ts:418-426`: npm runs through cmd.exe on win32 and `quoteForShell` does not escape a percent sign, so every npm argument is a constant, a name of the bin table or a version that matched three dot-separated numbers, and the cache path goes only as cwd. `src/state/store.ts:183` (`updateJson`, a synchronous change, 2 s default wait) and `:273` (`processAlive`). `tests/infra/update-json.test.ts:221-233` refuses `wx`, `sleepSync` and `Atomics.wait` outside store.ts. `scriptedRunner` is synchronous (`exec.ts:395-408`); wrap it for the async runner. `docs/ARCHITECTURE.md:22` (the probes paragraph) is pinned at its end by `tests/infra/stray-processes.test.ts:662`, so the sentence goes in the `src/delivery/` paragraph at line 24, which no test pins. `tests/surface/test-temp.test.ts:84` refuses `mkdtemp` outside `tests/infra/helpers.ts`; use `tmpDir`. `tests/surface/layers.test.ts:12`: delivery may import probes, state, coordination and core. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`."
doc_sync: docs/ARCHITECTURE.md
---

# T1-WEB-CACHE

## Deliverable
The first file of the adapter: `src/delivery/web.ts` with `WebError`, `WEB_FAILURE_CLASSES` (the ten classes of spec R9), the injectable `WebDeps` (runner, clock, process probe, cache root, state root, environment), a holder-record lock `recordLock` built on `updateJson`, `ensureInstall` and `completeInstalls`.

## Design
- Bin table: `modern-web-guidance` has the bin `modern-web-guidance`, `chrome-devtools-mcp` the bin `chrome-devtools`. No other package is installed.
- Install: a new staging directory `<root>/<host>/<package>/.staging-<random>`; `npm install --prefix . --ignore-scripts <package>@<x.y.z>` with that directory as `cwd`; then check that `node_modules/<package>/package.json` holds the version and that its `bin[<bin name>]` file exists inside the package directory; write the marker `aidlc-complete.json`; publish with one `renameSync` to `<root>/<host>/<package>/<version>`. A complete target that already exists is reused and the staging directory removed; an incomplete target is removed before the rename.
- Lock: the holder record `{pid, nonce, until}` at `<root>/<host>/<package>/install.json`, written through `updateJson`; a waiter polls with an async timer up to the injected bound (plan, Defaults: 330000 ms wait, 100 ms poll, 300000 ms install); a holder whose pid has ended or whose `until` has passed is replaced.
- Classes: npm exit other than 0 is `install-failed`; a spawn failure with `ENOENT` is `npm-missing`; an npm that outlives its bound is `timeout`.
- try/catch: an npm failure is rethrown as `WebError`. The removal of the staging directory in `finally` swallows only its own removal error, after the outcome is set. The lock release in `finally` swallows a release failure (the holder expires at `until`) and never replaces the result.
- ARCHITECTURE.md: one sentence in the `src/delivery/` paragraph that names `web.ts` and what it owns.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-cache.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
