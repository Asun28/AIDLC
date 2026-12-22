---
id: T0-CARD-ITEM-SENTENCE-REPORT
title: "`aidlc cards validate --report` adds to each row the counts of numbered requirement and acceptance items and of body sentences over 25 words (issue 1388)"
status: todo
branch: T0-CARD-ITEM-SENTENCE-REPORT
worktree: D:\wt\AIDLC\T0-CARD-ITEM-SENTENCE-REPORT
allow_paths:
  - src/artifacts/card.ts
  - src/cli/main.ts
  - tests/surface/card.test.ts
  - tests/surface/cards-validate-one.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CARD-ITEM-SENTENCE-REPORT.md
  - specs/tasks/T0-CARD-ITEM-SENTENCE-REPORT.md
dod_command: npm run typecheck && node --test tests/surface/card.test.ts tests/surface/cards-validate-one.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `parseCardText` gets the option `report`, the parser shall set `measures.requirementItems` and `measures.acceptanceItems` to the counts of card-file lines that match `^  - R[0-9]+\. ` and `^  - [0-9]+\. `, and `items` to their sum.
  - R2. WHEN `report` is set, the parser shall count as `measures.sentences` each body sentence of three or more words outside fenced code, with each inline code span and each URL (`http://` or `https://` up to white space) as one word. For R2, fenced code shall consist of the lines classified as `fence` by the existing `lineKinds()` traversal on unmodified body lines.
  - R3. The parser shall end a sentence after `.`, `;`, `!` or `?` before white space, at a list marker (`-`, `*`, `+` or `<n>.` that opens a line) and at a blank line.
  - R4. WHEN `report` is set, the parser shall set `measures.sentencesOver25` to the sentences of more than 25 words and `shareOver25` to `sentencesOver25` divided by `sentences`, or null when `sentences` is 0.
  - R5. WHEN `aidlc cards validate --report` gives a card a row, the CLI shall add the six `measures` keys to the JSON row and end the `words` line with `items <r>+<a>=<n> sentences-over-25 <over>/<sentences>`.
  - R6. The CLI shall print every finding, registry error, exit code and other key or line of `aidlc cards validate`, with and without `--report`, as before the change.
  - R7. `docs/OPERATIONS.md` shall state (a) the six keys; (b) that a row holds no card text; (c) the `words` line suffix; (d) both item patterns over the card file; (e) that an inline list or unnumbered item is no item.
  - R8. `docs/OPERATIONS.md` shall state (a) that an inline code span or a URL is one word; (b) that a sentence ends after `.`, `;`, `!` or `?` before white space, at a list marker and at a blank line.
  - R9. `docs/OPERATIONS.md` shall state (a) that fenced code is dropped; (b) that a sentence under three words is dropped; (c) the share and its null; (d) that the 25-word share covers body sentences only.
  - R10. `docs/OPERATIONS.md` shall state (a) that the 25-word share is not the 40-word requirement target; (b) that the counts add no finding, warning or limit; (c) that issue 1391 chooses an item limit after one week of observations.
  - R11. `changelog.d/T0-CARD-ITEM-SENTENCE-REPORT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/card.test.ts` test `T0-CARD-ITEM-SENTENCE-REPORT acceptance 1` passes: sentences of 25 and 26 words and of 2 and 3 words; `v1.2`; `-`, `*` and `1.` markers; a blank line; fenced code; inline code holding `. `; a URL holding `.`, `?` and `;` and ending in `;`; a body item that counts; an unnumbered, a four-space and a `4)` item and an inline list that give no item; a body with no eligible sentence and an empty body, each with a null share. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. `tests/surface/cards-validate-one.test.ts` test `T0-CARD-WORD-REPORT acceptance 2` passes with the six keys in its expected row and the suffix on its expected `words` line, its only two changed lines. [R5] [R6] [dod arm 2]
  - 3. Every other test of the two files passes unchanged, `T0-CARD-WORD-REPORT acceptance 1` and `T0-CARD-SIZE-ADVISORY acceptance 1` included. [R5] [R6] [dod arm 2]
  - 4. Attempt evidence: on the base, tests 1 and 2 fail at a `deepEqual` of the counts, not at load; it holds the `not ok` line and the first error line of each, verbatim. [R1] [R4] [R5]
  - 5. Replaced code, reviewer-verified against the diff: the return line of `parseCardText`, and in `cards validate` the `report` row and the `words` text part, change in place. `cardWords`, `draftAdvisory`, the `words` shape, `Card` and `CONTRACT_FIELDS` are unchanged. [R6]
  - 6. Reviewer-verified against the diff: `docs/OPERATIONS.md` gains one paragraph and one blank line after the paragraph that starts `Draft advisory (card T0-CARD-SIZE-ADVISORY`, and no other line. The paragraph meets R7, R8, R9 and R10. [R7] [R8] [R9] [R10]
  - 7. Reviewer-verified against the diff: the fragment meets R11. [R11] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [R1] [R5] [dod arm 1]
