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


## PR summary

### What
Three new commands change the orch ledger. `aidlc orch claim ITEM` records a claim, `aidlc orch bind ITEM --card CARD --goal GOAL --generation N` records the goal of a member card, and `aidlc orch release ITEM --generation N` ends a claim. Each prints the claim as JSON and exits 0, or prints the failed check, for example `aidlc: ready`, and exits 1.

### Why / Intent
A lane session must claim its item, bind each member card to its goal and end the claim when it stops (plans/orchestrator.md, spec R18 to R25, R41). A check outside the ledger section would let two sessions claim the same item, so every check runs inside the section.

### How / Behaviour
`orchInput` in `src/cli/main.ts` builds the input of `selectOrch` and `admitClaim` from the registry, the goal records and the ledger. The bare `aidlc orch` command now calls it too. `orchLane` loads the orch modules, resolves the acting session in the `-C` directory, runs one ledger section and calls `fail` only after the section returns. The `claim` check runs `admitClaim`. The `bind` check reads the goal record (`goal`, `terminal`, `lists`) and finds the claim among the live claims (`live`). The `release` check finds the claim among the live claims. `release` refuses `--force` without `--reason` before the section.

### System impact
Three subcommands are new. The bare `aidlc orch` directive does not change.
CLI/API/state compatibility: New subcommands `orch claim`, `orch bind` and `orch release`, exit 0 or 1. The ledger record keeps the T1-ORCH-LEDGER schema.
Performance and resource lifetime: Each call reads the card registry and the goal records once, inside the section. The orch modules load only inside the action, so `cli.start` loads no new module.
Concurrency and locking: Each command takes only the ledger lock and starts it holding no lock. Two claims at once record one claim; the second exits 1 with `ready`.

