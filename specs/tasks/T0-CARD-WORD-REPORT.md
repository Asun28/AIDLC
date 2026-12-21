---
id: T0-CARD-WORD-REPORT
title: "`aidlc cards validate --report` adds the word counts of each selected active card (issue 1386)"
status: todo
branch: T0-CARD-WORD-REPORT
worktree: D:\wt\AIDLC\T0-CARD-WORD-REPORT
allow_paths:
  - src/artifacts/card.ts
  - src/cli/main.ts
  - tests/surface/card.test.ts
  - tests/surface/cards-validate-one.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CARD-WORD-REPORT.md
  - specs/tasks/T0-CARD-WORD-REPORT.md
dod_command: npm run typecheck && node --test tests/surface/card.test.ts tests/surface/cards-validate-one.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `parseCardText` gets the option `report`, the parser shall set `words` beside `card` to `{ requirementsAcceptance, other, total }`: the tokens of the two raw blocks, of the rest but the two `---` lines, and of the whole file.
  - R2. The parser shall read a raw block as the first `requirements:` or `acceptance:` key line, plus the indented lines after it unless that line holds an inline `[` list; a missing key has no block.
  - R3. WHEN `aidlc cards validate` gets `--report`, the CLI shall add one row `{ id, ...words }` per card that `--card` selects and that is not archived, merged or superseded, in the JSON key `report` and as a `words` line before the verdict line.
  - R4. The CLI shall print every other key, line, finding, registry error and exit code of `aidlc cards validate` as before, with or without `--report`, the `[CARD-NOT-FOUND]` refusal included.
  - R5. WHEN the option `report` is absent, the parser shall leave `words` unset.
  - R6. `docs/OPERATIONS.md` shall state (a) the option, the JSON key and the text line; (b) the selection; (c) the token rule and the extent of a block; (d) that whitespace counts understate text written without spaces; (e) the seven other contract fields; (f) that the option adds no finding.
  - R7. `changelog.d/T0-CARD-WORD-REPORT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/card.test.ts` test `T0-CARD-WORD-REPORT acceptance 1` passes: exact counts for a block list with a continuation line, an inline list, an empty block list before a column-0 comment, an empty inline list, an inline list before an indented comment and no keys; no `words` without the option. [R1] [R2] [R5] [dod arm 2]
  - 2. `tests/surface/cards-validate-one.test.ts` test `T0-CARD-WORD-REPORT acceptance 2` passes: with a broken card file, the row ids of the whole registry and of `--card` with an active, merged, archived and missing id; one exact row; the text line; every other key, status and stderr as without `--report`. [R3] [R4] [dod arm 2]
  - 3. Every other test of the two files passes unchanged. [R4] [R5] [dod arm 2]
  - 4. Attempt evidence: on the base, both tests fail at their first assertion, not at load; it holds the `not ok` line and the first error line of each, verbatim. [R1] [R3]
  - 5. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4] [R5]
  - 6. Replaced code, reviewer-verified against the diff: the return line of `parseCardText` and, in `cards validate`, the action type, the `loadCardRegistry` options and the `out` call change in place. `CONTRACT_FIELDS`, `Card` and `src/core/contract.ts` are unchanged. [R1] [R4]
  - 7. Reviewer-verified against the diff: `docs/OPERATIONS.md` gains one paragraph and one blank line after the paragraph that starts `Cards of a worktree (card T0-CARDS-VALIDATE-WORKTREE)`, and no other line. The paragraph meets R6. [R6]
  - 8. Reviewer-verified against the diff: the fragment meets R7. [R7] [dod arm 2]
  - 9. The typecheck is clean, `check:tree` included. [R1] [R3] [dod arm 1]
depends_on: [T0-CARD-DOD-ROUNDTRIP, T0-CARD-SINGLE-DOD, T0-PROJECT-TASK-ANCHOR, T0-CONTEXT-LOCKED-REMEDY, T0-CARD-UNIQUE-ACCEPTANCE-IDS]
budget: 59
tdd: true
sweep: "113 test files that name `docs/OPERATIONS.md`, `cards validate`, `parseCardText`, `loadCardRegistry`, `findRegistryCard` or `CardParseOptions` pass with the change, but `changelog-fragments.test.ts` before the card was in `specs/tasks/`; it passes in the DoD."
forbid: [network, credentials]
non_goals:
  - "a finding, gate or threshold: issues 1387 and 1388 extend the report"
  - "a count per contract field: the other seven count in `other`"
  - "a second `requirements:` or `acceptance:` key: it counts in `other`, as the parser reads the first"
  - "a card file that does not parse: it stays a registry error with no row"
  - "a word rule for text written without spaces"
hygiene: "Prototype: 54 changed lines outside the card file by `git diff --numstat` (card.ts 15, main.ts 8, card.test.ts 10, cards-validate-one.test.ts 18, OPERATIONS.md 2, fragment 1). Budget 59 is about 110% of 54."
doc_sync: "docs/OPERATIONS.md, as acceptance 7 states (new line 120 on e52ce5bd). docs/ARCHITECTURE.md, README.md and the skill files list no option of `cards validate`."
---

# T0-CARD-WORD-REPORT

Issue: 1386

