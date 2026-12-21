---
id: T0-CARD-ID-COMMENT-DETECTOR
title: "`scripts/card-id-comments.ts` exports `findCardIdComments`, which returns the line and id of each card, requirement and numbered acceptance reference in a comment of TypeScript text (issue 1384)"
status: todo
branch: T0-CARD-ID-COMMENT-DETECTOR
worktree: D:\wt\AIDLC\T0-CARD-ID-COMMENT-DETECTOR
allow_paths:
  - scripts/card-id-comments.ts
  - tests/infra/card-id-comments.test.ts
  - changelog.d/T0-CARD-ID-COMMENT-DETECTOR.md
  - specs/tasks/T0-CARD-ID-COMMENT-DETECTOR.md
dod_command: npm run typecheck && node --test tests/infra/card-id-comments.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a comment of the TypeScript text holds a whole token that matches `CARD_ID_REGEX`, `findCardIdComments` shall return a finding whose `id` is that token.
  - R2. `findCardIdComments` shall return findings from leading, trailing, multiline, JSDoc and end-of-file comments in text order, without duplicates caused by repeated range discovery.
  - R3. `findCardIdComments` shall give each finding as `line` one plus the number of LF characters before the reference.
  - R4. WHEN a comment holds a whole `R<n>` token, `findCardIdComments` shall return it as `id`, except unbracketed `R2` or `R3` without an immediately preceding whole `requirement` or `requirements` token (case-insensitive).
  - R5. WHEN a comment holds the word `acceptance` in any letter case, then spaces or tabs, then a whole token of digits `<n>`, `findCardIdComments` shall return `acceptance <n>` as `id`.
  - R6. `findCardIdComments` shall return no finding from a string literal, template text, regex literal or a token inside a longer run of word characters and `-`.
  - R7. `scripts/card-id-comments.ts` shall export `findCardIdComments` and the type `CardIdComment`, read no file, and import only `typescript` and `src/core/types.ts`.
  - R8. `changelog.d/T0-CARD-ID-COMMENT-DETECTOR.md` shall hold one line that states the deliverable.
acceptance:
  - 1. The new test `T0-CARD-ID-COMMENT-DETECTOR acceptance 1` passes. RED with the stand-in: it fails at its first `deepEqual`, actual `[]`. [R1] [R2] [R3] [dod arm 2]
  - 2. The new test `T0-CARD-ID-COMMENT-DETECTOR acceptance 2` passes. RED with the stand-in: it fails at its `deepEqual`, actual `[]`. [R4] [R5] [R6] [dod arm 2]
  - 3. Attempt evidence: each mutant of the Mutants table, applied alone to the candidate, fails the test the row names. [R1] [R2] [R3] [R4] [R5] [R6]
  - 4. Reviewer-verified against the diff: the module meets R7. It replaces no code, and `scripts/move-check.ts` keeps its own comment walk unchanged. [R7]
  - 5. Reviewer-verified against the diff: the fragment meets R8. `tests/surface/changelog-fragments.test.ts` passes. [R8] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 60
tdd: true
sweep: "On 07c8a97f `CARD_ID_REGEX` is at src/core/types.ts:24, and the comment walk of scripts/move-check.ts is at lines 292-305, as issue 1384 cites. src/core/router.ts:108 finds the first card id in request text; no module finds references in comments. src/artifacts/run-records.ts:1 names two cards in a comment; src/artifacts/plan.ts:65-67 holds card ids in strings. No open card holds a path of this card (impact.txt)."
forbid:
  - network
  - "a new dependency or a change to package.json"
  - "a change under src/, .github/ or docs/: issue 1385 (card T0-CARD-ID-COMMENT-CI) and issue 1394 add the checks and their docs"