### Security
Permissions and trust boundaries: Any local user who can write the repository state can run them. They start no process.
Untrusted input: The item, card, goal and generation come from argv. The ledger code compares them with the stored claims, and the ledger schema parses every write.
Secrets and personal data: Not applicable: the output holds card ids, goal ids, session names and the release reason.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/orch-cli.test.ts` adds 22 tests: 21 through the in-process CLI and one with two child processes. They cover each refusal name, a group item, the lock observer, a goal written while the command waits for the lock, and the session of a `-C` repository.
Failure cases: `ready`, `disjoint`, `goal`, `terminal`, `lists`, `member`, `bound`, `generation`, `session`, `live`, `reason` and `ended`, each with the ledger file byte-equal.
Evidence and verification limits: The DoD ran on Windows 11 and Node 22 (Attempt evidence). CI runs the full suite on Linux.

### Risk
Medium: the commands write the shared ledger, but each write is one locked section with its checks inside it.
Failure and detection: A refused call exits 1 with the check name on stderr. A ledger the schema refuses exits 1 with the store error.
Rollback and state recovery: Revert the commit. Claims already written stay in the ledger and end by their TTL or by their goal.

### Ownership
Card T1-ORCH-CLAIM-CLI, goal g-20261205053424-58ed4d.

### Docs
Not applicable: card T1-ORCH-SKILL writes the `aidlc orch` section of docs/OPERATIONS.md.

## Attempt evidence

Attempt 2 (repair of R3 decision 1), 2026-12-05 UTC, Windows 11, Node 22, base origin/main f1f4b0a6 (T1-ORCH-CLI merged, PR 775). Effort: medium, as the directive gave. Attempt 1 was candidate f30ff67f.

| Item | Proof | Result |
|---|---|---|
| 1 | test "claim" as `S1`: exit 0; stdout and the last ledger claim equal `{ item: 'T1-A', cards: ['T1-A'], session: 'S1', at, generation: 1, goals: {} }` with `at` between two clock reads; observer saw `[[true, 0]]` (one lock, its file ends with `orch/ledger.json`, no open section); `orch/ledger.json.lock` absent | pass |
| 2 | tests "claim T1-D refuses ready", "claim T1-H refuses ready", "claim T1-E refuses disjoint", "claim T1-F refuses disjoint": exit 1, stderr `aidlc: <name>\n`, ledger file byte-equal | pass |
| 3 | test "claim reads goals in the section": the observer writes open goal `g-late` that lists `T1-A` when it sees the ledger lock; exit 1, `aidlc: ready\n`, ledger byte-equal | pass |
| 4 | test "two claim processes": `node bin/aidlc.js orch claim T1-A` as `S1` and `S3` started together; one exits 0, the other 1 with `aidlc: ready`; one `T1-A` claim at generation 1 by the winner; a child still running in `finally` is ended by its own pid | pass |
| 5 | test "bind": on the claim of `T1-A` by `S1` as `claim T1-A` records it (`mine()`, seeded) and open goal `g-a`, exit 0; stdout and ledger `goals` `{ 'T1-A': 'g-a' }`; observer `[[true, 0]]` | pass |
| 6 | tests "bind refuses goal", "terminal", "lists", "member", "bound" (seeded claim already bound to `g-a`), "generation", "session", "live on 1 stored claims" (the rows of section Bind rows); extra row "live on 2 stored claims" (generation 1 live on open `g-a`, generation 2 expired); every row seeds its claims, so no row runs a CLI call before its refusal; each exit 1, `aidlc: <name>\n`, ledger byte-equal | pass |
| 7 | test "release" on the seeded claim of `S1`: as `S2` `session`, `--force` with no `--reason` `reason` (also at `--generation 9`, so it is refused before the section), `--reason "  "` `reason`; as `S1` exit 0, `ended` `{ at, by: 'S1', cause: 'release' }` in stdout and ledger; again `ended`; `claim T1-A` gives generation 2; generation 1 `generation`; each refusal byte-equal | pass |
| 8 | test "release --force": `T1-B` of `S2` ended by `S1` with `{ at, by: 'S1', cause: 'release', reason: 'lane lost' }` | pass |
| 9 | test "release of an expired claim": live `T1-B` by `S2` plus expired `T1-A` by `S1` at generation 1: exit 1, `aidlc: live\n`, ledger byte-equal | pass |
| 10 | `npm run build && npm run bench -- --check` in the DoD; `bench/baseline.json` not in the diff (`git diff --stat origin/main` lists only the four allowed files) | pass |
| 11 | `cli-cwd-paths.test.ts`, `cli-inprocess.test.ts`, `lock-order.test.ts` unchanged and in the DoD; the test file diff deletes and changes no line, so the four T1-ORCH-CLI tests are as on main, and they pass | pass |
| 12 | `changelog.d/T1-ORCH-CLAIM-CLI.md` one line; `changelog-fragments.test.ts` in the DoD | pass |
| 13 | `npm run typecheck` with `check:tree` in the DoD | pass |
| 14 | RED on base f1f4b0a6 with the final test file: tests 26, pass 4, fail 22; each new test fails on its exit-code assertion (`1 !== 0`), on the status element of its deepEqual (bind), or on the stderr element of its deepEqual (`error: too many arguments for 'orch'` or `unknown option`); raw TAP below | fail as expected |

Extra tests, not acceptance rows: "claim of a group item records its members" (`group:T1-G1+T1-G2` of two small bugs under `src/grp/` records cards `['T1-G1', 'T1-G2']`; the item-id split of R1), and "with -C and no session variable, claim, bind and release act as the default session of the -C repository" (R3 decision 1, class cwd-session-mismatch).

### Repair of R3 decision 1

- F1, F5, class red-fails-in-setup: every bind row, test "bind" and test "release" now seed the claim of `T1-A` by `S1` as a ledger literal (`mine()`, `seeded()`), and the bound row seeds a claim already bound to `g-a`. No test of items 5 to 7 runs a CLI call before its own assertion; the RED below fails each at its own assertion.
- F2, F3, F4, F6, F7, F8, class cwd-session-mismatch: `orchLane` resolves the acting session once with `resolveSessionId(undefined, g().cwd)`, the directory `-C` names (else the process directory), and passes it to `claim`, `bind` and `release`. No `currentActor()` call remains in the diff, so every site of the class is fixed.
- Input forms and failure paths of the repair hunks:

| Form or path | Test |
|---|---|
| `-C` given, no session variable: the default session of the `-C` repository (`session-default` there), for claim, bind, release and forced release (`ended.by`); no state written in the process directory | with -C and no session variable, claim, bind and release act as the default session of the -C repository |
| no `-C`, `AIDLC_SESSION` set: that session | every other test of the card (sessions `S1`, `S2`, `S3`) |
| `-C` given and `AIDLC_SESSION` set | equivalent to the row above: `resolveSessionId` returns the variable before it reads any directory |
| a failed check after the section | refusal rows of items 2, 3, 6, 7 and 9 (`out(..., r.ok ? r.value : fail(r.failed))` never prints on a failure) |

- RED of the repair: the final test file on attempt 1's source (f30ff67f): tests 26, pass 25, fail 1, `not ok 26 - with -C and no session variable, ...`; the deepEqual shows a new `default-<hex>` session of the process directory for `'default-root'` (raw TAP at the end).
- Budget: added plus deleted lines of the src, test and doc diff against origin/main: src 33 + 13 = 46, test 103, fragment 1, total 150 against 140, at the hard cap 150. Of these, 11 deleted lines move the input of the bare `aidlc orch` into `orchInput`, so the three new commands share it.
- DoD: the `dod_command` exit 0 on the uncommitted tree of this candidate. Raw summary lines:

```text
# tests 193
# pass 193
# fail 0
# skipped 0
# tests 70
# pass 67
# fail 0
# skipped 3
ok   cli.start            [dist] modules 263/254  depBytes 1.27M/1.27M  startFsCalls 142/117  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet
```

- The first summary is `check:tree` in the typecheck; the second is the five DoD test files (3 skips are Windows skips in `cli-cwd-paths`). `cli.start` modules 263/254 equals the T1-ORCH-CLI count at base.
- Full suite once before the first review (`npm test` on attempt 1, hygiene T0-STRAY-LISTING-LOAD): `tests 7200`, `pass 7158`, `fail 0`, `cancelled 0`, `skipped 42`, exit 0.

### Guard sweep

Script `sweep.mjs` outside the worktree applied each mutant as a pattern edit of `src/cli/main.ts` whose anchor must occur once, ran each named test alone (`--test-name-pattern`), and restored the source. Each run below exited 1 with pass 0, fail 1.

| Guard | Loosened form | Test failed (run alone) |
|---|---|---|
| G1 claim check returns `r.failed` | returns undefined | claim T1-D refuses ready; claim T1-H refuses ready; claim T1-E refuses disjoint; claim T1-F refuses disjoint; claim reads goals in the section; two claim processes |
| G2 `group:` id split into its members | `[item]` | claim of a group item records its members |
| G3 no goal record gives `goal` | undefined | bind refuses goal |
| G4 terminal goal gives `terminal` | condition `false` | bind refuses terminal |
| G5 goal not listing the card gives `lists` | condition `false` | bind refuses lists |
| G6 claim not live gives `live` | undefined | bind refuses live on 1 stored claims; bind refuses live on 2 stored claims; release of an expired claim |
| G7 live match on generation | item only | bind refuses live on 2 stored claims |
| G8 live match on item | generation only | release of an expired claim; bind refuses live on 1 stored claims |
| G9 `--force` with no `--reason` refused before the section | `o.reason ?? ''` (the section refuses it after the generation check) | release (the `--generation 9 --force` call) |
| G10 `--force` passes the reason as `force` | `force` never passed | release --force |
| G11 a failed result calls `fail` | `r.ok ? r.value : r.failed` (prints the name on stdout, exit 0) | claim T1-D refuses ready; bind refuses goal; release |
| G12 the session of the `-C` directory | `resolveSessionId(undefined, undefined)` (the process directory) | with -C and no session variable, claim, bind and release act as the default session of the -C repository |

equivalent: `orchInput(..., 0)` gives `target` 0 to the lane commands; `admitClaim` and `readyItems` do not read `target`, so no input can tell 0 from any other value.

Sweep output:

```text
G1 claim check always passes | ^claim T1-D refuses ready$ | exit 1 pass 0 fail 1 => caught
G1 claim check always passes | ^claim T1-H refuses ready$ | exit 1 pass 0 fail 1 => caught
G1 claim check always passes | ^claim T1-E refuses disjoint$ | exit 1 pass 0 fail 1 => caught
G1 claim check always passes | ^claim T1-F refuses disjoint$ | exit 1 pass 0 fail 1 => caught
G1 claim check always passes | ^claim reads goals in the section$ | exit 1 pass 0 fail 1 => caught
G1 claim check always passes | ^two claim processes$ | exit 1 pass 0 fail 1 => caught
G2 group id not split | ^claim of a group item records its members$ | exit 1 pass 0 fail 1 => caught
G3 no goal record passes | ^bind refuses goal$ | exit 1 pass 0 fail 1 => caught
G4 terminal goal passes | ^bind refuses terminal$ | exit 1 pass 0 fail 1 => caught
G5 unlisted card passes | ^bind refuses lists$ | exit 1 pass 0 fail 1 => caught
G6 live check always passes | ^bind refuses live on 1 stored claims$ | exit 1 pass 0 fail 1 => caught
G6 live check always passes | ^bind refuses live on 2 stored claims$ | exit 1 pass 0 fail 1 => caught
G6 live check always passes | ^release of an expired claim$ | exit 1 pass 0 fail 1 => caught
G7 live ignores generation | ^bind refuses live on 2 stored claims$ | exit 1 pass 0 fail 1 => caught
G8 live ignores item | ^release of an expired claim$ | exit 1 pass 0 fail 1 => caught
G8 live ignores item | ^bind refuses live on 1 stored claims$ | exit 1 pass 0 fail 1 => caught
G9 force without reason reaches the section | ^release$ | exit 1 pass 0 fail 1 => caught
G10 force dropped | ^release --force$ | exit 1 pass 0 fail 1 => caught
G11 failed result printed as success | ^claim T1-D refuses ready$ | exit 1 pass 0 fail 1 => caught
G11 failed result printed as success | ^bind refuses goal$ | exit 1 pass 0 fail 1 => caught
G11 failed result printed as success | ^release$ | exit 1 pass 0 fail 1 => caught
G12 session of the -C directory | ^with -C and no session variable | exit 1 pass 0 fail 1 => caught
```

### RED receipt (raw TAP)

`node --test tests/surface/orch-cli.test.ts` with this test file and the source of base f1f4b0a6. Each failure block is cut to its first assertion lines; the summary is whole.

```text
ok 1 - dispatch: the ready cards are items, a held card and an unmet dependency are not, and the holds are copied
ok 2 - wait: five unbound live claims fill the five lanes
ok 3 - idle: no ready card leaves the five lanes free
ok 4 - goal statuses: a claim bound to a terminal goal ends, one bound to a missing or open goal runs
not ok 5 - claim
  error: |-
    error: too many arguments for 'orch'. Expected 0 arguments but got 2.
    1 !== 0
  expected: 0
  actual: 1
  operator: 'strictEqual'
