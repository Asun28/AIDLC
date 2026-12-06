---
id: T0-DONE-GOAL-TERMINAL
title: "A DONE goal stays out of the orch lanes: `aidlc orch` reads state DONE as terminal, a resume with no revision is refused on a DONE goal, and the DONE refusal of card commands names no resume"
status: todo
branch: T0-DONE-GOAL-TERMINAL
worktree: D:\wt\AIDLC\T0-DONE-GOAL-TERMINAL
allow_paths:
  - src/loop/controller.ts
  - src/cli/main.ts
  - src/core/card-goal.ts
  - tests/core/card-goal.test.ts
  - tests/surface/orch-cli.test.ts
  - tests/scenarios/resume-done-goal.test.ts
  - tests/scenarios/goal-owed.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-DONE-GOAL-TERMINAL.md
  - specs/tasks/T0-DONE-GOAL-TERMINAL.md
dod_command: npm run typecheck && node --test tests/core/card-goal.test.ts tests/surface/orch-cli.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-continue-command.test.ts tests/surface/continue-act-checks.test.ts tests/scenarios/amendment.test.ts tests/scenarios/goal-owed.test.ts tests/surface/changelog-fragments.test.ts tests/surface/doc-claims.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When a goal record has state DONE, `aidlc orch`, `aidlc orch claim` and `aidlc orch bind` shall treat that goal as terminal, whatever its `terminal` field holds.
  - R2. When `aidlc goal resume` carries no revision (no `--text`, `--cards` or `--replace`) and the goal is in state DONE, the controller shall refuse it before any goal write or journal entry.
  - R3. The refusal of R2 shall name the goal id and DONE, and say that a DONE goal has no work to resume.
  - R4. When a card command meets a goal in state DONE, `terminalGoalRefusal` shall name the goal id and DONE, name no `aidlc goal resume` and no `aidlc goal extend`, and say that a lesson found after DONE goes into the closure of a later card.
  - R5. A resume that carries a revision on a DONE goal shall keep the behaviour of the base.
  - R6. The refusal of a card command on a goal in STOP shall keep the text of the base.
  - R7. `docs/ARCHITECTURE.md` shall state (a) that DONE accepts only a `resume` that carries a revision and (b) that the orch lane count reads a DONE goal as terminal.
  - R8. `changelog.d/T0-DONE-GOAL-TERMINAL.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/orch-cli.test.ts` adds a row with a goal record in state DONE and `terminal` false that lists a card and is bound by a claim: `aidlc orch` counts no running lane for it and dispatches a card that shares a path with its card, `aidlc orch claim` admits that card, and `aidlc orch bind` to that goal fails `terminal`. The test fails on the base. [R1] [dod arm 2]
  - 2. `tests/scenarios/resume-done-goal.test.ts` runs `report` with result `resume` and data `{ reason }` only on a goal in DONE, once with `terminal` true (driven to DONE) and once with `terminal` false (the record a resume on the base leaves), and asserts each throw names the goal id, DONE and "no work to resume", and that the goal file and the journal file are byte-identical before and after. The test fails on the base. [R2] [R3] [dod arm 2]
  - 3. The same file runs a resume with `text` and `cards` on a DONE goal and asserts the goal of the returned report has generation 1 and state CARDS, and the stored goal and the returned directive equal those of the same run on the base. [R5] [dod arm 2]
  - 4. `tests/core/card-goal.test.ts` asserts the DONE refusal of R4, with and without a stop record, for no flag, `true` and `'continue'`; its rows for STOP goals keep their expected text unchanged. `adopt-merge-stopped-goal`, `review-rule-goal`, `card-continue-goal`, `card-continue-command` and `continue-act-checks` pass with no line changed. [R4] [R6] [dod arm 2]
  - 5. `tests/scenarios/goal-owed.test.ts`, case "After a DONE, whose generation a resume continues twice", resumes with a revision (`text` and `cards`) instead of `{ reason }` only, and keeps its assertions on the failed first write, the generation and the one `GOAL_TAKEOVER`. [R2] [R5] [dod arm 2]
  - 6. Doc text (reviewer-verified against the diff). `docs/ARCHITECTURE.md` makes statements (a) and (b) of R7. [R7]
  - 7. `tests/surface/changelog-fragments.test.ts` passes with the fragment of R8. [R8] [dod arm 2]
