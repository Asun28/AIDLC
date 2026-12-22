---
id: T0-CARD-TEST-PROOF-FORM
title: "The card templates and planner copies show a test-backed acceptance item as one numbered line that names a stable test, and `[CARD-ACC-VERB]` does not warn on that line (issues 1389 and 1404)"
status: todo
branch: T0-CARD-TEST-PROOF-FORM
worktree: D:\wt\AIDLC\T0-CARD-TEST-PROOF-FORM
allow_paths:
  - specs/tasks/_TEMPLATE.md
  - templates/cards/_TEMPLATE.md
  - .claude/agents/planner.md
  - templates/claude/agents/planner.md
  - tests/surface/templates.test.ts
  - src/artifacts/card.ts
  - tests/surface/card.test.ts
  - changelog.d/T0-CARD-TEST-PROOF-FORM.md
  - specs/tasks/T0-CARD-TEST-PROOF-FORM.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/card.test.ts tests/surface/budget-doc.test.ts tests/surface/edge-scope.test.ts tests/surface/changelog-fragments.test.ts tests/infra/init.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Each card template shall declare `R1.` and `R2.` in a `requirements:` block directly above `acceptance:`, and show acceptance item 1 as `1. tests/foo.test.ts :: rejects an empty input [R1] [dod arm 2]`.
  - R2. Each card template shall show acceptance item 2 as `2. reviewer-verified against the diff: <...> [R2]`, and state in its `acceptance:` comments that an item with no executable test states its observable proof criterion.
  - R3. WHEN a card template has a real id, `parseCardText` shall return requirements R1 and R2, acceptance items numbered 1 and 2 that cite both, and no blocking finding.
  - R4. Each card template's `acceptance:` comments shall state that (a) requirements state each behaviour, boundary and exception once; (b) a test-backed item names the test file, ` :: `, the stable test name, its requirements and DoD arm.
  - R5. Each planner copy shall state that (a) QA could write a test from every requirement as worded; (b) a test-backed item is one numbered line with a stable test name, such as the R1 line in backticks.
  - R6. Each planner copy shall state that (a) the requirements hold each condition, boundary and exception; (b) an item with no executable test states its observable proof criterion.
  - R7. WHEN a numbered acceptance item starts with a directory path or a single file token followed by ` :: ` and a nonblank test name, `parseCardText` shall omit `[CARD-ACC-VERB]` while retaining warnings for opening instruction verbs.
  - R8. `changelog.d/T0-CARD-TEST-PROOF-FORM.md` shall hold one line that states the deliverable.
acceptance:
  - 1. tests/surface/templates.test.ts :: T0-CARD-TEST-PROOF-FORM: the card templates and planner copies show the one-line test proof [R1] [R2] [R3] [R5] [R6] [dod arm 2]
  - 2. reviewer-verified against the diff: in each template the `State each behaviour once` line is replaced by one line that meets R2 and R4, the two old item lines and the two commented `requirements` lines are removed, the live requirements block specified by R1 is added directly above acceptance, and no other template line changes. [R1] [R2] [R4]
  - 3. reviewer-verified against the diff: both planner copies change only as R5 and R6 state. [R5] [R6]
  - 4. Every other test of the DoD files and of `check:tree` passes with no line changed: `T0-CARD-COMPACT-EXAMPLE acceptance 1`, the `[CARD-REQ-DANGLING]` test of `card.test.ts`, `mirror.test.ts` and `claude-md-size.test.ts` included. [R3] [dod arm 1] [dod arm 2]
  - 5. reviewer-verified against the diff: the fragment meets R8, and `tests/surface/changelog-fragments.test.ts` passes. [R8] [dod arm 2]
  - 6. Attempt evidence: on the base, the new test fails at its template assertion for `specs/tasks/_TEMPLATE.md`, not at load. The evidence holds its `not ok` line and first error line, verbatim. [R1]
  - 7. Attempt evidence: each mutant, applied alone, fails the new test. M1: both templates keep the old item 1. M2: both keep `requirements` commented. M3: item 2 is numbered `1.`. M4: item 2 cites `[R1]`. M5: item 2 drops its proof criterion. M6: only `specs/tasks/_TEMPLATE.md` changes. M7: the templates drop `R2.`. M8: item 1 drops ` :: `. M9: `.claude/agents/planner.md` keeps `every acceptance item`. M10: `templates/claude/agents/planner.md` drops the form line. M11: both planner copies drop `stable`. M12: one planner copy drops `observable proof criterion`. [R1] [R2] [R3] [R5] [R6]
  - 8. tests/surface/card.test.ts :: acceptance paths and named test proofs are facts while opening verbs warn [R7] [dod arm 2]
  - 9. reviewer-verified against the diff: only the `[CARD-ACC-VERB]` condition changes in `src/artifacts/card.ts`. Its five verbs, case handling, warning severity and message remain unchanged. [R7]
  - 10. Attempt evidence: on the base, acceptance 8 fails on `1. test/foo.test.ts :: accepts input [dod arm 1]`. Record its `not ok` line and first error line verbatim. [R7]
  - 11. Attempt evidence: restoring the old condition, dropping the directory exemption, dropping the named-proof exemption or suppressing `1. test that X` warnings each fails acceptance 8. [R7]
