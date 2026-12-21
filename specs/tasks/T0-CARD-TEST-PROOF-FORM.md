---
id: T0-CARD-TEST-PROOF-FORM
title: "The card templates and planner copies show a test-backed acceptance item as one numbered line that names a stable test (issue 1389)"
status: todo
branch: T0-CARD-TEST-PROOF-FORM
worktree: D:\wt\AIDLC\T0-CARD-TEST-PROOF-FORM
allow_paths:
  - specs/tasks/_TEMPLATE.md
  - templates/cards/_TEMPLATE.md
  - .claude/agents/planner.md
  - templates/claude/agents/planner.md
  - tests/surface/templates.test.ts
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
  - R8. `changelog.d/T0-CARD-TEST-PROOF-FORM.md` shall hold one line that states the deliverable.
acceptance:
  - 1. tests/surface/templates.test.ts :: T0-CARD-TEST-PROOF-FORM: the card templates and planner copies show the one-line test proof [R1] [R2] [R3] [R5] [R6] [dod arm 2]
  - 2. reviewer-verified against the diff: in each template the `State each behaviour once` line is replaced by one line that meets R2 and R4, the two old item lines and the two commented `requirements` lines are removed, the live requirements block specified by R1 is added directly above acceptance, and no other template line changes. [R1] [R2] [R4]
  - 3. reviewer-verified against the diff: both planner copies change only as R5 and R6 state. [R5] [R6]
  - 4. Every other test of the DoD files and of `check:tree` passes with no line changed: `T0-CARD-COMPACT-EXAMPLE acceptance 1`, the `[CARD-REQ-DANGLING]` test of `card.test.ts`, `mirror.test.ts` and `claude-md-size.test.ts` included. [R3] [dod arm 1] [dod arm 2]
  - 5. reviewer-verified against the diff: the fragment meets R8, and `tests/surface/changelog-fragments.test.ts` passes. [R8] [dod arm 2]
  - 6. Attempt evidence: on the base, the new test fails at its template assertion for `specs/tasks/_TEMPLATE.md`, not at load. The evidence holds its `not ok` line and first error line, verbatim. [R1]
  - 7. Attempt evidence: each mutant, applied alone, fails the new test. M1: both templates keep the old item 1. M2: both keep `requirements` commented. M3: item 2 is numbered `1.`. M4: item 2 cites `[R1]`. M5: item 2 drops its proof criterion. M6: only `specs/tasks/_TEMPLATE.md` changes. M7: the templates drop `R2.`. M8: item 1 drops ` :: `. M9: `.claude/agents/planner.md` keeps `every acceptance item`. M10: `templates/claude/agents/planner.md` drops the form line. M11: both planner copies drop `stable`. M12: one planner copy drops `observable proof criterion`. [R1] [R2] [R3] [R5] [R6]
depends_on: [T0-CARD-UNIQUE-ACCEPTANCE-IDS, T0-CARD-COMPACT-EXAMPLE, T0-CARD-ITEM-SENTENCE-REPORT]
budget: 48
tdd: true
sweep: "On the earlier combined prototype c26bbfc2 (the acceptance-form and STE-scope changes together), `git grep -l` of the changed file names in `tests/` plus the `aidlc cards impact` mentions: 49 test files, 1100 pass and 8 skipped with the change; impact also lists T0-LOOP-COMMAND-VALIDATION and T0-PLAN-PROJECT-GUIDANCE, held for issue 1290 and serialized on `templates.test.ts`."
forbid:
  - network
  - credentials
  - "a card PR over 99 changed lines by `git diff --numstat`, run records included: above 99 the lane stops before ship and reports"
non_goals:
  - "historical cards: not rewritten to the new item form"
  - "`CLAUDE.md` and `templates/CLAUDE.aidlc.md`: unchanged; T0-STE-TARGET-SCOPE scopes the STE sentence targets"
  - "the card reader and its rules: unchanged; no finding checks the item form or a sentence length"
  - "`[CARD-ACC-VERB]`: unchanged; it still warns on an item whose test path starts with `test/`"
  - "the aidlc-loop skill files: unchanged; they are held for issue 1290"
  - "first-pass R3 rate and attributable reverts: the orchestrator tracks them after merge; this card adds no measurement"
hygiene: "Each mutant of acceptance 7 fails the new test."
doc_sync: "None. No passage of docs/OPERATIONS.md, docs/ARCHITECTURE.md or README.md describes the acceptance item form (grep test-backed, dod arm)."
---

# T0-CARD-TEST-PROOF-FORM

Issue: 1389

## Deliverable
A test-backed acceptance item is one numbered line that points to a stable test, and the behaviour is stated once, in the requirements.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A20.txt`, section `#1389`, READY, order 7 of A20.
A20 orders this card after T0-CARD-UNIQUE-ACCEPTANCE-IDS and T0-CARD-COMPACT-EXAMPLE.
Dispatch remains held until the one-week issue 1388 baseline is complete. The orchestrator records both rollout dates, first-pass R3 outcomes and attributable reverts.
The `requirements:` block moves above `acceptance:` because T0-CARD-COMPACT-EXAMPLE R4 parses the template with only `budget`, `sweep` and `hygiene` uncommented. A commented block would make `[R1]` dangling there.
T0-STE-TARGET-SCOPE owns the CLAUDE changes. This card forecasts 48 changed lines outside its card file; its whole PR, including card edits and run records, must remain within 99 lines.

## RED
On the base, item 1 of the template is the old placeholder:

```
not ok 1 - T0-CARD-TEST-PROOF-FORM: the card templates and planner copies show the one-line test proof
specs/tasks/_TEMPLATE.md: 1. <one fact that means done, naming the assertion that covers it>. [dod arm 1]
```

## Draft evidence
`_local/orch-2026-12-19/issue-1389/`, on 5b2ad6f2 plus the prototypes of issues 1370, 1371, 1381, 1386 and 1382: `proto.diff`, `numstat.txt`, `proto-combined.diff`, `red.txt`, `green.txt`, `dod.txt`, `mutants.txt`, `sweep-run.txt`, `validate.txt` and the Codex rounds.
