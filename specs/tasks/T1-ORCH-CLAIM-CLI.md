---
id: T1-ORCH-CLAIM-CLI
title: "`aidlc orch claim` records a claim only for a ready item disjoint from the running lanes, `aidlc orch bind` records a member's goal at the claim generation, and `aidlc orch release` ends a claim for its session or with --force"
status: merged
branch: T1-ORCH-CLAIM-CLI
worktree: D:\wt\AIDLC\T1-ORCH-CLAIM-CLI
plan_ref: plans/orchestrator.md
allow_paths:
  - src/cli/main.ts
  - tests/surface/orch-cli.test.ts
  - changelog.d/T1-ORCH-CLAIM-CLI.md
  - specs/tasks/T1-ORCH-CLAIM-CLI.md
dod_command: npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/cli-inprocess.test.ts tests/infra/lock-order.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc orch claim ITEM` runs, the command shall call `recordClaim` with a check that, inside the section, reads the registry and the goal records with reads that take no lock, builds `liveClaims` from the ledger it receives, and runs `admitClaim` for ITEM on them (spec R21).
  - R2. WHEN the check passes, the command shall print the recorded claim as JSON, with its generation, and exit 0 (spec R18, R21).
  - R3. IF the check fails, THEN the command `aidlc orch claim` shall exit 1, print the failed check (`ready` or `disjoint`) on stderr and write nothing (spec R22).
  - R4. WHEN `aidlc orch bind ITEM --card CARD --goal GOAL --generation N` runs, the command shall call `bindClaim` with the acting session and a check that runs in the section, record GOAL for CARD in the live claim of ITEM at generation N, print the claim and exit 0 (spec R23).
  - R5. IF `bindClaim` fails `generation`, `ended`, `session`, `member` or `bound`, or its check finds that GOAL has no record (`goal`), is terminal (`terminal`), does not list CARD (`lists`), or that the claim is not among `liveClaims` (`live`), THEN `aidlc orch bind` shall exit 1, print that name on stderr and write nothing (spec R41).
  - R6. WHEN `aidlc orch release ITEM --generation N` runs, the command shall call `releaseClaim` with a check that runs in the section, and end the claim of ITEM at generation N with cause `release` when the acting session holds it, or when `--force` and a reason that holds a character that is not white space are given (spec R25).
  - R7. IF `--force` comes without `--reason` (`reason`), `releaseClaim` fails `generation`, `ended`, `reason` or `session`, or the check finds that the claim is not among `liveClaims` (`live`), THEN `aidlc orch release` shall exit 1, print that name on stderr and write nothing (spec R25).
  - R8. The commands `claim`, `bind` and `release` shall start the ledger section while the process holds no other lock, and take no other lock inside it: each check reads the registry and the goal records with reads that take no lock (spec R17, caller side; R21).
  - R9. The `cli.start` journey of `npm run bench` shall load no module that only the `orch` commands use, with `bench/baseline.json` unchanged.
  - R10. `changelog.d/T1-ORCH-CLAIM-CLI.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/surface/orch-cli.test.ts`, test `claim`, through `runCliInProcess` as session `S1`, with `setLockObserverForTests` of `src/state/store.ts` set for the call. `claim T1-A` exits 0 and prints the claim; the ledger holds it with generation 1 and `goals` `{}`. The observer saw exactly one lock, whose `file` ends with `orch/ledger.json`, with no open section, and `orch/ledger.json.lock` is absent after the call. RED on the base. [R1] [R2] [R8] [dod arm 2]
  - 2. Same file, one test per row: `T1-D` (depends on unmerged `T1-A`) gives `ready`; `T1-H` (held) gives `ready`; `T1-E`, which overlaps the live claim of `T1-B` by `S2`, gives `disjoint`; `T1-F`, which overlaps the open goal of `T1-C`, gives `disjoint`. Each exits 1 with that name on stderr, and the ledger file is byte-equal. RED on the base on the stderr assertion. [R3] [dod arm 2]
  - 3. Same file, test `claim reads goals in the section`. The lock observer, when it is called for `orch/ledger.json`, writes the goal record `g-late`, open, that lists `T1-A`; the store calls it before it takes the lock. `claim T1-A` exits 1 with `ready` on stderr, and the ledger file is byte-equal. RED on the base. [R1] [R3] [R8] [dod arm 2]
  - 4. Same file, test `two claim processes` (spec acceptance 11). Two child processes, `node bin/aidlc.js orch claim T1-A` as sessions `S1` and `S3`, start before either is awaited. One exits 0; the other exits 1 with `ready` on stderr. The ledger holds exactly one claim of `T1-A`, at generation 1, by the session that exited 0. RED on the base. [R1] [R2] [R3] [dod arm 2]
  - 5. Same file, test `bind`. After `claim T1-A`, an open goal `g-a` that lists `T1-A`, and `bind T1-A --card T1-A --goal g-a --generation 1` as `S1`: exit 0, and the claim `goals` is `{ "T1-A": "g-a" }`. The lock observer saw one lock, whose `file` ends with `orch/ledger.json`, with no open section. RED on the base. [R4] [R8] [dod arm 2]
  - 6. Same file, one test per row of section Bind rows. Each exits 1 with the name of its row on stderr, and the ledger file is byte-equal. RED on the base on the stderr assertion. [R5] [dod arm 2]
  - 7. Same file, test `release`, after `claim T1-A` by `S1`. As `S2`: `release T1-A --generation 1` exits 1 with `session`; with `--force` and no `--reason`, and with `--force --reason "  "`, it exits 1 with `reason`. As `S1`: `release T1-A --generation 1` exits 0, and the claim `ended` is `{ at, by: 'S1', cause: 'release' }`; the same call again exits 1 with `ended`. Then `claim T1-A` gives generation 2, and `release T1-A --generation 1` exits 1 with `generation` (replaced generation). Each refusal leaves the ledger file byte-equal. RED on the base. [R6] [R7] [R2] [dod arm 2]
  - 8. Same file, test `release --force`: `release T1-B --generation 1 --force --reason "lane lost"` by `S1` ends the claim of `S2` with `ended` `{ at, by: 'S1', cause: 'release', reason: 'lane lost' }`. RED on the base. [R6] [dod arm 2]
  - 9. Same file, test `release of an expired claim`: a ledger whose claim of `T1-A` by `S1` at generation 1 is unbound and older than `orch.claimTtlMs`. `release T1-A --generation 1` by `S1` exits 1 with `live`, and the ledger file is byte-equal. RED on the base. [R7] [dod arm 2]
  - 10. `npm run build && npm run bench -- --check` exits 0, and the diff does not change `bench/baseline.json` (reviewer-verified against the diff). [R9] [dod arm 3]
  - 11. `tests/surface/cli-cwd-paths.test.ts`, `tests/infra/cli-inprocess.test.ts` and `tests/infra/lock-order.test.ts` pass with no line changed, and the tests of T1-ORCH-CLI in the same file pass with no line changed. [dod arm 2]
  - 12. The fragment holds its one line and `tests/surface/changelog-fragments.test.ts` passes. [R10] [dod arm 2]
  - 13. The typecheck is clean, and the `check:tree` list it runs passes. [dod arm 1]
  - 14. RED receipt: the new tests run on the build base fail on their exit-code or stderr assertion; the raw TAP summary is in the Attempt evidence. [R1] [R3] [R4] [R6] [R7]
depends_on: [T1-ORCH-CLI, T1-ORCH-LEDGER-LIFE]
budget: 140
tdd: true
sweep: "Main 67832230, measured 2026-12-05. src/state/store.ts:64 `LOCK_ORDER` names the goal lease, goal record, card run, card lease and journal ranks; :69 `setLockObserverForTests` reports each lock before its first create with the sections open in this process, so the in-process CLI call can prove R8 (tests/infra/lock-order.test.ts:18-32 is the pattern). `runCliInProcess` (tests/infra/cli-inprocess.ts:123) runs `main` in the test process, so the observer sees the CLI's locks. src/state/goal-store.ts:80 `getGoal` returns undefined for no record, `Goal.terminal` is types.ts:1115 and `Goal.cards` :1103. `getGoal` (:80), `listGoals` (:84) and `loadCardRegistry` (src/artifacts/card.ts:225) read files and take no lock, so the checks read them inside the section (spec R21). store.ts:226 calls the lock observer with the record path, before it builds the `.lock` path. tests/infra/git-min-version.test.ts:52 runs `bin/aidlc.js` as a child process with `process.execPath`; the two-process test does the same with `spawn`. src/state/journal.ts:54-57 `currentActor` gives the session; tests set `AIDLC_SESSION`, so no `session-default` is written. src/cli/main.ts:135-138 `fail` calls process.exit, so it runs after a section returns (lesson T0-TAKEOVER-DONE-RACE). tests/surface/cli-cwd-paths.test.ts:199-200 allows ten `process` properties in main.ts and refuses a `process.env` read (lesson T0-CARD-DRIFT-REPORT-2). Not on main, read at PREPARE against the merged code: `recordClaim(file, { item, cards, session, at }, check)` and `readOrchLedger` (T1-ORCH-LEDGER, its Design section); `bindClaim(file, { item, card, goal, generation, session }, check)` and `releaseClaim(file, { item, generation, session, at, force }, check)`, with the failure names of its section Failure names (T1-ORCH-LEDGER-LIFE); `admitClaim(id, input)` returning `ready` or `disjoint`, `liveClaims` and `itemId` (T1-ORCH-GROUPS R6 to R9); the goal statuses, lazy load and fixture of T1-ORCH-CLI. `aidlc cards impact T1-ORCH-CLAIM-CLI` lists the 61 tests that reference or mention `src/cli/main.ts`, as for T1-ORCH-CLI; the DoD runs the two CLI guard files, and the others name commands this card leaves as they are."
forbid: [network, credentials]
non_goals:
  - "`aidlc orch hold`, `unhold`, `holds` (T1-ORCH-HOLDS-CLI) and `aidlc orch agree` (T1-ORCH-AGREE)"
  - "a goal opened or a card run started by `claim` or `bind`: the lane session opens the goal (spec R38)"
  - "a human form: the three commands print JSON with or without `--json` and `--no-json`"
hygiene: "Lessons applied. T0-TAKEOVER-DONE-RACE: each check returns the name of the failed check, and `fail` runs after the section. T0-HOOK-STDIN-EOF: each refusal row is its own `test` from a table. T1-BOARD-WATCH-2, T0-BIN-STALE-DIST-4 and T0-REVIEW-R3-AREAS: the fixture, environment and literal rules of T1-ORCH-CLI. The lock observer is reset to undefined in a `finally`. CLAUDE.md, Hard limits: the two-process test awaits the exit of both children and, in a `finally`, ends a child still running by pid after checking it is that child. `at` is the real clock in a CLI call, so the tests read it as an ISO time between two clock reads taken around the call. T0-STRAY-LISTING-LOAD: run `npm test` once before the first review."
doc_sync: "docs/OPERATIONS.md section on `aidlc orch`: T1-ORCH-SKILL"
---

# T1-ORCH-CLAIM-CLI

## Deliverable
A lane session claims its item, binds each member card to the goal it opens, and releases the claim when it stops, through `aidlc orch claim`, `bind` and `release`.

## Design
Every check runs inside the ledger section. It reads the registry and the goal records there, with reads that take no lock, and builds the goal statuses and `liveClaims` from the ledger it receives and the time. A goal created while the command waits for the lock is in its input.
- `claim`: the command calls `recordClaim` with the members from the item id. The check runs `admitClaim` (`ready`, `disjoint`).
- `bind`: `bindClaim` runs its own conditions (`generation`, `ended`, `session`, `member`, `bound`). Then the check reads the goal record (`goal`, `terminal`, `lists`) and finds the claim among `liveClaims` (`live`).
- `release`: the command refuses `--force` without `--reason` (`reason`) before the section. `releaseClaim` runs its own conditions (`generation`, `ended`, `reason`, `session`). Then the check finds the claim among `liveClaims` (`live`).
- The command prints each name on stderr as it is returned, with no translation.

A difference between the merged interfaces and this card stops the run at PREPARE for a planner ruling.

## Test cases
The fixture of T1-ORCH-CLI, with cards `T1-A`, `T1-B`, `T1-C`, `T1-D` (depends on `T1-A`), `T1-E` (overlaps `T1-B`), `T1-F` (overlaps `T1-C`) and `T1-H` (held). A live claim of `T1-B` by `S2` and an open goal of `T1-C` are seeded as literals.

## Bind rows
After `claim T1-A` by `S1`, each row is one call of `bind`:
- goal `g-none`, no record: `goal`.
- a terminal goal that lists `T1-A`: `terminal`.
- an open goal that lists only `T1-C`: `lists`.
- `--card T1-C` with a goal that lists it: `member`.
- `T1-A` already bound to `g-a`, then `--goal g-b` that lists it: `bound`.
- `--generation 2`: `generation`.
- session `S2`: `session`.
- a ledger whose claim of `T1-A` by `S1` at generation 1 is unbound and older than `orch.claimTtlMs`, and an open goal that lists `T1-A`: `live`.

## Budget
Estimated added plus deleted lines of the src, test and doc diff (owner ruling 2026-12-05). This file and the sections the lane adds to it do not count.

| Part | Lines |
|---|---|
| `src/cli/main.ts`: `claim` 13, `bind` 14, `release` 11, each check in its section | 38 |
| `tests/surface/orch-cli.test.ts`: helpers 6; items 1 to 9 at 10, 8, 9, 18, 7, 13, 14, 3 and 6 | 94 |
| Changelog fragment | 1 |
| Margin for the check wiring | 5 |
| Total | 138 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/cli-inprocess.test.ts tests/infra/lock-order.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: the new tests and the tests of T1-ORCH-CLI pass, the lock observer sees only the ledger lock, two concurrent claims record one claim, and the bench check passes with the baseline unchanged.
