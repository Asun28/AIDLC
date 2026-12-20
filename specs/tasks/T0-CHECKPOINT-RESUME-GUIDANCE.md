---
id: T0-CHECKPOINT-RESUME-GUIDANCE
title: "A rejected plan checkpoint says the goal stays stopped unless the user authorizes a continuation, and names `aidlc goal resume <goal id> --text`, not `aidlc goal amend` (issue 1297)"
status: todo
branch: T0-CHECKPOINT-RESUME-GUIDANCE
worktree: D:\wt\AIDLC\T0-CHECKPOINT-RESUME-GUIDANCE
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/resume-gates.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CHECKPOINT-RESUME-GUIDANCE.md
  - specs/tasks/T0-CHECKPOINT-RESUME-GUIDANCE.md
dod_command: npm run typecheck && node --test tests/scenarios/resume-gates.test.ts tests/scenarios/registry-per-call.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `report` with result `rejected` stops a goal in PLAN or CARDS, the stop's `nextAction` shall start with `the goal stays stopped unless the user authorizes a continuation;`.
  - R2. WHEN R1 holds, the `nextAction` shall name `aidlc goal resume <id> --text "<revised request>"` with the goal's own id, and shall not name `aidlc goal amend`.
  - R3. WHEN the user resumes that goal with a revised `--text`, the resume shall advance the generation and the revision by one each and set state CARDS, and `aidlc next` shall return the T2 `checkpoint`.
  - R4. WHILE a goal is in STOP, `report` with result `revision` shall be refused with `is terminal (STOP)`, as on c5a2d262.
  - R5. IF `report` with result `rejected` stops a goal outside PLAN and CARDS, THEN the stop shall keep reason `release-auth` and the `nextAction` of c5a2d262.
  - R6. The T2 system section of `docs/OPERATIONS.md` shall state (a) a rejection stops the goal for `checkpoint`; (b) its next action says the goal stays stopped unless the user authorizes a continuation; (c) it names `aidlc goal resume <goalId> --text "<revised request>"`; (d) after that resume `aidlc next` returns the checkpoint for the new revision; (e) this card.
  - R7. The `checkpoint` row of the STOP reasons table of `docs/OPERATIONS.md` shall state (a) for a rejection, the goal stays stopped unless the user authorizes a continuation; (b) the resume of R6 (c); (c) the row's allowance-exhausted wording of c5a2d262, unchanged.
  - R8. `changelog.d/T0-CHECKPOINT-RESUME-GUIDANCE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/resume-gates.test.ts`, new test `T0-CHECKPOINT-RESUME-GUIDANCE acceptance 1`, first fixture: the rejected T2 stop's `nextAction` starts with the R1 clause, names the resume with the goal's id and not `goal amend`. RED on c5a2d262 and on the two prototypes: it fails at the R1 assertion. [R1] [R2] [dod arm 2]
  - 2. Same fixture: a `revision` report throws `is terminal (STOP)`; the resume of the parsed id with text gives `[1, 1, 'CARDS']`; `next` returns `checkpoint`; T2-A has no card run. [R3] [R4] [dod arm 2]
  - 3. Same test, second fixture: a rejection of a T1 goal in RUN gives reason `release-auth` with the `nextAction` of c5a2d262. [R5] [dod arm 2]
  - 4. Every existing test of the DoD files passes with no line changed. [R1] [R5] [dod arm 2]
  - 5. Attempt evidence: each mutant of the Mutants table, applied alone, fails the new test at its line. [R1] [R2] [R4] [R5]
  - 6. Reviewer-verified against the diff: the docs meet R6 and R7, and the fragment meets R8. [R6] [R7] [R8] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-ARC-MISSING-ACTIVE-CARD]
budget: 41
tdd: true
diagnosis:
  root_cause: "The `rejected` branch of `GoalController.report` stops the goal with a fixed next action naming `aidlc goal amend` (src/loop/controller.ts:822-828 on c5a2d262). The stop makes the goal terminal, and the guard at controller.ts:745-747 refuses a revision of a terminal goal. Only `resume` carries a revision for a terminal goal (controller.ts `case 'resume'`, src/cli/main.ts:558-578)."
  same_class: "`git grep -n 'goal amend' 4ef548d6 -- src`: the ask (controller.ts:364), registry wait (:466), arc-verified refusals (:527, :852) and VERIFY_ARC refusal (:779) name it for a goal that is not terminal. The planning-allowance `checkpoint` stop (:375) names no command. The `scope` row of the STOP reasons table names `aidlc goal amend` for a reason no built-in decision selects (src/core/types.ts:121), a non-goal."
sweep: "The issue's lines hold on 4ef548d6 at controller.ts:750-751 and :827-829, and main.ts:563-585. `aidlc cards impact --worktree` names T0-GOAL-LIMIT-PRECEDENCE and T0-ARC-MISSING-ACTIVE-CARD for controller.ts, those two and six cards of other sections for OPERATIONS.md, and no card for resume-gates.test.ts. No test, template, skill or README names the old next action."
forbid:
  - network
  - "a change to any guard, authorization record, goal state or transition: only the text of the rejection's `nextAction` changes"
  - "a change to the `release-auth` branch or the planning-allowance stop"
non_goals:
  - "the `scope` row of the STOP reasons table, which names `aidlc goal amend` for a stop no built-in decision selects"
  - "a `--cards` or `--replace` form in the next action: the `--text` form carries the revision; `aidlc goal resume --help` lists the others"
  - "a resume through the CLI process in the test: the test calls the `report` that `aidlc goal resume` calls"
