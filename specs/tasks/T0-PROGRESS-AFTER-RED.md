---
id: T0-PROGRESS-AFTER-RED
title: "Tell the implementer when to give --progress after a failed loop DoD (issue 1827)"
status: merged
branch: T0-PROGRESS-AFTER-RED
worktree: D:\wt\AIDLC\T0-PROGRESS-AFTER-RED
allow_paths:
  - .claude/agents/implementer.md
  - templates/claude/agents/implementer.md
  - tests/surface/loop-evidence-docs.test.ts
  - changelog.d/T0-PROGRESS-AFTER-RED.md
  - specs/tasks/T0-PROGRESS-AFTER-RED.md
dod_command: npm run typecheck && node --test tests/surface/loop-evidence-docs.test.ts tests/surface/budget-doc.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Step 3 of both implementer.md copies shall say that, after a loop DoD that failed, the worker names the test that failed and gives `--progress` with its next attempt only once that test passes.
  - R2. The step shall say that two failed loop DoDs in a row without `--progress` stop the card, also when different tests failed.
acceptance:
  - 1. tests/surface/loop-evidence-docs.test.ts :: both implementer agents run a successful attempt with the 10-minute shell timeout - the exact lines of step 3 now include the four new lines, in both copies. [R1] [R2] [dod arm 2]
  - 2. The statement of R2 agrees with the test `T1-DOD-GATE acceptance 4` in tests/scenarios/dod-record.test.ts, which this card does not change (reviewer-verified). [R2]
  - 3. Typecheck and tree checks pass, and the changelog fragment states the change in one line. [R1] [dod arm 1] [dod arm 2]
depends_on: []
budget: 30
tdd: true
sweep: "git grep -n -e '--progress' -- .claude templates docs. card-loop.md shows the flag in the command form, and docs/OPERATIONS.md describes its effect on the stop. No place told the worker when to give it."
forbid: ["Weaker existing assertions", "A change of the same-cause rule", "Exceeding 30 changed lines"]
non_goals:
  - "A reader or a reporter that finds the failed tests by program. Issue 1827 stays open for it."
  - "A change of the cause that aidlc stores for a failed loop DoD."
diagnosis:
  root_cause: "aidlc stores the same cause for each failed loop DoD. The flag that tells a repaired failure from a repeated one exists, but the instructions of the worker never say when to give it."
doc_sync: "None. docs/OPERATIONS.md already says that two such failures with no --progress stop the card."
---

# T0-PROGRESS-AFTER-RED

## Deliverable

A worker that repaired the failed test says so, and a second failed DoD with another cause does not stop the card. Related to #1827.

## Decisions

Decision D72 of 2027-01-02, under the owner's delegation of 2027-01-02T07:56Z.

- Text instead of a reader of test output. A replay of 1,213 stored runs found one pair of failures that a reader would have told apart.
- The condition is a fact that the worker can check: the named test passes now. The name goes to `--evidence`, so a person can check it later.