## Deliverable
`aidlc cards validate --report` shows, per selected active card, the words of its `requirements` and `acceptance` blocks, of the rest and of the whole file.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A20.txt`, section `#1386`, READY, order 3.
T0-CARD-UNIQUE-ACCEPTANCE-IDS (issue 1381) also comes first in that order; it is not registered, so the orchestrator orders it.
The new `src/` comments name no card or requirement id (T0-CARD-ID-COMMENT-CI-2).

## RED
On the base, test 1 gets no `words` and test 2 gets `error: unknown option '--report'` on stderr:

```
not ok 1 - T0-CARD-WORD-REPORT acceptance 1: with report, the parse counts the raw requirements and acceptance blocks, the rest and the whole file [R1] [R2] [R5]
    Expected values to be strictly deep-equal:
not ok 2 - T0-CARD-WORD-REPORT acceptance 2: --report adds one row per selected active card and keeps the rest of the output [R3] [R4]
    Expected values to be strictly deep-equal:
```

## Mutants
Each applied alone. P is acceptance 1, C is acceptance 2.

| Id | Change | Fails |
|---|---|---|
| M1 | a block list is its key line alone | P, C |
| M2 | a column-0 comment line continues a block | P |
| M3 | the key line is not counted | P, C |
| M4 | the acceptance block is not counted | P, C |
| M5 | `other` keeps the two blocks | P, C |
| M6 | `total` leaves out the two `---` lines | P, C |
| M7 | `words` is set without the option | P, C |
| M8 | the report keeps archived cards | C |
| M9 | the report keeps merged cards | C |
| M10 | the report keeps superseded cards | C |
| M11 | the report ignores `--card` | C |
| M12 | the JSON holds `report` without `--report` | C and four existing tests |
| M13 | the `words` lines follow the verdict line | C |
| M14 | the CLI does not pass `report` to the parser | C |
| M15 | an inline list takes the indented lines after it | P |

## Size
IF the card PR, run records included, exceeds 99 changed lines by `git diff --numstat` THEN the lane stops before ship and reports.

## Draft evidence
`_local/orch-2026-12-19/issue-1386/`, on e52ce5bd plus the prototypes of T0-CARD-DOD-ROUNDTRIP, T0-CARD-SINGLE-DOD and T0-PROJECT-TASK-ANCHOR.
## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1, 2, 3 | DoD: card.test.ts and cards-validate-one.test.ts, every test | pass |
| 4 | RED commit 95738d4c, `node --test tests/surface/card.test.ts tests/surface/cards-validate-one.test.ts`: `not ok 27 - T0-CARD-WORD-REPORT acceptance 1: with report, the parse counts the raw requirements and acceptance blocks, the rest and the whole file [R1] [R2] [R5]`, `Expected values to be strictly deep-equal:`; `not ok 42 - T0-CARD-WORD-REPORT acceptance 2: --report adds one row per selected active card and keeps the rest of the output [R3] [R4]`, `Expected values to be strictly deep-equal:` | fail at the first assertion |
| 5 | M1 to M15 applied alone, each fails the tests the Mutants table names | 15 killed |
| 6, 7, 8 | Reviewer check against the diff; changelog-fragments.test.ts | pass; for R3 |
| 9 | dod_command: typecheck with `check:tree`, then the DoD tests | pass |
Guard sweep: the key anchor `^`, the empty-token filter, the end of a block at the end of the front matter and the `p.words` filter each fail a test when loosened; acceptance 1 gains `title: "acceptance: none"` for the anchor. `equivalent:` the `at < 0` return, as `slice(-1, end)` is empty when the `id:` line is at column 0. R3 fixes: decision 1, acceptance 1 checks a parse with no options; decision 3, an inline list follows any white space (`\s*`), and a no-break-space case for both keys fails the old `[ \t]*`.
## PR summary
### What
`aidlc cards validate --report` adds word counts per selected active card: the `requirements` and `acceptance` blocks, the rest and the whole file. JSON key `report`; text lines `words <id> ...` before the verdict line.
### Why / Intent
Issue 1386: card writers need to see how large the contract blocks are. A finding or threshold was not taken; issues 1387 and 1388 add those.
### How / Behaviour
`parseCardText` with the option `report` counts whitespace tokens of the raw blocks and of the file. `cards validate` passes the option and lists the cards that are not archived, merged or superseded.
### System impact
CLI/API/state compatibility: one new option and JSON key, present only with `--report`; every other key, line and exit code stays the same.
Performance and resource lifetime: one line split per card parse with the option; no file or process.
Concurrency and locking: Not applicable: no lock or shared state changes.
### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: card text is read by the existing parser; the counts use anchored, linear regexes.
Secrets and personal data: Not applicable: the output holds card ids and numbers only.
Dependency changes: Not applicable: no package changes.
### Tests and review
`card.test.ts` acceptance 1 checks exact counts for six front matter shapes; `cards-validate-one.test.ts` acceptance 2 checks rows, the text line and unchanged output.
Failure cases: mutants M1 to M15 each fail the test the card names.
Evidence and verification limits: the DoD ran on Windows; CI runs the full suite and the build.
### Risk
Low: an opt-in report with no finding or exit code change.
Failure and detection: a wrong count shows in the `report` rows; no gate reads them.
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-CARD-WORD-REPORT, goal g-20261221122517-b5c44c, issue 1386.
### Docs
`docs/OPERATIONS.md` gains one paragraph after "Cards of a worktree"; `changelog.d/T0-CARD-WORD-REPORT.md` added.
