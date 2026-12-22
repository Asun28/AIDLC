---
id: T0-CARD-ARM-LIST-GRAMMAR
title: "`[CARD-ACC-VERB]` reads arm ranges and word lists as citations (issue 1440)"
status: merged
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
