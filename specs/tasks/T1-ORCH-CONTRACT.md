---
id: T1-ORCH-CONTRACT
title: "`src/core/types.ts` exports the zod schemas of the `aidlc orch` records: OrchDirective, OrchItem, OrchLedger, OrchClaim, OrchHold, OrchVerdict and OrchUnhold"
status: merged
branch: T1-ORCH-CONTRACT
worktree: D:\wt\AIDLC\T1-ORCH-CONTRACT
allow_paths:
  - src/core/types.ts
  - tests/core/orch-contract.test.ts
  - changelog.d/T1-ORCH-CONTRACT.md
  - specs/tasks/T1-ORCH-CONTRACT.md
dod_command: npm run typecheck && node --test tests/core/orch-contract.test.ts tests/core/types.test.ts tests/surface/enum-once.test.ts tests/surface/grace-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The schema `OrchHold` of `src/core/types.ts` shall parse `{ card, item, reason, by, at }`, with a card id, a non-empty item, a reason holding a character that is not white space, a non-empty `by` and an `IsoTimestamp`. (spec R26)
  - R2. The schema `OrchUnhold` shall parse `{ card, reason, by, at }`, each field under the rule R1 gives it. (spec R27)
  - R3. The schema `OrchVerdict` shall parse `{ item, generation, verdict, reason, by, at }`, with `generation` an integer of at least 1, `verdict` `agree` or `disagree`, and the other fields under the rules of R1. (spec R31, R32)
  - R4. The schema `OrchClaim` shall parse `{ item, cards, session, at, generation, goals, ended }`, with 1 to 3 distinct card ids, `generation` an integer of at least 1, and `goals` a record from card id to non-empty goal id, `{}` when absent. (spec R18)
  - R5. IF a key of `goals` is not in `cards`, THEN the schema `OrchClaim` shall refuse the record with the issue path `goals`. (spec R18)
  - R6. The optional field `ended` of `OrchClaim` shall be `{ at, by, cause, reason }`, with an `IsoTimestamp`, a non-empty `by`, `cause` one of `release`, `hold` and `disagree`, and an optional non-empty `reason`. (spec R24 to R26, R32)
  - R7. The schema `OrchLedger` shall parse `{ claims, holds, verdicts, unholds }`, arrays of `OrchClaim`, `OrchHold`, `OrchVerdict` and `OrchUnhold`, each `[]` when absent. (spec R16)
  - R8. The schema `OrchItem` shall parse `{ id, kind, cards, model, effort }`, with a non-empty `id` and `model`, `effort` an `EffortLevel`, one card for kind `card`, and 2 or 3 distinct cards for kind `group`. (spec R12, R14)
  - R9. The schema `OrchDirective` shall parse `{ kind, cpuBusy, lanes, items, holds, reasons }`, with `cpuBusy` from 0 to 100, `lanes` `{ target, running, free }` of integers, `target` at least 1, and `running` and `free` at least 0. (spec R19)
  - R10. IF kind is `wait` with `free` above 0, or kind is `idle` with `free` 0, THEN the schema `OrchDirective` shall refuse the record with the issue path `lanes.free`. (spec, Interfaces and contracts)
  - R11. IF kind is `wait` or `idle` with an item, or kind is `dispatch` with no item or more items than `free`, THEN the schema `OrchDirective` shall refuse the record with the issue path `items`. (spec R13)
  - R12. `changelog.d/T1-ORCH-CONTRACT.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/core/orch-contract.test.ts`, new, one test per accepted row of section Test cases. `parse` returns the literal the row names, defaults filled. [R1] [R2] [R3] [R4] [R6] [R7] [R8] [R9] [dod arm 2]
  - 2. Same file, one test per refused row of section Test cases. `safeParse` fails, and the path of its first issue equals the row's path. [R1] [R3] [R4] [R5] [R6] [R8] [R9] [R10] [R11] [dod arm 2]
  - 3. RED receipt: the new test file run against a seam commit that exports the seven names as `z.any()`. Every refused row and every accepted row with a default fails on its assertion. [R5] [R7] [R10] [R11]
  - 4. `tests/surface/enum-once.test.ts` passes with no line changed: `OrchItem.effort` takes `EffortLevel`, and its member list stays written once. [R8] [dod arm 2]
  - 5. `tests/core/types.test.ts`, `tests/surface/grace-once.test.ts`, `tests/surface/base-sync-jsdoc.test.ts` and `tests/surface/removed-surface.test.ts` pass with no line changed. [dod arm 2]
  - 6. The fragment holds its one line, and `tests/surface/changelog-fragments.test.ts` passes. [R12] [dod arm 2]
  - 7. The typecheck is clean, and the `check:tree` list it runs passes. [dod arm 1]
