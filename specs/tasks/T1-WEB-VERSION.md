---
id: T1-WEB-VERSION
title: "selectVersion reads the npm latest dist-tag with --prefer-online at most once in 60 minutes, pins the version for the session, and falls back once to the newest complete install"
status: merged
branch: T1-WEB-VERSION
worktree: D:\wt\AIDLC\T1-WEB-VERSION
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/delivery/web.ts
  - tests/infra/web-version.test.ts
  - changelog.d/T1-WEB-VERSION.md
  - specs/tasks/T1-WEB-VERSION.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/web-version.test.ts tests/infra/web-cache.test.ts tests/infra/web-run-bin.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a command of `aidlc web` needs a version of a package and the session holds no pin for it, the adapter shall read the `latest` dist-tag from the npm registry with fixed arguments and `--prefer-online`, accept only a value of the form `<digits>.<digits>.<digits>`, record the successful check and pin that version for the session.
  - R2. WHILE the record of the last successful check of a package is younger than 60 minutes [SOURCE: intent/web-platform-tools.md, Proposed outcome 2], the adapter shall select the recorded version for a session without a pin and start no registry check.
  - R3. IF a registry check fails, THEN the adapter shall leave the record of the last successful check unchanged.
  - R4. WHILE a session holds a pin for a package, the adapter shall run the pinned version in every command of that session.
  - R7. IF the registry check fails and the session holds no pin, THEN the adapter shall select the newest complete install of the package once, report it as `cached (freshness unverified)` and write no record of a successful check.
acceptance:
  - 1. `tests/infra/web-version.test.ts`, new file, with a recording runner and a fixed clock: the first call of a session runs `npm view <package> dist-tags.latest --prefer-online` once and writes the freshness record and the pin. RED on main: the export `selectVersion` is missing. [R1]
  - 2. A second session inside 60 minutes of that check starts no registry check and gets the recorded version. [R2]
  - 3. A session without a pin, 61 minutes after the check, starts one check. [R2]
  - 4. A session with a pin gets its pinned version after the freshness record moved to a newer version, with no check. [R4]
  - 5. A check that fails (npm exit 1) leaves the bytes of `freshness.json` unchanged. [R3]
  - 6. A dist-tag value `1.2`, with a complete install in the cache, ends with class `refused`, selects nothing from the cache and writes neither record. [R1]
  - 7. A dist-tag value `v1.2.3`, with a complete install in the cache, ends the same way. [R1]
  - 8. With the registry unreachable and one complete install in the cache, the selection is that version with state `cached`, no freshness record is written, and the pin holds `cached`. [R7]
  - 9. With the registry unreachable and an empty cache, the call ends with a `WebError` of class `registry-unreachable`. [R7]
  - 10. With npm not startable (a receipt of the spawn-failure shape) and an empty cache, the call ends with class `npm-missing`. [R7]
  - 11. With the registry unreachable and complete installs of 1.9.0 and 1.10.0, the fallback selects 1.10.0. [R7]
  - 12. A pin file that does not parse with its schema ends with class `internal` and is not overwritten. [R4]
  - 13. The registry check runs with the cache root as its working directory and with `npm_config_registry` set to the registry of the install in the environment of that child only; with a runner that answers a project registry for any other working directory, the project value appears in no argv, no environment, no path, no record and no error. [R1]
  - 14. No error detail and no record holds text that npm printed or a registry value: a failed check whose stderr holds a synthetic credential ends with a detail that does not contain it. [R3]
depends_on: [T1-WEB-RUN-BIN]
budget: 150
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "an expiry of a pin"
  - "another dist-tag"
  - "a release-age delay (owner decision 1)"
  - "pruning old pin files"
hygiene: "Main at c56da31c. Plus T1-WEB-CACHE and T1-WEB-RUN-BIN. Session identity: `src/state/journal.ts:33-51` (`AIDLC_SESSION`, else `CLAUDE_CODE_SESSION_ID`, else the default); `src/state/paths.ts:205` (`shortKey`) names the pin file; `src/state/store.ts:89,183` read and write. The production runner resolves a receipt for a command that could not be started and does not reject (`src/probes/exec.ts:198-212` for the synchronous form, `createRun` at `:290-392` for the async one): `exitCode` null, `timedOut` false and `[spawn error] <message>` at the end of its stderr; a run that passed its bound has `timedOut` true. The 60 minutes come from the intent (Proposed outcome 2). What the review of T1-WEB-CACHE settled and this card keeps (PR of T1-WEB-CACHE, R3 decisions 1 and 2): both npm calls of an install run under the cache root, a URL with a user name or a password is refused, no error detail holds npm output or a registry value, `completeInstalls` takes the registry URL, and a `WebError` carries a mark for a file-system cause. Read `src/delivery/web.ts` as merged before writing. try/catch: a check that could not run or exited other than 0 is caught and routed to the fallback; a malformed value is `refused` and takes no fallback (Codex finding 7); the fallback fails closed with the class of the failed check; an error while a record is read or written leaves as class `internal`. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-VERSION

## Deliverable
`selectVersion(deps, packageName)` in `src/delivery/web.ts`: the version a command runs, with `fresh` or `cached` and the time of the last successful check, and the two records behind it, each parsed with its zod schema.

## Design
- The registry is the one T1-WEB-CACHE resolves: `npm config get registry` run at the cache root, so the user-level npm configuration decides and no `.npmrc` of the repository is read; export that resolution from `web.ts` if it is not exported yet and use it here, and run the check at the cache root with `npm_config_registry` in the environment of the child.
- Order: the pin of the session; else a freshness record younger than 60 minutes, which is pinned; else one registry check (`npm view <package> dist-tags.latest --prefer-online`, bound 30000 ms), whose value is recorded and pinned; else, when the check could not run or failed, the newest complete install (`completeInstalls`), pinned as `cached`, with no freshness write; else the class of the failed check (`npm-missing` when npm could not be started, `timeout` past the bound, otherwise `registry-unreachable`).
- A check that answers with a value that is not three dot-separated numbers ends with class `refused`: no fallback, no record written.
- Records: `<state>/web/freshness.json` holds, per package, `{ version, checkedAt }`; `<state>/web/pins/<shortKey(session)>.json` holds `{ session, pins: { <package>: { version, selectedAs, at } } }`. Both are written through `updateJson` and parsed with their schemas; a record that does not parse is class `internal`.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-version.test.ts tests/infra/web-cache.test.ts tests/infra/web-run-bin.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
Adds `selectVersion` to `src/delivery/web.ts`. It returns the version of a tool package that a command of this session runs.

