---
id: T0-CARD-SIZE-ADVISORY
title: "`aidlc cards validate --report` gives each active `T0-` card over 500 words or with a draft section heading one advisory that lists every reason (issue 1387)"
status: merged
branch: T0-CARD-SIZE-ADVISORY
worktree: D:\wt\AIDLC\T0-CARD-SIZE-ADVISORY
allow_paths:
  - src/artifacts/card.ts
  - src/cli/main.ts
  - tests/surface/cards-validate-one.test.ts
  - docs/OPERATIONS.md
  - intent/ste-writing.md
  - changelog.d/T0-CARD-SIZE-ADVISORY.md
  - specs/tasks/T0-CARD-SIZE-ADVISORY.md
dod_command: npm run typecheck && node --test tests/surface/card.test.ts tests/surface/cards-validate-one.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `parseCardText` gets the option `report` for a `T0-` card whose whole file has more than 500 words, the parser shall set `advisory` to a list that starts with `words <total> > 500`.
  - R2. WHEN `report` is set and the body of a `T0-` card holds a heading line that, trimmed, is `## Design`, `## Mutants`, `## Size estimate`, `## Shared hunks` or `## Draft evidence` outside a fenced code block, the parser shall add that line to `advisory` in this order.
  - R3. WHEN a card is not a `T0-` card or has neither reason, the parser shall leave `advisory` undefined.
  - R4. WHEN `aidlc cards validate --report` gives a row to a card with `advisory`, the CLI shall add `advisory` to the JSON row and print `advisory <id> <reasons joined by "; ">` directly after the card's `words` line.
  - R5. The CLI shall print each finding, registry error, other key, other line and exit code of `aidlc cards validate --report` as without the advisory.
  - R6. `docs/OPERATIONS.md` shall state (a) the JSON key `advisory` and the text line; (b) the word reason, the five headings and the reason order; (c) that only a `T0-` card with a report row gets one.
  - R7. `docs/OPERATIONS.md` shall state (a) that the advisory is no finding; (b) that it changes no validation result, exit code or output without `--report`; (c) where the trial guidance is.
  - R8. `intent/ste-writing.md` shall state that a new T0 card (a) starts a small patch with a failing test; (b) prototypes only for unresolved feasibility; (c) keeps prototype diffs, mutant transcripts and sizing arithmetic in a draft file outside the tracked card.
  - R9. `intent/ste-writing.md` shall state (a) that the card keeps its scope, binding requirements and evidence checks; (b) that the trial changes no registered card and adds no gate; (c) that a blocking rule needs a separate owner decision.
  - R10. `intent/ste-writing.md` shall ask for a two-week comparison of short and full T0 cards after the merge on first-pass R3, STOP rate and tokens per merge, with each card's advisory recorded apart from its length.
  - R11. `changelog.d/T0-CARD-SIZE-ADVISORY.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/cards-validate-one.test.ts` test `T0-CARD-SIZE-ADVISORY acceptance 1` passes: 500 and 501 words, three headings out of order, a short card with two headings, a fenced `## Draft evidence`, `### Design`, `## mutants`, a T1 card and a merged card; each of the five headings gives a reason in one card; the JSON rows, the text lines, and the rest of the output as without `--report`. [R1] [R2] [R3] [R4] [R5] [dod arm 2]
  - 2. Every other test of `tests/surface/card.test.ts` and `tests/surface/cards-validate-one.test.ts` passes unchanged, the T0-CARD-WORD-REPORT tests included. [R3] [R5] [dod arm 2]
  - 3. Attempt evidence: on the base, test 1 fails at its advisory assertion, not at load; it holds the `not ok` line and the first error line, verbatim. [R1] [R2] [R4]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4] [R5]
  - 5. Replaced code, reviewer-verified against the diff: the return line of `parseCardText` and, in `cards validate`, the `report` row and the `words` text part change in place. `cardWords`, the `words` shape, `CONTRACT_FIELDS` and `Card` are unchanged. [R3] [R5]
  - 6. Reviewer-verified against the diff: `docs/OPERATIONS.md` gains one paragraph and one blank line after the paragraph that starts `Word report (card T0-CARD-WORD-REPORT`, and no other line. The paragraph meets R6 and R7. [R6] [R7]
  - 7. Reviewer-verified against the diff: `intent/ste-writing.md` gains the section `## T0 draft trial (issue 1387)` and one blank line before `## Cut or deferred`, and no other line. The section meets R8, R9 and R10. [R8] [R9] [R10]
  - 8. Reviewer-verified against the diff: the fragment meets R11. [R11] [dod arm 2]
  - 9. The typecheck is clean, `check:tree` included. [R1] [R4] [dod arm 1]
