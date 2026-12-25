---
id: T0-EMPTY-VERDICT-SHA
title: "A verdict with an empty `sha` binds to the candidate, as one without a `sha` does"
status: todo
branch: T0-EMPTY-VERDICT-SHA
worktree: D:\wt\AIDLC\T0-EMPTY-VERDICT-SHA
allow_paths:
  - src/core/review-policy.ts
  - tests/core/verdict-binding.test.ts
  - tests/scenarios/r3-binding.test.ts
  - changelog.d/T0-EMPTY-VERDICT-SHA.md
  - specs/tasks/T0-EMPTY-VERDICT-SHA.md
dod_command: npm run typecheck && node --test tests/core/verdict-binding.test.ts tests/scenarios/r3-binding.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the `sha` of a reviewer's verdict is empty, `bindVerdict` shall treat it as an absent one. It takes the `sha` of the candidate, and with none there the copy has no `sha` key.
  - R2. Each other `sha` shall stay as the reviewer gave it. So a verdict for another commit stays the no-verdict `stale verdict sha`, and `aidlc review r3` publishes no document for it.
  - R3. WHEN `aidlc card next` reaches the ship step and the published document of the recorded pass has an empty `sha`, it shall write the document again with the `sha` of the candidate.
  - R4. `changelog.d/T0-EMPTY-VERDICT-SHA.md` shall state R1 for `aidlc review r3`, R3, and that a verdict for another commit stays refused.
acceptance:
  - "1. tests/core/verdict-binding.test.ts :: `T0-EMPTY-VERDICT-SHA acceptance 1`: the bound `sha` and the result of `staleVerdict` for a pass and a block with four values. An empty `sha` gives the candidate and no stale result. Another commit, one space and the start of the candidate's `sha` each stay and give `stale verdict sha`. [R1] [R2] [dod arm 2]"
  - "2. tests/scenarios/r3-binding.test.ts :: `T0-EMPTY-VERDICT-SHA acceptance 2`: a formal review of the card runner, fresh and from a retained envelope. A pass with an empty `sha` publishes `.review/<card>.json` with the `sha` of the candidate. After an empty `sha` is put into that file, `next` writes the candidate's again. The retained envelope keeps the empty value, so there the repair itself binds it. A pass for another commit publishes no file. [R1] [R2] [R3] [dod arm 2]"
  - "3. The other tests of both files pass. One expectation changes, see Contract change. [R1] [R2] [dod arm 2]"
  - "4. Attempt evidence: each mutant alone fails a test of 1 to 3: an empty `sha` kept; the candidate's `sha` in place of each value; a value of spaces read as empty; the start of the candidate's `sha` accepted; the `sha` key kept with no value; the repair without `bindVerdict`; the retained envelope without `bindVerdict`. [R1] [R2] [R3]"
  - "5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R4 and the comment above `bindVerdict`. [R4] [dod arm 2]"
depends_on: []
budget: 54
tdd: true
sweep: "`git grep -n 'bindVerdict(' -- src` on 7b3d722f: four callers, the fresh review and the retained envelope in `src/loop/card-formal-review.ts`, the repair of the published document in `src/loop/card-formal-gate.ts`, and the reviewer bench in `src/review/bench.ts`. All four take the rule from the one line. `staleVerdict` calls an empty `sha` not stale, so the base records the pass and publishes the empty value. The reviewer's own file, `<stem>.json` of `src/review/pre-review.ts`, keeps the empty value. The one reader that decides from it, the repair, binds it."
forbid:
  - "a change of `staleVerdict`, `classifyVerdict` or the GitHub ship"
  - a change of the verdict schema or of a reviewer prompt
non_goals:
  - "an empty `branch`: it stays a no-verdict, `stale verdict branch`"
  - "a verdict file that a session writes by hand where `formalReview.command` is empty: the ship still refuses an empty `sha` there"
  - "the documentation point of issue 1600: docs/OPERATIONS.md already holds it on 7b3d722f"
doc_sync: "none. docs/OPERATIONS.md says at `github.requireVerdict` what the ship does with an empty `sha`, and that stays true. Its paragraph on the stale binding names no rule for an absent or empty `sha`. No covered file of `.claude/skills/verify-card-run-writes/SKILL.md` changes."
---

# T0-EMPTY-VERDICT-SHA

## Deliverable
Issue 1600. A formal review whose reviewer answers `"sha": ""` publishes a verdict for the candidate that it reviewed, so the GitHub ship accepts its pass. A reviewer that answers through the verdict schema gives no `sha`, so only another reviewer can send an empty one.

## Decision
The issue names two rules. This card binds an empty `sha` as an absent one.
- It is one operator in one function, and the four callers follow. The other rule needs a new case in `staleVerdict`.
- An empty value names no commit, as an absent one does. The loop started the review for this candidate, and it binds an absent `sha` for that reason.
- The other rule spends a finished review: the ledger counts a no-verdict, and the same reviewer can give the same answer at the retry.
- A pass that is already recorded with an empty `sha` becomes usable through R3, while its run is not stopped. The other rule leaves it refused.

## Contract change
`T0-BIND-VERDICT-SHA-OPTIONAL acceptance 1` expects that an empty `sha` stays when there is no candidate `sha`. It now expects no `sha` key. No scenario through the runner reaches that case (sweep of that card).

## RED
On the base, acceptance 1 fails at the bound `sha` of the first row, acceptance 2 at the published `sha`, and the changed expectation at its last assertion.

## Order
This card waits for no card and shares no file with T0-AUDIT-LOST-RECORDS, T0-AUDIT-LOST-OPERATIONS, T0-WEB-LISTED-RELEASES, T0-PROD-GATE-LONG-LINE or T0-HOOK-LOAD-FAILURE-EXIT.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | tests/core/verdict-binding.test.ts, `T0-EMPTY-VERDICT-SHA acceptance 1` | fails at 83e954fb on the bound `sha` of the first row; passes with the change |
| 2 | tests/scenarios/r3-binding.test.ts, `T0-EMPTY-VERDICT-SHA acceptance 2` | fails at 83e954fb on the published `sha`; passes with the change |
| 3 | the other six tests of both files | at 83e954fb only the changed expectation of `T0-BIND-VERDICT-SHA-OPTIONAL acceptance 1` fails; all six pass with the change |
| 4 | the seven mutants of the item, each alone on a copy of the tree, run with both test files | each fails one to six tests, each on an assertion; the copy without a mutant passes 8 of 8 |
| 5 | tests/surface/changelog-fragments.test.ts and the texts in the diff | passes; the changelog line and the comment above `bindVerdict` state the rule |
