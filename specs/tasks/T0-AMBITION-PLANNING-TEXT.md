---
id: T0-AMBITION-PLANNING-TEXT
title: "The four planning directives of an enrolled goal carry one generated instruction for the ambition assessment"
status: merged
branch: T0-AMBITION-PLANNING-TEXT
worktree: D:\wt\AIDLC\T0-AMBITION-PLANNING-TEXT
plan_ref: plans/ambition-step.md#6-contracts-and-core-interfaces
allow_paths:
  - src/loop/controller.ts
  - tests/scenarios/ambition-planning-text.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-AMBITION-PLANNING-TEXT.md
  - specs/tasks/T0-AMBITION-PLANNING-TEXT.md
dod_command: npm run typecheck && node --test tests/scenarios/ambition-planning-text.test.ts tests/scenarios/project-cards-narration.test.ts tests/scenarios/card-writer-lessons.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc next` gives an enrolled goal the `plan` directive or a `project-cards` directive, the narration shall hold the instruction text of section Instruction text exactly once.
  - R2. The instruction shall follow the lesson sentences of the narration, separated from them by one space.
  - R3. WHEN the goal is not enrolled, the narration of those directives shall equal the narration on main.
  - R4. The `ask`, `stop` and `checkpoint` directives shall carry no instruction, enrolled or not.
  - R5. The change shall add no field and no kind to the `Directive` schema.
  - R6. The section `Ambition assessment` of `docs/OPERATIONS.md` shall state (a) the four directives that carry the instruction for an enrolled goal, (b) that the text is generated in the controller and that no skill, agent, template or `CLAUDE.md` file holds it.
  - R7. `changelog.d/T0-AMBITION-PLANNING-TEXT.md` shall hold one line that states the deliverable.
acceptance:
  - 1. New `tests/scenarios/ambition-planning-text.test.ts`, a window that holds the fixture clock, one test per directive. The narration holds the instruction once, compared with the literal of section Instruction text; (a) the `plan` directive of a T1 goal in PLAN, (b) the `plan` directive of a T0 goal without a card, (c) the `project-cards` directive of a T0 goal created for a registered card, (d) the `project-cards` directive of a goal in PLAN that has a `planRef`, which a revision returned from RUN, (e) the `project-cards` directive of a T1 goal in CARDS after an accepted `plan-produced`, (f) the `project-cards` directive that starts `Projection invalid`. Fails on main. [R1] [R2]
  - 2. Same file. In each narration of item 1 the instruction starts after the last lesson sentence and one space, and before the web lookup sentence where the goal has one. [R2]
  - 3. Same file, the six situations without a window, and once with a window that ends at the fixture clock. No narration holds `Ambition assessment`. `tests/scenarios/project-cards-narration.test.ts` and `tests/scenarios/card-writer-lessons.test.ts` pass unchanged. [R3] [dod arm 2]
  - 4. Same file, enrolled goals. The `ask` directive of a goal with a routing ambiguity, the `stop` directive after the planning allowance is exhausted, and the `checkpoint` directive of a T2 goal hold no `Ambition assessment`. [R4]
  - 5. Reviewer-verified against the diff. `src/loop/directive.ts` is unchanged; the instruction is one constant; the docs state R6 (a) and (b); the fragment states the deliverable in one line. [R5] [R6] [R7]
depends_on: [T1-AMBITION-PROJECTION-REPORT]
budget: 110
tdd: true
sweep: "Main c48dc4d7. Planning directives are built in `nextInPlan` (`src/loop/controller.ts:354` to `:379`; `project-cards` at `:364` and `:372`, `plan` at `:378`) and in `nextInCards` (`project-cards` at `:390`). `cardWriterLessons` (`:348`) gives the lesson sentences those four sites share. `git grep -ln 'narration' -- tests/scenarios` lists the files that read these narrations; their fixtures have no window, and the two that compare whole narrations are in the DoD. No byte cap applies to a narration (`tests/surface/templates.test.ts` caps skill files only). Other open cards on these files (`aidlc cards impact`, 2026-12-09), none ordered with this card: T0-RELEASE-DEADLINE-EXTEND changes `src/loop/controller.ts` and `docs/OPERATIONS.md`; T0-AGENT-GIT-READONLY, T0-AUTHORIZE-OWNER-ONLY, T0-REVIEW-DIM6-SPECIAL-CASE, T1-R3-PANEL, T1-R3-PANEL-FOLD, T1-R3-PANEL-ON and T1-REVIEW-POLICY-PIN change `docs/OPERATIONS.md`."
forbid: [network, credentials]
non_goals:
  - "text in `CLAUDE.md`, a skill, an agent file or a template; the scope gate keeps those files out of this card"
  - "the lessons field, the outputs field or the directive kinds"
  - "a different instruction for each routed size or route; one constant serves the four directives"
  - "the directives of a card run; the step runs at plan acceptance only"
hygiene: "Estimate. controller.ts 12 lines, test 80, OPERATIONS.md 3, changelog 1; total 96. Budget 110. A person and a model read the instruction as an interface, so the test compares the literal. Lessons checked (docs/LESSONS.md, 2026-12-09)."
---

# T0-AMBITION-PLANNING-TEXT

## Deliverable
For a goal created inside the experiment window, the `plan` directive and the three `project-cards` directives tell the planning session to write the ambition assessment and pass it with `--assessment`.

## Context
Plan `plans/ambition-step.md`, section 6. The owner's brief: "Add the least agent-facing text the step needs." The step adds one generated sentence group to directives and nothing to a file that every session loads. After T1-AMBITION-PROJECTION-REPORT the two planning reports refuse an enrolled goal without an assessment; this card tells the session before it reports.

## Instruction text
The constant, one line, with the leading space that separates it from the sentence before:

```text
 Ambition assessment (experiment): before you report this plan or projection, write the assessment as JSON and pass it with --assessment <file> (form: docs/OPERATIONS.md, Ambition assessment). State the outcome behind the request. Select altitude, depth or range only where a cited gap warrants it; none with a reason is valid. For each target name the raw input, the method, the outside check and its pass criterion. Lower a target that no outside check can decide, or defer it. Quote each requirement of the request and say where it is kept. More scope stays an owner decision; budgets and permissions do not change.
