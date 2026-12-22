---
id: T0-CARD-ARM-LIST-GRAMMAR
title: "`[CARD-ACC-VERB]` reads arm ranges and word lists as citations (issue 1440)"
status: todo
branch: T0-CARD-ARM-LIST-GRAMMAR
worktree: D:\wt\AIDLC\T0-CARD-ARM-LIST-GRAMMAR
allow_paths:
  - src/artifacts/card.ts
  - tests/surface/card.test.ts
  - changelog.d/T0-CARD-ARM-LIST-GRAMMAR.md
  - specs/tasks/T0-CARD-ARM-LIST-GRAMMAR.md
dod_command: npm run typecheck && node --test tests/surface/card.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN an item's first token after its number starts with a `[CARD-ACC-VERB]` verb, holds no `/` or `\`, and ` :: ` follows it, `parseCardText` shall read only `[R<digits>]`, `[dod arm <list>]` and `[dod arms <list>]` after ` :: ` as citations, case-sensitively.
  - R2. `parseCardText` shall read as `<list>` runs of digits, each two joined by `-`, `, `, ` to `, or ` and ` or ` or ` after an optional comma.
  - R3. WHEN only citations follow the ` :: ` of R1, `parseCardText` shall warn `[CARD-ACC-VERB]` for each list `2`, `1, 2`, `1, 2, 3`, `1, 2, 3, 4`, `1, 2, 3, 4, 5`, `3-7`, `2 to 8`, `1, 5 and 6`, `1, 3-12`, `1 or 3`, `1, 2, and 3` and `1, 2, or 3`.
  - R4. WHEN other text follows the ` :: ` of R1, such as `rejects input`, `[dod arms 3-]`, `[dod arms -7]`, `[dod arms 1,5]`, `[dod arms 1, to 2]` or `[dod arms 1 plus 3]`, `parseCardText` shall not warn `[CARD-ACC-VERB]`.
  - R5. `changelog.d/T0-CARD-ARM-LIST-GRAMMAR.md` shall hold one line that states the deliverable.
