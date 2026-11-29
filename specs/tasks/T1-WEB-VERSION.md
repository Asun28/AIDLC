---
id: T1-WEB-VERSION
title: "selectVersion reads the npm latest dist-tag with --prefer-online at most once in 60 minutes, pins the version for the session, and falls back once to the newest complete install"
status: todo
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
The session pin answers first, then a freshness record under 60 minutes old. Otherwise one `npm view` dist-tag check runs at the cache root. A failed check selects the newest complete install as `cached`.

### System impact
Two new records live under `<state>/web/`: `freshness.json` and one pin file per session. No command calls the function yet.

### Security
The dist-tag value must be three groups of digits, else it is `refused`. No detail quotes npm output, a registry value or a record. The registry reaches only the child environment of the check.

### Tests and review
`tests/infra/web-version.test.ts` covers the fourteen acceptance items, each input form and each failure path. A guard sweep loosened each added guard and saw a test fail.

### Risk
Low. The function is new and unused until the command cards wire it. `ensureInstall` now shares the registry environment helper.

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
| 8 | `acceptance 8: with the registry unreachable and one complete install, the selection is that version, cached, with no freshness record and a cached pin [R7]` | pass |
| 9 | `acceptance 9: with the registry unreachable and an empty cache the call ends with registry-unreachable [R7]` | pass |
| 10 | `acceptance 10: with npm not startable (a spawn-failure receipt) and an empty cache the call ends with npm-missing [R7]` | pass |
| 11 | `acceptance 11: with the registry unreachable and complete installs of 1.9.0 and 1.10.0 the fallback selects 1.10.0 [R7]` | pass |
| 12 | `acceptance 12: a pin file that does not parse ends with internal and is not overwritten [R4]`, and the JSON-outside-its-schema form | pass |
| 13 | the four `acceptance 13:` tests (cache root, project registry in no argv, environment, path, record or error, another host, another spelling) | pass |
| 14 | `acceptance 14: a failed check whose stderr and stdout hold a made-up credential ends with a detail and records that do not hold it [R3]`, and the fallback form | pass |

### Exported names and records

- `selectVersion(deps: WebDeps, pkg: WebPackage): Promise<WebSelection>`; `WebLimits` gains `recordWaitMs` (default 5000 ms), an internal bound, not a configuration key.
- `<state>/web/freshness.json`: `Record<package, { version, checkedAt }>`, strict entries; `version` is three groups of 1 to 9 ASCII digits with no leading zero; `checkedAt` is a `toISOString` time that round-trips.
- `<state>/web/pins/<shortKey(session)>.json`: `{ session, pins: Record<package, { version, selectedAs: 'fresh' | 'cached', at }> }`, strict; `at` is the time of the last successful check the selection reports (`null` only for `cached`). Both records are written through `updateJson`.

### Decisions on points the card leaves open

- Exactly 60 minutes old is not fresh (R2 says younger than 60 minutes); a `checkedAt` in the future is not fresh, so a clock moved back starts a check.
- The value accepted from `npm view`: three groups of 1 to 9 ASCII digits, no leading zero, then at most one `\n` or `\r\n`. Everything else is `refused`.
- The registry resolution (`npm config get registry` at the cache root) failing ends the call with no fallback: the cache directory is named for the registry, so with no registry no directory is read. npm not startable is `npm-missing`, past the bound `timeout`, another exit `registry-unreachable`, a value refused by `registryDir` (user name, password, not plain http or https) `refused`.
- A cached selection reports the `checkedAt` of a stale freshness record when one exists, else `null`; it is pinned as `cached` and a later call of the session returns that pin with no npm call.
- Session identity is `resolveSessionId` of the journal with the state directory set to `deps.stateRoot`; it never fails (its last fallback is `s-<pid>`), so no unresolved identity reaches the selection. A pin file at this session's key that names another session (shortKey folds letter case and `\` to `/`) is `internal` and is not changed.
- A clock reading that is not a whole number of milliseconds is `internal` before any npm call. A listing of the cache that fails is `internal`, marked as a file-system failure.
- A `LOCKED` from the store is polled under the injected clock up to `recordWaitMs`, then `timeout`; the freshness record is written before the pin, so a lock on it writes neither.
- A pin this session wrote while the check ran stands and is returned.

### Input forms and failure paths

| Form or path | Result | Test |
|---|---|---|
| `1.2.3`, `1.2.3\n`, `1.2.3\r\n`, `0.0.0`, nine digits in a group | accepted | `R1 value: a dist-tag ... is accepted as ...` (5) |
| `1.2`, `v1.2.3`, `01.2.3`, `1.2.3-rc.1`, `1.2.3+x`, `1. 2.3`, leading or trailing space, two lines, two line ends, empty, a line end alone, ten digits, Arabic-Indic digits, full-width digits, 200000 characters, four groups | `refused`, no record, no fallback with a populated cache | `R1 value: a dist-tag value with ...` (17) |
| refused value in the detail | not quoted | `R1 value: a refused value is not quoted in the detail` |
| refused value with a stale record | record bytes unchanged, refused again, no pin | `R1 value: a refused value leaves a stale freshness record unchanged ...` |
| 59 min 59.999 s, exactly 60 min, 60 min 1 ms, future `checkedAt` | fresh, check, check, check | `R2 bound: ...` (4) |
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
| G2e at most nine digits | `{0,8}` to `*` | `... ten digits in a group ...`, `... output of 200000 characters ...` |
| G2f ASCII digits | class widened to Arabic-Indic and full-width digits | `... digits that are not ASCII ...`, `... full-width digits ...` |
| G2g `\r\n` accepted | `\r?` removed | `R1 value: a dist-tag with a carriage return and line feed is accepted as 1.2.3` |
| G3 fallback takes three-group names only | filter removed | `R7: the fallback skips complete installs named with four groups or a leading zero ...` |
| G4 numeric order | string order | `acceptance 11: ...`, `R7: the fallback compares the third number ...` |
| G4b third number | third number dropped | equivalent: `completeInstalls` already orders by all three numbers and the stable sort keeps that order on a tie of the first two; no input found where that order is wrong |
| G5a future `checkedAt` | `age >= 0` removed | `R2 bound: a check time in the future ...` |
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
