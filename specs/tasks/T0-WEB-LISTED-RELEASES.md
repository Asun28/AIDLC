---
id: T0-WEB-LISTED-RELEASES
title: "`aidlc web` selects and installs only a listed release of its two npm packages, from the tarball with the listed integrity"
status: todo
branch: T0-WEB-LISTED-RELEASES
worktree: D:\wt\AIDLC\T0-WEB-LISTED-RELEASES
allow_paths:
  - src/delivery/web.ts
  - tests/infra/web-cache.test.ts
  - tests/infra/web-version.test.ts
  - tests/surface/web-devtools-cli.test.ts
  - tests/surface/web-guidance.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-WEB-LISTED-RELEASES.md
  - specs/tasks/T0-WEB-LISTED-RELEASES.md
dod_command: npm run typecheck && node --test tests/infra/web-cache.test.ts tests/infra/web-version.test.ts tests/surface/web-devtools-cli.test.ts tests/surface/web-guidance.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the registry check gives a listed release (`## Listed releases`), `selectVersion` shall select, record and pin it. For another release of three dot-separated numbers it shall select, record and pin the newest listed one.
  - R2. `selectVersion` shall treat a pin or a freshness record of a release outside the list as absent. IF `npm view` fails, THEN it shall select the newest install of the cache that is listed and that npm recorded as R4 says.
  - R3. IF the version is not listed, THEN `ensureInstall` shall end with class `refused` before it starts a process or writes a file.
  - R4. `ensureInstall` shall publish or reuse an install only when npm recorded there the package alone with its listed integrity. Another new install shall end with class `install-failed`. Another install in the cache shall be replaced.
  - R5. IF the registry URL is not https, and not http on `localhost` or `127.0.0.1`, THEN `ensureInstall` shall end with class `install-failed` before it starts `npm install`.
  - R6. `changelog.d/T0-WEB-LISTED-RELEASES.md` shall hold one line that states the deliverable.
  - R7. `docs/OPERATIONS.md`, section "Web platform tools", shall state R1, R4 and R5. `docs/ARCHITECTURE.md` shall state R2 in the rows `web/freshness.json` and `web/pins/<hash>.json`.
acceptance:
  - 1. tests/infra/web-version.test.ts :: `T0-WEB-LISTED-RELEASES acceptance 1`, a listed latest release, a newer and an older one outside the list, a list in either order, a second session, and the built-in list. [R1] [dod arm 2]
  - 2. Same file :: `T0-WEB-LISTED-RELEASES acceptance 2`, a pin, a freshness record and a cached install of a release outside the list, and a newer listed install with another integrity. [R2] [dod arm 2]
  - 3. tests/infra/web-cache.test.ts :: `T0-WEB-LISTED-RELEASES acceptance 3`, with the list of the fixture and with the built-in list, and each built-in release with its integrity. [R3] [dod arm 2]
  - "4. Same file :: `T0-WEB-LISTED-RELEASES acceptance 4`: another integrity, no integrity, a second package and no record, each in a new install and in the cache; the replaced install is then reused. [R4] [dod arm 2]"
  - "5. Same file :: `T0-WEB-LISTED-RELEASES acceptance 5`: an http registry of another computer. The earlier tests keep http on `localhost` and `127.0.0.1`. [R5] [dod arm 2]"
  - 6. The other tests of the DoD pass with their expectations unchanged. Four fixtures gain a list of releases, which in `tests/infra/web-cache.test.ts` holds the malformed version of an earlier test, and write the record that npm leaves. [R1] [R2] [R3] [R4] [dod arm 2]
  - "7. Attempt evidence: each mutant alone fails a test of 1 to 5 or an earlier one: no check of the list in `ensureInstall`, in the pin, in the freshness record or in the cached install; the built-in list ignored; `latest` always taken, or never; the newest by first place, by last place or by text order; a character of each integrity changed; any integrity accepted; the integrity of a cached install not read; http from any computer, or from none; a second package accepted; no record accepted; each of the three reuse checks and the check of the new install left out. [R1] [R2] [R3] [R4] [R5]"
  - 8. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R6. [R6] [dod arm 2]
  - 9. Reviewer-verified against the diff: the text of R7. [R7]
depends_on: []
budget: 130
tdd: true
sweep: "`git grep -n -e ensureInstall -e selectVersion -- src` on 1817ae59: one definition each in `src/delivery/web.ts`, and two callers each, `aidlc web guidance` in the same file and `aidlc web devtools start` in `src/delivery/web-devtools.ts`. Both callers pass the selected version to `ensureInstall`."
forbid:
  - a new package dependency
  - "a change of the arguments of `npm view` or `npm install`"
