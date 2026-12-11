---
id: T0-SHIP-READ-ORDER-DOC
title: "docs/ARCHITECTURE.md and docs/OPERATIONS.md state that classifyShipOutput reads a [SHIP-GH-UNAVAILABLE] line before the [SHIP-EFFECT-UNKNOWN] line"
status: merged
branch: T0-SHIP-READ-ORDER-DOC
worktree: D:\wt\AIDLC\T0-SHIP-READ-ORDER-DOC
allow_paths:
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - specs/tasks/T0-SHIP-READ-ORDER-DOC.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/ship.test.ts tests/infra/github-ship-account.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/ARCHITECTURE.md`, the item that starts with `ScaffoldShipPath` in backticks and the word `runs`, shall name `[SHIP-GH-UNAVAILABLE]` in the list of its first sentence, directly before `[SHIP-EFFECT-UNKNOWN]`, with a parenthesis that names card T0-SHIP-AUTH-EXIT-CODE and states that a receipt holding it is `pr-failed` and that it is read before every other rule, the `[SHIP-EFFECT-UNKNOWN]` line, the exit-zero contract, a whole-receipt timeout and the saga leg report included.
  - R2. In that item the parenthesis after `[SHIP-EFFECT-UNKNOWN]` shall state that its line is read before the exit-zero contract, a whole-receipt timeout and every other sentinel except `[SHIP-GH-UNAVAILABLE]`, and keep `effect-unknown`, `its line the detail` and card T0-SHIP-TIMEOUT, with every other sentence of the item as on main.
  - R3. `docs/OPERATIONS.md`, Ship gates section, in the paragraph that starts `Every subprocess call of the GitHub ship path has a timeout`, the sentence that starts with `classifyShipOutput` in backticks and `reads that line as` shall state that the line decides before every other rule except the `[SHIP-GH-UNAVAILABLE]` rule of card T0-SHIP-AUTH-EXIT-CODE, and keep the rest of what it says (the class `effect-unknown`, whatever the exit code, a whole-receipt timeout or another sentinel beside the line), with every other sentence of the paragraph as on main.
acceptance:
  - 1. The item of `docs/ARCHITECTURE.md` holds `[SHIP-GH-UNAVAILABLE]` directly before `[SHIP-EFFECT-UNKNOWN]` in the list, with the parenthesis of R1 and each of its points stated, which are the card, the class `pr-failed`, that it is read before every other rule, and the four rules named (reviewer-verified against the diff, point by point, and against `src/delivery/ship.ts:273-306`). [R1] [dod arm 3]
  - 2. The parenthesis after `[SHIP-EFFECT-UNKNOWN]` states R2 and no longer holds the words `every other sentinel, as`, which on main leave out the exception (reviewer-verified against the diff). [R2] [dod arm 3]
  - 3. The sentence of `docs/OPERATIONS.md` states R3, and no longer holds the words `before every other rule, whatever`, which on main leave out the exception (reviewer-verified against the diff). [R3] [dod arm 3]
  - 4. The Attempt evidence holds the output of `git diff origin/main...HEAD -U0 -- docs/ARCHITECTURE.md docs/OPERATIONS.md`, which shows one hunk in each file, each replacing one line (line 236 of `docs/ARCHITECTURE.md`, and the line of the timeout paragraph of `docs/OPERATIONS.md`, 809 on main at 9085a64b), and the output of `git diff origin/main...HEAD --stat` (three dots, so a base that moved adds no file), which lists those two files and this card file. [R1] [R2] [R3] [dod arm 3]
  - 5. These pass unchanged. `tests/infra/ship.test.ts` pins three sentences of the same item of `docs/ARCHITECTURE.md` (its lines 701 to 705) and the four sentences of the T0-SHIP-SAGA-LEG paragraph of `docs/OPERATIONS.md` (its lines 694 to 699). `tests/scenarios/ship-throw.test.ts`, `tests/scenarios/review-release.test.ts` and `tests/scenarios/review-resolve.test.ts` pin a sentence and the last two paragraphs of Ship gates. `tests/infra/github-ship-account.test.ts`, lines 113 to 151, shows the order the three sentences state, one test for each earlier rule. [R1] [R2] [R3] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes, which holds the prose and module-map tests that read the two files. [dod arm 1] [dod arm 2]
depends_on: []
budget: 10
tdd: false
sweep: "Issue 656, main at 9085a64b. Since PR 653 `classifyShipOutput` reads `[SHIP-GH-UNAVAILABLE]` first (`src/delivery/ship.ts:273`), then the `[SHIP-EFFECT-UNKNOWN]` line (`:280-281`), the exit-0 contract (`:286`), the whole-receipt timeout (`:293`), the saga leg report (`:296`) and the map (`:306`). `git grep -n -E 'before every other|every other sentinel|read first|read before' -- docs/ARCHITECTURE.md docs/OPERATIONS.md` finds nine lines; four state that order, and the other five (`docs/ARCHITECTURE.md:14` and `:237`, `docs/OPERATIONS.md:313`, `:577` and `:651`) are about other reads. `docs/ARCHITECTURE.md:236` says the `[SHIP-EFFECT-UNKNOWN]` line is read before every other sentinel and its list has no `[SHIP-GH-UNAVAILABLE]` (R1, R2). `docs/OPERATIONS.md:809`, which the issue does not name, says the same line is read before every other rule (R3). `docs/OPERATIONS.md:807`, the paragraph of T0-SHIP-AUTH-EXIT-CODE, states the order as the code has it. `docs/OPERATIONS.md:168`, the issue's line 164, holds and stays (non_goals). `git grep -n -E 'every other sentinel|its line the detail|before every other rule|whatever the exit code|classifies output with' -- tests` finds three lines and no pin of the three sentences this card changes: a describe title (`tests/infra/github-ship-account.test.ts:113`) and two sentences about providers (`tests/surface/pre-review.test.ts:1299`, `tests/surface/providers.test.ts:182`). The 97 test files that read either document or run the worktree sweep passed on a prototype of the three sentences at 45877575 (2231 tests, 0 fail, 13 skipped). Overlap: a card for issue 655, in draft on 2026-11-29 and not registered at 9085a64b, rewrites the one line of the paragraph at `docs/OPERATIONS.md:807`; one blank line lies between it and line 809. The todo cards T1-SHIP-PUBLISH, T1-SHIP-PUBLISH-WIRE and T1-SHIP-SCAN also list both documents; T1-SHIP-PUBLISH adds text to the Ship path adapters list, which holds line 236, and to Ship gates, and states that `SENTINEL_MAP` and `classifyShipOutput` stay as they are, so the three sentences of this card stay true beside it. The second card to ship syncs its base and reruns its DoD."
forbid:
  - network
  - "any change under `src/`, `tests/`, `templates/` or `.claude/`"
non_goals:
  - "the sentence of `docs/OPERATIONS.md` that ends `the whole-receipt timeout are read first, unchanged.` (line 168, the T0-SHIP-SAGA-LEG paragraph): it says the three rules are read before the saga leg report, which holds, and `tests/infra/ship.test.ts:698` pins it, so it stays byte for byte"
  - "the paragraph of `docs/OPERATIONS.md` that starts `The account lookup of the GitHub ship` (line 807), which states the order as the code has it"
  - "the entry of card T0-SHIP-TIMEOUT in `CHANGELOG.md` (line 135), which says `before every other rule`: it records that card as it merged"
  - "a changelog fragment: no behaviour changes"
hygiene: "Docs only, no RED. Before the first R3 each of the three sentences is read against `src/delivery/ship.ts:265-314`, clause by clause (lessons of 2026-11-11, T0-AUDIT-DOC-TRUTH and T0-RELEASE-REPORT-STEP), and the `-U0` diff of each file is read (item 4; lesson of 2026-11-29, T0-CLOSE-LEFTOVER-DIR). No test reads the three sentences, so they are reviewer-verified (lesson of 2026-11-07, T0-CARD-SHORT). Run `npm run check` once before the first R3, because more than 80 test files read `docs/OPERATIONS.md` and 38 read `docs/ARCHITECTURE.md` (lesson of 2026-11-11, T0-RELEASE-OP-REISSUE)."
doc_sync: none
---

# T0-SHIP-READ-ORDER-DOC

## Deliverable
Issue 656. The two documents state the order `classifyShipOutput` has had since PR 653: a `[SHIP-GH-UNAVAILABLE]` line is read first and the `[SHIP-EFFECT-UNKNOWN]` line next. Three statements change in two lines, `docs/ARCHITECTURE.md:236` and `docs/OPERATIONS.md:809`. No code and no test changes.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/ship.test.ts tests/infra/github-ship-account.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/review-release.test.ts tests/scenarios/review-resolve.test.ts
```
- Expected exit code: 0
