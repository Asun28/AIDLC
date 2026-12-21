---
id: T0-SCOPE-STOP-RESUME-GUIDANCE
title: "The `scope` row of the STOP reasons table says the goal stays stopped unless the user authorizes a continuation, and names `aidlc goal resume <goalId> --text` or a successor card, not `aidlc goal amend` (issue 1338)"
status: merged
branch: T0-SCOPE-STOP-RESUME-GUIDANCE
worktree: D:\wt\AIDLC\T0-SCOPE-STOP-RESUME-GUIDANCE
allow_paths:
  - docs/OPERATIONS.md
  - tests/surface/scope-stop-guidance.test.ts
  - changelog.d/T0-SCOPE-STOP-RESUME-GUIDANCE.md
  - specs/tasks/T0-SCOPE-STOP-RESUME-GUIDANCE.md
dod_command: npm run typecheck && node --test tests/surface/scope-stop-guidance.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The next-action cell of the `scope` row of the STOP reasons table of `docs/OPERATIONS.md` shall start with `the goal stays stopped unless the user authorizes a continuation;`.
  - R2. The same cell shall name `aidlc goal resume <goalId> --text "<revised request>"` and `split a successor card`.
  - R3. The same cell shall not name `goal amend`.
  - R4. The STOP reasons table shall hold one `scope` row, whose reason and meaning cells are those of 2055cc61.
  - R5. `changelog.d/T0-SCOPE-STOP-RESUME-GUIDANCE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/scope-stop-guidance.test.ts`, new test `T0-SCOPE-STOP-RESUME-GUIDANCE acceptance 1`, passes. RED on 2055cc61 and on the three prototypes: it fails at the R1 assertion. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Attempt evidence: each mutant of the Mutants table, applied alone, fails the new test at its assertion. [R1] [R2] [R3] [R4]
  - 3. Reviewer-verified against the diff: in `docs/OPERATIONS.md` only the next-action cell of the `scope` row changes. [R4]
  - 4. `tests/surface/changelog-fragments.test.ts` passes, and the fragment meets R5 (reviewer-verified). [R5] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-CHECKPOINT-RESUME-GUIDANCE]
budget: 30
tdd: true
diagnosis:
  root_cause: "The `scope` row names `aidlc goal amend` (docs/OPERATIONS.md:1018 on 2055cc61). A STOP makes the goal terminal (src/core/goal-machine.ts:86-89). `goal amend` reports `revision`, and the guard at src/loop/controller.ts:746 refuses a revision of a terminal goal. Only `resume` continues a terminal goal (controller.ts:917)."
  same_class: "`git grep -n 'goal amend' -- docs src` on the three prototypes over 2055cc61: OPERATIONS.md lines 148, 249, 251, 257 and 434, ARCHITECTURE.md 188 and 212, and controller.ts 364, 466, 527, 779 and 852 name it for a goal that is not terminal or as refused. The `checkpoint` row is T0-CHECKPOINT-RESUME-GUIDANCE."
sweep: "`git grep -n 'amend the goal\\|split a successor card'`: no test, template, skill or README holds the old cell. `aidlc cards impact --worktree` output: impact.txt."
forbid:
  - network
  - "a change to any file under `src/`: no guard, authorization record, goal state or transition changes"
non_goals:
  - "a stop with reason `scope` from a built-in decision: none selects it (src/core/types.ts:121)"
  - "a `--cards` or `--replace` form in the cell: `aidlc goal resume --help` lists them"
  - "the other rows of the STOP reasons table, the `checkpoint` row included"
hygiene: "Prototype on the T0-GOAL-LIMIT-PRECEDENCE, T0-ARC-MISSING-ACTIVE-CARD and T0-CHECKPOINT-RESUME-GUIDANCE prototypes over 2055cc61: 25 lines (OPERATIONS.md 2, test 22, fragment 1). Budget 30 is about 120% of 25. The diff's OPERATIONS.md hunk holds the `checkpoint` row of T0-CHECKPOINT-RESUME-GUIDANCE as context, so it applies only after that card."
doc_sync: "docs/OPERATIONS.md, STOP reasons: the next-action cell of the `scope` row (line 1019 on the three prototypes)."
---

# T0-SCOPE-STOP-RESUME-GUIDANCE

Issue: 1338

## Deliverable
The `scope` row of the STOP reasons table names an action that works on a stopped goal. Its next action says the goal stays stopped unless the user authorizes a continuation. It names `aidlc goal resume <goalId> --text "<revised request>"` or a successor card, not `aidlc goal amend`.

## Decision
The orchestrator filed issue 1338 on 2026-12-20 under the standing delegation, which the owner re-sent at 09:17Z that day. Codex's solution is the decision (`_local/orch-2026-12-19/solutions/answer-A12.txt`): READY, this card, after T0-CHECKPOINT-RESUME-GUIDANCE. The cell takes that card's resume wording and its placeholder `<goalId>`, in place of `<goal id>`.

The change is text a human reads, not what a human must authorize. `aidlc goal resume` is the existing user-authorised continuation of a terminal goal, and no `src/` file changes. So the card raises no owner question.

## Design
The new next-action cell:

```text
the goal stays stopped unless the user authorizes a continuation; continue with `aidlc goal resume <goalId> --text "<revised request>"`, or split a successor card
```

The test cuts the STOP reasons section from its heading to the next `## ` heading. It keeps the lines that start with `` | `scope` | `` and splits the one row into cells at `|`.

## RED
The test reads `docs/OPERATIONS.md` with `node:fs` only. The file and the row exist on 2055cc61, so no stand-in is needed. RED fails at the R1 assertion with the old cell, not at module load.

## Mutants

| Id | Change to the cell or row | Fails at |
|---|---|---|
| M1 | the cell of 2055cc61 | R1 assertion |
| M2 | no `stays stopped` clause | R1 assertion |
| M3 | ` --text "<revised request>"` dropped | resume assertion |
| M4 | `, or split a successor card` dropped | successor-card assertion |
| M5 | `(or aidlc goal amend <goalId>)` added | no-amend assertion |
| M6 | a second `scope` row added | one-row assertion |
| M7 | the meaning cell changed | reason and meaning assertion |
| M8 | the `## STOP reasons` heading renamed | section assertion |

## Order with other cards
This card depends on T0-CHECKPOINT-RESUME-GUIDANCE, which runs after T0-ARC-MISSING-ACTIVE-CARD and T0-GOAL-LIMIT-PRECEDENCE. All four change `docs/OPERATIONS.md`. Of the registered cards, only T0-CHECKPOINT-RESUME-GUIDANCE also changes the STOP reasons table, in its `checkpoint` row. No test caps the STOP reasons section by bytes: `tests/surface/prose.test.ts` caps only Sessions.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 25 lines, which leaves 74 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/scope-stop-guidance.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 4 pass; on 2055cc61 the new test fails at the R1 assertion.

## Draft evidence
In `_local/orch-2026-12-19/issue-1338/`, on the three prototypes over 2055cc61: `red.txt`, `red-2055cc61.txt`, `green.txt`, `dod.txt`, `mutants.txt` (M1 to M8, run by `mutate.mjs`), `impact.txt`, `validate.txt` and `proto.diff`.