plan_ref: plans/orchestrator.md
depends_on: []
budget: 140
tdd: true
sweep: "Main 67832230. No name `Orch` occurs in `src/`, `tests/` or `specs/tasks/`. `src/core/types.ts` has 1357 lines; the Incident ledger section ends at :1325 and the Utility section starts at :1327. `IsoTimestamp` is at :18, `CardId` at :25, `EffortLevel` at :274. No schema of the file calls `.strict()` (0 matches), so each drops unknown keys. `tests/surface/enum-once.test.ts:18` and `:29` require the `EffortLevel` members to be listed once in the file. `src/index.ts:7` re-exports the file with `export *`, so the seven schemas become public names. `tests/surface/removed-surface.test.ts` lists absent names; none starts with `Orch`. T0-PUBLIC-SURFACE-LIST (todo) adds `tests/surface/public-surface.txt`; its sweep says the coordinator then adds that list to each card that adds a re-exported value. zod is ^4.6.7: `z.number()` refuses NaN and Infinity. `aidlc cards impact` lists 133 test files that import the file and 5 that name it. The change only adds exports, so each import resolves as on main. Three tests read the file's text: `enum-once.test.ts:29`, `grace-once.test.ts:18` (the `graceMs:` line) and `base-sync-jsdoc.test.ts:28` (named JSDoc blocks); all three are in the DoD. Of the five that name it, `layers`, `module-map` and `review-allowance-literals` run in `check:tree`; `claude-md-reuse.test.ts:11` and `verifier.test.ts:469` pin prose that names the path, which this card does not change. Open cards on the file: T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-SHIP-PUBLISH-WIRE (todo)."
forbid: [network, credentials]
non_goals:
  - "the item id form of spec R12 and the function `itemId` (T1-ORCH-GROUPS): `id` of `OrchItem` and `item` of the other records accept any non-empty string"
  - "the ledger store, its file and its `updateJson` sections (T1-ORCH-LEDGER), and any reader or writer of the seven schemas"
  - "a refusal of unknown keys: as every schema of `src/core/types.ts`, the seven schemas drop them"
  - "a rule across records or fields beyond R5, R10 and R11, such as a hold whose item has no claim, or `free` against `target` less `running` (T1-ORCH-SELECT)"
  - "a cap on the length of the ledger arrays or of a reason"
hygiene: "Write the expected value of every accepted row as a literal; never take it from a parse. Register each row as its own `test` from a table, so one failing row does not hide the next (lesson 2026-11-29 T0-HOOK-STDIN-EOF). Commit the seam before the RED run (lesson 2026-09-26 T1-PARSE-GUARD). Put the new section between the Incident ledger and the Utility sections. If T0-PUBLIC-SURFACE-LIST merges first, the coordinator adds `tests/surface/public-surface.txt` to allow_paths and the DoD before the goal opens."
doc_sync: none
---

# T1-ORCH-CONTRACT

## Deliverable
`src/core/types.ts` exports seven zod schemas for the records of `aidlc orch`, and a test pins what each accepts and refuses.

## Why
The orchestrator plan (`plans/orchestrator.md`, section 7) splits `aidlc orch` into ten cards. T1-ORCH-SELECT and T1-ORCH-LEDGER build on these schemas. The plan makes them an interface milestone, not a `freeze: true` card (plan section 6). This card runs in W1 beside T1-ORCH-LANES and T1-ORCH-EFFORT-RULE.

## Shapes
The spec section Interfaces and contracts gives the fields. This card adds the field rules of R1 to R11.
- `OrchUnhold` has no shape in the spec. R2 takes the card, the reason and the session of spec R27, and the time.
- A group has 2 or 3 members. One small-bug card alone is an item of kind `card` (spec R12 and acceptance 7).
- `wait` has 0 free lanes; `idle` has free lanes and no item; `dispatch` has 1 to `free` items.

## Test cases
`T` is `2026-12-05T00:00:00.000Z`. Rows use the card ids `T1-A`, `T1-B`, `T1-C` and `T1-D`.

Accepted (acceptance 1), each with its whole expected literal:
- (a) a hold; (b) an unhold; (c) a verdict `agree` at generation 1.
- (d) a claim of `T1-A` with no `goals`: `goals` is `{}`.
- (e) a claim of `T1-A` and `T1-B`, `goals` `{ "T1-A": "g-1" }`, `ended` with cause `disagree`.
- (f) the ledger `{}`: four empty arrays.
- (g) an item of kind `card`; (h) an item of kind `group` with three cards.
- (i) a `dispatch` with `free` 2 and one item; (j) a `wait` with `free` 0; (k) an `idle` with `free` 1.
- (l) `cpuBusy` 0 and (m) `cpuBusy` 100.