non_goals:
  - "a command-line entry, a file reader or a git diff: issues 1385 and 1394 read files and diffs"
  - "enforcement, edits or deletions in the historical tree"
  - "TSX and JavaScript text: the text is parsed as TypeScript, and a syntax error leaves the compiler's recovered tree, which is read"
  - "a bare `R2` or `R3` that means a requirement, such as `(R3)` after a rule: it gives nothing; `[R3]` or `requirement R3` marks it"
  - "`acceptance item 4`, `acceptance items 1 to 3`, or `acceptance` and its number on two lines: they give nothing"
  - "a card-id family such as `T0-OPS-ARCHIVE-*`: its token ends in `-`, so it gives nothing"
hygiene: "Prototype on 07c8a97f: 54 changed lines outside the card file (script 30, test 23, fragment 1). Budget 60 is 111% of 54. Codex card rounds: see Decision and Draft evidence."
doc_sync: "The changelog fragment. No doc lists the scripts that have no command; the doc comment of `findCardIdComments` states its rule. Issues 1385 and 1394 document the checks that use it."
---

# T0-CARD-ID-COMMENT-DETECTOR

Issue: 1384

## Deliverable
`findCardIdComments(text)` returns `{ line, id }` for each card, requirement and numbered acceptance reference in a comment of TypeScript text. It reads comments through the compiler, so references in strings, template text and regex literals give nothing.

## Decision
Codex's answer A19 (`_local/orch-2026-12-19/solutions/answer-A19.txt`, "#1384") is the decision under the owner's delegation: READY, one card, separate from the CI card of issue 1385. A19 read the issue as filed. The issue was edited at 2026-12-21T04:48:37Z, after A19. The edit adds requirement and acceptance references, a review-stage rule, fixtures for ambiguous cases, and issue 1394 as a second consumer. It sets the estimate to 36-54 lines. In card round 1 Codex required that edited acceptance. In card round 2 Codex chose R4: every bare `R2` or `R3` is a review stage. It also required the whole-token boundary before `requirement`.

Issues 1385 and 1394 import `findCardIdComments` and `CardIdComment` from this module. The kind of a finding follows from its `id`: a card id, `R<n>` or `acceptance <n>`.

## Design
- Parse: `ts.createSourceFile` with `ScriptKind.TS` and parent nodes set.
- Walk: each node from the source file down through `getChildren`, the end-of-file token included. At each node, `ts.forEachLeadingCommentRange` at its full start and `ts.forEachTrailingCommentRange` at its end collect ranges into a map keyed by start. Nodes that share a boundary give the same range, so each comment is read once.
- A JSDoc node is not walked: its comment is a leading range of its node, and its children lie inside that comment.
- The callback returns nothing: a truthy return stops the compiler's range walk at its first comment.
- Match: in each range, sorted by start, each run of word characters and `-` is one token. R1, R4 and R5 decide whether it is a reference. Each match is one finding, so two references on one line give two findings.
- Line: one plus the LF characters before the reference, as git counts lines. The compiler also breaks lines at a lone CR, U+2028 and U+2029.

Review stages: this repository names its review stages R2 and R3. In `src/` comments on 07c8a97f, 227 whole `R2` or `R3` tokens are stages under R4, such as `the R3 verdict`, `an R2 round` and `Formal review (R3)`. Of them, 180 are not followed by `review` or `decision` (tree-count.txt, an exact token count). A few are requirement references, such as `(R3)` at src/cli/main.ts:427; they give nothing (non_goals).

Counts on 07c8a97f (tree-count.txt): card ids on 793 lines in 83 files, the issue's count at 6caeb21e. Requirement references are on 192 lines in 39 files, and acceptance references on 5 lines. Any reference is on 919 lines in 86 files.

## Test cases
Both tests are in `tests/infra/card-id-comments.test.ts`. Their fixtures document the ambiguous cases.

