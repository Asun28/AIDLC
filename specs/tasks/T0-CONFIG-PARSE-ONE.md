---
id: T0-CONFIG-PARSE-ONE
title: "`src/config.ts` reads the text of `aidlc.config.json` in `parseProjectConfig`, and the CLI loader and the hook loader call it and keep their own errors"
status: merged
branch: T0-CONFIG-PARSE-ONE
worktree: D:\wt\AIDLC\T0-CONFIG-PARSE-ONE
allow_paths:
  - src/config.ts
  - src/hooks/index.ts
  - tests/core/config.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-CONFIG-PARSE-ONE.md
  - specs/tasks/T0-CONFIG-PARSE-ONE.md
dod_command: npm run typecheck && node --test tests/core/config.test.ts tests/surface/config.test.ts tests/surface/hooks.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-name.test.ts tests/surface/hook-lazy.test.ts tests/surface/enum-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
acceptance:
  - 1. `tests/core/config.test.ts`, new test `T0-CONFIG-PARSE-ONE acceptance 1`, through a namespace import of `src/config.ts`. `parseProjectConfig('{}')` gives `ok` true and a `config` deep-equal to `ProjectConfig.parse({})`. `parseProjectConfig('{"base":"dev"}')` gives `config.base` `dev`. [R1] [dod arm 2]
  - 2. Same file, test `acceptance 2`. `parseProjectConfig('{ not json')` gives `ok` false and a `jsonError` that is a `SyntaxError` whose message equals the message `JSON.parse('{ not json')` throws. [R2] [dod arm 2]
  - 3. Same file, test `acceptance 3`. `JSON.stringify({ mode: 'x', base: ' ' })` gives `issues` `base: must not be blank; mode: Invalid option: expected one of "local"|"remote"`. `'[]'` gives the `issues` text that main's `loadProjectConfig` writes after `aidlc.config.json: `, as a literal. [R3] [dod arm 2]
  - 4. Same file, test `acceptance 4`, on `loadProjectConfig` in a `tmpDir` checkout. A file `{ not json` throws a `ConfigError` with message `aidlc.config.json: <the JSON.parse message>` and a `SyntaxError` as `cause`. A file that fails the schema throws a `ConfigError` with `cause` undefined. Passes on the base. [R4] [dod arm 2]
  - 5. Same file, test `acceptance 5`, on the text of the two files. Counted by `split` on the plain text, `src/hooks/index.ts` holds `ProjectConfig.safeParse` 0 times and `.issues.map(` 0 times; `src/config.ts` holds each once. [R6] [dod arm 2]
  - 6. The base tests of the DoD files pass with no line changed, among them the `ConfigError` test of `tests/surface/config.test.ts:380`, the `UNUSABLE_CONFIGS` rows and loader rows of `tests/surface/hooks.test.ts:580-653`, and `hook-fail-closed.test.ts`. [R4] [R5] [dod arm 2]
  - 7. `npm run typecheck` exits 0, with `tests/surface/public-surface.test.ts` (the list gains `parseProjectConfig`), `export-importers.test.ts` and `layers.test.ts`. [R7] [dod arm 1]
  - 8. `tests/surface/changelog-fragments.test.ts` passes; the line is reviewer-verified against the diff. [R8] [dod arm 2]
  - 9. RED receipt: the complete raw TAP of items 1 to 5 on the base. Items 1, 2, 3 and 5 fail; item 4 passes. [R1] [R2] [R3] [R6]
  - 10. Guard sweep in the attempt evidence. Each row is an edit, run alone against the named test file, then restored by copy. The hook detail of a JSON failure made `jsonError.message` fails the first `UNUSABLE_CONFIGS` row of `hooks.test.ts`. `loadProjectConfig` without `cause` fails item 4. A `loadProjectConfig` schema message without the `aidlc.config.json: ` prefix fails `tests/surface/config.test.ts:385`. Issues joined with `, ` fails item 3. A hook schema failure that returns the `legacyHookConfig` reading fails the second `UNUSABLE_CONFIGS` row. The pattern compile check without `productionPatterns` fails the third row. The pattern compile check without `testPathPatterns` fails the fourth row. [R3] [R4] [R5] [dod arm 2]
  - 11. Reviewer-verified against the diff. `loadHookConfig` keeps its absent-file default, its read failures, `legacyHookConfig` and the pattern compile check, in the base order. `loadProjectConfig` keeps its absent-file default. [R4] [R5]
  - 12. Receipt in Attempt evidence: after `npm run build` in the worktree, `npm run bench -- --check` exits 0, and the `modules` count of each journey equals the count of a scratch build of the base. [R5]
requirements:
  - R1. WHEN a text is JSON that passes `ProjectConfig`, `parseProjectConfig(text)` of `src/config.ts` shall return `{ ok: true, config }`, with `config` deep-equal to `ProjectConfig.parse(JSON.parse(text))`.
  - R2. WHEN `JSON.parse` throws on a text, `parseProjectConfig(text)` shall return `{ ok: false, jsonError }`, with the error that `JSON.parse` threw.
  - R3. WHEN a text is JSON that fails `ProjectConfig`, `parseProjectConfig(text)` shall return `{ ok: false, issues }`, where `issues` is each schema issue as `<path joined with .>: <message>`, joined with `; `.
  - R4. For the same main checkout, `loadProjectConfig` shall return or throw what it returns or throws on the base, the message and the `cause` of a `ConfigError` included.
  - R5. For the same cwd and probe, `loadHookConfig` shall return what it returns on the base.
  - R6. Of `src/config.ts` and `src/hooks/index.ts`, only `src/config.ts` shall hold the texts `ProjectConfig.safeParse` and `.issues.map(`, each once.
  - R7. The library shall export `parseProjectConfig`.
  - R8. `changelog.d/T0-CONFIG-PARSE-ONE.md` shall hold one line that states the deliverable.
