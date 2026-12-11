---
id: T1-ORCH-GROUPS
title: "src/core/orch.ts groups up to 3 ready small-bug cards of one src/ directory into one item, names items by groupKey and itemId, and gives liveClaims and the pure claim check admitClaim"
status: merged
branch: T1-ORCH-GROUPS
worktree: D:\wt\AIDLC\T1-ORCH-GROUPS
allow_paths:
  - src/core/orch.ts
  - tests/core/orch-groups.test.ts
  - changelog.d/T1-ORCH-GROUPS.md
  - specs/tasks/T1-ORCH-GROUPS.md
dod_command: npm run typecheck && node --test tests/core/orch-groups.test.ts tests/core/orch-select.test.ts tests/core/orch.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
plan_ref: plans/orchestrator.md
requirements:
  - R1. The function `groupKey(card)` of `src/core/orch.ts` shall return the text after `src/` up to the next `/` of the first `allow_paths` entry that starts with `src/`, in code-unit order, and undefined when no entry starts with `src/` (spec R11).
  - R2. The function `itemId(ids)` shall return the id for one id, and `group:` followed by the ids in code-unit order joined by `+` for several (spec R12).
  - R3. The function `readyItems` shall put each ready small-bug card, with the next ready small-bug cards of its group key in registry order, up to 3 cards, into one item at the place of its first member (spec R10).
  - R4. A small-bug card shall be a card with a `diagnosis`, a `budget` at most `smallBugBudget` and a group key; each other ready card shall form an item of its own (spec R10, R11).
  - R5. The id of each item of `readyItems` shall be `itemId` of its card ids, and its effort the highest `baselineEffort` of its cards (spec R12, R14).
  - R6. The function `liveClaims(ledger, now, ttlMs, status)` shall return each claim with no `ended`, with a card unbound or bound to a goal whose status is not `terminal`, and, when no card is bound, `now` less `at` below `ttlMs` (spec R24).
  - R7. The function `liveClaims` shall read the status of a bound goal id that `status` does not hold as `missing` (spec R24).
  - R8. The function `admitClaim(id, input)` shall return `{ ok: true, item }` for the item of `readyItems` with that id, when each of its cards is `resourcesDisjoint` with each registry card of the claims and goals of `input` (spec R21).
  - R9. IF `readyItems` holds no item with the id, or one of its cards is not `resourcesDisjoint` with such a card, THEN `admitClaim` shall return `{ ok: false, failed }` with `failed` `ready` or `disjoint` (spec R21, R22).
  - R10. `changelog.d/T1-ORCH-GROUPS.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/core/orch-groups.test.ts`, new, test 1, the rows K1 to K4 of section Test cases. [R1] [dod arm 2]
  - 2. Same file, test 2: `itemId(['T0-B'])` is `T0-B`, and `itemId(['T0-C', 'T0-A', 'T0-B'])` is `group:T0-A+T0-B+T0-C`. [R2] [dod arm 2]
  - 3. Same file, test 3, row G: the item ids and kinds in order, and the group's effort as a literal. [R3] [R4] [R5] [dod arm 2]
  - 4. Same file, test 4, the rows C1 to C6, each with its own message. [R6] [R7] [dod arm 2]
  - 5. Same file, test 5, the rows A1 to A4. [R8] [R9] [dod arm 2]
  - 6. RED receipt: the new test file run on the base fails each test, because `src/core/orch.ts` exports no `groupKey`, `itemId`, `liveClaims` or `admitClaim`. [R1] [R2] [R6] [R8]
  - 7. Each mutant of section Guard sweep, applied alone by a pattern edit that matches once, fails the test it names; the evidence lists each run. [R1] [R3] [R6] [R7] [R9]
  - 8. `tests/core/orch-select.test.ts` of T1-ORCH-SELECT and `tests/core/orch.test.ts` of T1-ORCH-LANES pass with no line changed. [R3] [R4] [dod arm 2]
  - 9. `npm run typecheck` passes, and `tests/surface/layers.test.ts` in its `check:tree` list finds no import from `src/core/orch.ts` of a module outside `src/core/`. [dod arm 1]
  - 10. The fragment holds its line, and `tests/surface/changelog-fragments.test.ts` passes (reviewer-verified against the diff). [R10] [dod arm 2]
depends_on: [T1-ORCH-SELECT]
budget: 100
tdd: true
sweep: "Main 67832230, plan and spec at 8ccda1b9. From earlier cards: T1-ORCH-LANES creates `src/core/orch.ts` and `tests/core/orch.test.ts`; T1-ORCH-SELECT adds `OrchInput`, `readyItems`, `orchItem` and `selectOrch` there, with `tests/core/orch-select.test.ts`, whose fixtures hold no `diagnosis`; T1-ORCH-CONTRACT gives `OrchLedger`, `OrchClaim` (1 to 3 cards, optional `ended`) and `OrchItem` (kind `group` holds 2 or 3 cards). This card runs after T1-ORCH-SELECT, on the same source file, with its own test file. T1-ORCH-CLI (drafted) calls `liveClaims` with the ledger, the time, `orch.claimTtlMs` and a status per bound goal, and passes `MAX_CODE_CARD_BUDGET` (`src/artifacts/card.ts:36`, 150) as `smallBugBudget`. Measured now: `Card` is `src/core/types.ts:171`, with `budget` optional at `:186` and `diagnosis` optional at `:191`; `card()` of `tests/core/_fixtures.ts:20-31` gives `allow_paths` `src/<id lower>/`. `resourcesDisjoint` is `src/core/arc.ts:96-102`. 148 cards are `todo` and 62 of them hold `diagnosis`. `aidlc cards impact T1-ORCH-GROUPS` lists no test file, since `src/core/orch.ts` is missing on main; T1-ORCH-LANES and T1-ORCH-SELECT are the other cards on it. No index re-export or bench change: the module is not on the CLI start path."
forbid: [network, credentials]
non_goals:
  - "the ledger store, its section and its writes (T1-ORCH-LEDGER and its follow-ups): `admitClaim` and `liveClaims` read and write nothing"
  - "the `aidlc orch claim` and `aidlc orch` commands, and the goal statuses they read (T1-ORCH-CLI)"
  - "an overlap check between the members of one group: the members run one after another in one lane (spec Design, Groups)"
  - "an `allow_paths` entry written with a backslash or a leading `./`: it is no `src/` entry, so the card forms an item of its own"
  - "a card id of a claim or a goal that the registry does not hold: it adds no card to the overlap check of `admitClaim`"