acceptance:
  - 1. tests/surface/card.test.ts :: every arm-list form is a citation, so a citation-only proof warns and a named proof does not [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Every other DoD test passes unchanged. [R1] [R4] [dod arm 1] [dod arm 2]
  - 3. reviewer-verified against the diff: `src/artifacts/card.ts` changes only the arm-list pattern and one comment citing issue 1440. [R1] [R2]
  - 4. reviewer-verified against the diff: the fragment meets R5. [R5] [dod arm 2]
  - 5. Attempt evidence: each mutant alone fails item 1's test: the base list `\d+(?:, \d+)*`; a joiner or optional comma dropped; digits optional before or after a joiner; comma spacing loosened; any word as a joiner; a comma before ` to `; any text after the first number. [R2] [R4]
depends_on: [T0-CARD-TEST-PROOF-FORM]
budget: 24
tdd: true
forbid:
  - network
  - credentials
  - "a card PR over 99 changed lines by `git diff --numstat`, run records included: the lane stops before ship"
non_goals:
  - "a requirement list such as `[R1, R2]`: test-name text, as for `[CARD-REQ-DANGLING]`"
  - "an arm list outside R2, such as `[DoD arm 1]`: test-name text"
---

# T0-CARD-ARM-LIST-GRAMMAR

## Deliverable
`[CARD-ACC-VERB]` warns on `1. test.ts :: [R1] [dod arms 3-7]` and other range and word lists (R3 finding F3 of PR 1441).

## Decision
At 2bdeed0e, 14 arm lists in `specs/tasks/` use the R3 forms `3-7` to `1 or 3`. R2 is the issue's pattern plus ` or ` and `, or `.
Order: T0-OPS-ARCHIVE-SETUP shares `card.test.ts`, so the two run in turn.
Evidence: `_local/orch-2026-12-19/issue-1440/`; 16 changed lines.

## PR summary
### What
`[CARD-ACC-VERB]` now reads range and word arm lists as citations. Before, `1. test.ts :: [R1] [dod arms 3-7]` gave no warning; now it warns.
### Why / Intent
Issue 1440: finding F3 of PR 1441 showed that the old list `\d+(?:, \d+)*` read `[dod arms 3-7]` as a test name. A wider pattern such as any text after a number was not taken, because it reads `[dod arms 3-]` as a citation.
### How / Behaviour
In `parseCardText`, an arm list joins numbers by `-`, `, `, ` to `, or ` and ` or ` or ` after an optional comma.
### System impact
Some card items that held only citations now get a warning, which does not block.
CLI/API/state compatibility: Not applicable: no command, option, exit code or stored record changes.
Performance and resource lifetime: Not applicable: one regular expression changes, with no new process or file.
Concurrency and locking: Not applicable: the parse is a pure function.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: card text, as before; the pattern has no nested unbounded repetition of the same text.
Secrets and personal data: Not applicable: none.
Dependency changes: Not applicable: none.
### Tests and review
A new test in `tests/surface/card.test.ts` checks the twelve R3 lists and ten forms that are not citations.
Failure cases: the arm lists `3-`, `-7`, `1,5`, `1,  5`, `1, to 2`, `1 plus 3`, `1 to` and `1 or`, and `[R1, R2]` and `[DoD arm 1]`, stay test-name text.
Evidence and verification limits: the DoD passed on this branch on Windows; CI runs the full suite and the build.
### Risk
Low: the change only adds warnings.
Failure and detection: a missed form shows as an absent `[CARD-ACC-VERB]` in `aidlc cards validate`.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-CARD-ARM-LIST-GRAMMAR, issue 1440, run by the aidlc loop.
### Docs
The changelog fragment records the change. No other document names the arm-list form.

## Attempt evidence
RED at df1b6170: `not ok 1 - every arm-list form is a citation, so a citation-only proof warns and a named proof does not`, first error line `citation only: [dod arms 3-7]`.

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/card.test.ts`, the new test | pass |
| 2 | the DoD command | pass, exit 0 |
| 3 | diff of `src/artifacts/card.ts`: the list pattern and one comment citing issue 1440 | for the reviewer |
| 4 | `changelog.d/T0-CARD-ARM-LIST-GRAMMAR.md`, checked by `tests/surface/changelog-fragments.test.ts` | pass |
| 5 | 18 mutants, each alone, below | each fails item 1's test |

Guard sweep, each mutant alone, `node --test tests/surface/card.test.ts` exit 1, `not ok` on item 1's test (M2 also fails `acceptance paths and named test proofs are facts while opening verbs warn`); first error line:
- M0 base list `\d+(?:, \d+)*`: `citation only: [dod arms 3-7]`
- M1 no `-`: `citation only: [dod arms 3-7]`; M2 no `, `: `1. test.ts :: [R2] [dod arms 1, 2] [dod arm 1]`
- M3 no optional comma: `citation only: [dod arms 1, 2, and 3]`; M14 optional comma before `and` only: `citation only: [dod arms 1, 2, or 3]`
- M4 no `and`: `citation only: [dod arms 1, 5 and 6]`; M5 no `or`: `citation only: [dod arm 1 or 3]`; M6 no ` to `: `citation only: [dod arms 2 to 8]`
- M7 digits optional after a joiner: `name: [dod arms 3-]`; M10 first digits optional: `name: [dod arms -7]`
- M11 `, ?`: `name: [dod arms 1,5]`; M15 `, +`: `name: [dod arms 1,  5]`
- M12 any word as a joiner: `name: [dod arms 1, to 2]`; M13 comma before ` to `: `name: [dod arms 1, to 2]`
- M8 any text after the first number: `name: [dod arms 3-]`; M9 a list only after `arms`: `citation only: [dod arm 1 or 3]`
- R3 decision 2 (F1, F2) added the non-goals `[R1, R2]` and `[DoD arm 1]` to item 1's test. M16 `R\d+(?:, R\d+)*`: `name: [R1, R2]`; M17 `[Dd]o[Dd] arms?`: `name: [DoD arm 1]`.
