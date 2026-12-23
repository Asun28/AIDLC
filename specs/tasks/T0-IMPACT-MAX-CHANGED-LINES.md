---
id: T0-IMPACT-MAX-CHANGED-LINES
title: "`aidlc cards impact <id> --max-changed-lines <n>` reports the committed text lines from the base to HEAD of the checkout it reads and exits 1 above `<n>` (issue 1383)"
status: merged
branch: T0-IMPACT-MAX-CHANGED-LINES
worktree: D:\wt\AIDLC\T0-IMPACT-MAX-CHANGED-LINES
allow_paths:
  - src/cli/main.ts
  - tests/surface/cards-impact.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-IMPACT-MAX-CHANGED-LINES.md
  - specs/tasks/T0-IMPACT-MAX-CHANGED-LINES.md
dod_command: npm run typecheck && node --test tests/surface/cards-impact.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc cards impact <id>` runs with `--max-changed-lines <n>`, its JSON shall hold `changedLines` with the `additions`, `deletions`, `total` and `limit` of `git diff --numstat <base>...HEAD` in the checkout it reads, from the base of `drift`.
  - R2. WHEN that command also runs with `--no-json`, its text shall end with the line `committed text lines: <a> added, <d> deleted, <t> total, limit <n>` and `(within the limit)`, or `(over the limit)` for `<t>` above `<n>`.
  - R3. IF `total` is above `limit`, THEN the command shall exit 1 after it prints the report.
  - R4. IF the value of `--max-changed-lines` is not a decimal whole number from 0 to 9007199254740991, THEN the command shall exit 1 with a message that names the option and the value, and print no report.
  - R5. IF `--max-changed-lines` is given and no ref gives a commit for the base, or git cannot compute the diff, THEN the command shall exit 1 with a message and print no report.
  - R6. WHILE `--max-changed-lines` is absent, the command shall run no `git diff --numstat` and keep its report and exit code.
  - R7. `docs/OPERATIONS.md` shall hold one paragraph after the Card drift paragraph stating (a) that the option counts the committed text lines of `git diff --numstat <base>...HEAD` in the checkout read, card file included, and (b) the JSON key and text line.
  - R8. That paragraph shall state (c) the exit 1 after the report above the limit, (d) the exit 1 with no report of R4 and R5, and (e) that default output, budgets and ship paths stay unchanged.
  - R9. `changelog.d/T0-IMPACT-MAX-CHANGED-LINES.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/cards-impact.test.ts` test `T0-IMPACT-MAX-CHANGED-LINES acceptance 1` passes. A worktree commit of 99 lines (a card line added, a docs line deleted, a binary file) exits 0 at limit 99, in JSON and text. One more committed line exits 1. An uncommitted edit counts nothing. RED at its first assertion. [R1] [R2] [R3] [dod arm 2]
  - 2. Same file, test `T0-IMPACT-MAX-CHANGED-LINES acceptance 2` passes. Seven malformed values, no base and a HEAD with no merge base exit 1 with no report. `0` is a limit. Without the option that HEAD exits 0 with no `changedLines`. RED at its first assertion. [R4] [R5] [R6] [dod arm 2]
  - 3. The other tests of `cards-impact.test.ts` pass unchanged. Replaced code: the `cards impact` action signature and its `out` call. `GitProbe.numstat` is reused unchanged. [R6] [dod arm 2]
  - 4. Attempt evidence: each mutant, applied alone, fails a new test. M1 any `Number()` value is a limit; M2 `isInteger` for `isSafeInteger`; M3 `>=` for `>`; M4 the total without deletions; M5 numstat without the option; M6 no base skips the check; M7 an overrun exits 0; M8 no text line; M9 the text always says `within`; M10 no JSON key. [R1] [R2] [R3] [R4] [R5] [R6]
  - 5. Reviewer-verified against the diff: the new paragraph meets R7 and R8, the fragment meets R9, and `changelog-fragments.test.ts` passes. [R7] [R8] [R9] [dod arm 2]
  - 6. Attempt evidence: on the final candidate, run records included, `aidlc cards impact T0-IMPACT-MAX-CHANGED-LINES --worktree --max-changed-lines 99` exits 0. Above 99 the lane stops before ship and reports. [R1] [R3]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-REMOTE-PR-SUMMARY-DIRECTIVE, T0-CARD-ITEM-SENTENCE-REPORT]
budget: 53
tdd: true
sweep: "`aidlc cards impact`: T0-ATTEMPT-PR-SUMMARY and the three issue 1386-1388 report cards share src/cli/main.ts, 27 todo cards share docs/OPERATIONS.md; none edits the `cards impact` action or the Card drift paragraph."
forbid:
  - network
  - "a change to `GitProbe`, `[CARD-SIZE]`, the `budget` rules or a ship path"
non_goals:
  - "a gate: no ship path, DoD, review or `cards validate` runs the check, and `budget` keeps its meaning"
  - "a change that is not committed: not counted"
  - "a fetch: the base comes from the local refs, as for `drift`"
  - "git's diff settings of the checkout, such as rename detection: they decide what git counts; a pure rename counts 0"
hygiene: "Each mutant of acceptance 4 fails a new test."
doc_sync: "docs/OPERATIONS.md: one paragraph after the Card drift paragraph (line 132 on 7946fb22, Setup). No card of the issue 1342 archive series moves that paragraph or the next. ARCHITECTURE.md, README.md and the skill files name no `cards impact` option."
---

# T0-IMPACT-MAX-CHANGED-LINES

Issue: 1383

## Deliverable
`aidlc cards impact <id> --worktree --max-changed-lines 99` reports the committed text lines of a whole candidate, the card file included, and exits 1 above the limit.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A19.txt`, section `#1383`, READY. `answer-A20.txt` places this card last in the evidence sequence and serializes it with issue 1386. `depends_on` names the last card of each chain. Codex agreed to this card in round 2 (`answer-2.txt`).

## RED
Commander refuses the unknown option, so both tests fail at their first assertion:

```text
not ok 22 - T0-IMPACT-MAX-CHANGED-LINES acceptance 1: 99 committed lines, a card edit and a deletion among them, pass a limit of 99, and 100 exit 1 after the report, in both output modes [R1] [R2] [R3]
Expected values to be strictly deep-equal:
not ok 23 - T0-IMPACT-MAX-CHANGED-LINES acceptance 2: a limit that is not a whole number, no base or a diff git cannot compute exits 1 with no report; 0 is a limit; without the option nothing changes [R4] [R5] [R6]
Expected values to be strictly deep-equal:
```

## Draft evidence
`_local/orch-2026-12-19/issue-1383/`, on 7946fb22 plus the prototypes of issues 1393, 1376, 1375, 1377 and 1378.
