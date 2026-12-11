---
id: T1-ORCH-CLI
title: "`aidlc orch` prints one JSON directive of the lane target, the running and free lanes, the ready items and the holds, and writes no file"
status: merged
branch: T1-ORCH-CLI
worktree: D:\wt\AIDLC\T1-ORCH-CLI
plan_ref: plans/orchestrator.md
allow_paths:
  - src/cli/main.ts
  - tests/surface/orch-cli.test.ts
  - changelog.d/T1-ORCH-CLI.md
  - specs/tasks/T1-ORCH-CLI.md
dod_command: npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The command `aidlc orch` shall print one JSON document that `OrchDirective` of `src/core/types.ts` parses, and exit 0 (spec R19).
  - R2. The directive shall hold the CPU busy percentage of `sampleCpuBusy`, the lane target that `laneTarget` gives for it, and the lanes, items and reasons of `selectOrch` (spec R19).
  - R3. The command shall pass `selectOrch` every card of the registry and the archive of the main checkout, the ids of those with status `merged`, and each goal that is not terminal with its `cards` (spec R6, R7).
  - R4. The command shall pass `selectOrch` the live claims of R5, the holds of the ledger, the lane target, `MAX_CODE_CARD_BUDGET`, and the model and `supportedEfforts` of the implementer profile of `config.family` (spec R6, R14).
  - R5. The command shall pass `liveClaims` the ledger, the time, `orch.claimTtlMs` and a status per bound goal, `missing` with no goal record, `terminal` for a terminal record and `open` otherwise (spec R24).
  - R6. The directive `kind` shall be `wait` when the free lanes are 0, `idle` when they are above 0 with no item, and `dispatch` otherwise (spec, Interfaces and contracts).
  - R7. The command `aidlc orch` shall create, change and remove no file or directory (spec R19).
  - R8. WHEN neither `AIDLC_SESSION` nor `CLAUDE_CODE_SESSION_ID` is set and `STATE/session-default` is absent, the command `aidlc orch` shall leave that file absent (spec R20).
  - R9. The `cli.start` journey of `npm run bench` shall load none of `src/core/orch.ts`, `src/probes/cpu.ts` and `src/state/orch-ledger.ts`, with `bench/baseline.json` unchanged.
  - R10. `changelog.d/T1-ORCH-CLI.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/surface/orch-cli.test.ts` (new), test `dispatch`, through `runCliInProcess` with `os.cpus` scripted to 50 percent busy and the fixture of section Test cases. Exit 0; the JSON parses with `OrchDirective`; `cpuBusy` 50; `lanes` `{target 4, running 0, free 4}`; `kind` `dispatch`; the items are `T1-A` and `T1-B` with model and effort as literals; `holds` is the hold of `T1-H`, and `T1-H` and `T1-D` are no item. RED on the base. [R1] [R2] [R3] [R4] [R6] [dod arm 2]
  - 2. Same test. The list of every file and directory under the fixture root, with the bytes of each file, is equal before and after the call. The call environment has no key starting `AIDLC_` and no `CLAUDE_CODE_SESSION_ID`, in any letter case, and `STATE/session-default` stays absent. [R7] [R8] [dod arm 2]
  - 3. Same file, test `wait`. Five unbound claims of session `S2` at the fixture time and 0 percent busy give `kind` `wait`, `lanes` `{target 5, running 5, free 0}` and `items` `[]`. RED on the base. [R6] [dod arm 2]
  - 4. Same file, test `idle`. A registry with no ready card and 0 percent busy gives `kind` `idle`, `free` 5 and `items` `[]`. RED on the base. [R6] [dod arm 2]
  - 5. Same file, test `goal statuses`. Claims of `T1-X`, `T1-Y` and `T1-Z`, each bound, to a terminal goal, to a goal id with no record and to an open goal that lists `T1-Z`, give `running` 2; `T1-X` is an item, `T1-Y` and `T1-Z` are not. RED on the base. [R5] [dod arm 2]
  - 6. `npm run build && npm run bench -- --check` exits 0, and the diff does not change `bench/baseline.json` (reviewer-verified against the diff). [R9] [dod arm 3]
  - 7. `tests/surface/cli-cwd-paths.test.ts` and `tests/infra/cli-inprocess.test.ts` pass with no line changed. [dod arm 2]
  - 8. The fragment holds its one line and `tests/surface/changelog-fragments.test.ts` passes. [R10] [dod arm 2]
  - 9. The typecheck is clean, and the `check:tree` list it runs passes. [dod arm 1]
  - 10. RED receipt: the new file run on the build base, with T1-ORCH-GROUPS and T1-ORCH-LEDGER merged, fails the four tests of items 1, 3, 4 and 5 on their exit-code assertion; the raw TAP summary is in the Attempt evidence. [R1]
