---
id: T0-MARKDOWN-CONTAINER-FENCES
title: "`lineKinds` reads each Markdown line inside its list items and block quotes, so the draft advisory, the run-record strip and the pull request text find fences and headings in them (issue 1418, part 2 of 2)"
status: todo
branch: T0-MARKDOWN-CONTAINER-FENCES
worktree: D:\wt\AIDLC\T0-MARKDOWN-CONTAINER-FENCES
allow_paths:
  - src/artifacts/run-records.ts
  - src/artifacts/markdown-containers.ts
  - tests/surface/cards-validate-one.test.ts
  - tests/infra/strip-run-records.test.ts
  - tests/infra/pr-summary.test.ts
  - tests/surface/export-importers.test.ts
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - changelog.d/T0-MARKDOWN-CONTAINER-FENCES.md
  - specs/tasks/T0-MARKDOWN-CONTAINER-FENCES.md
dod_command: npm run typecheck && node --test tests/infra/markdown-containers.test.ts tests/surface/card.test.ts tests/surface/cards-validate-one.test.ts tests/infra/strip-run-records.test.ts tests/infra/pr-summary.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `lineKinds` shall read each line through one `markdownContainers` reader, with `literal` set while a fenced code block is open, and shall test its fence and heading rules on the reader's `content`.
  - R2. WHILE a fenced code block is open and a line continues every container, `lineKinds` shall return `fence` for the line and end the block only at a closing fence line in `content`.
  - R3. WHEN a line does not continue every container around an open fenced code block, `lineKinds` shall end the block and read the same line as a line outside one.
  - R4. The draft advisory, the run-record start lines, and the pull request summary start and its nine required headings shall match the raw line as before, so a heading line that starts with a list or quote marker matches no name.
  - R5. A level 1 or 2 heading in a list item or block quote shall end a run-record section and the pull request summary, as a heading outside one does.
  - R6. A new paragraph of `docs/OPERATIONS.md` shall state (a) that the run records, the pull request text and the draft advisory read list items and block quotes; (b) the four-column tab stops; (c) up to three spaces before a marker; (d) that a fence in a container ends with it.
  - R7. The paragraph of R6 shall state (e) that a marker in a fence opens nothing; (f) that a heading in a container ends a section; (g) that the start lines, the nine summary headings and the advisory headings match the whole line.
  - R8. The paragraph of R6 shall state (h) that lazy continuation lines are not read; (i) that list starts ignore the paragraph rules, so any list marker opens an item and an empty item stays open across a blank line.
  - R9. The module map of `docs/ARCHITECTURE.md` shall state that `lineKinds` reads each line through `markdown-containers.ts`.
  - R10. `changelog.d/T0-MARKDOWN-CONTAINER-FENCES.md` shall hold one line that states the deliverable.
  - R11. The Item and sentence report paragraph of `docs/OPERATIONS.md` shall state that fenced code in a list item or block quote is dropped and ends a sentence, as at the top level (issue 1434).
