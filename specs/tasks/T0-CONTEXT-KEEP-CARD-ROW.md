---
id: T0-CONTEXT-KEEP-CARD-ROW
title: "A context pack that shortens an Order of work plan section keeps the card's own row whole (issue 1199)"
status: todo
branch: T0-CONTEXT-KEEP-CARD-ROW
worktree: D:\wt\AIDLC\T0-CONTEXT-KEEP-CARD-ROW
allow_paths:
  - src/loop/context-pack.ts
  - tests/core/context-pack.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CONTEXT-KEEP-CARD-ROW.md
  - specs/tasks/T0-CONTEXT-KEEP-CARD-ROW.md
dod_command: npm run typecheck && node --test tests/core/context-pack.test.ts tests/scenarios/context-pack.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
acceptance:
  - 1. `tests/core/context-pack.test.ts`, test `T0-CONTEXT-KEEP-CARD-ROW acceptance 1`. When the `plan_ref` anchor is `order-of-work` and the prefix would cut the one `<n>. <card id>:` row outside fenced code, the section is the heading, the next complete lines that fit, `[...]` and the row. RED on abc7afb2. [dod arm 2]
  - 2. Same file, test `T0-CONTEXT-KEEP-CARD-ROW acceptance 2`. The section stays the longest prefix for a sibling `T1-X-2` row alone, two rows, a fenced row, a row that does not fit after the heading and `[...]`, a row the prefix holds whole, and another anchor. [dod arm 2]
  - 3. Both tests check each trimmed pack: UTF-8 JSON bytes within the budget, intact `acceptance`, and `truncated` `{ lessons: 1, plan: true }`. A pack that fits equals the expected JSON byte for byte. No existing test line changes (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [dod arm 2]
  - 4. Reviewer-verified against the diff. `loadContextPack` and the row search read fences through one regex and one close rule (`FENCE_DELIMITER`, `fenceAfter`). The row search runs after the mandatory-field check, so that error is unchanged. The fenced-heading test of tests/scenarios/context-pack.test.ts passes. [dod arm 2]
  - 5. Attempt evidence. Each mutant alone fails item 1 or 2: the anchor test, the one-row count, the fence check, the literal id, the cut check, the fit check of heading, marker and row, the kept line count, the fence close.
  - 6. Reviewer-verified against the diff. A docs/OPERATIONS.md paragraph after the pack budget paragraph states (a) the anchor and the cut condition; (b) the row form, outside fenced code, with the literal id; (c) the kept section and its marker; (d) the fallbacks to the prefix; (e) that other anchors and packs that fit are unchanged. The changelog fragment is one line that states the deliverable. [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CARD-CONTEXT-MINIMUM]
budget: 60
tdd: true
diagnosis:
  root_cause: "`contextPack` keeps only a code-point prefix of the plan section (src/loop/context-pack.ts:104-110 on abc7afb2), so a card row late in a long Order of work section falls outside it."
  same_class: "`git grep -n planSection -- src`: only `contextPack` shortens a plan section; `loadContextPack` (:150-168) selects it."
sweep: "Replay of `loadContextPack` on abc7afb2 over the 185 cards with `#order-of-work`: 13 packs cut the plan, 11 without the card's row. The prototype keeps the row for the 4 with the `<n>. <id>:` form, the issue's two among them. The other 172 packs are byte-identical."
forbid: [network, credentials]
non_goals:
  - "a row numbered with a letter (`3a.`) or with text between the id and `:` (`5a. T1-X (successor ...):`): the section keeps the prefix"
  - "lines after the row, a second marker or a summary: the section ends at the row"
  - "a pack field, lesson ranking, retrieval or a model call"
hygiene: "Prototype on abc7afb2: 50 lines by `git diff --numstat` with `git add -N` (context-pack.ts 23, test 24, docs 2, fragment 1). RED, DoD, 8 of 8 mutants, the replay and the merge with the issue 1198 prototype are in _local/orch-2026-12-19/issue-1199/. Lessons: T0-CARD-SIZE-PATHS, T0-EVAL-TRANSCRIPT-FIXTURES."
doc_sync: "docs/OPERATIONS.md gains a paragraph after :144. docs/ARCHITECTURE.md:10 ('then shortens the plan section') stays true."
---

# T0-CONTEXT-KEEP-CARD-ROW

Issue: 1199

## Deliverable
A context pack that shortens an Order of work plan section keeps the card's own row whole. The section holds the heading, the lines after it that fit, `[...]` and the row. Every other case keeps the longest prefix, as before.

## Shared hunks
T0-CARD-CONTEXT-MINIMUM (issue 1198) runs first. In src/loop/context-pack.ts it changes the import (:6), the signature (:88) and `const pack` (:96). This card changes the plan prefix search (:104-110), adds two constants before `sameIgnoringCase` (:115) and changes the fence branch of `loadContextPack` (:155-158). It appends to tests/core/context-pack.test.ts, which 1198 leaves as it is. In docs/OPERATIONS.md, 1198 adds a paragraph after :114 and this card one after :144. `git merge-file` of both prototypes on abc7afb2 is clean, and the typecheck and both DoD test sets pass on the merge. With both prototypes, a card at the 1198 limit packs to 8192 bytes with an empty plan section and no error.

## Size estimate
The issue caps the fix below 100 lines by `git diff --numstat`; this card counts its whole PR. The prototype has 50 lines outside the card file. The card is registered on main first, so the PR changes the card file by run records only. Run records and any R3 repair share the other 49 lines; recent card PRs wrote 38 to 73. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/context-pack.test.ts tests/scenarios/context-pack.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 and 7 pass; on abc7afb2 item 1 fails.

## PR summary
### What
A context pack that shortens an Order of work plan section keeps the card's own row whole.
### Why / Intent
Issue 1199: the code-point prefix cut a late card row, so the agent lost its own step.
### How / Behaviour
With anchor `order-of-work` and one unfenced `<n>. <card id>:` row the prefix would cut, the section is the heading, the lines that fit, `[...]` and the row. Otherwise the prefix stays.
### System impact
Only `contextPack` changes. `loadContextPack` shares one fence regex and close rule with the row search.
### Security
No new input, file read or command. Plan text stays JSON data.
### Tests and review
Two new tests in tests/core/context-pack.test.ts. Eight mutants each fail a test. R3 reviews the candidate.
### Risk
Low. Other anchors and packs that fit are byte-identical.
### Ownership
The aidlc loop, card T0-CONTEXT-KEEP-CARD-ROW.
### Docs
docs/OPERATIONS.md gains one paragraph. One changelog fragment.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | acceptance 1 test; RED on f3dc3fa0 (planSection prefix, not the row) | pass |
| 2, 3 | acceptance 1 and 2 tests | pass |
| 4 | tests/scenarios/context-pack.test.ts fenced-heading test; diff | pass |
| 5 | Guard sweep: M1 anchor, M2 one row, M3 fence, M4 literal id, M5 cut, M6 fit of heading+marker+row, M7 kept lines, M8 fence close; each KILLED | 8/8 |
| 6 | docs/OPERATIONS.md paragraph after the budget paragraph; fragment | done |
| 7 | `npm run typecheck` (DoD arm 1) | pass |
