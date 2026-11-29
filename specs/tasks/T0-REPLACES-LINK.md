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

## PR summary

### What
`aidlc cards validate` now reports `[CARD-REPLACES-UNLINKED]`, blocking, for a missing replacement link. A card whose title says `(replaces <id>` gets it while card `<id>` has no `superseded_by` naming it.

### Why / Intent
A replaced card needs `superseded_by` so that the board, worktree reclaim and review stats treat it as replaced. Three replaced cards had no link until 4bd673a6 and still read as todo work. Nothing checked the link when the replacing card was added.

### How / Behaviour
`validateRegistry` reads `(replaces <id>` from the title of each card outside the archive, of any status. The id is the longest text there that matches `CARD_ID_REGEX`. Only the first such reference of a title is read. The registry can hold that card with no `superseded_by`, or with one that names another card. Then the replacing card gets one blocking finding. The message names both cards, the value found and the line to add. Each step of a chain is checked against its own predecessor.

### System impact
One check in `src/artifacts/card.ts`. On main the 45 titles that hold `(replaces <id>` all name a linked card, so `cards validate` still exits 0. CI runs `cards validate`, so the next unlinked replacement fails there.

### Security
No security impact. The check reads card files only.

### Tests and review
`tests/surface/card-replaces-link.test.ts` holds four tests that were RED at 47a1deb2: absent link, wrong link, archived replaced card and merged replacing card. One control test covers the cases with no finding, and one test checks the registry of this checkout. R3 decision 1 found that a second reference was read and that a repeated one gave two findings. The repair reads only the first reference, with tests F1a to F1c. A guard sweep loosened eight guards, and each made a test fail.

### Risk
Low. A title can say `(replaces <id>` for a card that it does not replace. The replacing card then blocks until someone fixes the link or the title.

### Ownership
Card T0-REPLACES-LINK, goal g-20261129072443-0073f4.

### Docs
`docs/OPERATIONS.md` Setup gains the paragraph Replaced cards. `changelog.d/T0-REPLACES-LINK.md` records the change.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Attempt evidence

| Item | Proof | Result |
| --- | --- | --- |
| 1 | tests 1a to 1d of `card-replaces-link.test.ts`, RED at 47a1deb2, each on its first assertion (T1-B findings: expected 1, actual 0) | pass |
| 2 | test `acceptance 2`: no finding in five registries (linked, chain, archived replacing card, longest id, titles naming no registered card); GREEN at 47a1deb2 and after | pass |
| 3 | test `acceptance 3` reads the registry of the worktree; `node bin/aidlc.js cards validate` in the DoD prints `"ok": true` | pass |
| 4 | the Replaced cards paragraph in `docs/OPERATIONS.md` Setup, between Card size and Edge scope (reviewer-verified); `changelog.d/T0-REPLACES-LINK.md` passes `changelog-fragments.test.ts` | pass |
| 5 | `npm run typecheck` and `npm run check:tree` in the DoD; `tests/surface/card.test.ts` unchanged and passing | pass |

Guard sweep (each guard loosened in `src/artifacts/card.ts`, the test file run, then the file restored; its hash matched after):

| Guard | Loosened form | Failing test |
| --- | --- | --- |
| G1 `superseded_by` compared with the replacing id | absence only | acceptance 1b |
| G2 replaced card looked up among archived cards too | active cards only | acceptance 1c |
| G3 check inside `if (!isArchived)` | archived replacing cards checked too | acceptance 2, row archived T1-B |
| G4 `(` of `(replaces ` | dropped | acceptance 2, row T1-E `the card that replaces T1-A x` |
| G5 longest id | shortest (lazy quantifiers) | acceptance 2, row chain T1-A, T1-A-2, T1-B |
| G6 case of `(replaces ` | flag `i` | acceptance 2, row T1-F `(Replaces T1-A) x`, added after the first sweep found no failing test |
| G7 first reference read (repair of R3 decision 1 F1) | the last reference read (`.*` before `\(replaces `) | R3 decision 1 F1a |
| G8 one reference read (repair of R3 decision 1 F1) | every reference read, as at cfeb5f59 | R3 decision 1 F1a and F1b |

Repair of R3 decision 1 F1 (RED at 46de168e on cfeb5f59, F1a and F1b; fixed by reading the title with one non-global `exec`). Input forms of the repair hunk, each with its test:

| Title of T1-B | Expected | Test |
| --- | --- | --- |
| no `(replaces ` followed by a card id: `the candidate it replaces`, `(replaces t1-a) x`, `the card that replaces T1-A x`, `(Replaces T1-A) x` | no finding | acceptance 2 |
| one reference, linked or unlinked | none, or one finding | acceptance 2; acceptance 1a to 1d |
| `(replaces T1-A) (replaces T1-C) x`, T1-A linked, T1-C unlinked | no finding: the second reference is not read | F1a |
| `(replaces T1-MISSING) (replaces T1-C) x`, T1-C unlinked | no finding: the first reference names no registered card | F1a |
| `(replaces T1-A) (replaces T1-A) x`, T1-A unlinked | exactly one finding | F1b |
| `(replaces the old flow) (replaces T1-A) x`, T1-A unlinked | one finding: no card id follows the first `(replaces ` | F1c |
