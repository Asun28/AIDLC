---
id: T0-UI-VERIFY-RUN-ORDER
title: "The ui-verify skill says in which order a card runs its interface checks, when a check is repeated and how the cause of a failure is recorded (issue 1818)"
status: todo
branch: T0-UI-VERIFY-RUN-ORDER
worktree: D:\wt\AIDLC\T0-UI-VERIFY-RUN-ORDER
allow_paths:
  - templates/claude/skills/ui-verify/SKILL.md
  - templates/claude/skills/ui-verify/references/rows-and-runs.md
  - .claude/skills/ui-verify/SKILL.md
  - .claude/skills/ui-verify/references/rows-and-runs.md
  - tests/surface/ui-verify-reference.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-UI-VERIFY-RUN-ORDER.md
  - specs/tasks/T0-UI-VERIFY-RUN-ORDER.md
dod_command: npm run typecheck && node --test tests/surface/ui-verify-reference.test.ts tests/surface/templates.test.ts tests/surface/mirror.test.ts tests/surface/prose.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The skill `ui-verify` shall have the file `references/rows-and-runs.md`, in ASCII and at most 4800 bytes, `SKILL.md` shall name it and stay within 3000 bytes, and the Setup list of docs/OPERATIONS.md shall name its path.
  - R2. The reference shall state the order of the table below, and shall say that the rule of the section "Keep it" alone decides which earlier capture still counts.
  - R3. When a run fails, the reference shall allow one repeat without a change, ask to keep both results, and ask for a diagnosis before a third run.
  - R4. The reference shall ask for exactly one cause of the table below for each failed run, and shall say that a row that passed only on the repeat names the first failure and its cause beside its verdict.
  - R5. Where flows share stored data, the reference shall ask the project's verify skill to name each flow's start state and how to restore it from a green run of the same build, so that a failed flow runs again alone.
  - R6. The reference shall ask for one line of JSON for each run with the nine fields below, kept beside the captures and outside the worktree.
  - R7. `SKILL.md` shall lose only the two sentences on the device recorder and the Windows job object, which the reference shall hold with the same meaning.
acceptance:
  - 1. tests/surface/ui-verify-reference.test.ts :: each references path that ui-verify/SKILL.md names exists beside it in both trees, is ASCII and stays within its cap. RED on main, because SKILL.md names none. [R1] [dod arm 2]
  - 2. tests/surface/templates.test.ts and tests/surface/mirror.test.ts pass with no line changed. [R1] [dod arm 2]
  - 3. tests/infra/init.test.ts passes with no line changed, and Attempt evidence shows that `aidlc init` in an empty directory outside the worktree writes the reference. [R1] [dod arm 2]
  - 4. The reference states each point of R2 to R6 once, with both tables (reviewer-verified against the diff). [R2] [R3] [R4] [R5] [R6]
  - 5. The diff of SKILL.md removes the two sentences, adds the pointer and changes no other rule (reviewer-verified against the diff). [R7]
  - 6. Typecheck and tree checks pass, with tests/surface/readme.test.ts unchanged, and the changelog fragment has its form. [R1] [dod arm 1] [dod arm 2]
depends_on: []
budget: 110
tdd: true
sweep: "Main at c2e5ce90: `git grep -l ui-verify -- tests` gives three files. templates.test.ts:337 and :1414 read the cap, the description and the Drive item; init.test.ts:29 lists SKILL.md; card-close-cleanup.test.ts:1506 uses the path only. `git grep -i 'job object'` and `'device recorder'` give nothing below tests/, so no test holds the two sentences of R7. src/scaffold/init.ts:215 copies the whole skills tree, so init needs no change. readme.test.ts:153 compares the Setup list of docs/OPERATIONS.md with the paths that init writes and does not hold the name ui-verify, so the list needs the new path."
forbid:
  - a change below src/, or to a test file that exists, or below docs/ beyond one line in the Setup list of docs/OPERATIONS.md that names the new reference
  - a sentence that lets a card skip a check that the skill or card-loop.md asks for today
  - the name of a project, a device or a person in the skill text
non_goals:
  - Selection of flows by changed files, and a coverage list for each flow.
  - A run of shared flows after the merge.
  - A command that reads the run lines, or a gate on them.
  - The list of state events (T0-UI-VERIFY-STATE-ROWS).
---

