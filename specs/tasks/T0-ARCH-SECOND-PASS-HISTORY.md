---
id: T0-ARCH-SECOND-PASS-HISTORY
title: "docs/ARCHITECTURE.md states the second-pass rules without their two past measurements, and a test pins both measurements whole in docs/archive/operations-review-history.md (issue 1459)"
status: todo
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

## PR summary

### What
`docs/ARCHITECTURE.md` states the second-pass rules without their two past measurements. A new test pins both measurements in the archive.

### Why / Intent
Card T0-OPS-ARCHIVE-REMAINDER-02-2 moved the measurements out of `docs/OPERATIONS.md`. `docs/ARCHITECTURE.md` kept a second copy, and a changed number in the archive failed no test (issue 1459).
Option not taken: a full-text pin of every archive item. The issue names these two only.

### How / Behaviour
The change deletes two sentences from the `secondPassDue` item. The rules and the reason for the decision 3 rule stay.
The test compares the whole line of each archive item with its expected text. It also fails when `docs/ARCHITECTURE.md` holds "7 second passes ran" or "The replay of 2026-11-07".

### System impact
A reader finds the measurements only in `docs/archive/operations-review-history.md`.
CLI/API/state compatibility: Not applicable: no command, option, setting or record changes.
Performance and resource lifetime: the new test reads two files and starts no process.
Concurrency and locking: Not applicable: no code that runs in the loop changes.

### Security
Permissions and trust boundaries: Not applicable: no permission or runtime path changes.
Untrusted input: Not applicable: the test reads two files of this repository.
Secrets and personal data: Not applicable: the change reads and writes neither.
Dependency changes: none.

### Tests and review
`tests/surface/second-pass-history.test.ts` proves that the archive holds each measurement whole and `docs/ARCHITECTURE.md` holds neither.
Failure cases: eight single changes each fail the test. The Attempt evidence table of the card lists them.
Evidence and verification limits: the DoD is the typecheck and the new test, run on Windows. CI runs the full suite.

### Risk
Low. The change edits one document and adds one test.
Failure and detection: a later edit of either archive item fails the test, and the message quotes the expected item.
Rollback and state recovery: revert the merge commit. The change leaves no stored state.

### Ownership
Card T0-ARCH-SECOND-PASS-HISTORY, goal g-20261222203013-945f62, issue 1459.

### Docs
`docs/ARCHITECTURE.md`, the `secondPassDue` item. `docs/OPERATIONS.md` already states these rules without the measurements.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/second-pass-history.test.ts` | On the base with the test alone (b47b72c9) it fails at `docs/ARCHITECTURE.md leaves "7 second passes ran" to the archive`. After the change it passes, 1 of 1. |
| 2 | The same test after each change alone, with the file restored after each | It fails for each: the decision 3 sentence put back, the replay sentence put back, "4 passed" made "5 passed" in the first item, "blocked 1 of 10" made "blocked 2 of 10" in the second item, `T1-OUTCOME-GITHUB` dropped from the first item, `T1-R3-SECOND-PASS` made `T1-R3-SECOND` in the second item, and text added at the end of each item. |
| 3 | `git diff --word-diff=porcelain origin/main -- docs/ARCHITECTURE.md` and lines 27 and 28 of the archive | The only removed text is the two sentences, and no text is added. The two archive items hold each date, count and card id of them. |
| 4 | `npm run typecheck`, which runs `check:tree` | Exit 0. |

Guard sweep: the change adds no guard to `src/`. In the test, a match on part of an archive line passes with text added at its end, and the last two changes of item 2 fail the test. Without the CRLF replacement, a checkout with CRLF files fails; with it, CRLF and LF files both pass.
