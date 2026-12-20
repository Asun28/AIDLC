---
id: T0-DONE-LESSON-GUIDANCE
title: "A card command refused on a DONE goal names no re-admitting command and sends a late lesson to a later card's closure (issue 592)"
status: todo
branch: T0-DONE-LESSON-GUIDANCE
worktree: D:\wt\AIDLC\T0-DONE-LESSON-GUIDANCE
allow_paths:
  - src/core/card-goal.ts
  - tests/core/card-goal.test.ts
  - tests/scenarios/card-terminal-goal.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-DONE-LESSON-GUIDANCE.md
  - specs/tasks/T0-DONE-LESSON-GUIDANCE.md
dod_command: npm run typecheck && node --test tests/core/card-goal.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/card-continue-command.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/review-rule-goal.test.ts tests/surface/continue-act-checks.test.ts tests/core/done-goal-readers.test.ts tests/scenarios/goal-takeover.test.ts tests/scenarios/takeover-done-goal.test.ts tests/scenarios/takeover-done-race.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a goal is in DONE, terminal or not and with or without a stop record, `terminalGoalRefusal` shall return the DONE refusal of the Design section for every flag value.
  - R2. WHEN a goal is not in DONE, `terminalGoalRefusal` shall return what it returns on 52c58511 for every flag value.
  - R3. WHEN `aidlc card close` runs with `--lesson`, `--skip-lesson` or `--all` on a DONE goal, terminal or not, it shall exit non-zero with the DONE refusal, create no card run, append no journal event and sweep no worktree.
  - R4. docs/OPERATIONS.md shall state: (a) a DONE goal's refusal names no re-admitting command [R1]; (b) `goal resume` without a revision refuses DONE; (c) a late lesson goes to a later card's closure; (d) this card and issue 592.
  - R5. The changelog fragment shall state the deliverable in one line.
