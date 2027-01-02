---
id: T0-TESTING-STRATEGY-PAGE
title: "aidlc init installs docs/TESTING-STRATEGY.md, a page that says which check proves which change and what to do with its result"
status: merged
branch: T0-TESTING-STRATEGY-PAGE
worktree: D:\wt\AIDLC\T0-TESTING-STRATEGY-PAGE
allow_paths:
  - templates/docs/TESTING-STRATEGY.md
  - docs/TESTING-STRATEGY.md
  - templates/claude/agents/planner.md
  - .claude/agents/planner.md
  - docs/OPERATIONS.md
  - README.md
  - tests/infra/init.test.ts
  - changelog.d/T0-TESTING-STRATEGY-PAGE.md
  - specs/tasks/T0-TESTING-STRATEGY-PAGE.md
sweep: "On main a2f76489 `git grep -n 'DELIVERY-OPS.md' -- docs README.md templates src tests` shows where an installed page is named: the install sentence and the path list of docs/OPERATIONS.md, the document list of README.md, and the sentence that tests/infra/init.test.ts holds. readme.test.ts compares the path list with what init writes, and mirror.test.ts compares the two copies. `copyTree('docs', 'docs')` of src/scaffold/init.ts installs each file below templates/docs/, so src/ does not change."
dod_command: npm run typecheck && node --test tests/infra/init.test.ts tests/surface/readme.test.ts tests/surface/mirror.test.ts tests/surface/prose.test.ts tests/surface/templates.test.ts tests/surface/budget-doc.test.ts tests/surface/doc-claims.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `aidlc init` shall install `docs/TESTING-STRATEGY.md` where it is missing, equal to the copy in this repository's `docs/`.
  - R2. The page shall say (a) which check decides each kind of change, and when a device or browser run is needed, (b) what a model may do and may not do, with the rules for an exploration, (c) the order of a device session.
  - R3. The page shall say (a) how to sort a failure into no result or one of the five causes of `ui-verify`, (b) when to repeat a run, (c) which evidence stays, (d) which numbers to read after each 20 cards, and that their limits are first values.
  - R4. The page shall say that a skill decides where the page and the skill differ, and shall allow nothing that `tdd`, `ui-verify` or `REVIEW.md` refuses.
  - R5. The item Proof of the planner agent shall name the page as help to choose each check, in one added line, in both copies.
  - R6. The install sentence and the path list of `docs/OPERATIONS.md`, and the document list of `README.md`, shall name the page.
acceptance:
  - 1. tests/surface/readme.test.ts :: `T1-INIT-SURFACE acceptance 2` passes with no line changed: init writes the page, and the path list names it. [R1] [R6] [dod arm 2]
  - 2. tests/surface/mirror.test.ts passes with no line changed and no new exception: both copies of the page and of the planner are equal. [R1] [R5] [dod arm 2]
  - 3. tests/infra/init.test.ts :: `acceptance 4: docs/OPERATIONS.md carries the Setup sentences` holds the install sentence with the page in it. With this value alone it is RED on main. [R6] [dod arm 2]
  - 4. The page makes each statement of R2 and R3, and holds no sentence that R4 refuses (reviewer-verified against the diff). [R2] [R3] [R4]
  - 5. The diffs of the two planner copies, `docs/OPERATIONS.md` and `README.md` hold only the lines of R5 and R6 (reviewer-verified against the diff). [R5] [R6]
  - 6. Typecheck and tree checks pass, and the changelog fragment has its form. [R1] [dod arm 1] [dod arm 2]
depends_on: [T0-UI-VERIFY-STEADY-RUNS]
budget: 210
tdd: true
forbid:
  - a change below src/, to a skill, to CLAUDE.md, or to templates/CLAUDE.aidlc.md
  - the name of a project, a device, a build tool, a test tool or a person in the page
  - a change of tests/infra/init.test.ts other than the install sentence
non_goals:
  - A copy for a repository that ran `aidlc init` before. Running it again adds the missing page, and a file that exists stays.
  - A gate, a card field or a check that reads the page.
  - A test that judges the meaning of the page. The review does.
  - A trial of an exploration by a model, or of a new tool.
---

# T0-TESTING-STRATEGY-PAGE

## Deliverable
A project that uses AIDLC gets one page that helps to choose a check, to sort a failure and to decide on a repeat.

## Why
The owner ordered on 2027-01-02 to add practices, strategy and workflow from ten AI test projects to the downstream projects, in our own words.
The skills `tdd` and `ui-verify` say how to write a test and how to do a run. No text says which of the two a change needs, or when a model may explore.

## Where the page is, and what it costs
| Place | Cost | Result |
|---|---|---|
| `CLAUDE.md` section | About 1500 tokens in each session, also in each subagent | Refused |
| A skill | The description in each session | Refused: `ui-verify` and `tdd` already start at the right moments |
| `docs/` of this repository alone | None | Refused: a downstream project does not get it |
| `templates/docs/`, with one line in the planner agent | About 20 tokens at each start of the planner, about 1500 when a session reads the page | Chosen |

## Decisions
- **The skill decides.** The page repeats some rules in short form, and a later change of a skill can make a line old. The sentence of R4 settles that.
- **The planner names the page.** Without a pointer nobody reads it. The planner chooses the proof of each outcome.
- **No SHA-256 and no test of the text.** No program reads the page. A digest would make each later edit a test change, and it would prove nothing more than the review.
- **The budget is above 150.** The page has 93 lines and stands twice. The card changes no code path.

## Notes for the lane
- A checked draft of the page is `_local/research/ai-testing-2027-01/cards/final/TESTING-STRATEGY.md` of the main checkout, SHA-256 `6d9473a8c16776d13a3f0dc0725500e4ec64d4df768f0caa217f598a613b160f`. It is a local file: the requirements above stand without it.
- Lines: 93 for each copy of the page, 1 for each planner, 3 in `docs/OPERATIONS.md`, 1 in `README.md`, 2 in the test, 1 for the fragment.
- RED: change the install sentence in `tests/infra/init.test.ts` first.
- The new line of the planner stands under the item Proof: "`docs/TESTING-STRATEGY.md` helps to choose each check."
- `docs/OPERATIONS.md` is also in T0-RELEASE-REPORT-SECTION and other cards. Do not run this card beside one of them.
- The judge ran the tests of the DoD on this change in a scratch copy on 2027-01-02. The typecheck did not run there.

## How we see that it does not work
After 20 downstream cards no plan, card or failure record follows a line of the page, or two of them follow a line that a skill contradicts. Then the page leaves `templates/docs/`.
