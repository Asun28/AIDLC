---
id: T0-SHIP-VERDICT-SHA
title: "The GitHub ship needs a verdict whose `sha` is the HEAD of the worktree"
status: todo
branch: T0-SHIP-VERDICT-SHA
worktree: D:\wt\AIDLC\T0-SHIP-VERDICT-SHA
allow_paths:
  - src/delivery/github-ship.ts
  - src/loop/card-ship-result.ts
  - tests/infra/pr-summary.test.ts
  - tests/scenarios/review-block.test.ts
  - .claude/skills/aidlc-loop/card-loop.md
  - templates/claude/skills/aidlc-loop/card-loop.md
  - docs/OPERATIONS.md
  - changelog.d/T0-SHIP-VERDICT-SHA.md
  - specs/tasks/T0-SHIP-VERDICT-SHA.md
dod_command: npm run typecheck && node --test tests/infra/pr-summary.test.ts tests/infra/github-ship.test.ts tests/scenarios/review-block.test.ts tests/scenarios/dry-run-review-gate.test.ts tests/surface/templates.test.ts tests/surface/mirror.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE `github.requireVerdict` is true, IF the `sha` of a pass verdict is not equal to the HEAD of the worktree, THEN the GitHub ship shall end with `[R3-STALE-VERDICT-SHA]` before it pushes. An absent, null or empty `sha` is not equal, and the line names it `(none)`.
  - R2. The checks before that one shall stay as on 1817ae59. A missing verdict and an unfinished review end the ship with `[R3-NO-VERDICT-JSON]`. A block for the HEAD, or one that names no `sha`, ends it with `[R3-SPEC-BLOCK]`.
  - R3. WHEN a ship ends as `review-no-verdict` and the verdict file holds a completed pass that names no `sha`, `applyShipResult` shall treat it as a no-verdict, as it does a pass for another commit. So a ship that is no CI resume records it and offers the retry that is left. Each other verdict shall be recorded as on 1817ae59.
  - R4. The last line of the pull request text shall say `Formal review` passed only for a pass whose `sha` is the HEAD and whose review completed.
  - R5. WHERE `github.requireVerdict` is false, the ship shall go on without a verdict for the HEAD, as on 1817ae59.
  - R6. `docs/OPERATIONS.md` shall state R1 at `github.requireVerdict` and R4 at "Pull request text". Both copies of `card-loop.md` shall say in the `Review` bullet that `sha` is the HEAD.
  - R7. `changelog.d/T0-SHIP-VERDICT-SHA.md` shall state R1 and R3, that `aidlc review r3` writes the `sha` of the candidate when the reviewer names none, and that a verdict file written by hand names it.
acceptance:
  - "1. tests/infra/pr-summary.test.ts :: `T0-SHIP-VERDICT-SHA acceptance 1`: a pass whose `sha` is absent, empty, null, another commit and the first 12 characters of the HEAD each gives `review-no-verdict`, the whole line and no `git push`. A block without a `sha` gives `review-blocked` and no `git push`. [R1] [R2] [dod arm 2]"
  - "2. tests/scenarios/review-block.test.ts :: `T0-SHIP-VERDICT-SHA acceptance 2`: the directive, the recorded outcomes and the named run status of a card, in six rows. After a ship that ends as `review-no-verdict`, a pass for no commit, for an empty `sha`, for another commit, and an unfinished one with `run_status` `timeout` each give `ship` and one no-verdict, then `stop` and two. A pass for the candidate gives `stop` and a pass. After a merged ship, a pass for no commit gives `close` and a pass. [R3] [dod arm 2]"
  - "3. tests/infra/pr-summary.test.ts :: `T0-PR-SUMMARY: the GitHub ship`, acceptance 5. The table of verdicts that are no pass, run with `requireVerdict` false, gains a pass without a `sha`. The two cases with `requireVerdict` true and a verdict that names no commit move to acceptance 1, where each is a refusal. [R4] [R5] [dod arm 2]"
  - "4. tests/infra/github-ship.test.ts, tests/scenarios/dry-run-review-gate.test.ts, tests/surface/templates.test.ts and tests/surface/mirror.test.ts pass with no line changed. [R2] [R5] [R6] [dod arm 2]"
  - "5. Attempt evidence: each mutant alone fails a test of 1 to 4: an absent `sha` accepted; an empty one accepted; the start of the HEAD accepted; the `sha` not read; the rule applied with `requireVerdict` false; the line without `(none)`; a block without a `sha` read as stale; the refusal after the push; the text line accepting a pass without a `sha`, or for another commit; the ledger counting a refused pass without a `sha`, or with an empty one; the ledger reading as no verdict a refused pass for the candidate, or a pass without a `sha` after a merge; an unfinished pass losing its run status. [R1] [R2] [R3] [R4] [R5]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R6 and R7, and the comment above the text line in src/delivery/github-ship.ts. [R6] [R7] [dod arm 2]"
  - "7. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate before SHIP, the check of `.claude/skills/verify-card-run-writes/SKILL.md`. [R3]"