acceptance:
  - 1. `tests/surface/cards-validate-one.test.ts` test `T0-MARKDOWN-CONTAINER-FENCES acceptance 1` passes. Each body of issue 1418 gives the advisory `['## Mutants']`. As JavaScript strings, with `\x20` for each space directly before `#`, the bodies are F1 `- ~~~md\n\x20\x20## Design\n  ~~~\n\n## Mutants`; decision 2 item 1 `~~~md\n- ~~~\n## Design\n~~~\n## Mutants`; item 2 `- - ~~~md\n\x20\x20\x20\x20## Design\n    ~~~\n\n## Mutants`; item 3 `    - ~~~md\n\n## Mutants` and `-     ~~~md\n\n## Mutants`; item 4 `- ~~~md\n\x20\x20## Design\n\n## Mutants`; item 5 `1. parent\n   1. child\n\n    ~~~\n\x20\x20\x20## Design\n   ~~~\n\n## Mutants`; item 6 `-\t~~~md\n\x20\x20\x20\x20## Design\n    ~~~\n\n\x20\x20\x20\x20## Mutants`. [R1] [R2] [R3] [dod arm 2]
  - 2. The same file's test `T0-MARKDOWN-CONTAINER-FENCES acceptance 2` passes. Each body gives `['## Mutants']`, written as in item 1. A fence in a quote `> ~~~md\n>\x20## Design\n> ~~~\n\n## Mutants`; an item in a quote ``> - ```md\n>\x20\x20\x20## Design\n>   ```\n\n## Mutants``; a quote in an item `- > ~~~md\n  >\x20## Design\n  > ~~~\n## Mutants`; a quote marker in a top-level fence `~~~md\n> ~~~\n## Design\n~~~\n## Mutants`; a tab after a quote marker, fence unterminated `>\t~~~md\n>\t## Design\n## Mutants`; the raw-name body `-\x20## Design\n>\x20## Size estimate\n## Mutants`. [R1] [R2] [R3] [R4] [dod arm 2]
  - 3. `tests/infra/strip-run-records.test.ts` test `T0-MARKDOWN-CONTAINER-FENCES acceptance 3` passes. A fence in a list item, in a block quote and in the parent item after the child ends no section. The closing line of an item's fence opens no fence. A fence ends with its item. A heading in a list item and in a block quote ends a section. Each result equals the expected text byte for byte. [R1] [R2] [R3] [R5] [dod arm 2]
  - 4. `tests/infra/pr-summary.test.ts` test `acceptance 4` of `T0-MARKDOWN-CONTAINER-FENCES` passes. A fenced sample in a list item and in a block quote stays whole in the pull request text. A heading in a list item ends the summary. [R1] [R2] [R5] [dod arm 2]
  - 5. Every other test of the DoD files passes unchanged, `T0-CARD-SIZE-ADVISORY acceptance 1`, the T0-PR-SUMMARY-FENCES rows and strip acceptance 1 to 4 included. [R1] [R4] [dod arm 2]
  - 6. Attempt evidence: on the RED commit over T0-MARKDOWN-CONTAINER-PREFIX, tests 1, 3 and 4 fail at their first failing assertion, not at load. Test 1 fails on F1 and items 4, 5 and 6. [R1] [R2] [R3] [R5]
  - 7. Attempt evidence: each mutant F1 to F8 of the Mutants table, applied alone, fails the tests it names. [R1] [R2] [R3]
  - 8. Attempt evidence: for every unchanged tracked `.md` file, line kinds equal the base. For every such file under `specs/`, `prBody`, `stripRunRecords` and the advisory also equal the base. [R1] [R4] [R5]
  - 9. Reviewer-verified against the diff. In `lineKinds` the fence and heading tests read `content` in place of `bare`, and the open-fence branch also needs `continued`. `STARTS`, `HEADING`, the fence patterns, `stripRunRecords`, `prBody`, `prSummaryBody` and `draftAdvisory` stay. The `TEST_ONLY` entry of `markdownContainers` is removed. [R1] [R2] [R3] [R4]
  - 10. Reviewer-verified against the diff. `docs/OPERATIONS.md` gains one paragraph and one blank line after the paragraph that starts `Run records of merged cards`, and no other line; the paragraph meets R6 to R8. The `docs/ARCHITECTURE.md` sentence meets R9, and the fragment meets R10. [R6] [R7] [R8] [R9] [R10] [dod arm 2]
  - 11. The typecheck is clean, `check:tree` included. [R1] [dod arm 1]
  - 12. Reviewer-verified against the diff. The Item and sentence report paragraph meets R11. Its change is the sole exception to the no-other-line rule of acceptance 10. [R11]