```

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/ambition-planning-text.test.ts tests/scenarios/project-cards-narration.test.ts tests/scenarios/card-writer-lessons.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; the two existing narration files pass unchanged.

## PR summary
### What
One generated instruction in the planning directives of an enrolled goal.

### Why / Intent
The session learns of the assessment from the directive, so no always-loaded file grows.

### How / Behaviour
One constant, appended after the lesson sentences for an enrolled goal. Other goals get the narration of main.

### System impact
None while no configuration holds the window.

### Security
None.

### Tests and review
`tests/scenarios/ambition-planning-text.test.ts`.

### Risk
Low.

### Ownership
Loop controller.

### Docs
`docs/OPERATIONS.md`, Ambition assessment.

## Attempt evidence
Base 6b0088d8 (main after T1-AMBITION-PROJECTION-REPORT), Node 22, Windows 11. RED commit 164f781c (test only): 14 of 31 tests fail, each `acceptance 1` with count 0 where 1 is expected and each `acceptance 2` on the missing instruction.

| Item | Proof | Result |
|---|---|---|
| 1 | the seven `acceptance 1` tests of `tests/scenarios/ambition-planning-text.test.ts`: (a) to (f), and (a) for a T1 web goal | RED at 164f781c: count 0. GREEN: ok |
| 2 | the seven `acceptance 2` tests of the same file; each narration ends with the impact sentence, the instruction and, for the web goal, one space and the web lookup sentence | RED at 164f781c. GREEN: ok |
| 3 | the fourteen `acceptance 3` tests of the same file, without a window and with a window whose `until` is the fixture clock; `project-cards-narration.test.ts` and `card-writer-lessons.test.ts` unchanged | pass on main and after the change |
| 4 | the three `acceptance 4` tests of the same file: `ask`, `stop`, `checkpoint` | pass on main and after the change |
| 5 | `src/loop/directive.ts` unchanged; one constant `AMBITION_INSTRUCTION` in `src/loop/controller.ts`; `docs/OPERATIONS.md` Ambition assessment; `changelog.d/T0-AMBITION-PLANNING-TEXT.md`, one line | reviewer item; fragment test pass |

Guard sweep (each mutant applied alone to `src/loop/controller.ts`, then restored; test file `tests/scenarios/ambition-planning-text.test.ts`):

| Guard | Loosened form | Failing tests |
|---|---|---|
| `plan` directive carries the instruction | `checkLessons` without the instruction in the `plan` narration | 6: (a), (a) web, (b), items 1 and 2 |
| T0 resolved-card `project-cards` carries it | instruction removed from that narration | 2: (c), items 1 and 2 |
| `Plan accepted` `project-cards` carries it | instruction removed from that narration | 2: (d), items 1 and 2 |
| `nextInCards` `project-cards` carries it | instruction removed from that narration | 4: (e) and (f), items 1 and 2 |
| enrolled-only condition | `true` in place of `ambitionEnrolled(...)` | 14: every `acceptance 3` test |
| enrolled-only condition | window present in place of `ambitionEnrolled(...)` | 7: every `acceptance 3` test with a window ending at the fixture clock |
| one instruction, not two | instruction appended twice | 14: every `acceptance 1` and `acceptance 2` test |
| instruction after the lesson sentences | instruction placed before the impact sentence | 7: every `acceptance 2` test |

DoD (`dod_command` in the worktree): exit 0; typecheck and `check:tree` 459 of 459 pass; the four DoD files 45 of 45 pass. Size outside the card file: 106 lines (controller.ts 13, test 90, OPERATIONS.md 2, changelog 1) against budget 110.