### Why / Intent
Spec R1 to R4 and R7 need one selection per session. The registry is asked at most once in 60 minutes.

### How / Behaviour
The session pin answers first, with no lock. Otherwise the caller takes a lock per package and reads both records again. A fresh record answers; else one `npm view` check runs at the cache root. A failed check selects the newest complete install as `cached`.

### System impact
Two new records live under `<state>/web/`: `freshness.json` and one pin file per session. A lock record per package lives under `<state>/web-locks/`. No command calls the function yet.

### Security
The dist-tag value must have the form `<digits>.<digits>.<digits>` in ASCII digits, as R1 says. Anything else is `refused`. No detail quotes npm output, a registry value or a record. The registry reaches only the child environment of the check.

### Tests and review
`tests/infra/web-version.test.ts` covers the fourteen acceptance items, each input form and each failure path. A guard sweep loosened each added guard and saw a test fail.

### Risk
Low. The function is new and unused until the command cards wire it. `completeInstalls` lists the same installs as before, now ordered without precision loss. A version too long for a directory name ends as `install-failed` at the install. This card does not change that. When npm cannot resolve the registry, no fallback runs, since the cache directory is named for the registry.

### Ownership
The `aidlc web` adapter in `src/delivery/web.ts`.

### Docs
None in this card; T1-WEB-DOCS documents the commands and records.

## Attempt evidence

Attempt 1 RED: commit c1130dff holds `tests/infra/web-version.test.ts` alone. The test `acceptance 1: the first call of a session runs npm view <package> dist-tags.latest --prefer-online once and writes the freshness record and the pin [R1]` failed, with the whole file, on `SyntaxError: The requested module '../../src/delivery/web.ts' does not provide an export named 'selectVersion'`. After the RED commit the fixture was corrected (a session of `undefined` took the default parameter `s1`, so the two no-session tests did not test the default session; it is now `null`), a check hook was added, and tests were added for guards the sweep found uncaught (G3, G6, G7a, G7b, G8, G12, G12b, G13, G17, G22). No assertion of the RED commit was weakened.

| Item | Proof (test name in `tests/infra/web-version.test.ts`) | Result |
|---|---|---|
| 1 | `acceptance 1: the first call of a session runs npm view <package> dist-tags.latest --prefer-online once and writes the freshness record and the pin [R1]` | pass |
| 2 | `acceptance 2: a second session inside 60 minutes of the check starts no registry check and gets the recorded version [R2]` | pass |
| 3 | `acceptance 3: a session without a pin 61 minutes after the check starts one check [R2]` | pass |
| 4 | `acceptance 4: a session with a pin gets its pinned version after the freshness record moved to a newer version, with no check [R4]` | pass |
| 5 | `acceptance 5: a check that fails with npm exit 1 leaves the bytes of freshness.json unchanged [R3]` | pass |
| 6 | `R1 value: a dist-tag value with acceptance 6: 1.2, with a complete install in the cache, ends with refused, takes no fallback and writes no record [R1]` | pass |
| 7 | `R1 value: a dist-tag value with acceptance 7: v1.2.3, with a complete install in the cache, ends with refused, takes no fallback and writes no record [R1]` | pass |
| 8 | `acceptance 8: with the registry unreachable and one complete install, the selection is that version, cached, with no freshness record and a cached pin [R7]`. Items 8 to 11: R7's "the registry check" is the dist-tag call `npm view <package> dist-tags.latest --prefer-online`. The call before it, `npm config get registry`, names the registry and so the cache directory; when it fails (or its value is refused) no fallback runs and the call ends with that failure's class, because `completeInstalls` needs the registry to name a directory and an install from a directory of another registry would be worse. | pass |
| 9 | `acceptance 9: with the registry unreachable and an empty cache the call ends with registry-unreachable [R7]` | pass |
| 10 | `acceptance 10: with npm not startable (a spawn-failure receipt) and an empty cache the call ends with npm-missing [R7]` (the first npm call, `npm config get registry`, cannot start) and `acceptance 10: with npm resolving the registry but not startable for the dist-tag call ...` (the second call cannot start; added in attempt 4) | pass |
| 11 | `acceptance 11: with the registry unreachable and complete installs of 1.9.0 and 1.10.0 the fallback selects 1.10.0 [R7]` | pass |
| 12 | `acceptance 12: a pin file that does not parse ends with internal and is not overwritten [R4]`, and the JSON-outside-its-schema form | pass |
| 13 | the four `acceptance 13:` tests (cache root, project registry in no argv, environment, path, record or error, another host, another spelling) | pass |
| 14 | `acceptance 14: a failed check whose stderr and stdout hold a made-up credential ends with a detail and records that do not hold it [R3]`, and the fallback form | pass |

### Exported names and records

- `selectVersion(deps: WebDeps, pkg: WebPackage): Promise<WebSelection>`; `WebLimits` gains `recordWaitMs` (default 5000 ms) and `selectWaitMs` (default 75000 ms: two npm calls of 30000 ms and the record writes), internal bounds, not configuration keys.
- `<state>/web/freshness.json`: `Record<package, { version, checkedAt }>`, strict entries; `version` has the form of the merged `VERSION` check (`/^\d+\.\d+\.\d+$/`, see the second repair); `checkedAt` is a `toISOString` time that round-trips.
- `<state>/web/pins/<shortKey(session)>.json`: `{ session, pins: Record<package, { version, selectedAs: 'fresh' | 'cached', at }> }`, strict; `at` is the time of the last successful check the selection reports (`null` only for `cached`). Both records are written through `updateJson`.

### Decisions on points the card leaves open

