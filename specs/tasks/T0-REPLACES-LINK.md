---
id: T0-REPLACES-LINK
title: "aidlc cards validate blocks a card whose title says it replaces another card while that card's superseded_by does not name it"
status: merged
branch: T0-REPLACES-LINK
worktree: D:\wt\AIDLC\T0-REPLACES-LINK
allow_paths:
  - src/artifacts/card.ts
  - tests/surface/card-replaces-link.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-REPLACES-LINK.md
  - specs/tasks/T0-REPLACES-LINK.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/card-replaces-link.test.ts tests/surface/card.test.ts tests/surface/changelog-fragments.test.ts && node bin/aidlc.js cards validate
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a card outside the archive, of any status, has a title holding `(replaces ` directly followed by the id of a card the registry holds, archived or not (the longest text there that matches `CARD_ID_REGEX`), and that card's `superseded_by` is absent or names another card, `validateRegistry` shall add to the replacing card one blocking `[CARD-REPLACES-UNLINKED]` finding that names both ids, the `superseded_by` found or its absence, and the line `superseded_by: <replacing id>`.
  - R2. `validateRegistry` shall add no `[CARD-REPLACES-UNLINKED]` finding when the replaced card's `superseded_by` names the replacing card (each step of a chain is checked against its own predecessor), when the title holds no `(replaces ` directly followed by the id of a card the registry holds, or when the replacing card is archived.
  - R3. `docs/OPERATIONS.md`, in Setup between the Card size and Edge scope paragraphs, shall state the `(replaces <id>` title convention, R1 and R2.
acceptance:
  - 1. `tests/surface/card-replaces-link.test.ts`, new file, builds registries with `loadCardRegistry` in a temporary directory, one test per case, with T1-B titled `(replaces T1-A and carries its candidate) x`: T1-A without `superseded_by`; T1-A naming T1-Z; T1-A archived without it; T1-B merged. Each test first asserts that T1-B has exactly one blocking `[CARD-REPLACES-UNLINKED]` whose message holds `T1-A`, `T1-B` and `superseded_by: T1-B` (and `T1-Z` in the second), RED on main, then that T1-A has none. [R1] [dod arm 3]
  - 2. Same file, one test, GREEN on main and after: no card has the finding for T1-A linked to T1-B, for the chain T1-A, T1-B, T1-C with both links, for an archived T1-B, or for the titles `the candidate it replaces`, `(replaces T1-MISSING) x` and `(replaces t1-a) x` beside an unlinked T1-A. [R2] [dod arm 3]
  - 3. Same file: the registry of this checkout (`specs/tasks/`) has no `[CARD-REPLACES-UNLINKED]`; and `node bin/aidlc.js cards validate` exits 0. [R1] [R2] [dod arm 3] [dod arm 4]
  - 4. The R3 paragraph (reviewer-verified against the diff) and `changelog.d/T0-REPLACES-LINK.md`, one line naming the sentinel, which `tests/surface/changelog-fragments.test.ts` passes. The typecheck is clean; `npm run check:tree` and `tests/surface/card.test.ts` pass unchanged. [R3] [dod arm 1] [dod arm 2] [dod arm 3]
depends_on: []
budget: 140
tdd: true
sweep: "Main 3871ea4c: 45 titles hold `(replaces <id>`, one id each, all linked back since 4bd673a6. The only test fixture title with replaces is tests/scenarios/amendment.test.ts:14, `c (replaces b)`, lowercase and outside R1. validateRegistry is src/artifacts/card.ts:249-279. The Setup insert breaks no pin: tests/infra/init.test.ts keeps its own Setup sentences adjacent; tests/surface/prose.test.ts caps only Sessions."
forbid: [network]
non_goals:
  - "inferring a replacement from other title text, a second id, the body, a numbered id or a commit; changing how the board, worktree reclaim and review stats read superseded_by, or the template comments"
---

# T0-REPLACES-LINK

## Deliverable
The check of R1 and R2 in `validateRegistry`, its tests, the OPERATIONS.md paragraph and the changelog line.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/card-replaces-link.test.ts tests/surface/card.test.ts tests/surface/changelog-fragments.test.ts && node bin/aidlc.js cards validate
```
- Expected exit code: 0