# T0-UI-VERIFY-RUN-ORDER

## Deliverable
A card with an interface check runs its own rows first and the shared flows once, and each failed run has a recorded cause. In one project 75 of 128 device runs of one day were not the first pass of a flow for its card. 13 of them happened because shared flows ran before the card's own rows, 16 because the base moved later, and 21 because another flow failed.

## The order
| Step | What runs |
|---|---|
| 1 | Check of the environment: display on, device bridge answers, free disk space, no system dialog |
| 2 | The card's own rows, until all are met |
| 3 | Merge of the base branch, if it moved, and the `dod_command` |
| 4 | Own rows that the section "Keep it" asks for again |
| 5 | The shared flows, each once, on the build that the card hands to the review |

## The causes
| Cause | When |
|---|---|
| product | the app is wrong |
| check | the flow or its expected value is wrong |
| environment | a sign outside the app shows it, such as a black recording or a lost device bridge |
| order | the flow started without the state it needs |
| unknown | none of these is shown |

## The fields of a run line
`flow`, `card`, `commit`, `build` (sha256 of the installed build), `start`, `end` (both UTC), `exit`, `cause` (empty after exit 0), `repeatOf` (start of the failed run, or empty).

## Decisions
- **One reference file and not a longer SKILL.md.** SKILL.md has 2 bytes left below its cap of 3000. The pointer fits when the two sentences of R7 move: a trial gave 2995 bytes.
- **No check becomes weaker.** The shipped rule in card-loop.md still asks for the whole check when a covered file changes. This card changes the order and the record.
- **A green repeat does not delete the first failure.** Studies show that flaky tests also find real faults.
- The text applies to each stack. Commands of one platform stay in the project's verify skill.
- `aidlc init` skips a file that exists. A project that has the skill takes the new text over by its own decision.

## Notes for the lane
- Suggested pointer, as item 6 of "Evidence per acceptance item": "Before the first run read `references/rows-and-runs.md`: order, repeats, causes."
- Write the test in the new file, so that the card shares no test file with a running card. Read the files at run time and compare no sentence of the text.
- Lines: about 32 for each copy of the reference, 8 for each SKILL.md, 24 for the test, 1 for the fragment, 1 for the Setup list. Use at most 2600 of the 4800 bytes: T0-UI-VERIFY-STATE-ROWS adds its table to the same file.
- No device run is needed. Nobody reviewed this draft.

## Approval
Phase 1 of the roadmap in issue 1818, approved by the owner in the session of 2027-01-01T20:40Z.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/ui-verify-reference.test.ts` | 2 tests fail on main and pass here |
| 2 | `templates.test.ts` and `mirror.test.ts` below `tests/surface/`, no line changed | pass in the `dod_command` |
| 3 | `tests/infra/init.test.ts`, no line changed, and the `aidlc init` run below | pass in the `dod_command`; the run writes the reference |
| 4 | Diff of `references/rows-and-runs.md`: R2 in "Order", R3 to R5 in "A failed run", R6 in "Run lines" | for the reviewer |
| 5 | Diff of `SKILL.md`: two sentences out, item 6 in, one line wrapped again | for the reviewer |
| 6 | `npm run typecheck`, which runs `readme.test.ts` (unchanged) and `prose.test.ts`, and `changelog-fragments.test.ts` | pass in the `dod_command` |

Changed lines outside this file: 104 of 110. Without the line in the Setup list, `readme.test.ts` fails: 489 of 490 tests of `npm run typecheck` pass.

RED on a83cf727 with only the new test added: both tests of `tests/surface/ui-verify-reference.test.ts` fail, actual `[]`, expected `['references/rows-and-runs.md']`, because `SKILL.md` names no reference.

`aidlc init` of this branch in a new empty directory below the user temp folder, outside each checkout: exit 0. Its output lists `+ .claude/skills/ui-verify/references/rows-and-runs.md`, and `cmp` finds that file equal to the template (1740 bytes). `SKILL.md` has 2995 bytes.

The change adds no guard to product code. The checks of the new test, each against a changed file in `.claude/skills/ui-verify/`, restored after the run:

| Change | Result |
|---|---|
| the reference is absent | fails |
| the reference has 4801 bytes | fails |
| the reference has 4800 bytes | passes |
| the reference has one character that is not ASCII | fails |
| `SKILL.md` names a second reference, which does not exist | fails |