not ok 6 - claim T1-D refuses ready
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: too many arguments for 'orch'. Expected 0 arguments but got 2.\n",
    -   'aidlc: ready\n',
  expected:
      aidlc: ready
    2:
  actual:
not ok 7 - claim T1-H refuses ready
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: too many arguments for 'orch'. Expected 0 arguments but got 2.\n",
    -   'aidlc: ready\n',
  expected:
      aidlc: ready
    2:
  actual:
not ok 8 - claim T1-E refuses disjoint
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: too many arguments for 'orch'. Expected 0 arguments but got 2.\n",
    -   'aidlc: disjoint\n',
  expected:
      aidlc: disjoint
    2:
  actual:
not ok 9 - claim T1-F refuses disjoint
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: too many arguments for 'orch'. Expected 0 arguments but got 2.\n",
    -   'aidlc: disjoint\n',
  expected:
      aidlc: disjoint
    2:
  actual:
not ok 10 - claim of a group item records its members
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   1,
    +   undefined
    -   0,
    -   [
    -     'T1-G1',
    -     'T1-G2'
not ok 11 - claim reads goals in the section
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: too many arguments for 'orch'. Expected 0 arguments but got 2.\n",
    -   'aidlc: ready\n',
  expected:
      aidlc: ready
    2:
  actual:
not ok 12 - two claim processes
  error: `[{"s":"S1","code":1,"err":"error: too many arguments for 'orch'. Expected 0 arguments but got 2.\\n"},{"s":"S3","code":1,"err":"error: too many arguments for 'orch'. Expected 0 arguments but got 2.\\n"}]`
  expected: true
  operator: '=='
not ok 13 - bind
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   1,
    +   undefined,
    +   {},
    +   []
    -   0,
    -   {
not ok 14 - bind refuses goal
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: unknown option '--card'\n(Did you mean --cwd?)\n",
    -   'aidlc: goal\n',
  expected:
      aidlc: goal
    2:
  actual:
not ok 15 - bind refuses terminal
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: unknown option '--card'\n(Did you mean --cwd?)\n",
    -   'aidlc: terminal\n',
  expected:
      aidlc: terminal
    2:
  actual:
not ok 16 - bind refuses lists
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: unknown option '--card'\n(Did you mean --cwd?)\n",
    -   'aidlc: lists\n',
  expected:
      aidlc: lists
    2:
  actual:
not ok 17 - bind refuses member
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: unknown option '--card'\n(Did you mean --cwd?)\n",
    -   'aidlc: member\n',
  expected:
      aidlc: member
    2:
  actual:
not ok 18 - bind refuses bound
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: unknown option '--card'\n(Did you mean --cwd?)\n",
    -   'aidlc: bound\n',
  expected:
      aidlc: bound
    2:
  actual:
not ok 19 - bind refuses generation
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: unknown option '--card'\n(Did you mean --cwd?)\n",
    -   'aidlc: generation\n',
  expected:
      aidlc: generation
    2:
  actual:
not ok 20 - bind refuses session
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: unknown option '--card'\n(Did you mean --cwd?)\n",
    -   'aidlc: session\n',
  expected:
      aidlc: session
    2:
  actual:
not ok 21 - bind refuses live on 1 stored claims
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: unknown option '--card'\n(Did you mean --cwd?)\n",
    -   'aidlc: live\n',
  expected:
      aidlc: live
    2:
  actual:
not ok 22 - bind refuses live on 2 stored claims
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: unknown option '--card'\n(Did you mean --cwd?)\n",
    -   'aidlc: live\n',
  expected:
      aidlc: live
    2:
  actual:
not ok 23 - release
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: unknown option '--generation'\n",
    -   'aidlc: session\n',
  expected:
      aidlc: session
    2:
  actual:
not ok 24 - release --force
  error: |-
    error: unknown option '--generation'
    1 !== 0
  expected: 0
  actual: 1
  operator: 'strictEqual'
not ok 25 - release of an expired claim
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    +   "error: unknown option '--generation'\n",
    -   'aidlc: live\n',
  expected:
      aidlc: live
    2:
  actual:
not ok 26 - with -C and no session variable, claim, bind and release act as the default session of the -C repository
  error: |-
    claim T1-A
    1 !== 0
  expected: 0
  actual: 1
  operator: 'strictEqual'
1..26
# tests 26
# tests 26
# suites 0
# suites 0
# pass 4
# fail 22
# cancelled 0
# skipped 0
# todo 0
```

RED of the repair: the same file on the source of attempt 1 (f30ff67f), failure block cut the same way.

```text
not ok 26 - with -C and no session variable, claim, bind and release act as the default session of the -C repository
    + actual - expected
      [
        [
          [
            'T1-B',
            'S2',
    +       'default-19894fa9'
    -       'default-root'
          ],
          [
            'T1-A',
    +       'default-19894fa9',
    +       'default-19894fa9'
    -       'default-root',
    -       'default-root'
          ]
# tests 26
# pass 25
# fail 1
```