depends_on: [T0-MARKDOWN-CONTAINER-PREFIX]
budget: 70
tdd: true
sweep: "Prototype: of 1816 tracked `.md` files in both checkouts, only `docs/OPERATIONS.md` changes line kinds. All 1106 files under `specs/` give the base `prBody`, `stripRunRecords` and advisory results. The changelog fragment exists only in the candidate. On the round 2 prototype, with the card in `specs/tasks/`, 56 test files pass: the 49 that name `run-records`, `github-ship.ts`, `lineKinds`, `prBody`, `parseCardText`, `loadCardRegistry`, `cards validate`, `strip-run-records` or `markdown-containers`, and 7 that read the guides; 1278 tests pass and 4 skip."
forbid: [network]
non_goals:
  - "the matched names: the advisory headings, `## Attempt evidence`, `## PR summary` and the nine `### ` headings still match the raw line"
  - "the limits of T0-MARKDOWN-CONTAINER-PREFIX: a lazy continuation line ends its containers and the fence in them; HTML blocks and setext headings are not read"
  - "the skill file subset of `tests/surface/templates.test.ts` (T0-LOOP-COMMAND-VALIDATION): it reads no `lineKinds` and stays as it is"
  - "a change to the reasons or the order of the draft advisory (T0-CARD-SIZE-ADVISORY R2)"
  - "a Markdown parser package or other dependency"
hygiene: "Prototype: 62 changed lines outside the card file. Each mutant F1 to F8 fails the tests it names."
doc_sync: "docs/OPERATIONS.md, after the Run records paragraph of Companion skills, which no archive card of issue 1342 moves; docs/ARCHITECTURE.md module map. The Draft advisory and Pull request text paragraphs stay; the new paragraph covers them."
---

# T0-MARKDOWN-CONTAINER-FENCES

Issue: 1418 (follow-up of issue 1387), part 2 of 2.

## Deliverable
`lineKinds` reads each line after the prefixes of its list items and block quotes. A fence in a container hides its headings and ends with the container. A marker inside a fence opens nothing.

## Decision
Codex's solution is the decision under the owner's standing delegation: `_local/orch-2026-12-19/solutions/answer-W3.txt`, section `#1418`, READY, card 2 of 2. The three readers of `lineKinds` get the change together. A new `src/` comment cites issue 1418 and names no card id.

Behaviour change: a level 1 or 2 heading in a list item or block quote now ends a run-record section and the pull request summary (R5). Today it reads as text. No tracked file has one.

Order: serial with T0-CARD-ITEM-SENTENCE-REPORT (`cards-validate-one.test.ts`), T0-SHIP-PR-SUMMARY-FILE (`pr-summary.test.ts`) and cards that edit the two guides.

## Mutants
Each is applied alone to `lineKinds`. The column names the failing acceptance test.

| Id | Change | Fails |
|---|---|---|
| F1 | the raw line read, containers ignored | 1, 3, 4 |
| F2 | a fence does not end with its container | 1, 2, 3 |
| F3 | `literal` never set | 1, 2, `T0-CARD-SIZE-ADVISORY acceptance 1` |
| F4 | the heading rule reads the raw line | 1, 3, 4 |
| F5 | the opening fence rule reads the raw line | 1, 3, 4 |
| F6 | the closing fence rule reads the raw line | 1 |
| F7 | the line that ends a fence's container stays in the fence | 1, 2, 3 |
| F8 | a new container reader for each line | 1, 2, 3, 4 |