hygiene: "Write every expected value as a literal, the group effort worked out by hand from `assessTaskEffort` (lesson T0-REVIEW-R3-AREAS). Use fixed ISO times. Restore each mutant by copy from a backup; anchor each on text found once (lesson T0-CARDS-VALIDATE-WORKTREE)."
doc_sync: none
---

# T1-ORCH-GROUPS

## Deliverable
`selectOrch` offers up to 3 small bugs of one `src/` directory as one lane item, and the claim command gets its pure checks.

## Design
`readyItems` keeps the readiness rule of T1-ORCH-SELECT and adds the grouping, so `selectOrch` and `admitClaim` read one list. `selectOrch` is unchanged: a group whose member overlaps a running or chosen card is left out whole. Its reason names the group id.

`admitClaim` rebuilds the item from the current input, so a claim sees the registry, goals and live claims as they are now. The item id lists every member, so a found id has the same members. A group that lost a member to a claim gets a new id, and its old id fails `ready`.

`GoalStatus` is `'open' | 'terminal' | 'missing'`. A live claim with any member bound has no age limit; only an unbound claim expires.

## Test cases
Fixture cards come from `card()`. A small bug adds `diagnosis: { root_cause: 'r', same_class: 's' }` and `budget: 40`. The ladder is `low`, `medium`, `high`.
- K1: `src/state/a.ts`, `src/core/b.ts` gives `core`. K2: `docs/x.md`, `src/loop/` gives `loop`. K3: `docs/x.md`, `tests/a.ts` gives undefined. K4: `src/config.ts` gives `config.ts`.
- G, target 9, registry order: small bugs `T0-S1` (`src/state/a.ts`), `T0-S2` (`src/state/b.ts` and three more paths, tier `S`), plain `T0-PLAIN` (`src/state/p.ts`), small bugs `T0-S3` (`src/state/c.ts`), `T0-S4` (`src/state/d.ts`), `T0-BIG` (`src/state/e.ts`, budget 151), `T0-DOCS` (`docs/a.md`), `T0-LOOP` (`src/loop/a.ts`). Items: `group:T0-S1+T0-S2+T0-S3` (group), then `T0-PLAIN`, `T0-S4`, `T0-BIG`, `T0-DOCS`, `T0-LOOP` (card). The group effort is `medium`, from `T0-S2`.
- C1 to C6, at 30 minutes after the fixture time with `ttlMs` 1800001: unbound and 1800000 ms old is live; unbound and 1800001 ms old is not; `ended` is not; one member bound to a terminal goal and one unbound is live; every member bound to a terminal goal is not; bound to a goal id `status` lacks, 10 days old, is live.
- A1: small bugs `T0-A`, `T0-B` of `src/state/` give `group:T0-A+T0-B` as `ok` with the item `selectOrch` returns. A2: a claim of `T0-B` makes that id fail `ready`. A3: a claim of `T0-A` makes `T0-A` fail `ready`. A4: an open goal listing `T0-G` (`src/loop/`) makes `T0-C` (`src/loop/c.ts`) fail `disjoint`.

## Guard sweep
- G1: the member limit 3 raised to 4: test 3 fails.
- G2: the sort of the `src/` entries in `groupKey` removed: test 1 fails on K1.
- G3: the TTL comparison `<` made `<=`: test 4 fails on the 1800001 ms row.
- G4: the bound-goal condition reads `open` in place of not `terminal`: test 4 fails on C6.
- G5: the overlap check of `admitClaim` removed: test 5 fails on A4.

## Budget
Estimated added plus deleted lines of the src, test and doc diff (owner ruling 2026-12-05). This file and the sections the lane adds to it do not count.

| Part | Lines |
|---|---|
| `src/core/orch.ts`: grouping in `readyItems`, `groupKey`, `itemId`, `GoalStatus`, `liveClaims`, `admitClaim` (prototype diff of 2026-12-05: 42) | 42 |
| `tests/core/orch-groups.test.ts`: five tests (prototype: 48) | 48 |
| Changelog fragment | 1 |
| Total | 91 |

The prototype ran on main 67832230 on top of the T1-ORCH-SELECT prototype, with stub schemas and a stub `baselineEffort`. Its five tests passed, and the four T1-ORCH-SELECT tests passed unchanged against it.

## Acceptance
```powershell
npm run typecheck && node --test tests/core/orch-groups.test.ts tests/core/orch-select.test.ts tests/core/orch.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the five new tests pass, and the T1-ORCH-SELECT and T1-ORCH-LANES tests pass unchanged.
