---
id: T0-LATER-PLAN
title: "The plan template asks for a register entry for each promised later check (issue 1718)"
status: todo
branch: T0-LATER-PLAN
worktree: D:\wt\AIDLC\T0-LATER-PLAN
allow_paths:
  - plans/_TEMPLATE.md
  - templates/plans/_TEMPLATE.md
  - changelog.d/T0-LATER-PLAN.md
  - specs/tasks/T0-LATER-PLAN.md
dod_command: npm run typecheck && node --test tests/surface/plan.test.ts tests/surface/templates.test.ts tests/surface/mirror.test.ts tests/surface/prose.test.ts tests/infra/init.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Section 10 of the plan template shall ask, for each result that the plan promises to count later, for one list item with the eight fields of the table below, and show one example.
  - R2. Section 10 shall limit this request to a repository that has docs/reliability/later-checks.json, and say that a plan without such a promise has no item.
  - R3. Section 10 shall state (a) that an item has exactly one deadline, a number of merged cards or a UTC date, and (b) that a count which reads local run records takes the UTC date.
  - R4. Section 10 shall state (a) that a later change of the deadline names the decision of the owner, and (b) that R3 reviews the reason for a dropped check.
  - R5. The two copies of the plan template shall stay identical, and `aidlc plan check` shall give the same output for the template as before.
acceptance:
  - 1. The section shows one example item with each field of the table, and the case without a promise (reviewer-verified against the diff). [R1] [R2]
  - 2. The section states each point of R3 and R4 once (reviewer-verified against the diff). [R3] [R4]
  - 3. tests/surface/mirror.test.ts :: every file aidlc init writes equals the repository file at the same path, apart from the exception table [R5] [dod arm 2]
  - 4. tests/surface/plan.test.ts and tests/surface/templates.test.ts pass with no line changed. [R5] [dod arm 2]
  - 5. Attempt evidence - the output of `aidlc plan check` for the template before and after the change, and both are equal. [R5]
  - 6. Typecheck and tree checks pass, and the changelog fragment has its form. [R5] [dod arm 1] [dod arm 2]
depends_on: [T0-LATER-REGISTER]
budget: 45
tdd: false
forbid:
  - a new entry in the exception table of tests/surface/mirror.test.ts
  - a change below src/, tests/ or docs/
non_goals:
  - A scan of plan text for promises.
  - A register, a check or a duty for a repository that does not have the register.
  - New rows in docs/reliability/later-checks.json, or a check of the form of its rows (issue 1716).
---

# T0-LATER-PLAN

## Deliverable
A plan that promises a later count names it as one list item with its deadline, and the card that ships the change adds the row to the register. Seven earlier promises stood only in a sentence, and nobody counted them (issue 1680).

## The eight fields
| Field | Content |
|---|---|
| id | the first field, a short name in capitals, the same as in the register |
| source | the section that holds the promise |
| owner | who settles it |
| cohort | which cards, runs or days count, and from which commit |
| metric | what is counted |
| pass mark | the number that decides, or "report only" |
| deadline | merged cards or a UTC date, one of them |
| register | docs/reliability/later-checks.json |

## Decisions
Decision D42 of 2027-01-01, under the owner's delegation of 2027-01-01T19:25Z. Option A of issue 1718. PR text: `Closes #1718`.

- **Both copies change.** The issue says to change only the plan template of this repository, and tests/surface/mirror.test.ts wants the copy that `aidlc init` installs to be equal. The mirror rule stays, because an exception would let the two templates drift. R2 keeps the intent of the issue: a repository without the register gets no new duty. This was the open question of decision D20.
- The item is text for people and not a row of the register. The form of `due` and of `result` in a row is not decided yet (issues 1717 and 1719).
- The text holds none of the words that `aidlc plan check` reads as an open point (`MARKERS` in src/artifacts/plan.ts).
- `aidlc init` installs the template in other repositories, so the text names no issue, card or person of this repository.

## Notes for the lane
- Draft: `draft.patch` beside this card in `_local/orch-2027-01-01/cards-D42/T0-LATER-PLAN/`, 26 lines without the fragment. The five first test files of the DoD pass with it, and `aidlc plan check` gives the same output. Nobody reviewed it.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | Section 10 of both copies: the example item and the sentence "A plan without such a promise has no item" | id, source, owner, cohort, metric, pass mark, deadline and register each occur once in the example |
| 2 | The last paragraph of section 10 in both copies | one deadline, UTC date for local run records, owner decision for a change and R3 for a dropped check, each stated once |
| 3 | tests/surface/mirror.test.ts in the DoD | pass, no new exception |
| 4 | tests/surface/plan.test.ts and tests/surface/templates.test.ts in the DoD, `git diff --name-only origin/main` | pass, no file below tests/ changed |
| 5 | `node bin/aidlc.js plan check <file>` before and after, compared with `cmp` | equal, output below |
| 6 | The DoD command: typecheck, prose.test.ts and changelog-fragments.test.ts | pass |

Item 5, for plans/_TEMPLATE.md and for templates/plans/_TEMPLATE.md. All four outputs are this text, here on one line for each gate, and each exit code is 1:

```text
overall: needs-clarification
1 files named: fail, no files listed under "Files that change"
2 order of work: fail, no ordered steps
3 no open markers: pass
4 proof stated: fail, no proof (tests/screenshots/measurements) declared
5 risks considered: skip, no risks listed (soft)
6 existing files resolve: pass
7 task split present: fail, T1/T2 plan has no card rows in the task split table
```

A copy of the old and of the new template, each with the same file, step, proof and card rows filled in, gives equal output too: `admit`, exit 0. The diff changes no code that reads a plan, so a plan made from the old template is read as before.