depends_on: [T0-CARD-UNIQUE-ACCEPTANCE-IDS, T0-CARD-COMPACT-EXAMPLE, T0-CARD-ITEM-SENTENCE-REPORT]
budget: 60
tdd: true
sweep: "On the revised prototype c1dbd81e: the `aidlc cards impact` mentions and references of every allowed path, the reader's 35 importing tests included, plus `git grep -l` of the changed file names in `tests/`: 76 test files, 1719 pass and 17 skipped. Impact also lists T0-LOOP-COMMAND-VALIDATION and T0-PLAN-PROJECT-GUIDANCE, held for issue 1290 and serialized on `templates.test.ts`."
forbid:
  - network
  - credentials
  - "a card PR over 99 changed lines by `git diff --numstat`, run records included: above 99 the lane stops before ship and reports"
non_goals:
  - "historical cards: not rewritten to the new item form"
  - "`CLAUDE.md` and `templates/CLAUDE.aidlc.md`: unchanged; T0-STE-TARGET-SCOPE scopes the STE sentence targets"
  - "The reader adds no proof-form enforcement or sentence-length finding. Only the R7 warning exemption changes."
  - "the aidlc-loop skill files: unchanged; they are held for issue 1290"
  - "first-pass R3 rate and attributable reverts: the orchestrator tracks them after merge; this card adds no measurement"
hygiene: "Each mutant of acceptance 7 fails the new template test. Each mutant of acceptance 11 fails acceptance 8."
doc_sync: "None. No passage of docs/OPERATIONS.md, docs/ARCHITECTURE.md or README.md describes the acceptance item form (grep test-backed, dod arm) or `[CARD-ACC-VERB]` (grep ACC-VERB)."
---

# T0-CARD-TEST-PROOF-FORM

Issues: 1389, 1404

## Deliverable
A test-backed acceptance item is one numbered line that points to a stable test, and the behaviour is stated once, in the requirements.
`[CARD-ACC-VERB]` does not warn on an item that starts with a directory path, or with a file, ` :: ` and a test name.

