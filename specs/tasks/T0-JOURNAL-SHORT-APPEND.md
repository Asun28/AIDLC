---
id: T0-JOURNAL-SHORT-APPEND
title: "A journal append that fails and leaves an incomplete event removes it, and a malformed journal line is reported with its file and line number (issue 1498)"
status: todo
branch: T0-JOURNAL-SHORT-APPEND
worktree: D:\wt\AIDLC\T0-JOURNAL-SHORT-APPEND
allow_paths:
  - src/state/journal.ts
  - tests/infra/journal-lock.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-JOURNAL-SHORT-APPEND.md
  - specs/tasks/T0-JOURNAL-SHORT-APPEND.md
dod_command: npm run typecheck && node --test tests/infra/journal-lock.test.ts tests/infra/journal.test.ts tests/surface/changelog-fragments.test.ts && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF a failed append left only a start of its text that ends before the last `}` of its event, THEN its section shall cut the file back to the length it read before the write.
  - R2. A failed append shall leave in place every earlier byte, a whole event with or without its line feed, and bytes that are no start of its text.
  - R3. After R1 or R2 a failed append shall throw the error of its write.
  - R4. WHEN the last event of the journal has no line feed after it, an append shall write one before its event.
  - R5. IF the cut of R1 fails, THEN the append shall throw `APPEND_CLEANUP_FAILED` with the file, the byte length and both error messages.
  - R6. IF a line that `readAll`, `head` or an append parses is not JSON, THEN it shall throw `MALFORMED_JSON` with the file and the line's number among the non-blank lines, as `verify` counts.
  - R7. The hash chain, `verify`, the append lock, the file calls of an append that succeeds, and the refusal to append after a malformed last line shall stay as they are.
  - R8. `docs/OPERATIONS.md` shall state the removal of an incomplete event, what stays, `APPEND_CLEANUP_FAILED`, the part that a process that ends inside the append can leave, and that `MALFORMED_JSON` gives the file and the non-blank line number.
  - R9. The `journal.ts` text of `docs/ARCHITECTURE.md` shall state that a failed append removes, in its section, the incomplete event that it left.
  - R10. `changelog.d/T0-JOURNAL-SHORT-APPEND.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/infra/journal-lock.test.ts :: `T0-JOURNAL-SHORT-APPEND acceptance 1` (no byte, one byte, a cut inside a character, all but the last brace, all but the line feed, the whole event; each with and without a line feed after the last event; then a further append, and the chain verifies) [R1] [R2] [R3] [R4] [R7] [dod arm 2]"
  - "2. tests/infra/journal-lock.test.ts :: `T0-JOURNAL-SHORT-APPEND acceptance 2` (a failed cut; foreign bytes; reads and an append on the malformed journal, with a blank first line) [R2] [R5] [R6] [R7] [dod arm 2]"
  - "3. The other tests of both files pass unchanged. Replaced code: `readRawLines` reads through `readBytes`, and the body of `head` moves to `headOf`. [R7] [dod arm 2]"
  - "4. `npm run bench -- --check` passes with `bench/baseline.json` unchanged. [R7] [dod arm 3]"
  - "5. Attempt evidence: each mutant alone fails a new test: no cut; a whole event cut; an event that lacks only its line feed cut; foreign bytes cut; a cut after the last line feed; no line feed for an open last event; a line feed for every event, or for an empty journal; a failed cut not reported; the append error swallowed; the bare JSON error; a line count from zero in `head` or in `readAll`; the length in UTF-16 code units. [R1] [R2] [R3] [R4] [R5] [R6]"
  - "6. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate (skill `verify-card-run-writes`). [R7]"
  - "7. reviewer-verified against the diff: the texts of R8, R9 and R10. [R8] [R9] [R10]"
depends_on: []
budget: 107
tdd: true
sweep: "`git grep -n 'readRawLines\\|\\.head()'` in `src/` on 618a34da: `src/state/journal.ts` only. No reader of a journal tests for a `SyntaxError`."
forbid:
  - network
  - "a repair of a journal that was malformed before the append: it stays blocked"
non_goals:
  - "a process that is killed inside the append: no code runs after it, so a part can stay"
  - "a line that is JSON and not a journal event: its schema error stays as it is"
diagnosis:
  root_cause: "`appendFileSync` can write a part of its data and then throw. `append` left that part in the file, and `head` parses the last line of every later append."
  same_class: "`docs/LESSONS.md` is appended the same way by `src/artifacts/lessons.ts`; that file is in git, and no command parses its last line before an append."
doc_sync: "The Sync commit line of `.claude/skills/verify-card-run-writes/SKILL.md` moves to the merge commit: outcome in sync, since a failed append still throws and the covered commands handle it as before."
---

# T0-JOURNAL-SHORT-APPEND

Issue: 1498

## Deliverable
After a failed append whose cleanup succeeds, the journal holds no incomplete part of that event. A failed cleanup is reported. A malformed line gives `MALFORMED_JSON: non-blank line 3: <JSON error> (<file>)`.

## RED
On 618a34da acceptance 1 fails at the row `one byte`: the `{` stays after the last event. Acceptance 2 fails at the message of the failed removal: the error is `ENOSPC: simulated` alone.