- Exactly 60 minutes old is not fresh (R2 says younger than 60 minutes). A `checkedAt` later than the clock is younger than 60 minutes, so it is fresh until the clock passes `checkedAt` plus 60 minutes (attempt 4; attempts 1 to 3 treated it as stale, a rule the words do not contain).
- The value accepted from `npm view`: the form of the merged `VERSION` check, then at most one `\n` or `\r\n` (second repair). Everything else is `refused`.
- The registry resolution (`npm config get registry` at the cache root) failing ends the call with no fallback: the cache directory is named for the registry, so with no registry no directory is read. npm not startable is `npm-missing`, past the bound `timeout`, another exit `registry-unreachable`, a value refused by `registryDir` (user name, password, not plain http or https) `refused`.
- A cached selection reports the `checkedAt` of a stale freshness record when one exists, else `null`; it is pinned as `cached` and a later call of the session returns that pin with no npm call.
- Session identity is `resolveSessionId` of the journal with the state directory set to `deps.stateRoot`; it never fails (its last fallback is `s-<pid>`), so no unresolved identity reaches the selection. A pin file at this session's key that names another session (shortKey folds letter case and `\` to `/`) is `internal` and is not changed.
- A clock reading that is not a whole number of milliseconds is `internal` before any npm call. A listing of the cache that fails is `internal`, marked as a file-system failure.
- A `LOCKED` from the store is polled under the injected clock up to `recordWaitMs`, then `timeout`; the freshness record is written before the pin, so a lock on it writes neither.
- A pin this session wrote while the check ran stands and is returned.

### Input forms and failure paths

| Form or path | Result | Test |
|---|---|---|
| `1.2.3`, `1.2.3\n`, `1.2.3\r\n`, `0.0.0`, nine, ten and twenty digits in a group, `01.2.3`, `1.2.03`; 255, 256, 2000 and 200000 characters | accepted, recorded and pinned | `R1 value: a dist-tag ... is accepted as ...` (9), `R1 value: a dist-tag of <n> characters ...` (4) |
| `1.2`, `v1.2.3`, `1.2.3-rc.1`, `1.2.3+x`, `1. 2.3`, leading or trailing space, two lines, two line ends, empty, a line end alone, Arabic-Indic digits, full-width digits, four groups, `1..3`, `1.2.3a`, `1.2.3\r`, a line feed before the value, 200000 characters ending in a letter | `refused`, no record, no fallback with a populated cache | `R1 value: a dist-tag value with ...` (19) |
| refused value in the detail | not quoted | `R1 value: a refused value is not quoted in the detail` |
| refused value with a stale record | record bytes unchanged, refused again, no pin | `R1 value: a refused value leaves a stale freshness record unchanged ...` |
| 59 min 59.999 s, exactly 60 min, 60 min 1 ms; `checkedAt` 30 min and one day ahead of the clock; one day ahead once the clock is 60 min past it | fresh, check, check; fresh, fresh, no npm call; check | `R2 bound: ...` (6) |
| npm exit 1, spawn-failure receipt, ENOENT rejection, timed-out receipt | fallback, else `registry-unreachable`, `npm-missing`, `npm-missing`, `timeout` | `acceptance 9`, `acceptance 10`, `R7: ...` |
| fallback ordering and filtering | 1.10.0 over 1.9.0, 2.0.0 over 1.99.99, 1.2.10 over 1.2.9; four-group, leading-zero, non-numeric names, other package, other registry skipped | `acceptance 11`, `R7: the fallback ...` (6) |
| `npm config get registry` exit 1; credential URL; not a URL | `registry-unreachable`, `refused`, `refused`; no fallback; credential not quoted | `registry: ...` (3) |
| pin file malformed, outside schema, fresh with no time, extra key; freshness malformed, bad `checkedAt` (6 forms), a directory; pins directory a file; clock NaN or fractional | `internal`, file unchanged | `acceptance 12`, `R4: a pin file with ...`, `records: ...` |
| corrupt pin file of another session; two session ids differing only in `:` and `?`; a session id with `../` | not read or changed; two files; file inside `pins/` | `R4: ...` |
| two sessions at once; `LOCKED` for the whole wait; `LOCKED` freed after polls | each own pin, record parses; `timeout`, neither record; both written | `concurrency: ...` (3) |

### Guard sweep (each loosened alone, `node --test tests/infra/web-version.test.ts`)

