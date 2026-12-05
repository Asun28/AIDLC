---
id: T1-ORCH-LEDGER-VERDICT
title: "The orch ledger holds the cards of an item and ends its claim, removes a hold keeping the reason and the session, and records one agreement verdict per item and generation, a disagreement with its holds and claim end in the same section"
status: merged
branch: T1-ORCH-LEDGER-VERDICT
worktree: D:\wt\AIDLC\T1-ORCH-LEDGER-VERDICT
allow_paths:
  - src/state/orch-ledger.ts
  - tests/infra/orch-ledger-verdict.test.ts
  - changelog.d/T1-ORCH-LEDGER-VERDICT.md
  - specs/tasks/T1-ORCH-LEDGER-VERDICT.md
dod_command: npm run typecheck && node --test tests/infra/orch-ledger-verdict.test.ts tests/infra/orch-ledger-life.test.ts tests/infra/orch-ledger.test.ts tests/infra/lock-order.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
plan_ref: plans/orchestrator.md
requirements:
  - R1. The function `holdItem(file, { item, cards, reason, session, at }, check)` shall, in one section after `check` passes, add `{ card, item, reason, by: session, at }` for each card with no hold, end the latest claim of `item` with `ended` `{ at, by: session, cause: 'hold', reason }` when it has no `ended`, and return `LedgerResult<OrchHold[]>` with the holds it added (spec R26).
  - R2. A card that already has a hold shall keep that hold unchanged (spec R26).
  - R3. The function `unholdCard(file, { card, reason, session, at }, check)` shall remove the hold of `card`, append `{ card, reason, by: session, at }` to `unholds`, and return `LedgerResult<OrchUnhold>` with that record (spec R27).
  - R4. IF `card` has no hold or `check` returns a name, THEN `unholdCard` shall write nothing and return as `failed` `not-held` first, then the name of `check` (spec R27).
  - R5. The function `recordVerdict(file, { item, generation, verdict, reason, session, at }, check)` shall append `{ item, generation, verdict, reason, by: session, at }` and return `LedgerResult<OrchVerdict>` with it, when the latest claim of `item` is at `generation`, has no `ended`, is held by `session`, and `check` passes (spec R31).
  - R6. WHEN the verdict is `disagree`, the function `recordVerdict` shall, in the same section, hold each card of that claim with the verdict reason under R1 and R2, and end the claim with `ended` `{ at, by: session, cause: 'disagree', reason }` (spec R32).
  - R7. WHEN the latest claim of `item` is at `generation` and the ledger holds a verdict for `item` at `generation`, the function `recordVerdict` shall return that verdict and write nothing, before its claim conditions and `check`, whatever the session and whether the claim has ended (spec R35 before R37).
  - R8. IF R7 returns no verdict and a claim condition of R5 fails or `check` returns a name, THEN `recordVerdict` shall write nothing and return as `failed` the first of `generation`, `ended`, `session` and the name of `check`, in that order (spec R37).
  - R9. The function `latestVerdict(ledger, item)` shall return the verdict of `item` at the generation of its latest claim, live or ended, and undefined when there is none (spec R35).
  - R10. `changelog.d/T1-ORCH-LEDGER-VERDICT.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
  - R11. IF `check` returns a name, THEN `holdItem` shall write nothing and return that name as `failed`.
acceptance:
  - 1. `tests/infra/orch-ledger-verdict.test.ts`, new, test 1, on a ledger with one claim of `group:T0-A+T0-B` by `s1`. A hold of both cards with reason `overlap` and a check returning `held` fails `held`, and the file stays byte-equal. With a passing check, the hold takes one lock, `ledger.json`, returns both holds, stores them as literals and ends the claim with `{ at, by: 's1', cause: 'hold', reason: 'overlap' }`. A second hold of `T0-A` by `s2` returns `[]` and leaves the holds equal. [R1] [R2] [R11] [dod arm 2]
  - 2. Same file, test 2. An unhold of `T0-C` returns `not-held` with the file byte-equal, and its check was not called. An unhold of `T0-B` with a check returning `x` fails `x`, byte-equal. An unhold of `T0-A` returns and stores `{ card: 'T0-A', reason: 'owner', by: 's9', at }` and leaves the hold of `T0-B`. [R3] [R4] [dod arm 2]
  - 3. Same file, test 3. A disagreement from `s2` fails `session`. From `s1` it takes one lock and stores the verdict, holds of both cards with reason `overlap`, and `ended` `{ at, by: 's1', cause: 'disagree', reason: 'overlap' }`. A later `agree` at generation 1 from `s2`, with a check returning `live`, returns the stored disagreement, the file stays byte-equal, and `latestVerdict` returns it. [R5] [R6] [R7] [R8] [R9] [dod arm 2]
  - 4. Same file, test 4. An agreement leaves the claim without `ended`. After a second claim of the item, `latestVerdict` of the item is undefined, as is that of an item with no claim. [R5] [R9] [dod arm 2]
  - 5. Same file, test 5, on a live claim of `T0-A` by `s1` at generation 1 with no verdict. An agreement at generation 1 with a check returning `live` fails `live` (claim expired during the run). After `releaseClaim` of that claim and a second claim of `T0-A` by `s1`, an agreement at generation 1 with a passing check fails `generation` (generation replaced). Each leaves the file byte-equal. [R7] [R8] [dod arm 2]
  - 6. RED receipt: the new test file run on the base fails each test, because `holdItem`, `unholdCard`, `recordVerdict` and `latestVerdict` are not exported. [R1] [R3] [R5] [R9]
  - 7. Each mutant of section Guard sweep, applied alone by a pattern edit that matches once, fails the test it names; the evidence lists each run. [R2] [R6] [R7] [R8] [R9]
  - 8. The test files of T1-ORCH-LEDGER and T1-ORCH-LEDGER-LIFE and `tests/infra/lock-order.test.ts` pass with no line changed. [dod arm 2]
  - 9. `npm run typecheck` passes with `check:tree`. [dod arm 1]
  - 10. The fragment holds its line, and `tests/surface/changelog-fragments.test.ts` passes (reviewer-verified against the diff). [R10] [dod arm 2]
depends_on: [T1-ORCH-LEDGER-LIFE]
budget: 130
tdd: true
sweep: "Main 8ccda1b9 (plan and spec). From earlier cards: T1-ORCH-LEDGER creates `src/state/orch-ledger.ts`; T1-ORCH-LEDGER-LIFE adds the failing section step, the parse of every new record and the latest-claim helper that this card reuses for R5 and R8. T1-ORCH-CONTRACT gives `OrchHold` `{ card, item, reason, by, at }`, `OrchUnhold` `{ card, reason, by, at }` and `OrchVerdict` `{ item, generation, verdict, reason, by, at }`, each reason with a character that is not white space. The drafted T1-ORCH-HOLDS-CLI calls `holdItem` and `unholdCard`, each with a check; its `hold` check returns `held` for a member the ledger already holds. The drafted T1-ORCH-AGREE calls `recordVerdict` after the agreement command returns, with a check that rebuilds `liveClaims` (TTL, goal status) in the section; T1-ORCH-AGREE-2 calls `latestVerdict` before the run. The spec gives `aidlc orch agree` R35 before R37: the replay of R7 runs before the claim conditions and `check`, so a verdict written during the run wins over a claim that it ended. No file adds to `src/`, so `bench/baseline.json` is not touched. `aidlc cards impact T1-ORCH-LEDGER-VERDICT` lists no test file: the module and the test file are missing on main; T1-ORCH-LEDGER and T1-ORCH-LEDGER-LIFE are the other cards on the module."
forbid: [network, credentials]
non_goals:
  - "the `aidlc orch hold`, `unhold`, `holds` and `agree` commands, their exit codes and their checks (T1-ORCH-HOLDS-CLI, T1-ORCH-AGREE)"
  - "the cards a hold names: `holdItem` holds the cards its caller passes; a disagreement holds the cards of the claim"
  - "who may unhold: the skill runs it only on the owner's instruction (spec R40); the store records the session"
  - "a verdict for a generation other than the latest claim of the item: it fails `generation`"
  - "the liveness of a claim past generation, `ended` and session (TTL, goal status): the caller's `check`; for `aidlc orch agree`, T1-ORCH-AGREE"
hygiene: "Use fixed ISO times and literal expected values (lesson T0-REVIEW-R3-AREAS). Turn the lock observer off in a `finally`. Restore each mutant by copy from a backup."
doc_sync: none
---

# T1-ORCH-LEDGER-VERDICT

## Deliverable
A disagreement holds the item's cards and frees its lane in one ledger write, and the agreement command can replay a stored verdict.

## Design
`withHolds` is an internal helper: it adds the holds and ends the open latest claim with the cause and reason it is given. Both `holdItem` and the disagreement branch of `recordVerdict` call it inside their one section. Each function takes `check: LedgerCheck` last, as `recordClaim` does, and returns a `LedgerResult`.

Order in `recordVerdict`: (1) the replay of R7; (2) `generation`, `ended`, `session`; (3) `check`; (4) the write. A replay works after the claim has ended and whatever `check` would return. `latestVerdict` reads a ledger value and takes no lock.

Failure names. This card adds `not-held`; the claim conditions reuse `generation`, `ended` and `session` of T1-ORCH-LEDGER-LIFE. The caller's `check` returns its own names, such as `held` and `live`.

## Guard sweep
- G1: the "card already held" filter of `withHolds` removed: test 1 fails.
- G2: the disagreement branch records the verdict without `withHolds`: test 3 fails.
- G3: the stored-verdict lookup of `recordVerdict` removed: test 3 fails on the later `agree`.
- G4: `latestVerdict` takes the first claim of the item in place of the latest: test 4 fails.
- G5: the stored-verdict lookup moved after the `check` call: test 3 fails on the later `agree`.
- G6: the `check` call of `recordVerdict` removed: test 5 fails on `live`.

## Budget
Estimated added plus deleted lines of the src, test and doc diff (owner ruling 2026-12-05). This file and the sections the lane adds to it do not count.

| Part | Lines |
|---|---|
| `src/state/orch-ledger.ts`: `withHolds`, `holdItem`, `unholdCard`, `latestVerdict`, `recordVerdict`, import line (prototype diff of 2026-12-05: 45, plus 5 for the checks, the return values and the replay order) | 50 |
| `tests/infra/orch-ledger-verdict.test.ts`: tests 1 to 4 (prototype: 58, plus 6 for the new rows) and test 5 (12) | 76 |
| Changelog fragment | 1 |
| Total | 127 |

The prototype ran on main 67832230 against `src/state/store.ts`, with stub schemas as at 8ccda1b9, on top of the T1-ORCH-LEDGER-LIFE prototype. Its four tests passed, and the eight earlier ledger tests passed unchanged.

## Acceptance
```powershell
npm run typecheck && node --test tests/infra/orch-ledger-verdict.test.ts tests/infra/orch-ledger-life.test.ts tests/infra/orch-ledger.test.ts tests/infra/lock-order.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the five new tests pass, and the earlier ledger and lock-order tests pass unchanged.