depends_on: [T0-CARD-WORD-REPORT, T0-CARD-COMPACT-EXAMPLE]
budget: 55
tdd: true
sweep: "On the round 1 prototype, 165 test files pass with the change: 114 that name `docs/OPERATIONS.md`, `cards validate`, `parseCardText`, `loadCardRegistry`, `ParsedCard`, `CardParseOptions`, `ste-writing`, `run-records` or `lineKinds`, and the 51 others that `aidlc cards impact` lists. `changelog-fragments.test.ts` failed only before the card was in `specs/tasks/`; it passes in the DoD. Round 2 changed only the fixtures of the new test and the trial text, which no test reads."
forbid: [network, credentials]
non_goals:
  - "a finding, gate, exit code or blocking threshold: the advisory reports only"
  - "a change to a registered card or its obligations, the held issue 1342 cards included"
  - "item or sentence counts: issue 1388 extends the row; issue 1391 later adds an item reason to this advisory"
  - "a heading of another case, level or spacing, or with closing `#` marks: it gives no reason"
  - "a card template change: issue 1382 owns the card example"
  - "Markdown container interpretation, including list items and block quotes. For R2, heading and fenced-code classification shall use the existing lineKinds() traversal on unmodified body lines. Container-aware classification belongs to a separate shared-reader follow-up."
hygiene: "Prototype: 50 changed lines outside the card file by `git diff --numstat` (card.ts 17, main.ts 4, cards-validate-one.test.ts 17, ste-writing.md 9, OPERATIONS.md 2, fragment 1). Budget 55 is about 110% of 50."
doc_sync: "docs/OPERATIONS.md, as acceptance 6 states: new line 122 in `## Setup` on the prototype base; no archive card of issue 1342 moves the Word report paragraph or this one. intent/ste-writing.md, as acceptance 7 states. docs/ARCHITECTURE.md line 30 names one reader of `lineKinds` and gives no complete list; README.md and the skill files list no option of `cards validate`."
---

# T0-CARD-SIZE-ADVISORY

Issue: 1387

## Deliverable
`aidlc cards validate --report` gives each active `T0-` card over 500 words or with a draft section heading one advisory that lists every reason.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A20.txt`, section `#1387`, READY, order 4.
Codex orders this card after T0-PR-SUMMARY-FENCES, merged at 0dca567e with `lineKinds`, and after T0-CARD-COMPACT-EXAMPLE (issue 1382, registered at 8c9abbfa), which shares no file with this card; the orchestrator orders that card.
The advisory reports only: it blocks no validation and shortens no obligation of a registered card.
The new `src/` comments name no card or requirement id.
Draft evidence: `_local/orch-2026-12-19/issue-1387/`, on eafb97a0 plus the prototypes of issues 1368, 1370, 1371, 1381 and 1386.

## RED
On the base, the rows have no `advisory`:

```
not ok 16 - T0-CARD-SIZE-ADVISORY acceptance 1: --report gives each active T0 card over 500 words or with a named level-two heading one advisory with every reason [R1] [R2] [R3] [R4] [R5]
    Expected values to be strictly deep-equal:
```

## Mutants
Each applied alone fails test 1; M12 also fails `T0-CARD-WORD-REPORT acceptance 2`.

