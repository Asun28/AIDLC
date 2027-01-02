---
id: T0-PLAN-TASK-ROWS
title: "plan check refuses a task split entry that is no card id"
status: merged
branch: T0-PLAN-TASK-ROWS
worktree: D:\wt\AIDLC\T0-PLAN-TASK-ROWS
allow_paths:
  - src/artifacts/plan.ts
  - tests/surface/plan.test.ts
  - templates/plans/README.md
  - plans/README.md
  - changelog.d/T0-PLAN-TASK-ROWS.md
  - specs/tasks/T0-PLAN-TASK-ROWS.md
dod_command: npm run typecheck && node --test tests/surface/plan.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/templates.test.ts tests/surface/text-inventory.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE a plan is checked without `--light`, IF a row that `parsePlanCards` reads has an id or a `depends_on` entry that does not match `CARD_ID_REGEX`, THEN gate 7 shall fail with severity `block`, and its finding shall name the first five such entries and the number of the others.
  - R2. IF gate 7 fails for R1, THEN the plan shall need clarification, with a question that states the form of an entry and "-" for no dependency.
  - R3. A plan with no card row shall keep its finding and its question. A plan whose entries are all card ids, or `-` or empty for no dependency, shall pass gate 7 as before.
  - R4. Both copies of plans/README.md shall name the new condition.
acceptance:
  - 1. tests/surface/plan.test.ts :: readiness fails a task split row whose card or dependency is no card id, and names it - a budget in the fourth column, `(merged)` after an id, `none`, two ids with a space between them, a short name, a lower-case card, and seven entries of which five are named. [R1] [R2] [dod arm 2]
  - 2. tests/surface/plan.test.ts :: the same test passes the rows with `-`, an empty cell, one id and two ids. The earlier tests of the file pass unchanged, among them the exact questions for a plan with no card row. [R3] [dod arm 2]
  - 3. Reviewer-verified against the diff - both copies of plans/README.md hold the same sentence, and it says what gate 7 checks. [R4]
  - 4. Typecheck and tree checks pass, and the changelog fragment states the change in one line. [R1] [dod arm 1] [dod arm 2]
depends_on: []
budget: 70
tdd: true
sweep: "git grep -n 'evaluatePlanReadiness\\|parsePlanCards' -- src gives three readers: `aidlc plan check`, `aidlc cards project` and src/state/claims.ts. Only the first one reads the gates. No directive and no gate of the loop runs the check, so an approved plan is not read again."
forbid: ["Weaker existing assertions", "A change of what `parsePlanCards` returns", "Exceeding 70 changed lines"]
non_goals:
  - "Reading the columns by their header."
  - "A check of the priority, which no command writes into a card."
  - "A dependency that is a card id but names no card; `aidlc cards validate` reports it."
  - "A refusal in `aidlc cards project`."
diagnosis:
  root_cause: "`parsePlanCards` reads the columns by position and takes any text. Gate 7 only counted the rows."
doc_sync: "plans/README.md and its template copy. docs/OPERATIONS.md names the command without a list of the gates."
---

# T0-PLAN-TASK-ROWS

## Deliverable

A plan whose task table cannot be projected into cards needs clarification, and the check says which entries are wrong.

## The case

Two stored plans of this repository have the columns `Card | Depends on | Parallel window | Budget | ...`. Gate 7 passes them. `aidlc cards project` then reads the fourth column and writes `depends_on: 420` into the card, and `aidlc cards validate` refuses every card that was drafted. Plans of a downstream repository have `T1-A (merged)` or a short name such as `EXECUTOR` as a dependency, with the same end.

## Decisions

Decision D77 of 2027-01-02, under the owner's delegation of 2027-01-02T07:56Z.

- Gate 7 gets the condition. A new gate would change the list that readers of the JSON output know.
- Refuse, do not repair: a guess at the column or at a short name could order the cards wrongly.
- Cost: an older plan with such an entry needs clarification when someone checks it again. The changelog line says so.