## Attempt evidence

Attempt 1, 2026-12-05, Windows 11, Node 22, base origin/main 28fded87.

- RED: commit 71ba4da8 adds the test file; run on base `src/state/orch-ledger.ts`, it fails 1 of 1 on import: "does not provide an export named 'holdItem'". The compacted test file was run again on the base source with the same failure. [acceptance 6]
- DoD: `npm run typecheck && node --test <five files>` exit 0; check:tree 193 pass, 0 fail, 0 skipped; DoD tests 21 pass, 0 fail, 0 skipped.
- Earlier ledger and lock-order test files: no line changed. [acceptance 8]
- Budget: added plus deleted lines against base: src 50, test 104, fragment 1, total 155 against 130. The extra lines are assertions for guards G7 to G15 and the `ended` row of R8.

### Guard sweep

Script outside the worktree: each mutant is a pattern edit applied only when its pattern occurs exactly once; the source is restored by copy from a backup after each run. Each row ran `node --test tests/infra/orch-ledger-verdict.test.ts`, exit 1.

| Id | Guard loosened | Test failed |
|---|---|---|
| G1 | "card already held" filter of `withHolds` removed | 1 |
| G2 | disagreement records the verdict without `withHolds` | 3 |
| G3 | stored-verdict lookup of `recordVerdict` disabled (`if (false)`) | 3 |
| G4 | `latestVerdict` takes the first claim of the item (`find` for `findLast`) | 4 |
| G5 | `check` runs on a replay (lookup effectively after the check) | 3 |
| G6 | `check` call of `recordVerdict` removed | 5 |
| G7 | `withHolds` returns a new ledger when it adds no hold and ends no claim | 1 |
| G8 | `withHolds` ends a claim that already has `ended` | 1 |
| G9 | `withHolds` ends the last claim of any item | 1 |
| G10 | `not-held` refusal of `unholdCard` removed | 2 |
| G11 | `unholdCard` keeps the hold of its card | 2 |
| G12 | `latestVerdict` ignores the verdict item | 4 |
| G13 | `latestVerdict` takes the last claim of any item | 4 |
| G14 | replay of any stored verdict, whatever the requested generation | 3 |
| G15 | `latestVerdict` ignores the claim generation | 4 |
