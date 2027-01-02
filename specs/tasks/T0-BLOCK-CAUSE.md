---
id: T0-BLOCK-CAUSE
title: "After a block, the implementer says why its own checks missed each finding, proves it, and searches its diff for the same gap (issue 1834, part 1)"
status: merged
branch: T0-BLOCK-CAUSE
worktree: D:\wt\AIDLC\T0-BLOCK-CAUSE
allow_paths: [.claude/agents/implementer.md, templates/claude/agents/implementer.md, .claude/skills/aidlc-loop/card-loop.md, templates/claude/skills/aidlc-loop/card-loop.md, tests/surface/loop-evidence-docs.test.ts, changelog.d/T0-BLOCK-CAUSE.md, specs/tasks/T0-BLOCK-CAUSE.md]
dod_command: npm run typecheck && node --test tests/surface/loop-evidence-docs.test.ts tests/surface/guard-sweep.test.ts tests/surface/budget-doc.test.ts tests/surface/templates.test.ts tests/surface/command-lines.test.ts tests/surface/lane-fresh-agent.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Step 4 of `implementer.md` shall say that a fix task is one whose marker is set (`AIDLC_FIX_TASK` or `aidlc card fix-task`), and that any other repair adds the missing test and may correct a test that the card itself wrote.
  - R2. WHEN a review blocks or a CI run or a device check is red, step 4 shall ask, before the next review, for exactly one cause of the table below for each finding that the implementer accepts.
  - R3. Step 4 shall ask for the proof that the table gives for the cause.
  - R4. Step 4 shall ask for a search of the rest of the diff for the same gap, and for one line per finding in `--evidence` of the next `aidlc card attempt` with the finding id, the cause, the proof and the result of the search.
  - R5. `card-loop.md` shall point at step 4 for the time after a block, stay within 6500 bytes and keep each of its rules.
  - R6. Each file shall equal its copy under `templates/claude/`.
acceptance:
  - 1. tests/surface/loop-evidence-docs.test.ts :: `T0-BLOCK-CAUSE acceptance 1` - the seven names in order, the marker and the pointer, in both trees. RED with the tests alone. [R1] [R2] [R5] [dod arm 2]
  - 2. tests/surface/mirror.test.ts (in the typecheck) and tests/surface/templates.test.ts pass, with no line changed. [R5] [R6] [dod arm 1] [dod arm 2]
  - 3. Step 4 states each point of R1 to R4 and the table once, and no sentence allows a weaker test, a lower severity or a review less (reviewer-verified against the diff). [R1] [R2] [R3] [R4]
  - 4. The diff of `card-loop.md` adds the pointer and shortens four phrases without the loss of a rule (reviewer-verified against the diff). [R5]
depends_on: []
budget: 80
tdd: true
sweep: "On 15eabff7 `git grep -l 'Never edit test files' -- tests` gives loop-evidence-docs.test.ts alone, which reads the start of step 4. guard-sweep and budget-doc read step 2, hooks.test.ts the paragraph on waits, templates.test.ts the caps, and command-lines.test.ts the first sentence of card-loop.md. `git grep -n 'evidence: input.evidence' -- src/loop/card-attempt.ts` shows that the loop stores the text of `--evidence` with the attempt."
forbid: [a change of an existing test, of REVIEW.md or of a review prompt]
non_goals: ["A refusal or a warning of the loop when the answer is missing, and a field of its own for the cause. Issue 1834 keeps both open.", "The reference file of the skill `tdd`, and the check before the first review (issue 1834, parts 3 and 4).", "A claim that this lowers the number of blocks. The stored lines make that count possible."]
---

# T0-BLOCK-CAUSE
PR text: `Part of #1834`.

| Cause | Meaning | Proof |
|---|---|---|
| `not-run` | A check that finds the fault, or evidence that the card asks for, was left out | The command or the evidence, and what it gives on the blocked candidate |
| `no-test` | No test covers the behaviour | A test that fails on the blocked candidate and passes on the repair |
| `blind-input` | A test covers the behaviour, but not with this input | The same |
| `blind-test` | A test passes with the fault, or expects it | The same |
| `environment` | Only another system, setting or load shows the fault | The same |
| `contract` | The card is silent or contradicts itself | The words of the card |
| `reader-only` | No test can show the fault | The steps that show it |