depends_on: [T1-ORCH-GROUPS, T1-ORCH-LEDGER]
budget: 100
tdd: true
sweep: "Main 67832230, measured 2026-12-05. src/cli/main.ts has 2032 lines; `ctx` (:76-87) builds state paths and writes nothing (:80); `out` (:130-133) prints JSON when no human formatter is given; `fail` (:135-138) calls process.exit. `await import('../delivery/web.ts')` at :309 and :1942 is the lazy-load precedent for R9. src/state/journal.ts:33-50 `resolveSessionId` writes `session-default` (:43-45) when no session variable is set, and `currentActor` (:54-57) calls it (lesson T0-DOCTOR-HOOK-ACTIVITY). tests/surface/cli-cwd-paths.test.ts:199-200 allows ten `process` properties in main.ts, and rule c refuses a `process.env` read there (lesson T0-CARD-DRIFT-REPORT-2). tests/infra/cli-inprocess.ts:123 `runCliInProcess` calls `syncBuiltinESMExports` (:172) and clears the cached actor (:173) before `main`, so a replaced `os.cpus` reaches a named import. `npm run build && npm run bench -- --check --json` on 67832230: `cli.start` modules 263 against ceiling 254 plus allowance 10, so one module is left; `startFsCalls` 139 is at its limit 114 plus 25, which T1-ORCH-LANES and T1-ORCH-LEDGER raise by the owner ruling of 2026-12-05. src/core/roles.ts:41 `resolveRoleProfile` and :50 `supportedEfforts`; src/loop/controller.ts:457 reads the implementer ladder the same way. src/core/types.ts:1103 `Goal.cards`, :1115 `Goal.terminal`; src/state/goal-store.ts:80 `getGoal` returns undefined for no record, :84 `listGoals`. src/artifacts/card.ts:36 `MAX_CODE_CARD_BUDGET` 150, :225 `loadCardRegistry(dir, archiveDir)`. Not on main, read at PREPARE against the merged code: `OrchDirective`, `OrchLedger` (T1-ORCH-CONTRACT); `laneTarget`, `sampleCpuBusy`, the `orch` config keys (T1-ORCH-LANES); `selectOrch` (T1-ORCH-SELECT); `liveClaims` (T1-ORCH-GROUPS); the ledger read of `src/state/orch-ledger.ts` (T1-ORCH-LEDGER). `aidlc cards impact T1-ORCH-CLI` lists the tests that reference `src/cli/main.ts`; the DoD runs `cli-cwd-paths` and `cli-inprocess`, and the others name commands this card leaves as they are (section Impact)."
forbid: [network, credentials]
non_goals:
  - "`aidlc orch claim`, `bind` and `release` (spec R21, R22, R23, R41, R25), with the test that the claim section starts holding no other lock that T1-ORCH-LEDGER leaves to the CLI: the proposed card T1-ORCH-CLAIM-CLI, split off to keep this card within 150 lines"
  - "`aidlc orch hold`, `unhold`, `holds` (T1-ORCH-HOLDS-CLI) and `aidlc orch agree` (T1-ORCH-AGREE)"
  - "a human form of the directive: the command prints JSON with or without `--json` and `--no-json`"
  - "a ledger or goal record that does not parse: the store error ends the command through the catch of `main`, exit 1, with no directive"
  - "an option or a variable that sets the CPU percentage: the command always samples"
  - "the docs section on `aidlc orch` (T1-ORCH-SKILL)"