| Test | Comment text | Findings |
|---|---|---|
| acceptance 1 | `//` leading, with ids in `specs/tasks/T0-PATH.md` and in backticks; `//` trailing; a block with its id on its second line; JSDoc with two ids on one line and `@returns // T0-TAG`; a block inside a function body and a `//` after it; a last line with no line end | each id once, with its line, in text order; the same with CRLF |
| acceptance 1 | `/* lone CR\r U+2028\u2028 U+2029\u2029 */ // T0-SEP` then `// T0-NEXT` | lines 1 and 2 |
| acceptance 1 | `/* T0-ONLY */`; empty text | line 1; none |
| acceptance 2 | ids in quotes, template text, `//` inside template text, `/[//] .../` and `/[/][*] ... [*][/]/g`; a rationale; `@ts-expect-error`; `eslint-disable`; `/// <reference>` | none |
| acceptance 2 | `${s /* T0-IN-SUBST */}` | `T0-IN-SUBST`: a real comment inside a substitution |
| acceptance 2 | `R1 [R3] requirement R2 Requirements R3 acceptance 4 Acceptance\t12 R12` | `R1`, `R3`, `R2`, `R3`, `acceptance 4`, `acceptance 12`, `R12` |
| acceptance 2 | `R3 decision 1, R2 review, an R3 block, the R2 round, (R3), R3.` | none: review stages |
| acceptance 2 | `card T0-EXAMPLE R3; R2 and R4; [R2]` | `T0-EXAMPLE`, `R4`, `R2`: a bare R3 or R2 is a stage |
| acceptance 2 | `xT0-PARTIAL T0-LOWER-case T0-HYPHEN- T0_UNDERSCORE xR1 R1x R2D2 acceptance 4a acceptance item 4 acceptances 4 prerequirement R2 non-requirements R3` | none |

## RED
Stand-in: `scripts/card-id-comments.ts` exports the type `CardIdComment` and a `findCardIdComments` that returns `[]`. The import resolves, so each test fails at its assertion, not at load. The RED commit holds the test and the stand-in. The fix commit replaces the stand-in.

The RED evidence is the `not ok` line and the first error line of each failing test, verbatim. Draft RED (red.txt):

```text
not ok 1 - T0-CARD-ID-COMMENT-DETECTOR acceptance 1: leading, trailing, multiline, JSDoc and end-of-file comments give each id once, on its LF-counted line [R1] [R2] [R3]
Expected values to be strictly deep-equal:
not ok 2 - T0-CARD-ID-COMMENT-DETECTOR acceptance 2: requirement and acceptance references count, and strings, templates, regex literals, review stages and partial tokens do not [R4] [R5] [R6]
Expected values to be strictly deep-equal:
```

## Mutants
Each is applied alone to `scripts/card-id-comments.ts` of the prototype (mutants.txt, by mutants.mjs).