| Id | Change |
|---|---|
| M1 | the word reason starts at 500 words |
| M2 | the word reason starts at 502 words |
| M3 | a fenced line counts as a heading |
| M4 | a card of another stage gets the advisory |
| M5 | the heading reasons follow the file order |
| M6 | the heading reasons come before the word reason |
| M7 | a heading name matches in any case |
| M8 | the JSON row leaves out the advisory |
| M9 | the text prints one advisory line per reason |
| M10 | the advisory lines follow all `words` lines |
| M11 | the advisory is also a warn finding |
| M12 | a merged card keeps its row and advisory |
| M13 | a level-three heading counts |
| M14 | the `Draft evidence` name is missing |

## Size
IF the card PR, run records included, exceeds 99 changed lines by `git diff --numstat` THEN the lane stops before ship and reports.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1, 2 | DoD: card.test.ts, cards-validate-one.test.ts and changelog-fragments.test.ts, every test | pass |
| 3 | RED commit 08ae9a5e, `node --test tests/surface/cards-validate-one.test.ts`: `not ok 16 - T0-CARD-SIZE-ADVISORY acceptance 1: --report gives each active T0 card over 500 words or with a named level-two heading one advisory with every reason [R1] [R2] [R3] [R4] [R5]`, `Expected values to be strictly deep-equal:` (line 259, the advisory of each row) | fail at the advisory assertion |
| 4 | M1 to M14 applied alone, each fails the tests the Mutants table names | 14 killed |
| 5, 6, 7, 8 | Reviewer check against the diff; changelog-fragments.test.ts | pass; for R3 |
| 9 | dod_command: typecheck with `check:tree`, then the DoD tests | pass |
Guard sweep: the bound `> 500` (M1, M2), the heading filter (M3, M13), the `T0-` prefix (M4), the reason order (M5, M6, M14), the exact name (M7) and the merged-card filter (M12) each fail test 1 when loosened. An empty advisory for a card with no reason and an advisory line on every row each fail test 1 and `T0-CARD-WORD-REPORT acceptance 2`. R3 fix, owner ruling: the list-container approximation is removed; `lineKinds` reads the unmodified body lines. A literal `- ~~~` inside a top-level fence leaves the fence open; the approximation fails test 1 on it. Container cases: issue 1418.
## PR summary
### What
`aidlc cards validate --report` gives each active `T0-` card over 500 words or with a draft section heading one advisory. JSON key `advisory`; text line `advisory <id> <reasons>` after the card's `words` line.
### Why / Intent
Issue 1387: T0 cards carry draft material and grow long. The advisory names it; it is no finding and no gate.
### How / Behaviour
`parseCardText` with `report` lists the word reason, then the five headings outside fenced code, in a fixed order. It reuses `lineKinds` on the unmodified body lines for the fences.
### System impact
CLI/API/state compatibility: one new key and line, only with `--report`; every other key, line, finding and exit code stays the same.
Performance and resource lifetime: one line split per card parse with the option; no file or process.
Concurrency and locking: Not applicable: no lock or shared state changes.
### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: card text goes through the existing parser and fence reader; the heading match is exact string equality.
Secrets and personal data: Not applicable: the output holds card ids, counts and heading names.
Dependency changes: Not applicable: no package changes.
### Tests and review
`cards-validate-one.test.ts` acceptance 1 checks 500 and 501 words, heading order, fences (a literal `- ~~~` in a fence included), level and case, T1 and merged cards, and unchanged output.
Failure cases: mutants M1 to M14 each fail the test the card names.
Evidence and verification limits: the DoD ran on Windows; CI runs the full suite and the build.
### Risk
Low: an opt-in report line with no finding or exit code change.
Failure and detection: a wrong reason shows in the `report` rows; no gate reads them.
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-CARD-SIZE-ADVISORY, goal g-20261221135427-964313, issue 1387.
### Docs
`docs/OPERATIONS.md` gains one paragraph after "Word report"; `intent/ste-writing.md` gains the T0 draft trial section; `changelog.d/T0-CARD-SIZE-ADVISORY.md` added.