hygiene: "Lessons applied. T1-BOARD-WATCH-2 and T0-WORKTREE-RECLAIM-2: the fixture root is `realpathSync.native` of `tmpDir` (T0-PREFETCH-TIMEOUT; `tests/surface/test-temp.test.ts` runs in `check:tree`). T0-BIN-STALE-DIST-4 and T0-INIT-CLI-PATH: each call gets an environment built for it, without `AIDLC_*` and `CLAUDE_CODE_SESSION_ID` in any letter case. The replaced `os.cpus` is restored in a `finally`. T0-REVIEW-R3-AREAS and T1-REVIEW-CLASS-SWEEP: every expected value is a literal. T1-CONTINUE-REVIEW-2: R9 is proved by the bench arm, since the cli.start module ceiling has one module left. T0-STRAY-LISTING-LOAD: a new file under tests/surface moves the Windows shard split; run `npm test` once before the first review."
doc_sync: "docs/OPERATIONS.md section on `aidlc orch`: T1-ORCH-SKILL"
---

# T1-ORCH-CLI

## Deliverable
`aidlc orch` prints one JSON directive for the orchestrator session: the CPU sample, the lane target, the running and free lanes, the items to start, the holds and the reasons. It reads the registry, the goals and the orch ledger, and writes nothing.

## Interfaces it reads
Each name lands with the card named, as that card's text on main states it.
- `OrchDirective` and `OrchLedger`: T1-ORCH-CONTRACT. `OrchDirective` refuses a `kind` that disagrees with `lanes.free` and `items`.
- `laneTarget(cpuBusy, minLanes, maxLanes)`, `sampleCpuBusy()` with its defaults, `orch.minLanes`, `orch.maxLanes`, `orch.claimTtlMs`: T1-ORCH-LANES.
- `selectOrch(input: OrchInput)`, which returns `{ lanes, items, reasons }`: T1-ORCH-SELECT. `OrchInput` holds `cards`, `merged`, `goals` (`{ id, cards }`), `claims` (the live ones), `holds`, `target`, `smallBugBudget`, `model` and `ladder`.
- `liveClaims`: T1-ORCH-GROUPS.
- `readOrchLedger(orchLedgerFile(stateRoot))`: T1-ORCH-LEDGER. An absent file reads as the empty ledger.

The command computes `kind` (R6) and copies the ledger holds; T1-ORCH-SELECT leaves both to it. A difference between the merged interfaces and this card stops the run at PREPARE for a planner ruling.

## Lazy load
The command loads `src/core/orch.ts`, `src/probes/cpu.ts` and `src/state/orch-ledger.ts` with `await import(...)` inside its action, as `web` does at src/cli/main.ts:309. A static import would add three modules to `cli.start`, which has one module of headroom.

## Test cases
Fixture: a canonical temporary root as the CLI's working directory, no git repository and no `aidlc.config.json`, so the defaults apply. Cards are written with `renderCard`. Goals are written through `GoalStore.updateGoal` with `makeGoal` of `tests/infra/helpers.ts`. The ledger is written as `OrchLedger.parse` of a literal to `.aidlc/orch/ledger.json`. `os.cpus` returns two scripted readings in turn.
- Test 1 cards: `T1-A` (ready), `T1-B` (depends on `T0-M`), `T0-M` (status `merged`, in `specs/archive/tasks/`), `T1-D` (depends on `T1-A`, not merged), `T1-H` (ready, held in the ledger). Allow paths are disjoint.
- Test 3: claims with `session: 'S2'`, `at` equal to the fixture time, no goal bound.
- Test 5: `T1-X` bound to a goal with `terminal: true`; `T1-Y` bound to `g-missing`, which has no record; `T1-Z` bound to an open goal whose `cards` is `['T1-Z']`.

## Impact
Tests that `aidlc cards impact T1-ORCH-CLI` lists for `src/cli/main.ts` and that the DoD does not run name other commands; this card adds a command group and changes no existing command.

## Budget
Estimated added plus deleted lines of the src, test and doc diff (owner ruling 2026-12-05). This file and the sections the lane adds to it do not count.

| Part | Lines |
|---|---|
| `src/cli/main.ts`: the `orch` group, the lazy imports, the input reads, the directive | 24 |
| `tests/surface/orch-cli.test.ts`: imports and header 8, fixture and CPU script 20, test 1 with the checks of item 2 16, tests 3, 4 and 5 at 5, 5 and 13 | 67 |
| Changelog fragment | 1 |
| Total | 92 |

The split that keeps this card within 150 moves `claim`, `bind` and `release` to T1-ORCH-CLAIM-CLI.

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: the four new tests pass, the bench check passes with the baseline unchanged, and the two CLI guard files pass unchanged.