Refused (acceptance 2), with the path of the first issue:
- hold: reason `"  "` (`reason`); card `t1-a` (`card`); `at` `2026-12-05` (`at`).
- unhold: reason `""` (`reason`).
- verdict: generation 0 (`generation`); verdict `maybe` (`verdict`).
- claim: cards `[]`, four cards, and `T1-A` twice (each `cards`); generation 1.5 (`generation`); a goal key `T1-C` not in cards (`goals`); `ended.cause` `expired` (`ended.cause`).
- item: kind `card` with two cards, kind `group` with one card, with four cards, and with `T1-A` twice (each `cards`); effort `extreme` (`effort`); model `""` (`model`).
- directive: `cpuBusy` 100.1 and -0.1 (each `cpuBusy`); `target` 0 (`lanes.target`); `running` -1 (`lanes.running`); `free` 1.5 (`lanes.free`).
- directive: `wait` with `free` 1 and `idle` with `free` 0 (each `lanes.free`).
- directive: `wait` with an item, `idle` with an item, `dispatch` with no item, and `dispatch` with two items and `free` 1 (each `items`).

## Budget
Estimated added plus deleted lines of the lane. The card text committed before the lane does not count.

| Part | Lines |
|---|---|
| `src/core/types.ts`: section header, seven schemas, their refinements, seven type exports | 62 |
| `tests/core/orch-contract.test.ts`: imports, 13 accepted rows and 29 refused rows as table rows | 72 |
| `changelog.d/T1-ORCH-CONTRACT.md` | 1 |
| Total | 135 |

Owner ruling 2026-12-05: the budget counts the src, test and doc diff. This file and the sections the lane adds to it do not count.