| Id | Change | Fails |
|---|---|---|
| M1 | JSDoc nodes walked | acceptance 1 (`T0-TAG` twice) |
| M2 | ranges kept in a list, not keyed by start | acceptance 1 |
| M3 | end-of-file token skipped | acceptance 1, 2 |
| M4 | trailing ranges not read | acceptance 1, 2 |
| M5 | leading ranges not read | acceptance 1, 2 |
| M6 | line of the range start | acceptance 1 |
| M7 | line from the compiler line map | acceptance 1 |
| M8 | reference matched inside a longer token | acceptance 2 |
| M9 | ranges not sorted by start | acceptance 1 |
| M10 | the whole text read as one comment | acceptance 2 |
| M11 | the callback returns the map | acceptance 1, 2 |
| M12 | comments from a scanner run without the parser | acceptance 2 (scanner-probe.txt) |
| M13 | no review-stage rule | acceptance 2 |
| M14 | a stage only before `review` or `decision` | acceptance 2 |
| M15 | a bracketed R2 or R3 is a stage | acceptance 2 |
| M16 | R2 or R3 after `requirement` is a stage | acceptance 2 |
| M17 | `acceptance` in lower case only | acceptance 2 |
| M18 | the number after `acceptance` runs on into a longer token | acceptance 2 |
| M19 | R2 and R3 never references | acceptance 2 |
| M20 | `requirement` matched as the end of a longer token | acceptance 2 |

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 54 lines outside this file, which leaves 45 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records: keep one line per PR summary label and one Attempt evidence row per item. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/card-id-comments.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 5 and 6 pass; with the stand-in, acceptance 1 and 2 fail at their `deepEqual`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1384/`, on 07c8a97f: `red.txt` (excerpt) and `red-full.txt`, `red-stand-in.ts`, `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `scanner-probe.txt` (by `scanner-probe.ts`), `jsdoc-probe.ts`, `tree-count.txt` (by `tree-count.ts`), `ref-survey.txt`, `proto.diff`, `numstat.txt`, `impact.txt`, `validate.txt`, `issue.md`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## PR summary
### What
`scripts/card-id-comments.ts` exports `findCardIdComments(text)` and the type `CardIdComment`. It returns `{ line, id }` for each card, requirement and numbered acceptance reference in a TypeScript comment.
### Why / Intent
Issue 1384: the checks of issues 1385 and 1394 need one detector of references in comments. A plain grep was not taken: it also reads strings, templates and regex literals.
### How / Behaviour
The compiler parses the text and gives each comment range once, keyed by start. Each whole token is a card id, `R<n>` or `acceptance <n>`. A bare `R2` or `R3` is a review stage and gives nothing.
### System impact
CLI/API/state compatibility: Not applicable: a new module with no caller, command or stored record.
Performance and resource lifetime: One parse and one walk of the given text; it reads no file and starts no process.
Concurrency and locking: Not applicable: a pure function with no shared state.
### Security
Permissions and trust boundaries: Not applicable: the function reads only its argument.
Untrusted input: The text is parsed by the compiler and matched by fixed regular expressions; it is never run.
Secrets and personal data: Not applicable: the function writes nothing.
Dependency changes: Not applicable: `typescript` is already a dependency.
### Tests and review
`tests/infra/card-id-comments.test.ts` acceptance 1 checks comment kinds, order and LF line counts; acceptance 2 checks reference rules and literals that give nothing.
Failure cases: Strings, template text, regex literals, review stages and partial tokens give no finding; a 9000-term expression keeps its trailing reference; 20 mutants each fail a test.
Evidence and verification limits: The DoD passed on Windows with Node 22. The full suite and build run in CI.
### Risk
Low: a new module that nothing calls yet.
Failure and detection: A missed or extra reference shows as a failed assertion in the card's tests.
Rollback and state recovery: Revert the commit; the change leaves no state.
### Ownership
Card T0-CARD-ID-COMMENT-DETECTOR, goal g-20261221062611-ad6329, issue 1384.
### Docs
The changelog fragment. Not applicable for other docs: issues 1385 and 1394 document the checks.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | DoD; RED 74b93dd2: `not ok 1 - T0-CARD-ID-COMMENT-DETECTOR acceptance 1: leading, trailing, multiline, JSDoc and end-of-file comments give each id once, on its LF-counted line [R1] [R2] [R3]` / `Expected values to be strictly deep-equal:` | pass |
| 2 | DoD; RED 74b93dd2: `not ok 2 - T0-CARD-ID-COMMENT-DETECTOR acceptance 2: requirement and acceptance references count, and strings, templates, regex literals, review stages and partial tokens do not [R4] [R5] [R6]` / `Expected values to be strictly deep-equal:` | pass |
| 3 | Guard sweep: the draft `mutants.mjs` (M10 and M12 retargeted to the work-list loop) on the candidate; M1-M20 each fail the test the Mutants table names; the recursive walk of R3 decision 1 fails acceptance 1 (RangeError); `\s+` after `acceptance` (R3 decision 3) fails acceptance 2 | pass |
| 4 | Reviewer, against the diff (R7) | R3 |
| 5 | DoD: `tests/surface/changelog-fragments.test.ts`; reviewer (R8) | pass |
| 6 | DoD: `npm run typecheck`, `check:tree` included | pass |