depends_on: []
budget: 90
tdd: true
sweep: "Main 429b550a. `git grep -n -E 'safeParse|issues\\.map\\(|JSON\\.parse' -- src/config.ts src/hooks/index.ts`. The two loaders: `loadProjectConfig` `src/config.ts:208-221` (schema check :218, issue line :219, a JSON error becomes `ConfigError` with `cause`) and `loadHookConfig` `src/hooks/index.ts:210-243` (`legacyHookConfig` :169 parses the text for its own projection; schema check :230, issue line :231, a JSON error becomes the fixed detail 'not valid JSON; `aidlc doctor` prints where'). After the change `ProjectConfig` has no other use in `hooks/index.ts` (:43, :230); drop it from the import. Eleven other `.issues.map(` lines under `src/` format other records (`github-ship.ts:426`, :449, `web-devtools.ts:246`, `release-runner.ts:221`, `incident.ts:42`, five in `review/bench.ts`, `store.ts:157`); they are out of scope. Issue 545 cited `config.ts:198-207` and `hooks/index.ts:209-243` at fc3b8684."
forbid: [network, credentials]
non_goals:
  - "the defaults outside `config.ts` (hook pattern lists, `specs/tasks`, the CI wait limits): card T0-CONFIG-DEFAULTS-ONE"
  - "the owner decision of issue 545: whether `aidlc init --ship-path` refuses a value outside the three ship paths"
  - "a change to any message, the `HookConfigError` detail, the hook's legacy projection or the absent-file defaults"
  - "the other `.issues.map(` formatters under `src/`"
  - "a new module under `src/`, a doc change and a raise of a bench ceiling"
hygiene: "Checked on 2026-12-07 against the fifteen newest lessons of docs/LESSONS.md, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Items 1 to 3 use a namespace import, so a missing export fails each test alone (T1-ORCH-SELECT). Item 3 expects literals from main. Item 5 counts with `split` on plain text and asserts on the counts (T0-TEMP-CHECKOUT-BENCH); no new test line holds a backslash; grep the bytes of each written test anyway (T0-GATE-LINE-SHIP, T0-MERGE-TOKEN-ONE). Item 10 sweeps each check the two callers keep (T0-JOURNAL-PAYLOAD-AUDIT). Complete RED TAP; TEMP and TMP in a lane directory outside the user profile. Wait for the DoD exit, not the first summary (T0-TEMP-CHECKOUT-REPRO); edit no test while a background run reads it (T0-LOCK-ORDER-HARNESS); keep the `loopDod` duration of `card attempt` in the evidence (T0-SHIP-CI-WAIT-FAULTS), check `loopDod.timedOut` and keep the full session DoD output (T0-JOURNAL-PAYLOAD-GOAL). Text readers in the DoD: `enum-once.test.ts:24` reads `config.ts`; `bench.test.ts:253` and `review-bench.test.ts:424` read every src file; `lease-ttl-once.test.ts:37` and `layers.test.ts` run in `check:tree`. No verify-card-run-writes file changes. Overlap: `src/config.ts` with T1-R3-PANEL and T1-SHIP-SCAN (todo); `tests/surface/public-surface.txt` with T0-EFFORT-LADDER-ONE (todo); `src/config.ts`, `src/hooks/index.ts`, `tests/core/config.test.ts` and `tests/surface/public-surface.txt` with T0-CONFIG-DEFAULTS-ONE, which depends on this card; `src/hooks/index.ts` with T0-ENV-NAMES-ONE. Issue 545, audit index 532; card 1 of 2."
---

# T0-CONFIG-PARSE-ONE

From issue 545 (audit index 532). Card 1 of 2, before T0-CONFIG-DEFAULTS-ONE.

## Deliverable
One pure function in `src/config.ts` reads an `aidlc.config.json` text, and the CLI loader and the hook loader call it and return or throw what they did before.

## Loader errors
Each loader keeps its own error for each result of `parseProjectConfig`.

| Result | `loadProjectConfig` | `loadHookConfig` |
|---|---|---|
| `jsonError` | throws `ConfigError` `aidlc.config.json: <message>`, `cause` the error | `HookConfigError` with the fixed detail and the `legacyHookConfig` reading |
| `issues` | throws `ConfigError` `aidlc.config.json: <issues>`, no `cause` | `HookConfigError` with detail `<issues>` and the `legacyHookConfig` reading |
| `config` | returns it, `found` true | goes on to the pattern compile check |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/config.test.ts tests/surface/config.test.ts tests/surface/hooks.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-name.test.ts tests/surface/hook-lazy.test.ts tests/surface/enum-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 3 and 5 fail on the base and pass after; item 4 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/config.ts` | 22 |
| `src/hooks/index.ts` | 9 |
| `tests/core/config.test.ts` | 45 |
| `tests/surface/public-surface.txt` | 1 |
| Changelog fragment | 1 |
| Margin | 12 |