## Acceptance
```powershell
npm run typecheck && node --test tests/core/orch-contract.test.ts tests/core/types.test.ts tests/surface/enum-once.test.ts tests/surface/grace-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/removed-surface.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: every accepted row parses to its literal, every refused row fails at its path, and the existing tests pass unchanged.

## PR summary

### What
`src/core/types.ts` exports seven zod schemas for the records of `aidlc orch`. They are OrchDirective, OrchItem, OrchLedger, OrchClaim, OrchHold, OrchVerdict and OrchUnhold.

### Why / Intent
The orchestrator plan (`plans/orchestrator.md`, section 7) makes these schemas the interface that T1-ORCH-SELECT and T1-ORCH-LEDGER build on. This card fixes the field rules first, so the later cards share one contract.

### How / Behaviour
Four private helpers hold the shared rules: a non-empty string, a reason with a character that is not white space, a generation of at least 1, and 1 to 3 distinct card ids. `OrchClaim` reads the raw `goals` keys before the record parse and refuses a key that is not one of its cards at `goals`. `OrchItem` takes one card for kind `card` and 2 or 3 for kind `group`. `OrchDirective` refuses `wait` with free lanes, `idle` with no free lane, and an item count outside its kind's range.

### System impact
CLI/API/state compatibility: the seven names become public exports through `src/index.ts`. No command, record or configuration key changes.
Performance and resource lifetime: Not applicable: no code reads or writes the schemas yet.
Concurrency and locking: Not applicable: the schemas are pure parsers.

### Security
Permissions and trust boundaries: Not applicable: no new path runs.
Untrusted input: the schemas will parse the ledger file and the directive. Each field has a type, a range or a form.
Secrets and personal data: Not applicable: no output changes.
Dependency changes: none.

### Tests and review
`tests/core/orch-contract.test.ts` registers each row of the card's Test cases as its own test. Accepted rows compare the parse with a literal; refused rows check the path of the first issue.
Failure cases: 29 refused rows of the card, 5 rows the guard sweep added, and 3 rows for R3 finding F1.
Evidence and verification limits: the DoD ran on Windows 11, Node 22. CI runs the full suite and the build.

### Risk
Low. Nothing reads the schemas yet.
Failure and detection: a wrong rule shows as a refused or accepted record in the later orch cards' tests.
Rollback and state recovery: revert the commit. No state is written.

### Ownership
Card T1-ORCH-CONTRACT, goal g-20261205053424-58ed4d.

### Docs
Not applicable: the card has `doc_sync: none`; the changelog fragment records the change.

## Attempt evidence

Attempt 1 RED: commit 58882eaf holds the seam (the seven names as `z.any()`) and `tests/core/orch-contract.test.ts`. The run gave 42 tests, 11 pass, 31 fail, each on `ERR_ASSERTION`. The failures are all 29 refused rows and the accepted rows (d) and (f), which have a default. The guard sweep then added 5 refused rows marked `(guard sweep)`. No assertion of the RED commit changed.

| Item | Proof | Result |
|---|---|---|
| 1 | the 13 accepted rows (a) to (m) in `tests/core/orch-contract.test.ts` | pass |
| 2 | the 29 refused rows of Test cases in the same file | pass |
| 3 | RED run at 58882eaf: 31 of 42 fail on `ERR_ASSERTION` | fail as required |
| 4 | `tests/surface/enum-once.test.ts`, unchanged | pass |
| 5 | `tests/core/types.test.ts`, `grace-once`, `base-sync-jsdoc`, `removed-surface`, unchanged | pass |
| 6 | `changelog.d/T1-ORCH-CONTRACT.md` and `tests/surface/changelog-fragments.test.ts` | pass |
| 7 | `npm run typecheck` with its `check:tree` list | pass |

### Guard sweep

Each guard was loosened in turn, `tests/core/orch-contract.test.ts` run, and the guard restored.

| Guard | Loosened form | Failing test |
|---|---|---|
| `OrchText` `.min(1)` | `z.string()` | item: empty model |
| `OrchReason` `/\S/` | `/[\s\S]*/` | hold: reason of white space only; unhold: empty reason |
| `OrchGeneration` `.int()` | dropped | claim: generation 1.5 |
| `OrchGeneration` `.min(1)` | `.min(0)` | verdict: generation 0 |
| `OrchCards` `.min(1)` | dropped | claim: no cards |
| `OrchCards` `.max(3)` | dropped | claim: four cards; item: kind group with four cards |
| `OrchCards` distinct | `true` | claim: T1-A twice; item: kind group with T1-A twice |
| verdict enum | `z.string()` | verdict: verdict maybe |
| `ended.cause` enum | `z.string()` | claim: ended cause expired |
| raw goals membership check (repair F1) | never refuses | claim: goal key not in cards; the three `(R3 F1)` rows |
| `Array.isArray(cards)` (repair F1) | dropped | claim: goal key with no cards field (R3 F1) |
| raw keys, `__proto__` included (repair F1) | `__proto__` filtered out | claim: own __proto__ goal key from JSON (R3 F1) |
| item kind enum | `z.string()` | item: kind pair (guard sweep) |
| item group count `< 2` | `< 1` | item: kind group with one card |
| item card count `!== 1` | `> 1` | equivalent: `OrchCards` refuses 0 cards before the refinement runs, so no input reaches it with 0 cards |
| directive kind enum | `z.string()` | directive: kind run (guard sweep) |
| `cpuBusy` `.min(0)` / `.max(100)` | dropped | directive: cpuBusy -0.1 / 100.1 |
| `target` `.int()` / `.min(1)` | dropped | directive: target 1.5 (guard sweep) / target 0 |
| `running` `.int()` / `.min(0)` | dropped | directive: running 0.5 (guard sweep) / running -1 |
| `free` `.int()` / `.min(0)` | dropped | directive: free 1.5 / free -1 (guard sweep) |
| wait `free > 0` | `> 1` | directive: wait with free 1 |
| idle `free === 0` | `< 0` | directive: idle with free 0 |
| dispatch `items.length === 0` | `< 0` | directive: dispatch with no item |
| dispatch `items.length > free` | `> free + 1` | directive: dispatch with two items and free 1 |
| wait/idle `items.length > 0` | `> 1` | directive: wait with an item; directive: idle with an item |
| ledger `.default([])` | `.optional()` | (f) the empty ledger gets four empty arrays |
| goals `.default({})` | `.optional()` plus a transform to `{}` | equivalent: both forms give `{}` for an absent key, so no input tells them apart |

Budget: the src, test and doc diff is 162 lines against an estimate of 140. The excess is the 5 guard-sweep rows and the R3 F1 repair (raw key check and 3 rows).

### Repair 1 (R3 decision 2, finding F1 raw-goals-keys-unchecked)

The record parse dropped an own `__proto__` key of `goals` and reported a lower-case key at `goals.t1-a`. `OrchClaim` now checks the raw own keys of `goals` against the raw `cards` before it parses the object. RED: the two F1 rows failed on the attempt 2 tree before the fix (`actual: 'goals.t1-a'`; `actual: true` for success).

| Input form of the repair hunk | Result | Test |
|---|---|---|
| `goals` absent | default `{}` | (d) |
| `goals` key in `cards` | parses | (e) |
| `goals` key a card id not in `cards` | refused at `goals` | claim: goal key not in cards |
| `goals` key not a card id | refused at `goals` | claim: lower-case goal key (R3 F1) |
| own `__proto__` key from `JSON.parse` | refused at `goals` | claim: own __proto__ goal key from JSON (R3 F1) |
| `goals` key with `cards` absent | refused at `goals`, no throw | claim: goal key with no cards field (R3 F1) |
| raw value not an object (`null`) | `Object(raw)` gives `{}`; the object parse refuses it at the root | no row: no guard to loosen |
