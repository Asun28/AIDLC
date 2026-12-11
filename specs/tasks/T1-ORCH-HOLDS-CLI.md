---
id: T1-ORCH-HOLDS-CLI
title: "`aidlc orch hold` holds the member cards of an item and ends its claim, `aidlc orch unhold` removes the hold of a card and keeps the reason, and `aidlc orch holds` prints the holds"
status: merged
branch: T1-ORCH-HOLDS-CLI
worktree: D:\wt\AIDLC\T1-ORCH-HOLDS-CLI
plan_ref: plans/orchestrator.md
allow_paths:
  - src/cli/main.ts
  - tests/surface/orch-cli.test.ts
  - changelog.d/T1-ORCH-HOLDS-CLI.md
  - specs/tasks/T1-ORCH-HOLDS-CLI.md
dod_command: npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc orch hold ITEM --reason TEXT` runs, the command shall call `holdItem` with a check that returns `held` when the ledger holds a member card, and that section shall add a hold `{ card, item, reason, by, at }` for each member card of ITEM, with the acting session as `by` (spec R26).
  - R2. In the same section, the command `aidlc orch hold` shall end the live claim of ITEM, when there is one, with `ended` `{ at, by, cause: 'hold', reason }` (spec R26).
  - R3. The member cards of ITEM shall be ITEM itself for a card id, and the ids between the `+` signs after `group:` for a group id (spec R12).
  - R4. IF TEXT is blank (`reason`), `itemId` of the members does not give ITEM back (`item`), a member is no card of the registry (`card`), or the ledger already holds a member (`held`), THEN `aidlc orch hold` shall exit 1, print that name on stderr, and write no hold for any member.
  - R5. WHEN `aidlc orch unhold CARD --reason TEXT` runs, the command shall call `unholdCard` with a check that returns no name, and that section shall remove the hold of CARD and add `{ card, reason, by, at }` to `unholds`, with the acting session as `by` (spec R27).
  - R6. IF TEXT is blank (`reason`) or the ledger holds no hold of CARD (`not-held`), THEN `aidlc orch unhold` shall exit 1, print that name on stderr and write nothing.
  - R7. The command `aidlc orch holds` shall print `{ "holds": [...] }` with the holds of the ledger in ledger order, `[]` when the ledger is absent, and write nothing (spec R28).
  - R8. The commands `aidlc orch hold` and `aidlc orch unhold` shall print the records they added as JSON and exit 0.
  - R9. The `cli.start` journey of `npm run bench` shall load no module that only the `orch` commands use, with `bench/baseline.json` unchanged.
  - R10. `changelog.d/T1-ORCH-HOLDS-CLI.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/surface/orch-cli.test.ts`, test `hold group`, through `runCliInProcess` as session `S1`. A ledger with a live claim of `group:T1-A+T1-B` by `S2`; `hold group:T1-A+T1-B --reason "overlaps T1-C"` exits 0 and prints the two holds. The ledger holds them with `by` `S1` and an `at` within the call, and the claim has `ended` with `by` `S1`, `cause` `hold` and the reason. Every other field equals a literal. RED on the base. [R1] [R2] [R3] [R8] [dod arm 2]
  - 2. Same file, test `hold card`. With no claim, `hold T1-C --reason r` adds one hold, and `claims` is unchanged. RED on the base. [R1] [R3] [dod arm 2]
  - 3. Same file, one test per row: `group:T1-B+T1-A` gives `item`; `group:T1-A` gives `item`; `T9-NONE` gives `card`; the held card `T1-H` gives `held`; `group:T1-A+T1-H`, with `T1-H` held, gives `held` and adds no hold of `T1-A`; the reason `"  "` gives `reason`. Each exits 1 with that name on stderr, and the ledger file is byte-equal or still absent. RED on the base on the stderr assertion. [R4] [dod arm 2]
  - 4. Same file, test `unhold`. A ledger with holds of `T1-A` and `T1-H`; `unhold T1-A --reason "owner ruling"` as session `S3` exits 0, leaves the hold of `T1-H`, and `unholds` is the one record of the command. RED on the base. [R5] [R8] [dod arm 2]
  - 5. Same file, one test per row: `unhold T1-C --reason r` with no hold of it gives `not-held`, and a blank reason gives `reason`. Each exits 1 with that name on stderr, and the ledger file is byte-equal. RED on the base on the stderr assertion. [R6] [dod arm 2]
  - 6. Same file, test `holds`. A ledger with two holds prints them in ledger order as a literal; a root with no ledger prints `{ "holds": [] }` and its file list is unchanged. RED on the base. [R7] [dod arm 2]
  - 7. `npm run build && npm run bench -- --check` exits 0, and the diff does not change `bench/baseline.json` (reviewer-verified against the diff). [R9] [dod arm 3]
  - 8. `tests/surface/cli-cwd-paths.test.ts` and `tests/infra/cli-inprocess.test.ts` pass with no line changed, and the tests of T1-ORCH-CLI in the same file pass with no line changed. [dod arm 2]
  - 9. The fragment holds its one line and `tests/surface/changelog-fragments.test.ts` passes. [R10] [dod arm 2]
  - 10. The typecheck is clean, and the `check:tree` list it runs passes. [dod arm 1]
  - 11. RED receipt: the new tests run on the build base fail on their exit-code or stderr assertion; the raw TAP summary is in the Attempt evidence. [R1] [R4] [R5] [R7]
depends_on: [T1-ORCH-CLAIM-CLI, T1-ORCH-LEDGER-VERDICT]
budget: 80
tdd: true
sweep: "Main 67832230, measured 2026-12-05. src/cli/main.ts:25 imports `currentActor`, which gives the acting session (src/state/journal.ts:54-57); it may write `session-default` (:43-45), which spec R20 forbids only for `aidlc orch`. `out` (:130-133) prints JSON when no human formatter is given; `fail` (:135-138) calls process.exit, so it runs after a ledger section returns and never inside one (lesson T0-TAKEOVER-DONE-RACE). tests/surface/cli-cwd-paths.test.ts:199-200 allows ten `process` properties in main.ts, and rule c refuses a `process.env` read there (lesson T0-CARD-DRIFT-REPORT-2). bench on 67832230: `cli.start` modules 263 against 254 plus 10. Not on main, read at PREPARE against the merged code: `OrchHold`, `OrchUnhold` `{ card, reason, by, at }` and `OrchClaim.ended` `{ at, by, cause, reason }` (T1-ORCH-CONTRACT R1, R2, R6); `itemId` and `liveClaims` (T1-ORCH-GROUPS); `holdItem(file, { item, cards, reason, session, at }, check)` returning `LedgerResult<OrchHold[]>` and `unholdCard(file, { card, reason, session, at }, check)` returning `LedgerResult<OrchUnhold>`, with the failure `not-held` (T1-ORCH-LEDGER-VERDICT R1, R3, R4, R11); the lazy load, the fixture and the live-claim read of `aidlc orch` (T1-ORCH-CLI). `aidlc cards impact T1-ORCH-HOLDS-CLI` lists the tests of `src/cli/main.ts` that T1-ORCH-CLI lists; this card adds three subcommands and changes no existing command."
forbid: [network, credentials]
non_goals:
  - "`aidlc orch agree` and its holds on a disagreement (T1-ORCH-AGREE)"
  - "a check that the owner gave the unhold: the CLI records the session; the `orch` skill runs unhold only on the owner's instruction (T1-ORCH-SKILL, spec R40)"
  - "a hold of a card that a goal runs: the hold keeps the card out of later items and stops no goal"
  - "a human form: the three commands print JSON with or without `--json` and `--no-json`"
  - "a ledger that does not parse: the store error ends the command through the catch of `main`, exit 1"
  - "a length limit on the reason"
hygiene: "Lessons applied. T0-TAKEOVER-DONE-RACE: the section check returns the name of the failed check, and `fail` runs after the section. T0-HOOK-STDIN-EOF: each refusal row is its own `test` from a table. T0-APPROVER-IDENTITY: a blank reason is refused by its text, an absent `--reason` by commander. T1-BOARD-WATCH-2, T0-BIN-STALE-DIST-4 and T0-REVIEW-R3-AREAS: the fixture, environment and literal rules of T1-ORCH-CLI. `at` is the real clock in a CLI call, so the tests read it as an ISO time between two clock reads taken around the call."
doc_sync: "docs/OPERATIONS.md section on `aidlc orch`: T1-ORCH-SKILL"
---

# T1-ORCH-HOLDS-CLI

## Deliverable
The owner and the orchestrator can hold the cards of an item, release a held card with a recorded reason, and list the holds, through `aidlc orch hold`, `unhold` and `holds`.

## Interfaces it reads
- `holdItem(file, { item, cards, reason, session, at }, check)` and `unholdCard(file, { card, reason, session, at }, check)` of `src/state/orch-ledger.ts`: T1-ORCH-LEDGER-VERDICT. Each runs one `updateJson` section with the check that the caller passes, as `recordClaim` does, and returns a `LedgerResult`. `holdItem` gives the holds it added; `unholdCard` gives the unhold record or `not-held`.
- The `hold` check returns `held` when the ledger holds a member, so no member is held when one already is. The `unhold` check returns no name.
- `holdItem` ends the claim with `ended` `{ at, by, cause: 'hold', reason }`, the shape of T1-ORCH-CONTRACT R6.
- `itemId` and `liveClaims`: T1-ORCH-GROUPS. `OrchHold`, `OrchUnhold` and `OrchClaim.ended`: T1-ORCH-CONTRACT.
- The lazy load of the orch modules, the fixture helpers and the live-claim read: T1-ORCH-CLI.

A difference between the merged interfaces and this card stops the run at PREPARE for a planner ruling.

## Test cases
The fixture of T1-ORCH-CLI, with cards `T1-A`, `T1-B`, `T1-C` and `T1-H` in the registry. A ledger is written as `OrchLedger.parse` of a literal. Sessions come from `AIDLC_SESSION` in the call environment.

## Budget
Estimated added plus deleted lines of the src, test and doc diff (owner ruling 2026-12-05). This file and the sections the lane adds to it do not count.

| Part | Lines |
|---|---|
| `src/cli/main.ts`: `hold` 15 with its `held` check, `unhold` 8, `holds` 5 | 28 |
| `tests/surface/orch-cli.test.ts`: items 1 to 6 at 10, 6, 13, 8, 6 and 7 | 50 |
| Changelog fragment | 1 |
| Total | 79 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: the new tests and the tests of T1-ORCH-CLI pass, the bench check passes with the baseline unchanged, and the two CLI guard files pass unchanged.
