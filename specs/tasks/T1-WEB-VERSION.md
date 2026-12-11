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
