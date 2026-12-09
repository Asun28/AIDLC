---
id: T0-TEXT-TABLE-DELIM-INDENT
title: "`segment` of the text audit ends a list at a table delimiter row indented less than the item content, as it does at a header or body row"
status: merged
branch: T0-TEXT-TABLE-DELIM-INDENT
worktree: D:\wt\AIDLC\T0-TEXT-TABLE-DELIM-INDENT
plan_ref: plans/agent-text-audit.md#order-of-work
allow_paths:
  - eval/text-ablation/scripts/inventory.ts
  - tests/surface/text-inventory.test.ts
  - changelog.d/T0-TEXT-TABLE-DELIM-INDENT.md
  - specs/tasks/T0-TEXT-TABLE-DELIM-INDENT.md
dod_command: npm run typecheck && node --test tests/surface/text-inventory.test.ts tests/surface/changelog-fragments.test.ts && node eval/text-ablation/scripts/inventory.ts check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the delimiter row of a table that starts in a list item is indented less than the item content, `segment` shall end the list, as it does for a header or body row indented less than the content.
  - R2. `node eval/text-ablation/scripts/inventory.ts check` shall exit 0 with `eval/text-ablation/files.csv` unchanged.
  - R3. `changelog.d/T0-TEXT-TABLE-DELIM-INDENT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/text-inventory.test.ts`, new test. `'- Item.\n  A | B\n--- | ---\n  1 | 2\n\n  ~~~\nOutside. More.\n'` gives 3 (RED on main, 5). The same text with the delimiter row indented two spaces gives 5, so a delimiter row at the content indentation keeps the list. [R1] [dod arm 2]
  - 2. Every earlier test of the file passes with no line changed, among them the `segment` fixtures of T1-TEXT-INVENTORY-FRAME and T0-TEXT-SEGMENT-NESTED. [R1] [dod arm 2]
  - 3. `inventory.ts check` exits 0. `files.csv` is outside `allow_paths`, so arm 3 proves that the new `segment` gives every whole-file `units` value of `files.csv` at the audit base. [R2] [dod arm 3]
  - 4. `tests/surface/changelog-fragments.test.ts` passes, and the line states the deliverable (reviewer-verified). [R3] [dod arm 2]
  - 5. The typecheck is clean. [R1] [dod arm 1]
depends_on: []
budget: 10
tdd: true
diagnosis:
  root_cause: "The table branch of `segment` (`inventory.ts:205`) checks `ind(line) >= content` for the header row and each body row in its loop, but the loop starts after the delimiter row, so no check reads the delimiter row's indentation."
  same_class: "The other container checks of `segment` read each line they pass: the check before each line (`:174`) and the fence branch (`:188`, `:195`). The table loop consumes the delimiter row with `i++`, so `:174` never reads it; the table branch is the only one that skips a line."
sweep: "Main 772b6b81. R3 finding F1 of T0-TEXT-SEGMENT-NESTED (candidate 32fefbd4), deferred to issue 961 by the owner on 2026-12-09. `git grep -n 'list &&=' -- eval/text-ablation/scripts/inventory.ts` gives :205 (header row) and :209 (body rows). Prototype in a scratch worktree: the one-line fix `list &&= ind(line) >= content && ind(next.line) >= content` gives 3 for the issue input, 5 for the control, and `check` reports 0 problems before and after."
forbid: [network, a change to an agent-facing file, a change under src/, a change to eval/text-ablation/files.csv]
non_goals:
  - "a CommonMark parser, or any nested form no finding names; the doc comment of `segment` already states that their count is approximate"
  - "a change to `files.csv`, `STATE.md`, `inventory.csv`, `inventory.d/` or any T1-TEXT-CLASSIFY card"
hygiene: "Prototype `git diff --numstat`: inventory.ts 2, text-inventory.test.ts 2; with the fragment (1) the estimate is 5; budget 10. Mutants: drop the delimiter check (acceptance 1 gives 5); `>` for `>=` (the control gives 3). If the change moves any `units` value at the base, arm 3 fails and the card stops: report the moved rows to the owner; do not widen `allow_paths`. Lessons checked (docs/LESSONS.md, 2026-12-09)."
---

# T0-TEXT-TABLE-DELIM-INDENT

Issue: 961

## Deliverable
`segment` in `eval/text-ablation/scripts/inventory.ts` ends a list at a table delimiter row indented less than the item content.

## Context
Follow-up of T0-TEXT-SEGMENT-NESTED (issue 936), R3 finding F1, deferred by the owner on 2026-12-09. For the issue input, the delimiter row at column 0 leaves the list open. The fence after it then ends at `Outside. More.`, which counts as two more units: 5 in place of 3. The scan of the audit base found no such form, so no `units` value moves.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-inventory.test.ts tests/surface/changelog-fragments.test.ts && node eval/text-ablation/scripts/inventory.ts check
```
- Expected exit code: 0
- Assertion: item 1 passes, every earlier test passes, and `check` prints no problem line.

## Draft evidence
| Check | Result |
|---|---|
| Prototype test with the base `inventory.ts` (772b6b81) | not ok: actual `[5, 5]`, expected `[3, 5]` |
| Prototype test and file with the fix | pass 23, fail 0 |
| `check(root, dir)` with the base and with the fixed `segment` | 0 problems each |
| Codex agreement | round 1 AGREE (it also ran the `>` mutant: `[3, 3]`) |

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `text-inventory.test.ts` "T0-TEXT-TABLE-DELIM-INDENT acceptance 1": issue input gives 3, control with the delimiter row at two spaces gives 5. RED at 33dc0b3d: actual `[5, 5]`, expected `[3, 5]` | pass |
| 2 | The 22 earlier tests of `text-inventory.test.ts` pass; no earlier line changed (`git diff --numstat`: 2 added, 0 deleted) | pass |
| 3 | `node eval/text-ablation/scripts/inventory.ts check` exit 0, no problem line; `files.csv` unchanged | pass |
| 4 | Fragment is one line; `changelog-fragments.test.ts` passes | for R3 |
| 5 | `npm run typecheck` exit 0 (check:tree 269 of 269) | pass |

Guard sweep (each mutant restored from a copy outside the worktree):
| Guard | Loosened form | Result |
|---|---|---|
| `ind(next.line) >= content` | dropped | acceptance 1 fails: actual `[5, 5]` |
| `ind(next.line) >= content` | `>` for `>=` | acceptance 1 fails: actual `[3, 3]` |

DoD: `npm run typecheck && node --test tests/surface/text-inventory.test.ts tests/surface/changelog-fragments.test.ts && node eval/text-ablation/scripts/inventory.ts check`, exit 0; TAP 27 tests, 27 pass, 0 fail.