## Size
IF the card PR, run records included, exceeds 130 changed lines by `git diff --numstat` THEN the lane stops before ship and reports.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `cards-validate-one.test.ts` `T0-MARKDOWN-CONTAINER-FENCES acceptance 1` | pass |
| 2 | same file, `T0-MARKDOWN-CONTAINER-FENCES acceptance 2` | pass |
| 3 | `strip-run-records.test.ts` `T0-MARKDOWN-CONTAINER-FENCES acceptance 3` | pass |
| 4 | `pr-summary.test.ts` `T0-MARKDOWN-CONTAINER-FENCES: prBody` `acceptance 4` | pass |
| 5 | DoD: 481 and 92 tests, 0 fail; 127 related test files plus `export-importers.test.ts`: 3174 tests, 0 fail, 27 skip | pass |
| 6 | RED 11e11ea7, `red.txt`: ``not ok 1 - acceptance 4: a fenced sample in a list item or block quote stays whole, and a heading in one ends the summary [R1] [R2] [R5]``, first error line `` - ```sh ``; ``not ok 2 - T0-MARKDOWN-CONTAINER-FENCES acceptance 3: a fence in a list item or block quote starts and ends no section and ends with its container; a heading in one ends a section [R1] [R2] [R3] [R5]``, first error line `a fence in a list item ends no section`; ``not ok 3 - T0-MARKDOWN-CONTAINER-FENCES acceptance 1: each body of issue 1418 gives the advisory only `\#\# Mutants` [R1] [R2] [R3]``, first error line `Expected values to be strictly deep-equal:`, with T0-MC-01, 06, 07 and 08 wrong (F1, items 4, 5, 6). Acceptance 2 passed on RED. | pass |
| 7 | `mutants-fences.json`, each mutant alone over the three acceptance test files: F1 1, 3, 4; F2 1, 2, 3; F3 1, 2, `T0-CARD-SIZE-ADVISORY acceptance 1`; F4 and F5 1, 3, 4; F6 1; F7 1, 2, 3; F8 1, 2, 3, 4 | 8 of 8 killed |
| 8 | Sweep over the candidate's tracked `.md` bytes with base and candidate sources: 1822 files, 1109 under `specs/`, no kind, `prBody`, strip or advisory change | pass |
| 9 | diff of `lineKinds`; `TEST_ONLY` entry removed | for R3 |
| 10, 12 | diff of the two guides and the fragment | for R3 |
| 11 | `npm run typecheck` in the DoD | pass |

Guard sweep: the change adds one guard, `continued` on the open-fence branch; F2 removes it and fails acceptance 1, 2 and 3.

## PR summary
### What
`lineKinds` now reads each Markdown line after its list item and block quote prefixes. A fence in a container hides its headings and ends with the container.
### Why / Intent
Issue 1418, part 2 of 2: a fence in a list item did not hide its `## ` lines, so the draft advisory, the run-record strip and the pull request text misread them. Issue 1434 asks the sentence report to drop such fences too. No Markdown parser package is added: the callers need raw physical lines.
### How / Behaviour
`lineKinds` keeps one `markdownContainers` reader and passes `literal` while a fence is open. The fence and heading rules test the reader's `content`. A line that does not continue every container ends the fence and is read again as a line outside one.
### System impact
CLI/API/state compatibility: a level 1 or 2 heading in a list item or block quote now ends a run-record section and the pull request summary. No tracked file has one.
Performance and resource lifetime: one container reader per text; each line is scanned a fixed number of times more.
Concurrency and locking: Not applicable: a pure function with no shared state.
### Security
Permissions and trust boundaries: Not applicable: no file, process or network access is added.
Untrusted input: card and Markdown text; the patterns are anchored and bounded.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none added.
### Tests and review
Four acceptance tests cover the issue bodies, quotes, nested items, tabs, the strip and the pull request text.
Failure cases: unterminated fences, a fence that ends with its item, a marker inside a fence, and heading lines after a marker.
Evidence and verification limits: the DoD passed on Windows; eight named mutants fail. CI runs the full suite and the build.
### Risk
Low: a sweep of every tracked Markdown file shows no change in line kinds or in the three readers.
Failure and detection: a wrong reading shows as a wrong advisory, strip result or pull request text, and the acceptance tests catch the known forms.
Rollback and state recovery: revert the commit; no state is written.
### Ownership
Card T0-MARKDOWN-CONTAINER-FENCES, goal g-20261222010001-f945ed, issues 1418 and 1434.
### Docs
`docs/OPERATIONS.md` gains the Markdown containers paragraph and corrects the sentence report. `docs/ARCHITECTURE.md` module map and a changelog fragment.