depends_on: [T0-CARD-SIZE-ADVISORY]
budget: 44
tdd: true
sweep: "122 test files that name parseCardText, loadCardRegistry, ParsedCard, cards validate, lineKinds or docs/OPERATIONS.md pass on the prototype. aidlc cards impact: T0-OPS-ARCHIVE-SETUP also changes tests/surface/card.test.ts and docs/OPERATIONS.md. T0-AGENT-RELEASE-EVIDENCE, T0-ATTEMPT-ARTIFACT-JOURNAL, T0-CARD-ID-COMMENT-CI-2, T0-CLI-HOOK-MAIN-FAIL-CLOSED-DOCS, T0-HOOK-MAIN-FAIL-CLOSED-DOCS, T0-OPS-ARCHIVE-HOOKS, T0-OPS-ARCHIVE-HOOKS-2, T0-OPS-ARCHIVE-QUOTA, T0-OPS-ARCHIVE-REMAINDER-01, T0-OPS-ARCHIVE-REMAINDER-01-2, T0-OPS-ARCHIVE-REMAINDER-02, T0-OPS-ARCHIVE-REMAINDER-02-2, T0-REVIEW-ATTEMPT-EVIDENCE, T0-REVIEW-ATTEMPT-PROOF, T0-SOURCE-COMMENT-REFERENCE-BUDGET, T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON also change docs/OPERATIONS.md. These 19 cards are not ordered with this card: the orchestrator runs no two of them on a shared file at once. The held issue 1342 cards keep their hold and evidence obligations."
forbid: [network, credentials]
non_goals:
  - "a finding, warning, gate, exit code or item limit: issue 1391 chooses a limit after one week of these observations"
  - "a length check of requirement or acceptance items: the 40-word EARS target stays apart from the 25-word body share"
  - "words per item, front-matter sentences, or a heading or table row as a sentence end: the recipe of `intent/ste-writing.md` has none"
  - "an item in an inline `[...]` list or without a number"
  - "a change to a registered card or its obligations, the held issue 1342 cards included"
  - "Markdown container interpretation, including fences inside list items and block quotes: deferred to issue 1418"
hygiene: "On the prototype, each of 19 mutants, applied alone, fails a named test."
doc_sync: "docs/OPERATIONS.md, as acceptance 6 states: one new paragraph in `## Setup` after the Draft advisory paragraph; no archive card of issue 1342 moves or quotes it. docs/ARCHITECTURE.md, README.md and the skill files name no key of the report."
---

# T0-CARD-ITEM-SENTENCE-REPORT

Issue: 1388