hygiene: "Prototype on the T0-GOAL-LIMIT-PRECEDENCE and T0-ARC-MISSING-ACTIVE-CARD prototypes over 4ef548d6: 34 lines (controller.ts 2, resume-gates.test.ts 27, OPERATIONS.md 4, fragment 1). It also applies to 4ef548d6 alone. Budget 41 is about 120% of 34."
doc_sync: "Lines on 4ef548d6. docs/OPERATIONS.md line 255, the T2 system paragraph: three sentences after `approval is carried forward for the same revision.`. Line 1020, the `checkpoint` row of the STOP reasons table: the next-action cell."
---

# T0-CHECKPOINT-RESUME-GUIDANCE

Issue: 1297

## Deliverable
A rejected plan checkpoint stops the goal with a next action that says the goal stays stopped unless the user authorizes a continuation. That next action names `aidlc goal resume <goal id> --text "<revised request>"` with the actual goal id.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z. Issue 1297 was filed at about 09:25Z under the owner's account, so it falls under that delegation. Codex's solution is the decision: READY, this card, dispatch 6, after the P1 cards. It changes only the PLAN/CARDS rejection guidance and keeps the terminal guard and the release rejection branch.

The change is text a human reads. It does not change what a human must authorize. `aidlc goal resume` is the existing user-authorised continuation. After it, `requireAuthority` still requires a `plan-checkpoint` authorization for the new revision before RUN. No guard, authorization record, goal state or transition changes. So the card raises no owner question.

## Design
The `rejected` branch passes `makeStop` the text `the goal stays stopped unless the user authorizes a continuation; a continuation that revises the plan/projection is aidlc goal resume ${goal.id} --text "<revised request>"`.

## Test cases
The first fixture is acceptance 2 of the same file: card T2-A on a fresh T2 goal at its checkpoint. The test parses the goal id from `aidlc goal resume (\S+) --text "<revised request>"`. It reports `resume` with `text` for that id, as `aidlc goal resume <id> --text` does (src/cli/main.ts). The second fixture is a T1 goal with card T1-A, in RUN after `goalForCards`.

## RED
The test calls only `makeFixture`, `writeCard`, `goalForCards`, `GoalController.report` and `GoalController.next`. All exist on c5a2d262 and 4ef548d6, so no stand-in is needed. RED fails at the R1 assertion with the old next action, not at module load.

## Mutants

| Id | Change | Fails at |
|---|---|---|
| M1 | the next action of c5a2d262 | R1 assertion |
| M2 | no `stays stopped` clause | R1 assertion |
| M3 | `<goalId>` in place of `${goal.id}` | goal id assertion |
| M4 | `(or aidlc goal amend <id>)` added | no-amend assertion |
| M5 | every rejection takes the checkpoint stop | `release-auth` assertion |
| M6 | the terminal guard admits a `revision` | terminal guard assertion |

## Order with other cards
This card depends on T0-ARC-MISSING-ACTIVE-CARD, which depends on T0-GOAL-LIMIT-PRECEDENCE. All three change `src/loop/controller.ts` and `docs/OPERATIONS.md`, in different hunks. T0-GOAL-LIMIT-PRECEDENCE changes goal intake. T0-ARC-MISSING-ACTIVE-CARD changes `nextInRun`. This card changes the `rejected` branch and the two doc lines of doc_sync. T0-CARD-CI-OBSERVATION, T0-INIT-CARDS-DIR-VALIDATION, T0-RECOVERY-AUTH-EXAMPLE and the three T1-R3-PANEL cards change other sections of `docs/OPERATIONS.md`. No registered card changes `tests/scenarios/resume-gates.test.ts`.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 34 lines, which leaves 65 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/resume-gates.test.ts tests/scenarios/registry-per-call.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; on c5a2d262 the new test fails at the R1 assertion.

## Draft evidence
In `_local/orch-2026-12-19/issue-1297/`, on the two prototypes over 4ef548d6: `red.txt`, `red-4ef548d6.txt`, `green.txt`, `dod.txt`, `mutants.txt` (M1 to M6, run by `mutants.sh`) and `proto.diff`.

## PR summary
### What
A rejected plan checkpoint says the goal stays stopped unless the user authorizes a continuation. Its next action names `aidlc goal resume <goal id> --text "<revised request>"` with the goal's id.
### Why / Intent
Issue 1297: the old next action named `aidlc goal amend`, which the terminal guard refuses for a stopped goal.
### How / Behaviour
The `rejected` branch of `GoalController.report` passes the new text to `makeStop` for PLAN and CARDS. The `release-auth` branch is unchanged.
### System impact
Only the text of one stop's `nextAction` changes. No guard, authorization record, goal state or transition changes.
### Security
Not applicable: no new input, path, secret or dependency. A resumed goal still needs a `plan-checkpoint` authorization before RUN.
### Tests and review
New test `T0-CHECKPOINT-RESUME-GUIDANCE acceptance 1` in `tests/scenarios/resume-gates.test.ts`. Mutants M1 to M6 each fail it. DoD passed on Windows 11, Node 22.23.1; Linux runs in CI.
### Risk
Low: text only. Rollback: revert the commit; no state is left.
### Ownership
Card T0-CHECKPOINT-RESUME-GUIDANCE, goal g-20261220220747-5ed700, issue 1297.
### Docs
`docs/OPERATIONS.md`: the T2 system section and the `checkpoint` row of the STOP reasons table.

## Attempt evidence
RED ffde36b7: the new test fails at the R1 assertion (line 56) with the old next action. Guard sweep: the change adds no guard; M1 to M6 applied alone fail at lines 56, 56, 58, 59, 73, 61. DoD: 85 pass, 0 fail.

| Item | Proof | Result |
|---|---|---|
| 1 to 4, 7 | DoD | pass |
| 5 | M1 to M6 applied alone | pass |
| 6 | Docs and fragment in the diff | for R3 |
