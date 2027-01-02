---
id: T0-REPAIR-APPROACH-HINT
title: "After a second formal block in one file, the repair directive names the file and asks for another approach (issue 1648)"
status: todo
branch: T0-REPAIR-APPROACH-HINT
worktree: D:\wt\AIDLC\T0-REPAIR-APPROACH-HINT
allow_paths:
  - src/core/review-policy.ts
  - src/loop/card-act.ts
  - tests/scenarios/repair-check.test.ts
  - tests/surface/public-surface.txt
  - docs/OPERATIONS.md
  - changelog.d/T0-REPAIR-APPROACH-HINT.md
  - specs/tasks/T0-REPAIR-APPROACH-HINT.md
sweep: "On 4bd8db3a three narrations end with the class list of `classRepairNote`: the `build` directive of REVIEW_FIX in src/loop/card-act.ts, and the two `review-fix` directives in src/loop/card-formal-gate.ts and src/loop/card-ship-result.ts. Only the first opens the repair attempt, so only it gets the hint. tests/scenarios/repair-check.test.ts pins the text between the repair check and the repro sentence, and the guide paragraph before the new one. tests/scenarios/review-block.test.ts and dispute-running-attempt.test.ts read the class list. Search again on the base."
dod_command: npm run typecheck && node --test tests/scenarios/repair-check.test.ts tests/scenarios/review-block.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/surface/public-surface.test.ts tests/surface/doc-claims.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE an open formal finding cites a file that findings of two or more formal decisions cite, the `build` directive of a formal repair shall name the file and these decisions, and ask for another approach and one `approach:` line in `--evidence`.
  - R2. The hint shall count a Markdown file. It shall not count an advisory, a disputed, a resolved or a pre-review finding.
  - R3. The hint shall stand between the defect class list and the repro sentence. Without such a file the directive shall stay as it is.
  - R4. No command shall refuse, warn or store a field because of the hint or a missing `approach:` line.
  - R5. `docs/OPERATIONS.md` shall state R1, R2, R4 and the keep rule.
acceptance:
  - 1. tests/scenarios/repair-check.test.ts :: two blocks in one file through the loop - the second directive holds the hint at its place, the first one does not [R1] [R3] [dod arm 2]
  - 2. tests/scenarios/repair-check.test.ts :: findings of one, two and three decisions, a re-raised finding, a Markdown file and another file, then an advisory, a disputed, a resolved and a pre-review finding - exact text or empty text [R1] [R2] [dod arm 2]
  - 3. The existing tests of the DoD files pass with no assertion changed. [R3] [dod arm 2]
  - 4. Reviewer-verified against the diff - no gate, schema field or command reads the hint or the line. [R4]
  - 5. Reviewer-verified against the diff - the guide states R1, R2, R4 and the keep rule in one paragraph. [R5]
  - 6. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 7. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff - the fragment states the change in one line. [R1] [dod arm 2]
depends_on: []
budget: 110
tdd: true
forbid:
  - a change of an allowance, of an attempt count or of a review prompt
  - a request to list the input forms or to search the diff again
non_goals:
  - The option `--approach` and a refusal without it (option A of issue 1648). The count of the keep rule comes first.
  - A hint for the same defect class or the same recorded cause.
  - The two `review-fix` directives and the pre-review repair directive.
---

# T0-REPAIR-APPROACH-HINT

## Deliverable
When a review blocks the same file a second time, the person or agent that repairs it reads that fact in the directive. The directive asks for an approach that closes the whole class, in place of one more handled case. One line of the evidence makes the effect countable.

## Decisions
- The sign is the file. Of the last 40 merged or parked cards with two blocks, 24 got a third one. The hint names a file of the third block in 19 of these 24 (79%). In the 21 cards that did not shape the rule it is 10 of 12, and in 198 older cards 56 of 72.
- The same defect class names it in 16 of 24 and adds no card to the 19. The recorded cause cannot be the sign: it is free text, and in the 4 cards with two or more blocks since that rule, 22 findings hold at most 6 named causes.
- Markdown counts. It adds 1 card of 40 after the second block, and 11 of 198 older cards, of which 6 got a third block, 4 of them in the named file.
- The limit of the numbers: the directive already quotes the findings, and the files of the second block alone name the third block in 22 of 24. So the new part is the repetition and the request for another approach, not the place. Whether it prevents a block is not measured.
- Step 4 of `implementer.md` already asks for a cause and a search of the diff, and an earlier request to list each input form had no effect and was removed. The hint repeats neither.
- Keep rule: count the first 30 cards with the hint. Keep it only when 14 or fewer got a later block. Before it, 20 of 30 did, disputed findings left out. Without an effect, 14 or fewer happens in about 2% of such counts.
- PR text: `Related to #1648`. The issue stays open for option A and for the count of the keep rule.
- Size: the draft has 80 changed lines, added and deleted, without this card file. Over 110 before the first review, stop and report.