depends_on: []
budget: 130
tdd: true
diagnosis:
  root_cause: "The resume report (src/loop/controller.ts:819) links a new generation, sets `terminal: false` and keeps a DONE goal in DONE, because only a time stop or STOP moves the state to WAIT. The card-command refusal for DONE (src/core/card-goal.ts:61) names that resume as the re-admit command (issue 592). `orchInput` (src/cli/main.ts:99-100) and `orch bind` (src/cli/main.ts:1634) read only the `terminal` field, so goal g-20261128230702-68a916 (T0-CARD-SIZE-150, DONE, terminal false since 2026-11-29) counts as a running lane and blocks every card that shares a path with T0-CARD-SIZE-150."
  same_class: "Other readers already treat state DONE as terminal: src/loop/controller.ts:265 and :397, src/hooks/index.ts:473, src/core/card-goal.ts:58. The readers of the `terminal` field alone are src/cli/main.ts:99, :100, :239, :765, :1634 and :1751, src/core/card-goal.ts:29, src/hooks/index.ts:725, src/loop/worktree-reclaim.ts:137 and src/state/claims.ts:94. This card changes the orch readers (:99, :100, :1634); R2 stops new DONE records with `terminal` false, so the others need no change for new goals."
sweep: "rg 'terminal' src: the readers listed in diagnosis. rg 'resume' tests: one test resumes a DONE goal without a revision, goal-owed.test.ts:434-436 (helper at :79), and changes under acceptance 5; the others (amendment, deadline, journal-owed, prod-gate-generation, review-rule-goal, followup-issue and run-driver resume STOP or cancelled goals; deadline.test.ts:269 resumes a DELIVER record). rg 're-admit it with' tests: card-goal.test.ts:91, :101-113 assert the DONE text and change under R4; adopt-merge-stopped-goal.test.ts:245-256 refuse STOP goals; review-rule-goal.test.ts:228, card-continue-command.test.ts:92, card-continue-goal.test.ts:175 and continue-act-checks.test.ts:80 match only the prefix `is DONE; card commands do no card work on it`, which R4 keeps. docs: ARCHITECTURE.md:199 says STOP and DONE accept `resume` only; OPERATIONS.md:333 stays true and is not changed, since T0-CARD-SIZE-150 holds that path."
non_goals:
  - "repair of goal g-20261128230702-68a916 by hand: R1 ends its lane without a write to `.aidlc/`"
  - "the readers of the `terminal` field outside orch (listed in diagnosis)"
  - "recording a lesson on a DONE goal (the second option of issue 592)"
  - "skipping superseded cards in `readyItems` (issue 795)"
hygiene: "Issue 592 offered two options; the owner chose to fix the stale orch lane on 2026-12-06, and this card takes the first option (the refusal names no re-admit command), since R2 refuses the command the old text names. Checked against the ten newest lessons of docs/LESSONS.md on 2026-12-06: the RED receipt is the complete TAP output (T0-SWEEP3-METHODS, T0-LABELS-GPT-62-SOL), with TEMP and TMP outside the user profile (T0-SHIP-SKIPRED-DECLARED); the refusal test checks that nothing is written (T1-ORCH-AGREE). Fixed ISO timestamps."
doc_sync: docs/ARCHITECTURE.md
---

# T0-DONE-GOAL-TERMINAL

From issue 592 and issue 795 (Related).

## Deliverable
A goal in DONE holds no orch lane, and a resume with no revision cannot reopen it.

## Why
`aidlc goal resume` on goal g-20261128230702-68a916 kept it DONE with `terminal: false`. Since then `aidlc orch` counts it as a running lane. On 2026-12-06 it blocked T0-GRACE-STORED-GE, T0-LOCK-DUMMY-READ-DROP, T0-REVIEW-DIM6-SPECIAL-CASE and T0-PROMPT-QUALITY-BAR, which share `docs/OPERATIONS.md` or `.claude/agents/planner.md` with T0-CARD-SIZE-150. The card-command refusal on a DONE goal names that resume, so the record can recur.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/card-goal.test.ts tests/surface/orch-cli.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-continue-command.test.ts tests/surface/continue-act-checks.test.ts tests/scenarios/amendment.test.ts tests/scenarios/goal-owed.test.ts tests/surface/changelog-fragments.test.ts tests/surface/doc-claims.test.ts
```
- Expected exit code: 0
- Assertion: the new orch row, the DONE resume refusal and the DONE refusal text pass; the STOP refusals and the resume with a revision pass unchanged.