## Deliverable
`aidlc cards validate --report` adds to each row the counts of numbered requirement and acceptance items with their sum, and the count of body sentences with the number and share over 25 words.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A20.txt`, section `#1388`, READY, order 5.
The counts report only: they block no validation and shorten no obligation of a registered card.
The issue text is unchanged since it was filed, and it has no comment.
Items follow the recipe over the whole card file. The `R` alternative of its pattern gives requirement items, the other gives acceptance items.
The one-week observation window of issue 1391 starts when this card merges.
The new `src/` comments name no card or requirement id.
Draft evidence: `_local/orch-2026-12-19/issue-1388/`, on 058f95d6 plus the prototypes of issues 1370, 1371, 1381, 1386 and 1387.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The prototype changes 40 lines outside this file. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Amendments
- 2026-12-22, the owner (standing delegation: decisions through Codex; applied by the orchestrator), after R3 decision 3 and before R3 decision 4: R2 counts as fenced code only the lines `lineKinds()` classifies as `fence` on unmodified body lines, and container fences are a non-goal deferred to issue 1418 (Codex answer-decide-sentence-report-r3.txt, option 1; the same rule as T0-CARD-SIZE-ADVISORY). The lane reverts the decision-2 prefix stripping and fixes the escaped-backtick finding.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-CARD-ITEM-SENTENCE-REPORT acceptance 1`, `card.test.ts`, with the R3 decision 1 to 4 regressions, each RED before its repair (decision 4 on 2316ebdb); the amendment removed the two container-fence cases; RED on a49c1fee: `not ok 28 - T0-CARD-ITEM-SENTENCE-REPORT acceptance 1: with report, the parse counts the numbered card-file items and the body sentences over 25 words [R1] [R2] [R3] [R4]`, first error line `Expected values to be strictly deep-equal:` | pass |
| 2 | `T0-CARD-WORD-REPORT acceptance 2`, `cards-validate-one.test.ts`, two changed lines; RED on a49c1fee: `not ok 43 - T0-CARD-WORD-REPORT acceptance 2: --report adds one row per selected active card and keeps the rest of the output [R3] [R4]`, first error line `Expected values to be strictly deep-equal:` | pass |
| 3 | DoD: every other test of the two files, unchanged | 64 of 64 pass |
| 4 | The two RED lines above; both fail at a `deepEqual` of the counts, not at load | RED recorded |
| 5 | Diff: the return line of `parseCardText`, the `report` row and the `words` text part change in place; guard sweep: mutants M1 to M19 and N1 to N17, each alone; N1 to N17 cover the R3 decision 1 to 4 repairs; N15 is equivalent: an escape or an unclosed run holds no white space, no `.;!?` and no placeholder, so `x` in its place changes no count | 35 of 35 non-equivalent killed |
| 6, 7 | One `docs/OPERATIONS.md` paragraph after the Draft advisory paragraph; one changelog line, for the reviewer | for R3 |
| 8 | DoD: `npm run typecheck` (`check:tree` included) and the three test files | exit 0 |

## PR summary
### What
`aidlc cards validate --report` adds six counts to each row: numbered requirement and acceptance items, their sum, body sentences, sentences over 25 words and their share. The `words` text line ends with `items <r>+<a>=<n> sentences-over-25 <over>/<sentences>`.
### Why / Intent
Issue 1388: issue 1391 needs one week of item and sentence observations before it chooses an item limit. A finding or limit now was not taken: no data supports one yet.
### How / Behaviour
`cardMeasures` in `src/artifacts/card.ts` counts the item lines of the card file. It splits the body at list markers and blank lines first, then after punctuation. A code span closes only on a backtick run of equal length. A top-level fence line becomes a blank line; container fences wait for issue 1418. `src/cli/main.ts` adds the counts to the row and the `words` line.
### System impact
Only `--report` output changes; findings, exit codes and output without `--report` stay the same.
CLI/API/state compatibility: six new keys in each report row; no option, exit code or stored record changes.
Performance and resource lifetime: a few regular expressions over each card text already in memory; no new file or process.
Concurrency and locking: Not applicable: the command reads only.
### Security
Permissions and trust boundaries: Not applicable: no new path, write or process.
Untrusted input: card text, read as before; the regular expressions have no nested quantifier.
Secrets and personal data: a row holds counts only, no card text.
Dependency changes: Not applicable: no package changes.
### Tests and review
Acceptance 1 proves each count and sentence break at the parser; acceptance 2 proves the JSON row and the text line.
Failure cases: a 25-word sentence, a two-word sentence, fenced code, a code span and a URL with punctuation, unnumbered and `4)` items, an inline list, an empty body, a marker after a trailing space, a bare marker, multi-line, double-backtick, unclosed, escaped and adjacent code spans, an escaped backtick before a span, a lone backslash, a link with a code label, and a backslash before a URL.
Evidence and verification limits: the DoD passed on Windows with Node 22; 35 mutants fail a test, and one is equivalent. CI runs the full suite.
### Risk
Low: report output only.
Failure and detection: a wrong count shows in the row; nothing gates on it.
Rollback and state recovery: a revert removes the keys; no state is left.
### Ownership
Card T0-CARD-ITEM-SENTENCE-REPORT, issue 1388.
### Docs
`docs/OPERATIONS.md` Setup paragraph, `changelog.d/T0-CARD-ITEM-SENTENCE-REPORT.md`.