| Guard | Loosened form | Failing test |
|---|---|---|
| G1 package in the bin table | removed | `R1: a package outside the bin table is refused before any npm call or record` |
| G2a dist-tag start anchor | `^` removed | `... acceptance 7: v1.2.3 ...` and 5 more |
| G2b dist-tag end anchor | `$` removed | `... a prerelease 1.2.3-rc.1 ...` and 8 more |
| G2c one line end | `?` to `*` | `... two line ends ...` |
| G2d no leading zero | `0\|[1-9]` to `[0-9]` | `... leading zeros 01.2.3 ...` |
| G2e at most nine digits | removed in the repair (F2, F6); the length bound N8 replaces it | see N8 |
| G2f ASCII digits | class widened to Arabic-Indic and full-width digits | `... digits that are not ASCII ...`, `... full-width digits ...` |
| G2g `\r\n` accepted | `\r?` removed | `R1 value: a dist-tag with a carriage return and line feed is accepted as 1.2.3` |
| G3 fallback takes three-group names only | filter removed | `R7: the fallback skips complete installs named with four groups or a leading zero ...` |
| G4 numeric order | string order | `acceptance 11: ...`, `R7: the fallback compares the third number ...` |
| G4b third number | removed in the repair: the fallback takes the first entry of `completeInstalls`, whose order is N10 and N11 | see N11 |
| G5a future `checkedAt` | removed in attempt 4 (R2 words); see the attempt 4 sweep | see below |
| G5b exactly 60 min | `<` to `<=` | `R2 bound: a freshness record exactly 60 min ...` |
| G5c 59 min 59.999 s | bound minus 1 ms | `R2 bound: a freshness record 59 min 59.999 s ...` |
| G6 clock is a whole number | removed | `records: a clock reading that is not a number ...`, `... a fraction of a millisecond ...` |
| G7a pin of another session on read | removed | `R4: a pin of another session for the package at the key of this session is not used ...` |
| G7b pin of another session in the write | removed | `R4: a pin file of another session written at the key of this session during the check ...` |
| G8 first pin stands | removed | `R4: a pin this session wrote for the package during the check stands ...` |
| G9a `LOCKED` polled | every store error thrown | `concurrency: a record-update lock held ...`, `... freed after a few polls ...` |
| G9b wait deadline | never reached | `concurrency: a record-update lock held ...` (ends at the fixture's 500-read clock limit in 16 s, no hang) |
| G10 keep `npm-missing` and `timeout` | all `registry-unreachable` | `acceptance 10: ...`, `R7: a runner rejection with ENOENT ...` |
| G10b keep `timeout` | removed | `R7: a check past its bound with an empty cache ends with timeout` |
| G11 registry in the child environment | deps environment passed | `acceptance 13: the check runs at the cache root ...` and 2 more |
| G11b other spellings removed | filter removed | `acceptance 13: another spelling of npm_config_registry ...` |
| G12 time round-trips | removed | `records: ... a 30 February ...`, `... the hour 24 ...` |
| G12b ISO form | removed | `records: ... a six-digit year ...` |
| G13 fresh pin needs a time | refine removed | `R4: a pin file with a fresh pin with no check time ...` |
| G14 refused takes no fallback | refused routed to the fallback | 18 tests, `... acceptance 6: 1.2 ...` first |
| G15 registry refusal class | `install-failed` kept | `registry: a registry value with a user name and password ...`, `... not a URL ...` |
| G16 no fallback without a registry | default registry assumed | `registry: npm config get registry exiting 1 ...` |
| G17 strict pin record | `z.object` | `R4: a pin file with a key outside its schema ...` |
| G18 pin answers first | removed | `R4: a pin holds for the session past 60 minutes with no check` and 3 more |
| G19 cached reports the last check | `at: null` | `R7: a fallback reports the time of the last successful check ...` |
| G20 registry read at the cache root | no cwd | `acceptance 13: ...` and 16 more |
| G21 check bound 30000 ms | install bound | `R7: a check past its bound with a complete install falls back ...` |
| G22 parse failure not a file-system failure | `MALFORMED_JSON` dropped | `records: a record that does not parse is not marked as a file-system failure ...` |

### Repair of R3 decision 1 (attempt 2)

RED: commit b5a0fbbe holds the test changes alone. On 7a1b3af2 these fail: the three accepted forms of ten digits, twenty digits and 255 characters; `F1 F5: two sessions started together ...`; `F1 F5: three sessions started together ...`; `F1 F5: a selection lock held by a live process ...`; `F1 F5: a selection lock whose holder process has ended ...`; both `F3 F7:` tests; and the four `F2 F6:` tests. The typecheck of that commit fails on the new limit `selectWaitMs`. After the RED commit the lock path of the fixture moved from `<state>/web/locks` to `<state>/web-locks` (so the earlier tests that no `web` directory is written still hold), the overshoot helper took the clock read at which it releases, and two tests were added for guards the sweep found uncaught (N2, N6). No assertion was weakened; the acceptance 13 assertion on `process.env` is replaced by an equality with the captured value (F4, F8).

F4 and F8 on the old test (7a1b3af2, `acceptance 13: the check runs ...`): unset `# pass 1 # fail 0`; `https://registry.npmjs.org/` `# pass 0 # fail 1`; `https://other.example.test/` `# pass 1 # fail 0`. The repaired file, the same three ways: `# pass 111 # fail 0` each. A read of the whole test file found no other assertion on `process.env`, the current directory, the user name, the platform or the temp directory; the clock is the fixture's, and the real-time waits are bounded (`until`, 2000 steps; the clock read limits).

| Finding | Fix | Tests |
|---|---|---|
| F1, F5 unsynchronized-version-check (web.ts:451) | Every selection that has no pin runs under `recordLock` on `<state>/web-locks/<package>.json`, one lock per package, bound `selectWaitMs`; under the lock the pin and the freshness record are read again, then the check, the freshness write, the fallback and the pin write run. A pin answers with no lock: the store writes whole files by rename, and a pin once written is never changed or removed, so an unlocked read sees either no pin or the final one and never leads to a check. A fresh record is read only under the lock. | `F1 F5:` two sessions with delayed different answers (one view, both 1.2.3, record 1.2.3); three sessions; two calls of one session whose check fails (one view, both cached); the other package not blocked; a live holder (`timeout` at the injected bound, no view, no record, lock unchanged); an ended holder replaced; a NaN clock with a live holder (`internal` at once); a pin answered while the lock is held |
| F2, F6 unsupported-version-digit-limit (web.ts:357) | The nine-digit limit is removed. One version rule for the check, both records and `completeInstalls`; groups compared by length then characters, no Number. `completeInstalls` of the merged file parsed groups with `Number` (precision lost past 2^53): the same defect at another site, fixed there and tested. `ensureInstall` keeps its own check (`VERSION`), which parses no number. | `R1 value:` ten digits (`1.2.2026113010`), twenty digits, 255 accepted, 256 refused; `F2 F6:` fallback with ten- and twenty-digit groups; `completeInstalls` with twenty-digit groups; the listing filter; a fresh record of a ten-digit version; `acceptance 11` and `R7: the fallback compares ...` still order 1.10.0 over 1.9.0 and 1.2.10 over 1.2.9 |
| F3, F7 record-write-after-deadline (web.ts:398) | `writeRecord` reads the bound again inside the `updateJson` change, right before the record changes, and throws `timeout` with nothing written. | `F3 F7:` store lock on the freshness record released after a sleep that crosses `recordWaitMs` (`timeout`, bytes of both records unchanged); the same on the pin record (bytes of the pin record unchanged) |
| F4, F8 ambient-registry-test-assumption (web-version.test.ts:127) | The test captures `process.env` before the call and asserts it is equal after; no constant is compared with the developer's environment. | `acceptance 13: the check runs at the cache root ...`, run with the variable unset, set to the public registry and set to another URL |

Superseded by the second repair (R3 decision 2, F9 and F2 raised again): the rule of attempt 2 was three groups of ASCII digits separated by dots, no leading zero (SemVer 2.0.0, item 2; npm publishes no other form, and `01.2.3` is refused in the check, the records and the listing alike), at most 255 characters (the longest file name NTFS and ext4 hold, since the version names a cache directory; node-semver refuses more than 256, `MAX_LENGTH`).

Waits and writes of `src/delivery/web.ts` with their deadline checks:

| Site | Bound | Check |
|---|---|---|
| `writeRecord` loop (`for (;;)` with `await delay`) | `recordWaitMs` | after a `LOCKED`, before the sleep (`!(now < deadline)`), and inside the change (`inTime`) before the record changes |
| `writeRecord` freshness write (`updateJson` through `inTime`) | `recordWaitMs` | `inTime` |
| `writeRecord` pin write, fresh and cached (`updateJson` through `inTime`) | `recordWaitMs` | `inTime`; also inside the selection lock |
| `recordLock` of the selection (merged in T1-WEB-CACHE) | `selectWaitMs` | inside the holder update (`take`) and after every missed acquisition; the clock is checked for a whole number before the wait |
| `recordLock` release (`updateJson` with `within`) | none: it removes only this holder's own record | unchanged |

Input forms and failure paths of the repair hunks: a pin present while a live holder holds the lock (answered, no lock); no pin (lock, re-read); a holder alive for the whole wait (`timeout`, nothing written); a holder ended (replaced); a NaN clock before the wait (`internal`); a second caller of the same session after a cached fallback (pin, no check); a second session after a fresh check (fresh record, no check); a store lock freed after the bound (`timeout`, nothing written); the version forms above; install names with a leading zero, four groups or no number (not listed). Each has its test in the tables above.

Guard sweep of the repair (each loosened alone, `node --test tests/infra/web-version.test.ts tests/infra/web-cache.test.ts`; every loosened form fails a test, none hangs):

| Guard | Loosened form | Failing test |
|---|---|---|
| N1 selection lock | body run with no lock | `F1 F5: two sessions started together ...` and 4 more |
| N2 pin read again under the lock | not read | `F1 F5: two calls of one session started together, whose check fails ...` |
| N4 a pin answers without the lock | always lock | `F1 F5: a session with a pin takes no selection lock ...` (ends at the clock read limit) |
| N5 one lock per package | one lock for all | `F1 F5: a selection of the other package is not blocked ...` and 2 more |
| N6 clock checked before the wait | removed | `F1 F5: a clock reading that is not a number while a live process holds the selection lock ...` |
| N7 deadline inside the update | removed | both `F3 F7:` tests |
| N7b deadline after `LOCKED` | never reached | `concurrency: a record-update lock held ...` (17 s, ends at the clock read limit) |
| N8 at most 255 characters | 256; 254; removed | `... 256 characters ...`; `... 255 characters ... accepted`; `... 256 ...` and `... 200000 characters ...` |
| N9 start and end anchors, no leading zero, ASCII digits | each removed or widened | `... v1.2.3 ...`; `... 1.2.3-rc.1 ...`; `... 01.2.3 ...` and `... 1.2.03 ...`; `... not ASCII ...` and `... full-width ...` |
| N10 a longer group is larger; then the characters | each removed | `acceptance 11` and 4 more; `F2 F6: the fallback ...` and 2 more |
| N11 three groups compared | two | `F2 F6: the fallback ...`, `F2 F6: completeInstalls orders twenty-digit groups ...` |
| N12 the listing keeps the version rule | filter removed | `R7: the fallback skips complete installs named with four groups or a leading zero ...` and 2 more |
| N13 one `\r\n` or `\n` stripped | CRLF not stripped; LF not stripped; all line ends stripped | `... carriage return and line feed is accepted ...`; 33 tests; `... two line ends ...` |
| G5b, G9a, G14 (rechecked) | as in attempt 1 | `R2 bound: ... exactly 60 min ...`; `concurrency: ...` and `F3 F7:`; 34 tests |

### Repair of R3 decision 2 (attempt 3)

RED: commit 695d51d9 holds the test changes alone. On af359115 these fail: `R1 value: a dist-tag of 256, 2000 and 200000 characters ... (F2 F6)`; `R1 value: a dist-tag with a leading zero (F9) ...` and `... in the last group (F9) ...`; `R7 F9: the fallback takes a complete install with a leading zero ...`; `R7 F9: two complete installs of equal value ...`; `F11: completeInstalls lists every complete install origin/main lists ...`; `F10: with the clock moving during both npm calls ...`; `F10: a session 59 min 59 s after the validated answer makes no check`. After the RED commit: the deadline-crossing helper of F3 and F7 now releases the store lock after the first refused exclusive create of the lock path, seen through `openSync`, instead of at a counted clock read (the new clock read of F10 moved the count, so the count was coupled to the implementation); four tests were added for guards the sweep found uncaught (V2, V6, V7, V13). No assertion was weakened.

Version rule now: a value has the form `<digits>.<digits>.<digits>` of R1, checked by the merged `VERSION` expression `/^\d+\.\d+\.\d+$/` of T1-WEB-CACHE, with no length cap, no leading-zero ban and no other rule. That expression is exact for this use: in JavaScript `$` without the `m` flag matches only at the end of the text (never before a final line feed), and `\d` is the ASCII digits 0 to 9 with or without the `u` flag; `ensureInstall` keeps it unchanged. The dist-tag reader strips one `\n` or `\r\n` (the line end npm prints after the value) and then needs `VERSION` to match all of the rest.

| Finding | Fix | Tests |
|---|---|---|
| F2, F6 (raised again) unsupported-version-digit-limit (web.ts:183) | The 255-character cap and `isVersion` are deleted; the dist-tag, both record schemas and the fallback use `VERSION`. | `R1 value: a dist-tag of 255, 256, 2000 and 200000 characters of the form digits.digits.digits is selected, recorded and pinned (F2 F6)` |
| F9 unsupported-leading-zero-ban (web.ts:182) | The leading-zero ban is deleted. The order compares each group by its value: leading zeros dropped, then length, then characters; equal values by the plain string order of the whole name (`01.2.3` before `1.02.3` before `1.2.3`). | `R1 value: a dist-tag with a leading zero (F9)`, `... in the last group (F9)`; `R7 F9: the fallback takes a complete install with a leading zero by the value of its numbers`; `R7 F9: the fallback drops leading zeros before it compares: 10.0.0 over 009.0.0`; `R7 F9: two complete installs of equal value ...`; `F9 F11: completeInstalls gives the same order whatever order the file system lists the names in` |
| F10 freshness-predates-success (web.ts:513) | `checkedAt`, and the fresh pin's `at`, is a clock read taken after the `npm view` answer is validated. | `F10: with the clock moving during both npm calls ...` (record and pin hold 10:00:40); `F10: a session 59 min 59 s after the validated answer makes no check`; `F10: a session 60 min after the validated answer makes one check`; `F10: a fallback after a slow failed check pins cached with the time of the last successful check ...` |
| F11 narrowed-complete-install-listing (web.ts:204) | `completeInstalls` has the filter of origin/main again, unchanged; only the sort changed. The selection's own need (the `VERSION` form) is applied inside `selectVersion` with `.find`. | `F11: completeInstalls lists every complete install origin/main lists ...` (`01.2.3`, `1.02.3`, a twenty-digit group, the longest name the file system holds from 300 down, `latest`, `1.2.3.4`, `v1.2.3` listed; a directory whose package.json holds another version not listed); `R7: a cache whose only complete install is not of the form digits.digits.digits gives no fallback` |

Changed tests and the finding that changes each: the refusal rows `leading zeros 01.2.3` and `a leading zero in the last group` became acceptance rows (F9); `256 characters, one more than a file name holds` and `output of 200000 characters` became the length acceptance tests (F2, F6), and a refusal of 200000 characters ending in a letter keeps the long refused form; `of 255 characters, the longest a file name holds` became one of the length tests (F2, F6); `R7: the fallback skips complete installs named with four groups or a leading zero ...` became `R7: the fallback skips a complete install named with four groups ...` plus the F9 fallback test (F9); `F2 F6: completeInstalls lists no install named with a leading zero, four groups or no number` became the F11 listing test (F11). Refused rows added: `1..3`, `1.2.3a`, `1.2.3\r`, a line feed before the value.

The diff of `completeInstalls` against origin/main (`git diff origin/main -- src/delivery/web.ts`): the eligibility line `.filter((v) => complete(path.join(dir, v), pkg, v))` is unchanged; `const key = (v: string) => v.split('.').map(Number);` and the comparator are removed, and `.sort(newerFirst)` replaces the comparator. `readDirNames`, its `install-failed` mapping and the doc comment are unchanged.

Times and the clock read each uses:

| Time | Clock read | Why |
|---|---|---|
| validity check before the wait | `clock()` before `recordLock`, value unused | a lock bound of no time would never end |
| deadline of the selection lock | `deps.now()` in `recordLock` at the start of the wait | the wait starts there |
| age of the freshness record | `clock()` under the lock, after the wait | the decision is made then |
| `checkedAt` of a check, and the fresh pin's `at` | `clock()` after the answer is validated (F10) | the check succeeds then |
| pin `at` from a fresh record | the record's `checkedAt` | the time of that check |
| fallback's reported time and pin `at` | the stale record's `checkedAt`, else `null` | the last successful check; the failed check is not one |
| deadline of each record write | `deps.now()` at the start of `writeRecord`, read again inside the update | the write starts there; no write after it |

Word-by-word reading against the card:
- R1: a check runs only with no pin, with fixed arguments and `--prefer-online`; the value accepted is the digits form and nothing else; the line end npm prints after the value is not part of the value. The successful check is recorded at the time of the validated answer and pinned. Exactly the words.
- R2: a record younger than 60 minutes answers with no registry check (and no npm call at all); a `checkedAt` later than the clock is younger and answers too (attempt 4). Exactly 60 minutes is not younger. Exactly the words.
- R3: a failed check (exit other than 0, not started, past the bound) writes nothing to the record. Exactly the words.
- R4: a pin answers every later call of the session, whatever the record or the cache holds. Exactly the words.
- R7: after a failed check with no pin, the newest complete install of the digits form is selected once (pinned), reported `cached` and no freshness record is written. One place does less than the words: when `npm config get registry` fails or its value is refused, no fallback runs, because the cache directory is named for the registry and no directory can be chosen; the call ends with that failure's class. A dist-tag value outside the form is `refused` with no fallback, as acceptance 6 and 7 say.
- Acceptance 1 to 14: each holds as written; acceptance 10 ends with `npm-missing` already at `npm config get registry`, the first npm call.
- Design: the registry resolution reuses `npm` and `registryDir` of the merged file inline; a value `registryDir` refuses ends this call with class `refused` (`ensureInstall` keeps `install-failed` for it).

Freeze points of the earlier cards (`git diff origin/main -- src/delivery/web.ts`): `WebError`, `WEB_FAILURE_CLASSES`, `WebDeps`, `recordLock`, `runBin`, `failureLine` and `versionLine` (the two line formats) are unchanged. `WebLimits` gains two keys, `recordWaitMs` and `selectWaitMs`; `WebDeps.limits` is a `Partial` of it, so every earlier value stays valid and no earlier bound changed. `ensureInstall` builds its child environment through `registryEnv`, which gives the same keys and values as the removed two lines (every spelling of `npm_config_registry` removed, then the exact name set to the URL); no other line of it changed. `completeInstalls`: the order only, as above.

Guard sweep of this repair (each loosened alone, `node --test tests/infra/web-version.test.ts tests/infra/web-cache.test.ts`; every loosened form fails a test, none hangs):

| Guard | Loosened form | Failing test |
|---|---|---|
| V1 names of the form before other names | removed | `F9 F11: completeInstalls gives the same order whatever order ...` |
| V2 leading zeros dropped | not dropped | `R7 F9: the fallback drops leading zeros before it compares ...` and 2 more |
| V3 a longer group is larger | removed | `acceptance 8` (web-cache), `acceptance 11` and 6 more |
| V4 then the characters | removed | `R7: the fallback compares each of the three numbers ...` and 3 more |
| V5 three groups | two | `F2 F6: the fallback among complete installs with ten-digit and twenty-digit groups ...` and 2 more |
| V6 equal values by plain string order | `0` | `F9 F11: completeInstalls gives the same order whatever order ...` |
| V7 the fallback takes the digits form only | first listed name | `R7: a cache whose only complete install is not of the form ...` |
| V8 listing eligibility unchanged | the `VERSION` filter of attempt 2 put back | `F11: completeInstalls lists every complete install origin/main lists ...` and 1 more |
| V9 check time after the answer | the time before the npm calls | `F10: with the clock moving during both npm calls ...`, `F10: a session 59 min 59 s ...` |
| V10 the form needs all of the rest | end anchor removed | `... 1.2.3-rc.1 ...` and 9 more |
| V11, V12 one `\r\n` or `\n` stripped | CRLF kept; all line ends stripped | `... carriage return and line feed is accepted ...`; `... two line ends ...`, `... a carriage return alone at the end ...` |
| V13 record schema form | any string | `records: a freshness record whose version is not of the form digits.digits.digits is corrupt ...` |
| N1, N7 (rechecked) | as in attempt 2 | `F1 F5:` 5 tests; both `F3 F7:` tests |

### Attempt 4: R2 as written

The coordinator withdrew cd2d0dfd through `aidlc card withdraw` for the first place the reading of attempt 3 named. RED: commit 047dbd0e holds the test changes alone. On cd2d0dfd these fail: `R2 bound: a check time 30 minutes ahead of the clock is fresh: its version is selected and pinned with no npm call` and `R2 bound: a check time one day ahead of the clock is fresh: ...`.

Fix: the freshness test is `now - checkedAt < 60 min`; the rule `age >= 0`, which treated a `checkedAt` later than the clock as stale, is removed. The code comment quotes R2: "WHILE the record of the last successful check of a package is younger than 60 minutes". Such a record stops answering when the clock passes `checkedAt` plus 60 minutes, like every other record.

Tests changed or added:
- Changed: `R2 bound: a check time in the future (the clock moved back) is not fresh and starts one check` became `R2 bound: a check time 30 minutes ahead of the clock is fresh: its version is selected and pinned with no npm call` and the same for one day ahead. Reason: the words of R2; a record later than the clock is younger than 60 minutes.
- Added: `R2 bound: a check time one day ahead of the clock stops being fresh once the clock is 60 minutes past it, and one check starts`.
- Added: `acceptance 10: with npm resolving the registry but not startable for the dist-tag call (a spawn-failure receipt) and an empty cache the call ends with npm-missing [R7]` (the second npm call; the existing acceptance 10 test covers the first).
- Unchanged and passing: `R2 bound: a freshness record 59 min 59.999 s is fresh and starts no check`, `... exactly 60 min is not fresh and starts one check`, `... 60 min 1 ms ...`.

R7 when the registry cannot be resolved: behaviour unchanged (no fallback, the class of that failure); the reason is in the PR summary under Risk and in the evidence row of items 8 to 11.

Guard sweep of the changed guard (`node --test tests/infra/web-version.test.ts`; every loosened form fails, none hangs):

| Loosened form | Failing test |
|---|---|
| the old rule put back (`age >= 0`) | both `R2 bound: a check time ... ahead of the clock is fresh ...` tests |
| `<=` 60 min | `R2 bound: a freshness record exactly 60 min ...` and 2 more |
| 60 min minus 1 ms | `R2 bound: a freshness record 59 min 59.999 s ...` |
| no upper bound | `acceptance 3` and 9 more |

### Repair of R3 decision 3 (attempt 5): tests that observe their event

F12 held. RED evidence on abafa5db with the retry after `LOCKED` removed (the first refusal becomes a failure): the old test `concurrency: a record-update lock freed after a few polls lets the selection write both records` passed (`ok`), so it never saw contention; its trigger, the fourth clock read, came before any acquisition once later repairs added clock reads. The test changes are commit 9da6b705, on their own; no production code changed, because the audit found no defect in it.

| Finding | Fix | Tests |
|---|---|---|
| F12 lock-released-before-contention (web-version.test.ts:738) | The old test is replaced by two tests on the helper `contended`, which sees each refused acquisition as an exclusive create of the lock path while the lock exists (`openSync` watched, no count of clock reads) and releases the other writer's lock right after the second refusal; it records the records present at the last refusal and the injected clock at the first refusal and at the rename that writes the record. Asserted in order: at least two refusals; at the last refusal the freshness record and the pin did not exist (for the pin test the freshness record exists, because it is written first); the selection succeeded and both records exist; the write came less than `recordWaitMs` after the first refusal. | `F12: a store lock on the freshness record freed after two refused acquisitions, inside recordWaitMs, lets the selection write both records`; `F12: a store lock on the pin record freed after two refused acquisitions, inside recordWaitMs, lets the selection write the pin` |

The two mutant results for the repaired tests (`node --test --test-name-pattern F12 tests/infra/web-version.test.ts`):
- Retry after `LOCKED` removed (production): both F12 tests `not ok`, ended by themselves in 502 ms (with them the whole-wait `LOCKED` test and both `F3 F7:` tests also fail).
- The other writer releases nothing (fixture: release after infinitely many refusals): the targeted F12 test `not ok` each time (freshness 551 ms, pin 547 ms), ended by itself with `timeout` at the injected bound.

Audit of every test of the file that claims an event (each mutant run with `--test-name-pattern` on the tests named; every run ended by itself):

| Test | Event | Observation in the test | Mutant | Result |
|---|---|---|---|---|
| `concurrency: a record-update lock held by another writer for the whole wait ends with timeout ...` | contention for the whole wait | refusal count at least 2 and the clock at least 4000 ms past the first refusal (`contended`, no release) | M1 retry after `LOCKED` removed | fail, 502 ms |
| both `F12:` tests | contention, then release inside the bound | as in the F12 row | M1; M2 no release | fail, 502 ms; fail, 551 and 547 ms |
| `concurrency: two sessions that select at the same time ...` | two selections overlap | the answer waits until a waiter is seen (`waiters()`: a deps instance that probed this process a second time, which `recordLock` does only on a holder record) and asserts it was seen | M3 no selection lock | fail, ended (19 s for the four tests: each wait is bounded at 300 steps) |
| `F1 F5: two sessions started together ...`, `F1 F5: three sessions ...`, `F1 F5: two calls of one session ...` | the second (and third) caller waits while the first answer is pending | as above, one or two waiters; the old `delay(30)` is gone | M3 | fail, ended |
| `F1 F5: a selection of the other package is not blocked ...` | the other package selected while this one holds its lock | the first selection had not settled when the other resolved, and the runner calls were `[PKG, OTHER]` | M4 one lock for both packages | fail, 7.9 s |
| `F1 F5: a selection lock held by a live process for the whole wait ...` | a live holder for the whole wait | the holder pid was probed and the injected clock passed 5000 ms; no runner call | M7 a live holder is replaced | fail, 1.3 s |
| `F1 F5: a selection lock whose holder process has ended is replaced ...` | an ended holder | the holder pid was probed once, then one check ran and the lock is gone | M8 an ended holder is never replaced | fail, 9.9 s (ends at the clock read limit) |
| `F1 F5: a clock reading that is not a number while a live process holds the selection lock ...` | no wait begins | one clock read, the holder never probed, the lock bytes unchanged | M6 no clock check before the wait | fail, 4.5 s |
| `F1 F5: a session with a pin takes no selection lock ...` | answered while a live holder holds the lock | the lock bytes unchanged, the holder never probed, no clock read, no runner call | M5 a pin also takes the lock | fail, 8.8 s |
| both `F3 F7:` tests | a store lock released after a sleep that crosses the bound | exactly one refusal; the test before the sleep 4999 ms after it, the sleep ending 6000 ms after it (the helper now releases once only: before, it also removed the selection's own lock at the next read, which the new assertions exposed) | M9 no deadline inside the update; M1 | fail, 2.3 s; fail |
| `F10: with the clock moving during both npm calls ...`, `F10: a session 59 min 59 s ...` | the clock moves inside each npm call | the moves seen in the hooks: config 10:00:00 to 10:00:15, view 10:00:15 to 10:00:40; the second test also asserts 2 runner calls in all | M10 check time before the npm calls | fail, 1.7 s |
| `F10: a session 60 min after the validated answer makes one check` | as above, then the bound | the same moves | M15 the bound includes exactly 60 min | fail, 1.6 s |
| `F10: a fallback after a slow failed check ...` | as above, in a failed check | each call moved the clock 15000 and 25000 ms | M14 the fallback reports the time of the failed check | fail, 1.3 s |
| `R1 value: a dist-tag of 255, 256, 2000 and 200000 characters ...` | a long value reaches the code | the length sent and the length selected are both the given length | M11 the value cut at 255 characters | 256, 2000, 200000 fail; 255 passes (the bound itself), 1.7 s |
| `R4: a pin file of another session written at the key of this session during the check ...` | a write during the check | the hook's text is set and the check ran once | M12 no session check in the write | fail, 1.3 s |
| `R4: a pin this session wrote for the package during the check stands ...` | a write during the check | a flag set in the hook and one check | M13 the first pin does not stand | fail, 1.4 s |

Tests that say "no npm call", "no record", "unchanged" or "not overwritten": each now asserts the runner calls or the bytes, not only the returned value. Added in this attempt: the call count and the absent pin for `records: a freshness record whose checkedAt is ...` (6) and for `records: a clock that is not a time ...`; the call count for `acceptance 12: a pin file that is JSON outside its schema ...`; the call count and the absent records for `registry: a registry value that is not a URL ...`; the absent records for `R7: a cache whose only complete install is not of the form ...` and `R7: the fallback takes only installs of its own package`. The others already asserted them.

### CI repair (attempt 6): a record path of the wrong kind on every platform

RED on Linux, from the log of job `check (ubuntu-latest, 22)` of PR 678 on 8e716145: "✖ records: a pins directory that cannot be created (a file) ends with internal after a check, and the freshness record is written ... actual [ 'internal', false ], expected [ 'internal', true ]". RED here: commit 851da63e; on 8e716145 `records: a pins path that is a file ...` and `records: a web path that is a file ...` fail (a check ran and the freshness record was written).

Cause, confirmed on this machine with a probe script: reading a path below a file fails with `ENOENT` on Windows and `ENOTDIR` on Linux. `readJson` treats only `ENOENT` as an absent record, so on Windows the pin counted as absent and the check ran before the pin write failed, while on Linux the pin read itself failed first. Both ended as `internal`; the old test asserted the Windows order of events. The card's words hold in both versions: a record that cannot be read or written ends as `internal`, and a corrupt record is never overwritten.

Fix (`src/delivery/web.ts`, 13 lines added, nothing else changed): before the first read of a record, `select` stats `<state>/web` and then `<state>/web/pins` (`statSync` with `throwIfNoEntry: false`); one that exists and is not a directory ends the call as `internal`, marked `fileSystem`, before any npm call or write. `web` is checked first, so the stat of `pins` never runs below a file; any other stat failure is `internal` through `recordError`. The outcome no longer depends on an error code.

Tests (each `internal`, no runner call, nothing written, nothing overwritten):
- Changed: `records: a pins directory that cannot be created (a file) ends with internal after a check, and the freshness record is written` became `records: a pins path that is a file ends with internal before any npm call, and no record is written`. Reason: the old expectation described the Windows order of events.
- Added: `records: a web path that is a file (the parent of the freshness record and of the pins) ...`. The freshness path's parent is `<state>/web` itself, so this one test covers both cases.
- Added: `records: a pin path that is a directory ...` and `records: a freshness path that is a directory ...`.

Guard sweep (`node --test tests/infra/web-version.test.ts`; every run ended by itself in under 3 s):

| Loosened form | Failing test |
|---|---|
| check removed | `records: a pins path that is a file ...`, `records: a web path that is a file ...` |
| the kind ignored | the same two |
| `web` not checked | `records: a web path that is a file ...` |
| `pins` not checked | `records: a pins path that is a file ...` |

Tests that provoke a file-system failure, with the code path that decides the outcome:

| Test | Failure | Deciding path | Why no error code decides it |
|---|---|---|---|
| `records: a pins path that is a file ...`, `records: a web path that is a file ...` | a file where a directory is expected | the new `statSync` check: `isDirectory()` | the kind of an existing path, not an error code |
| `records: a pin path that is a directory ...` | a directory where a file is expected | `readJson`: any read failure other than `ENOENT` is `READ_FAILED`, then `recordError` gives `internal` | reading a directory never fails with `ENOENT` (EISDIR on Windows, Linux and macOS) |
| `records: a freshness path that is a directory ...`, `records: a freshness record that cannot be read (a directory) ...`, `records: a record that does not parse is not marked as a file-system failure, a record that cannot be read is` | a directory where a file is expected | the same `readJson` path, under the selection lock, before any npm call | as above |
| `F11: completeInstalls lists every complete install origin/main lists ...` (`longestName`) | a name too long for the file system | the test helper tries lengths from 300 down and catches any `mkdirSync` error | any error moves to a shorter name; on Linux ext4 and macOS APFS the limit is 255 bytes, these names are ASCII; the test passed on Linux in that CI job (the only failure of the job was the pins test) |
| `concurrency: ...`, `F12:`, `F3 F7:` | a store lock held | `updateJson` returns `LOCKED`; the helpers see `openSync(lock, 'wx')` while the lock exists | the store opens its lock with `wx` on every platform and the helpers test `existsSync`, not a code |

Other platform-dependent inputs, checked: path separators (every expected path is built with `path.join` or compared through `cwd`); letter case (`S1` and `s1` share a pin file because `shortKey` folds case in JavaScript, not through the file system); `shortKey` of `a:b`, `a?b` and `../../x` (hashed to hex, valid names everywhere); line ends (the tests compare the bytes of files they wrote with the bytes read back; the store writes `\n`); directory listing order (`completeInstalls` sorts, and a reversed listing is tested; the other listings hold one name); `process.platform`: no branch in `src/delivery/web.ts` or in the test file. Noted, not changed (frozen and not this failure): `completeInstalls` lists a package directory below a file as empty on Windows (`ENOENT`) and fails with `install-failed` on Linux (`ENOTDIR`); no test of this card provokes it.