depends_on: []
budget: 85
tdd: true
sweep: "`git grep -n 'verdict.sha' -- src/delivery/github-ship.ts` on 1817ae59: three readers, the block line, the stale line and the text line. The block line stays (R2). `git grep -n 'classifyVerdict(' -- src`: after a ship, `applyShipResult` alone classifies the verdict file. `bindVerdict` gives a formal review the `sha` of the candidate when the reviewer names none, and a ruling writes it itself."
forbid:
  - a change of the verdict schema or of a reviewer prompt
non_goals:
  - "the scaffold ship path, whose own script reads the verdict file"
  - "`REVIEW.md` and the reviewer agent: a reviewer that answers through a schema gives no `sha`, and the loop binds it"
doc_sync: "docs/OPERATIONS.md, two sentences, and both copies of card-loop.md (R6). docs/ARCHITECTURE.md already says that the verdict is bound to the candidate. At CLOSE, move the Sync commit of `.claude/skills/verify-card-run-writes/SKILL.md` to the merge commit: in sync, since the change adds, moves and removes no card-run write and no journal append."
---

# T0-SHIP-VERDICT-SHA

## Deliverable
With `github.requireVerdict` on, a ship pushes and merges only with a verdict for exactly the commit that it ships.

## Decisions
- One comparison, `v.verdict?.sha !== head`, holds the rule. It also covers a value of another type.
- The ledger follows the ship. `classifyVerdict` stays as it is, because it also reads the verdicts of ships that need none (R5). `applyShipResult` knows the outcome of the ship, so the condition stands there.
- The text line reads the same rule, so its comment names one condition.
- `card-loop.md` has a cap of 6500 bytes, and the new bullet is one byte longer than the old one. The two copies stay identical.

## Effect on a user
A card that runs through `aidlc review r3` sees no change when its reviewer names the candidate or no `sha` field. In a repository with an empty `formalReview.command`, a session writes `.review/<branch>.json` itself. That file holds `"sha": "<HEAD>"`, else the ship ends before it pushes.

## Contract change
Two cases of `T0-PR-SUMMARY` acceptance 5 become stricter: the expected result is a refusal. No other expectation of the base changes.

## RED
On the base, these assertions fail: the outcome in acceptance 1, the directive and the recorded outcomes in acceptance 2, and the last line of the text in acceptance 3.

## Order
This card waits for no card. It shares `docs/OPERATIONS.md`, in other paragraphs, with T0-AUDIT-LOST-RECORDS, T0-WEB-LISTED-RELEASES, T0-PROD-GATE-LONG-LINE and T0-SHIP-GITLEAKS.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | tests/infra/pr-summary.test.ts, the six tests `T0-SHIP-VERDICT-SHA acceptance 1` | the rows for an absent, an empty and a null `sha` fail at 8578bd1b on the outcome; all six pass with the change |
| 2 | tests/scenarios/review-block.test.ts, the ten tests `T0-SHIP-VERDICT-SHA acceptance 2` | the rows for no commit and for an empty `sha` fail at 8578bd1b on the directive and the outcomes; the other rows pass there and with the change, as R3 asks. Four rows go beyond the six. A refused block that names no `sha`, and one that holds only a question, hold the last sentence of R3. A refused pass with a quota word in the ship output (F1 of R3 decision 1) fails at 3a36cc04, and one after a ship that recorded the pass and stopped before the gate (F2 of R3 decision 3) fails at f1250d8d; both pass with the repair |
| 3 | tests/infra/pr-summary.test.ts, `T0-PR-SUMMARY: the GitHub ship`, acceptance 5 | fails at 8578bd1b on the last line of the text, passes with the change |
| 4 | the four test files of the item, not in the diff | pass |
| 5 | the mutants of the item, each alone on a copy of the tree, run with pr-summary, review-block and github-ship tests | each fails a test of items 1 to 4, and so do the mutants of the two repairs; the copy without a mutant passes alone in three of three runs. Beside three mutants it failed once, in `T0-CI-RED-LOGS-BOUNDS acceptance 4`, which reads nothing that this card changes; no mutant is counted on that test. One more mutant, a null `sha` accepted, is equivalent: the reader of the verdict file turns null into an absent `sha` |
| 6 | tests/surface/changelog-fragments.test.ts and the texts in the diff | passes; the texts state R6 and R7 |
| 7 | `node --test tests/scenarios/fault-points.test.ts` at 89f852a6, whose code is that of the candidate | exit 0, 51 of 51 pass |
