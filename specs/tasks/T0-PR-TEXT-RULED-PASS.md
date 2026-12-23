---
id: T0-PR-TEXT-RULED-PASS
title: "The pull request text of a commit whose review block a ruling lifted says so in place of `Formal review: pass` (issue 1513)"
status: merged
branch: T0-PR-TEXT-RULED-PASS
worktree: D:\wt\AIDLC\T0-PR-TEXT-RULED-PASS
allow_paths:
  - src/delivery/github-ship.ts
  - src/delivery/ship.ts
  - src/loop/card-ship.ts
  - tests/infra/pr-summary.test.ts
  - tests/scenarios/review-rule-ship.test.ts
  - changelog.d/T0-PR-TEXT-RULED-PASS.md
  - specs/tasks/T0-PR-TEXT-RULED-PASS.md
dod_command: npm run typecheck && node --test tests/infra/pr-summary.test.ts tests/infra/github-ship.test.ts tests/infra/github-ship-publish.test.ts tests/scenarios/review-rule-ship.test.ts tests/surface/pr-template.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN HEAD is the candidate whose review block a ruling lifted, and the verdict document is a pass for HEAD, the ship shall end each text it generates from a summary with `Card: <card path>. Formal review: block, lifted by the owner's ruling.`
  - R2. `shipWroteBody` shall also return true for a text whose last line is the line of R1, for the card paths it accepts today.
  - R3. WHEN no ruling lifted a block of the candidate, or HEAD is another commit than the candidate, or the verdict document is no pass for HEAD, the generated text shall stay as it is.
  - R4. `changelog.d/T0-PR-TEXT-RULED-PASS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. tests/infra/pr-summary.test.ts :: `T0-PR-TEXT-RULED-PASS`, acceptance 1 (a new pull request, and an open one whose text the ship wrote) [R1] [dod arm 2]
  - 2. Same file :: `T0-PR-SUMMARY-REUSED`, acceptance 1, with rows for the line of R1 on the default, the configured and the earlier card path [R2] [dod arm 2]
  - 3. Same file :: `T0-PR-TEXT-RULED-PASS`, acceptance 2 (a ruled candidate, and a true pass for another commit that is HEAD: the text keeps the pass) and acceptance 3 (no document, another commit, a failed review, and a document that names a ruling itself), and every earlier assertion of the file unchanged [R1] [R3] [dod arm 2]
  - 4. tests/scenarios/review-rule-ship.test.ts :: `T0-PR-TEXT-RULED-PASS acceptance 4` (the ship request of a ruled candidate, and of one that a reviewer passed) [R1] [R3] [dod arm 2]
  - 5. Attempt evidence: each mutant alone fails a test of 1 to 4: the text ignores the ruling; `shipWroteBody` without the line of R1; the ruling read without the pass for HEAD; the candidate not compared with HEAD; the request never, or always, names a ruling. [R1] [R2] [R3]
  - 6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R4. [R4] [dod arm 2]
depends_on: []
parallelizable_with: []
budget: 85
tdd: true
diagnosis:
  root_cause: "The gate writes a ruling to `.review/<card>.json` as a pass, and `GitHubShipPath.run` takes the review word of the text from that document alone. The ship request does not say that the pass is a ruling."
  same_class: "`git grep -n 'Formal review:' -- src` finds the review text in src/delivery/github-ship.ts only. The scaffold path writes no such text and the dry-run path opens no pull request."
sweep: "`git grep -nE '(prBody|prSummaryBody|shipWroteBody)\\(' -- src` on c16f2b20: src/delivery/github-ship.ts, and src/loop/card-attempt.ts, which reads only the reason of a refused summary."
forbid:
  - "a change to a gate condition, an outcome, or the calls of the ship other than their text and the edit that a changed text needs"
non_goals:
  - "the fixed line of a card without a summary, which names no review result"
  - "the text of a merged pull request, a text that a person wrote, and a text whose edit fails: the ship keeps them as before"
  - "the draft text of `publish`, which is written before the review"
  - "the guide text of docs/OPERATIONS.md and docs/ARCHITECTURE.md, which T0-REVIEW-FIXES-DOCS updates"
doc_sync: "docs/OPERATIONS.md and docs/ARCHITECTURE.md, by T0-REVIEW-FIXES-DOCS"
---

# T0-PR-TEXT-RULED-PASS

Issue: 1513

## Deliverable
A pull request whose review block a ruling lifted states the block and the ruling in its last line.

## Decision
The card run is the source: `ruledPass` finds the ruling of the candidate, and the ship request passes it on. The verdict document is not the source, because a reviewer of the ship path can write one. The ship compares the candidate with HEAD itself: only a CI resume does so today, and `movedHead` lets a ruled candidate pass.

## RED
On the base the new tests and the new rows fail: the text says `Formal review: pass.`, `shipWroteBody` returns false for the line of R1, and the request of a ruled candidate has no field for it.