non_goals:
  - "a command or a configuration key that adds a release"
  - "a check of the unpacked files: a file of the cache that changes after the install is not seen"
  - "an existing DevTools session: `run` uses the release of its session record until `stop`"
doc_sync: "docs/OPERATIONS.md and docs/ARCHITECTURE.md (R7)"
---

# T0-WEB-LISTED-RELEASES

## Deliverable
`aidlc web guidance` and `aidlc web devtools start` install and run their npm packages only in the releases that the source lists. A new release counts from the version of aidlc whose list holds it.

## Listed releases
| Package | Release | Integrity of the tarball |
| --- | --- | --- |
| `chrome-devtools-mcp` | 1.17.0 | `sha512-ak40ip3Q5hp9U45Dta4nKM1rmG1PhKO66JoQvR1jCdfqK8m/HWPxEhXC9LZT4VVenAUkNjkfnYCjrisX53rHPg==` |
| `modern-web-guidance` | 1.0.5 | `sha512-/v3qjzCq5qJJT2WfILhMpBGwmkcYTYPW7RiXvdasHzjaAOZyhzdy7aVUb3/PxL43AcT8VJEIDnG1WE6YSyxqfQ==` |

Both are the `latest` release of registry.npmjs.org on 2026-12-24. `npm view <package>@<release> dist.integrity` prints the value. npm installs no second package with either: the first has two optional peer packages, the second has no dependency.

## Decision
- npm checks a tarball against its integrity and records the value in `node_modules/.package-lock.json`. The code reads that record, so it computes no hash.
- The registry check stays. It tells the reader when the registry last answered. A listed `latest` is taken also when a newer release is listed.
- `selectVersion` reads the registry URL by the same rule as `ensureInstall` and ends with class `refused`, as it does today for a value that is no registry URL.
- `WebDeps.releases` replaces the list in a test. No command sets it.

## Effect on a user
An install of another release in the cache is no longer used. When the cache does not hold a listed release, the next command installs one and needs the registry. A plain http registry works only on this computer. The spec `specs/web-platform-tools.md` asks for the latest release in R1, R2, R4 and R7; this card narrows each to the listed releases.

## Order
This card waits for no card. It shares `docs/OPERATIONS.md`, in other paragraphs, with T0-AUDIT-LOST-RECORDS, T0-SHIP-VERDICT-SHA, T0-SHIP-GITLEAKS and T0-PROD-GATE-LONG-LINE, and `docs/ARCHITECTURE.md` with T0-AUDIT-LOST-RECORDS, T0-UNUSED-WAIT-EDGES and T0-DEFAULT-SESSION-RACE. T0-KEEP-UNKNOWN-FIELDS also changes `src/delivery/web.ts`: run the two one after the other.

## RED
On the base, acceptance 1 to 5 fail.

## Attempt evidence
RED: c9cc9295, the tests of acceptance 1 to 5 on the code of f172279e: 5 of 5 fail on their assertions. The final tests fail there in the same way.

| Item | Proof | Result |
|---|---|---|
| 1, 2 | `node --test tests/infra/web-version.test.ts` | pass |
| 3, 4, 5 | `node --test tests/infra/web-cache.test.ts` | pass |
| 6 | `dod_command`; no expectation of an earlier test changed | pass |
| 7 | 34 mutants of `src/delivery/web.ts`, each alone in a detached copy: 34 fail a test. The guard sweep is part of them | pass |
| 8, 9 | the texts in the diff of changelog.d, docs/OPERATIONS.md and docs/ARCHITECTURE.md | for the reviewer |

Mutants of item 7, all of its list, by the test that fails:
- Acceptance 1: the built-in list ignored in the selection; `latest` always taken; the newest by first place, by last place, by text order; the oldest.
- Acceptance 2: no check of the list in the pin read, the pin write, the freshness record, and the cached install (two forms); the integrity of a cached install not read.
- Acceptance 3: no check of the list in `ensureInstall`; the built-in list ignored there; a character of each integrity changed.
- Acceptance 4: any integrity; no integrity; a second package; no record; each of the three reuse checks and the check of the new install left out.
- Acceptance 5: http from any computer; http from a host name that starts with `localhost`; another scheme on `localhost`.
- Earlier tests: `latest` never taken; the list of the fixture ignored; a listed pin replaced; a cached install of another version form; http from none, not from `localhost`, not from `127.0.0.1`.

Outside check, not part of the DoD: with an empty cache and the real registry, the code selected and installed 1.0.5 and 1.17.0. npm recorded one package in each, with the listed integrity. A second call reused both.
