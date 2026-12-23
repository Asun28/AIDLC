---
id: T0-REPORT-COMMAND-FORM
title: "The narrations that ask for a `cards-projected` or `arc-verified` report, and the refusals of one without ids or evidence, name the report command (issue 1493)"
status: todo
branch: T0-REPORT-COMMAND-FORM
worktree: D:\wt\AIDLC\T0-REPORT-COMMAND-FORM
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/ambition-projection-report.test.ts
  - tests/scenarios/arc-reentry.test.ts
  - tests/scenarios/arc-verified-evidence.test.ts
  - tests/scenarios/directive-base.test.ts
  - tests/scenarios/project-cards-narration.test.ts
  - tests/scenarios/report-command-form.test.ts
  - tests/scenarios/resume-done-goal.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-REPORT-COMMAND-FORM.md
  - specs/tasks/T0-REPORT-COMMAND-FORM.md
dod_command: npm run typecheck && node --test tests/scenarios/ambition-projection-report.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/arc-verified-evidence.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/project-cards-narration.test.ts tests/scenarios/report-command-form.test.ts tests/scenarios/resume-done-goal.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a `project-cards` narration asks for `cards-projected`, it shall name `aidlc report --goal <goal id> --result cards-projected --cards <ids>`, with the resolved cards of a T0 goal as the ids and the literal `<ids>` elsewhere.
  - R2. WHEN every listed card is merged, the `verify-arc` narration shall name `aidlc report --goal <goal id> --result arc-verified --data '{"evidence":""}'` and state that empty evidence is refused.
  - R3. IF a `cards-projected` report reaches the check for card ids and has none, THEN the refusal shall name the command of R1 with the goal's cards as the ids, or `<ids>` when it has none.
  - R4. IF an `arc-verified` report reaches the check for evidence and has none, THEN the refusal shall name the command of R2 in place of the example that passed unchanged.
  - R5. WHERE the goal is enrolled in the ambition experiment, each command of R1 and R3 shall end with `--assessment <file>`.
  - R6. The checks of `aidlc report` and their order shall stay as they are.
  - R7. The After VERIFY_ARC paragraph of `docs/OPERATIONS.md` shall state (a) which narrations and refusals name their command and (b) that an unchanged copy of the `arc-verified` command is refused.
  - R8. `changelog.d/T0-REPORT-COMMAND-FORM.md` shall hold one line that states the deliverable.
acceptance:
  - 1. tests/scenarios/report-command-form.test.ts :: `T0-REPORT-COMMAND-FORM acceptance 1` (a plain and an enrolled goal; the CLI accepts the named command) [R1] [R3] [R5] [dod arm 2]
  - 2. Same file :: `T0-REPORT-COMMAND-FORM acceptance 2` (the CLI refuses the named command unchanged, writes nothing, and accepts it with a check result) [R2] [R4] [R6] [dod arm 2]
  - 3. The six existing test files of the DoD change only the expected text of R1 to R4; `project-cards-narration.test.ts` pins the `<ids>` form. [R1] [R2] [R3] [R4] [dod arm 2]
  - 4. Attempt evidence: each mutant alone fails a test of the DoD: no `--cards`; no `--assessment`; `--assessment` for every goal; evidence that is not blank; either refusal without its command; `<ids>` and the goal's cards exchanged; blank evidence accepted. [R1] [R2] [R3] [R4] [R5] [R6]
  - 5. reviewer-verified against the diff: the texts of R7 and R8. [R7] [R8]
depends_on: []
budget: 113
tdd: true
sweep: "`git grep -nE 'cards-projected|arc-verified' -- src/loop/controller.ts` on 228dbb7e: three narrations ask for the first and one for the second. The tests in allow_paths pin a changed text."
forbid:
  - network
  - "a change to what a report accepts"
non_goals:
  - "other results of `aidlc report`, and the `Projection invalid` narration, which names what to repair first"
doc_sync: none
---

# T0-REPORT-COMMAND-FORM

Issue: 1493

## Deliverable
`aidlc next` names the command for the report it asks for, such as `aidlc report --goal <goal id> --result cards-projected --cards T0-FORM`.

## Decision
The refusal of `arc-verified` had the example `{"evidence":"..."}`, which passed when copied unchanged. It now shows the empty form.

## RED
On the base the three tests of the new file fail on the assertion that the narration names one report command.

## Attempt evidence

RED at ee45295c: 12 of the 43 tests of the seven scenario files fail, each on an assertion about a changed text. The three new tests fail because the narration names no report command.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-REPORT-COMMAND-FORM acceptance 1` for a plain and an enrolled goal | pass |
| 2 | `T0-REPORT-COMMAND-FORM acceptance 2` | pass |
| 3 | the diff of the six existing test files: only the expected text of a narration or a refusal changes | pass |
| 4 | the mutants below, each alone on its own copy of the sources | 12 of 12 fail a test |
| 5 | the After VERIFY_ARC paragraph of `docs/OPERATIONS.md` and the line of `changelog.d/T0-REPORT-COMMAND-FORM.md` | for the reviewer |

| Mutant | Failing test |
|---|---|
| no `--cards` | acceptance 1 |
| no `--assessment` | acceptance 1, enrolled goal |
| `--assessment` for every goal | acceptance 1, plain goal |
| evidence `...` in place of the empty text | acceptance 2 |
| the refusal without ids names no command | acceptance 1 |
| the refusal without evidence names no command | acceptance 2 |
| `<ids>` for the goal's cards in the T0 narration | acceptance 1 |
| `<ids>` for the goal's cards in the refusal | acceptance 1 |
| a card id for `<ids>` with an accepted plan | `project-cards-narration.test.ts`, accepted plan |
| a card id for `<ids>` with no registered card | `project-cards-narration.test.ts`, no registered card |
| no `<ids>` when the list is empty | `project-cards-narration.test.ts`, both of these |
| blank evidence accepted | acceptance 2 |