acceptance:
  - 1. card-goal.test.ts: the DONE test and the T1-CONTINUE-AUDIT rows `DONE`, `DONE with a stop record for ci` and `DONE with a stop record for time` get the whole DONE refusal. RED on 52c58511. [R1] [dod arm 2]
  - 2. card-terminal-goal.test.ts: new test `T0-DONE-LESSON-GUIDANCE acceptance 2` and the DONE `--all` row of the `--cleanup` and `--all` test. RED on 52c58511. [R3] [dod arm 2]
  - 3. Every other DoD test passes unchanged. [R2] [dod arm 2]
  - 4. Attempt evidence: each mutant of `hygiene`, applied alone, fails the test named there. [R1] [R3]
  - 5. Reviewer-verified against the diff: R4 and R5 hold. [R4] [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
budget: 55
tdd: true
diagnosis:
  root_cause: "`terminalGoalRefusal` (src/core/card-goal.ts:67-69) names `aidlc goal resume` for a DONE goal, which `resume` without a revision refuses (src/loop/controller.ts:920-921)."
  same_class: "`git grep -n \"goal resume\" -- src`: the `aidlc report` refusals (controller.ts:746-747) name a revision or a continuation, which works on DONE."
sweep: "`git grep -ln \"card commands do no card work\" -- tests`: 7 files, all in the DoD, with the 4 other importers of card-goal.ts from `aidlc cards impact`."
forbid:
  - network
non_goals:
  - "a lesson write on a DONE goal, the second option of issue 592"
  - "a change to `goal resume`, `goal extend` or the takeovers on a DONE goal"
hygiene: "Prototype: 51 lines outside the card file. Mutants of card-goal.ts: M1 no DONE branch: card-goal.test.ts, card-terminal-goal.test.ts. M2 the DONE branch only when terminal: both files. M3 a stop for time before the DONE branch: card-goal.test.ts."
doc_sync: "docs/OPERATIONS.md, the paragraph of card T0-CARD-TERMINAL-GOAL-2 (line 1024)."
---

# T0-DONE-LESSON-GUIDANCE

Issue: 592

## Deliverable
A card command refused on a DONE goal names no re-admitting command and sends a late lesson to a later card's closure.

## Decision
The owner asked on 2026-12-20: "25 issues left ask codex for solutions". Codex's solution, the first option of issue 592, is the decision. A late-lesson write is declined. Issue 614, which the hold of 2026-12-01 waited for, is closed.

## Design
The DONE branch comes after the flag exceptions, which all need STOP, and before the time-stop choice. The DONE refusal is:

```text
goal <id> is DONE[ (stop reason: <reason>)]; card commands do no card work on it; a DONE goal is not reopened to record a lesson: record a late lesson at the closure of a later card with `aidlc card close <later card> --lesson "<NEVER|ALWAYS|NOTE> <rule> (source: <card>, PR <n>)"`
```

The head up to `on it` is unchanged. The `(source: ...)` part keeps the lesson's card and PR.

## Shared hunks
Open cards T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON change other sections of OPERATIONS.md.

## Size estimate
The owner caps the card PR at 99 changed lines by `git diff --numstat`, run records included. The card is registered before the card PR, so that PR changes this file by run records only. The prototype has 51 lines outside this file, which leaves 48 for run records. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/card-goal.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/card-continue-command.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/review-rule-goal.test.ts tests/surface/continue-act-checks.test.ts tests/core/done-goal-readers.test.ts tests/scenarios/goal-takeover.test.ts tests/scenarios/takeover-done-goal.test.ts tests/scenarios/takeover-done-race.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on 52c58511 the tests of items 1 and 2 fail.

## PR summary
### What
A card command refused on a DONE goal names no re-admitting command. It says that a late lesson goes to a later card's closure.
### Why / Intent
Issue 592: the refusal named `aidlc goal resume`, and `goal resume` without a revision refuses a DONE goal.
### How / Behaviour
`terminalGoalRefusal` returns the DONE text after the flag exceptions and before the time-stop choice. The opening words up to `on it` are unchanged.
### System impact
Only the refusal text on a DONE goal changes. STOP refusals are unchanged.
CLI/API/state compatibility: no command, option or record changes. The exit code stays non-zero.
Performance and resource lifetime: Not applicable: one comparison is added.
Concurrency and locking: Not applicable: the check uses the goal record the command read already.
### Security
Permissions and trust boundaries: Not applicable: no new write path. No lesson is written on a DONE goal.
Untrusted input: Not applicable: the text holds only the goal id and stop reason, as before.
Secrets and personal data: Not applicable: the text is fixed.
Dependency changes: Not applicable: no package changes.
### Tests and review
`card-goal.test.ts` checks the whole DONE text for each flag, with and without a stop record. `card-terminal-goal.test.ts` checks `card close --lesson`, `--skip-lesson` and `--all` on a DONE goal.
Failure cases: each of the three mutants fails the tests the card names.
Evidence and verification limits: the DoD passed on Windows 11, Node 22. CI runs the full suite.
### Risk
Low: the change replaces a wrong hint in a refusal.
Failure and detection: a wrong text shows in the refusal and fails the tests above.
Rollback and state recovery: revert the commit. No state changes.
### Ownership
Card T0-DONE-LESSON-GUIDANCE, goal g-20261220070428-fe0d53, issue 592. The owner asked for Codex's solutions on 2026-12-20.
### Docs
docs/OPERATIONS.md, the paragraph of card T0-CARD-TERMINAL-GOAL-2, and the changelog fragment.

## Attempt evidence
RED: commit 238141a6; the DONE rows got the `goal resume` text.

| Item | Proof | Result |
|---|---|---|
| 1, 2, 3, 6 | the DoD: 116 pass, 0 fail | pass |
| 4 | M1 and M2 fail both files; M3 fails card-goal.test.ts | pass |
| 5 | diff | reviewer |