## Decision
Codex's solutions are the decision under the owner's delegation, both READY.
Issue 1389: `_local/orch-2026-12-19/solutions/answer-A20.txt`, section `#1389`, order 7 of A20.
Issue 1404: `answer-A21.txt`, section `#1404`, folds the fix into this card before dispatch.
This card introduces the proof form, and its DoD already runs `card.test.ts`.
A20 orders this card after T0-CARD-UNIQUE-ACCEPTANCE-IDS and T0-CARD-COMPACT-EXAMPLE.
Dispatch remains held until the one-week issue 1388 baseline is complete. The orchestrator records both rollout dates, first-pass R3 outcomes and attributable reverts.
The `requirements:` block moves above `acceptance:` because T0-CARD-COMPACT-EXAMPLE R4 parses the template with only `budget`, `sweep` and `hygiene` uncommented. A commented block would make `[R1]` dangling there.
The prototype exempts an item when the token that starts with the verb holds `/` or `\`, or when ` :: ` and a name follow that token.
T0-OPS-ARCHIVE-SETUP also lists `card.test.ts`, with no order to this card. The orchestrator runs the two one after the other.
T0-STE-TARGET-SCOPE owns the CLAUDE changes.
The prototype measures 60 changed lines outside the card file. The whole PR, card edits and run records included, must stay within 99 lines. Above 99, the lane stops before ship and reports.

## RED
On the base, item 1 of the template is the old placeholder, and the reader warns on a `test/` path:

```
not ok 14 - T0-CARD-TEST-PROOF-FORM: the card templates and planner copies show the one-line test proof
specs/tasks/_TEMPLATE.md: 1. <one fact that means done, naming the assertion that covers it>. [dod arm 1]
not ok 16 - acceptance paths and named test proofs are facts while opening verbs warn
1. test/foo.test.ts :: accepts input [dod arm 1]
```

## Draft evidence
`_local/orch-2026-12-19/issue-1404/`, on origin/main 63370c6e plus the prototypes of issues 1370, 1371, 1381, 1386, 1382, 1387 and 1388: `proto.diff`, `proto-1404.diff`, `numstat.txt`, `red.txt`, `green.txt`, `dod.txt`, `mutants.txt`, `sweep-run.txt`, `validate.txt` and the Codex rounds.
The issue 1389 rounds and the earlier evidence are in `_local/orch-2026-12-19/issue-1389/`.

## PR summary
### What
Both card templates and both planner copies show a test-backed acceptance item as one numbered line that names a stable test. `[CARD-ACC-VERB]` no longer warns on an item that starts with a path, or with a file, ` :: ` and a test name.
### Why / Intent
Issues 1389 and 1404. Cards stated each behaviour twice, and the reader warned on items such as `1. test/foo.test.ts :: accepts input`.
### How / Behaviour
The templates move a live `requirements:` block above `acceptance:` and show the two item forms. The `[CARD-ACC-VERB]` condition finds the verb case-insensitively, then a case-sensitive check exempts a token with `/` or `\`, or one followed by ` :: ` and a name that is not only `[R<n>]` and `[dod arm(s) <digits>]` citations.
### System impact
Only new cards drafted from the templates change. Historical cards are not rewritten. The warning stays a warning.
### Security
No change to input handling, secrets or permissions.
### Tests and review
New tests in `templates.test.ts` and `card.test.ts`. Mutants M1 to M12, three more forms of M5, the four reader mutants of acceptance 11 and fourteen guard mutants each fail them. R3 reviews the diff.
### Risk
Low. A doc and template change plus one regex condition.
### Ownership
The aidlc maintainers own the templates and the card reader.
### Docs
None needed: no passage of `docs/` or `README.md` describes the item form or `[CARD-ACC-VERB]`.

## Attempt evidence
| # | Proof | Result |
|---|---|---|
| 1 | `templates.test.ts` :: T0-CARD-TEST-PROOF-FORM: the card templates and planner copies show the one-line test proof | pass |
| 2, 3, 5, 9 | reviewer-verified against the diff; `changelog-fragments.test.ts` | pass; for R3 |
| 4 | DoD: typecheck with `check:tree` (481 pass, 0 fail) and the six DoD files (188 pass, 0 fail) | pass |
| 6 | RED on 4d073c16: `not ok 17 - T0-CARD-TEST-PROOF-FORM: the card templates and planner copies show the one-line test proof`, first error line `specs/tasks/_TEMPLATE.md: 1. <one fact that means done, naming the assertion that covers it>. [dod arm 1]` | fails at the template assertion |
| 7 | M1 to M12, each alone; M5 also as item 2 `... diff: [R2]`, `... diff: [FOLLOW-UP] [R2]` and `... diff: <a gap outside this list is [FOLLOW-UP], not a block> [R2]` (R3 decisions 1 and 2) | 15 of 15 fail the new test |
| 8 | `card.test.ts` :: acceptance paths and named test proofs are facts while opening verbs warn | pass |
| 10 | RED on 4d073c16: `not ok 16 - acceptance paths and named test proofs are facts while opening verbs warn`, first error line `1. test/foo.test.ts :: accepts input [dod arm 1]` | fails as stated |
| 11 | old condition, no directory exemption, no named-proof exemption, no warning on `1. test that X` | 4 of 4 fail acceptance 8 |
| sweep | guards loosened: `\S*` to a separator right after the verb; `\s+::` to `\s*::` (`1. test:: accepts input`); `\s+\S` dropped or `\s*` (`1. test.ts ::accepts input`, `1. test.ts ::`); `\S*` to `.*` (`1. test that X :: accepts input`); `[\\/]` to `[/]` (`1. test\foo.test.ts passes`); citations accepted as the name (`1. test.ts :: [R1] [dod arm 1]`, R3 decision 2); any bracket, any `[R...]` or any `[dod arm ...]` as a citation, or no `[dod arms 1, 2]` (`1. test.ts :: [rejects empty input] [R1]`, `[dod arm one]`, `[R2] [dod arms 1, 2]`, R3 decision 3); citations case-insensitive, an arm list with no digits or one number only (`[r1]`, `[dod arms ,]`, `[dod arms 1, 2]`, R3 decision 4) | 14 of 14 fail acceptance 8 |
