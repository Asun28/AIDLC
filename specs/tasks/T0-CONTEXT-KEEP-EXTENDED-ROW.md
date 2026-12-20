---
id: T0-CONTEXT-KEEP-EXTENDED-ROW
title: "A shortened Order of work section also keeps a lettered or parenthesised own row (issue 1239)"
status: todo
branch: T0-CONTEXT-KEEP-EXTENDED-ROW
worktree: D:\wt\AIDLC\T0-CONTEXT-KEEP-EXTENDED-ROW
allow_paths:
  - src/loop/context-pack.ts
  - tests/core/context-pack.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CONTEXT-KEEP-EXTENDED-ROW.md
  - specs/tasks/T0-CONTEXT-KEEP-EXTENDED-ROW.md
dod_command: npm run typecheck && node --test tests/core/context-pack.test.ts tests/scenarios/context-pack.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
acceptance:
  - 1. `tests/core/context-pack.test.ts`, test `T0-CONTEXT-KEEP-EXTENDED-ROW acceptance 1`. A cut unfenced own row `42a. T1-X:`, `42a. T1-X (successor ...):`, `42. T1-X (replaces T1-W):` or `42. T1-X (replaces T1-W; owner:` continued on the next line leaves the heading, the next lines that fit, `[...]` and the row's first line. RED on 7c5cf550. [dod arm 2]
  - 2. Same test file, test `T0-CONTEXT-KEEP-EXTENDED-ROW acceptance 2`. The section stays the longest prefix for `42a. T1-X-2 (successor of T1-X):`, `42. T1-X and T1-Y in parallel.`, `42aa. T1-X:`, a fenced `42a. T1-X:`, and `42. T1-X:` beside `42a. T1-X (retry):`. [dod arm 2]
  - 3. Both tests check each pack's UTF-8 JSON bytes against the budget, intact `acceptance` and `truncated` `{ lessons: 1, plan: true }`. No existing test line changes (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [dod arm 2]
  - 4. Reviewer-verified against the diff. Only the row expression of the T0-CONTEXT-KEEP-CARD-ROW row search changes. [dod arm 2]
  - 5. Attempt evidence. Each mutant alone fails item 1 or 2: no letter, several letters, `:` only, any text after a space, `):` required on the same line, a sibling id prefix, the id anywhere, fence ignored, first of several rows.
  - 6. Reviewer-verified against the diff. The docs/OPERATIONS.md paragraph `Order of work row` states (a) the optional lowercase letter; (b) `:` or ` (` after the id; (c) that a line led by another id is no row of the card. The changelog fragment is one line. [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CONTEXT-KEEP-CARD-ROW]
budget: 40
tdd: true
sweep: "Survey of the 185 `#order-of-work` cards on 7c5cf550: the widened match gives 87 cards one row, the original 67 included. The 20 new rows, in 9 plans, are 11 lettered and 9 with ` (` only. Replay: all 185 packs are byte-identical. Three cut packs have a new row outside the prefix that does not fit after the heading and `[...]`; two hold their lettered row already."
forbid: [network, credentials]
non_goals:
  - "other text after the id, two or more letters, a bullet or a table row: no row"
  - "a row's continuation lines, as for the literal form"
  - "rewriting plans into the literal form"
hygiene: "Prototype on 7c5cf550, 23 lines. Evidence: _local/orch-2026-12-19/issue-1239/."
doc_sync: "docs/OPERATIONS.md:150. docs/ARCHITECTURE.md:50 stays true."
---

# T0-CONTEXT-KEEP-EXTENDED-ROW

Issue: 1239

## Deliverable
A shortened Order of work section also keeps a lettered own row (`3a. T1-X:`) or one with ` (` after the id.

## Shared hunks
Only OPERATIONS.md is shared, and this card changes its :150 alone. `aidlc cards impact --worktree` names T0-ARC-MISSING-MERGED-DEPENDENCY (:239), T0-CHECK-RUN-LIST-COMPLETE (:937) and the T1-R3-PANEL cards (R3 sections).

## Size estimate
The issue names no cap, so the card PR, run records included, stays at most 99 lines by `git diff --numstat`. The card is registered first, so the PR changes this file by run records only. The prototype's 23 lines leave 76 for run records and any R3 repair. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/context-pack.test.ts tests/scenarios/context-pack.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 and 7 pass; on 7c5cf550 items 1 and 2 fail.

## PR summary
### What
A context pack that shortens an Order of work section now also keeps a lettered own row (`3a. T1-X:`) or a row with ` (` after the id.

### Why / Intent
Issue 1239: plans use rows such as `5a. T1-X (successor of T1-W):`, and the T0-CONTEXT-KEEP-CARD-ROW match missed them. Rewriting plans into the literal form was not taken.

### How / Behaviour
`contextPack` in `src/loop/context-pack.ts` widens one row expression to `/^\d+[a-z]?\. ([^\s:]+)(?::| \()/`. The id must still equal the row's leading id. The fence rule, the one-row rule and the byte budget are unchanged.

### System impact
Packs of plans without such rows are byte-identical: a replay over the 185 Order of work cards shows no change.
CLI/API/state compatibility: Not applicable: no command, option, key or stored record changes.
Performance and resource lifetime: Not applicable: one regular expression per plan line, as before.
Concurrency and locking: Not applicable: the pack is a pure function.

### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: plan text; the expression has no nested quantifier.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.

### Tests and review
Two tests in `tests/core/context-pack.test.ts` have one subtest per row form.
Failure cases: a successor id, other text after the id, two letters, a fenced row and a second row keep the prefix.
Evidence and verification limits: the DoD passed on Windows 11, Node 22. CI runs the full suite.

### Risk
Low: one expression changes, and existing packs are unchanged.
Failure and detection: a wrong row would show as a wrong `planSection` in the pack.
Rollback and state recovery: revert the commit. No state is left behind.

### Ownership
Card T0-CONTEXT-KEEP-EXTENDED-ROW, goal g-20261220015526-67e79f, issue 1239.

### Docs
docs/OPERATIONS.md, paragraph `Order of work row`, and the changelog fragment.

## Attempt evidence
RED: commit 18005613. All four item 1 subtests and the second-row subtest of item 2 failed with ERR_ASSERTION on the base.

| Item | Proof | Result |
|---|---|---|
| 1 | `context-pack.test.ts` `acceptance 1`, 4 subtests | pass |
| 2 | `context-pack.test.ts` `acceptance 2`, 5 subtests | pass |
| 3 | both tests: `trimmed` checks bytes, `acceptance`, `truncated`; tests diff adds lines only | pass |
| 4, 6 | diff: one expression, the comment, the paragraph, a one-line fragment | reviewer |
| 5 | guard sweep below | pass |
| 7 | `npm run typecheck` | pass |

Guard sweep, each mutant alone: N1 no letter, N3 `:` only, N5 sibling prefix, N6 id anywhere fail items 1 and 2. N9 `):` on the same line fails item 1. N2 several letters, N4 any text after a space, N7 fence ignored, N8 first of several rows fail item 2.
