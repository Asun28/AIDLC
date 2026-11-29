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
  - 5. A check that fails leaves the bytes of `freshness.json` unchanged. [R3]
  - 6. A dist-tag value `1.2` is refused and writes neither record. [R1]
  - 7. A dist-tag value `v1.2.3` is refused and writes neither record. [R1]
  - 8. With the registry unreachable and one complete install in the cache, the selection is that version with state `cached`, no freshness record is written, and the pin holds `cached`. [R7]
  - 9. With the registry unreachable and an empty cache, the call ends with a `WebError` of class `registry-unreachable`. [R7]
  - 10. With the registry unreachable and complete installs of 1.9.0 and 1.10.0, the fallback selects 1.10.0. [R7]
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
hygiene: "Main at 126f485c plus T1-WEB-CACHE and T1-WEB-RUN-BIN. Session identity: `src/state/journal.ts:33-51` (`AIDLC_SESSION`, else `CLAUDE_CODE_SESSION_ID`, else the default); `src/state/paths.ts:205` (`shortKey`) names the pin file; `src/state/store.ts:89,183` read and write. The 60 minutes come from the intent (Proposed outcome 2). try/catch: a failed check is caught and routed to the fallback; the fallback fails closed with `registry-unreachable`; an error while a freshness or pin record is written is rethrown. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-VERSION

## Deliverable
`selectVersion(deps, packageName)` in `src/delivery/web.ts`: the version a command runs, with `fresh` or `cached` and the time of the last successful check, and the two records behind it, each parsed with its zod schema.

## Design
- Order: the pin of the session; else a freshness record younger than 60 minutes, which is pinned; else one registry check (`npm view <package> dist-tags.latest --prefer-online`, bound 30000 ms), whose value is recorded and pinned; else, when the check failed, the newest complete install (`completeInstalls`), pinned as `cached`, with no freshness write; else `registry-unreachable`.
- A value that is not three dot-separated numbers counts as a failed check.
- Records: `<state>/web/freshness.json` holds, per package, `{ version, checkedAt }`; `<state>/web/pins/<shortKey(session)>.json` holds `{ session, pins: { <package>: { version, selectedAs, at } } }`. Both are written through `updateJson`.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-version.test.ts tests/infra/web-cache.test.ts tests/infra/web-run-bin.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
