---
id: T0-ARCH-SECOND-PASS-HISTORY
title: "docs/ARCHITECTURE.md states the second-pass rules without their two past measurements, and a test pins both measurements whole in docs/archive/operations-review-history.md (issue 1459)"
status: merged
branch: T0-ARCH-SECOND-PASS-HISTORY
worktree: D:\wt\AIDLC\T0-ARCH-SECOND-PASS-HISTORY
allow_paths:
  - docs/ARCHITECTURE.md
  - tests/surface/second-pass-history.test.ts
  - specs/tasks/T0-ARCH-SECOND-PASS-HISTORY.md
dod_command: npm run typecheck && node --test tests/surface/second-pass-history.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `secondPassDue` item of `docs/ARCHITECTURE.md` shall state its rules without the sentences that open "Between 2026-10-22 and 2026-11-11" and "The replay of 2026-11-07".
  - R2. WHEN the whole line of the T0-R3-SECOND-PASS-ROOM or the T1-R3-SECOND-PASS item of `docs/archive/operations-review-history.md` differs from its text on 24e04a90, the test shall fail.
  - R3. WHEN `docs/ARCHITECTURE.md` holds "7 second passes ran" or "The replay of 2026-11-07", the test shall fail.
acceptance:
  - 1. `tests/surface/second-pass-history.test.ts` :: `T0-ARCH-SECOND-PASS-HISTORY acceptance 1` passes. On the base with the test alone it fails at `docs/ARCHITECTURE.md leaves "7 second passes ran" to the archive`. [R1] [R2] [R3] [dod arm 2]
  - 2. Attempt evidence: that test fails for each of these changes alone: either sentence put back, one number changed in either archive item, a card id dropped from the first item, another card named for the second. [R2] [R3]
  - 3. Reviewer-verified against the diff: `docs/ARCHITECTURE.md` loses the two sentences and no other text, and each date, count and card id they held stands in the two archive items. No file outside `allow_paths` changes. [R1]
  - 4. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-OPS-ARCHIVE-REMAINDER-02-2]
budget: 26
tdd: true
sweep: "Main 24e04a90. `git grep` of three phrases of the two sentences finds docs/ARCHITECTURE.md:259 and docs/archive/operations-review-history.md:27-28 only. No test reads the sentences in docs/ARCHITECTURE.md. The inventory test reads the opening words of the archive items only."
forbid: [network]
non_goals:
  - "a new or changed archive item: each item cites a section of docs/OPERATIONS.md (card T0-OPS-ARCHIVE-VERIFY)"
  - "a full-text pin of the other archive items: issue 1459 names these two"
  - "an edit of card T0-OPS-ARCHIVE-REMAINDER-02-2 or PR 1458: they record past work"
  - "a changelog fragment: no behaviour changes"
doc_sync: "docs/ARCHITECTURE.md, the `secondPassDue` item. docs/OPERATIONS.md already states these rules without the measurements."
---

# T0-ARCH-SECOND-PASS-HISTORY

Issue: 1459

## Deliverable
The second-pass measurements stand in one file, the archive, and a changed number there fails a test.

Card T0-OPS-ARCHIVE-REMAINDER-02-2 moved them out of `docs/OPERATIONS.md`. `docs/ARCHITECTURE.md` kept both in its own wording. The archive holds every fact of that wording, and its second item adds the reviewer and the 30 cases.

The reason for the decision 3 rule and the rule "After 15 cards with it on" stay.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/second-pass-history.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base with the test alone and passes after the change.
