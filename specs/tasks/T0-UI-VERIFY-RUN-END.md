---
id: T0-UI-VERIFY-RUN-END
title: "The ui-verify skill asks at the end of a run whether the app crashed, hung or threw an error, so that a crash between two rows does not stay unseen"
status: merged
branch: T0-UI-VERIFY-RUN-END
worktree: D:\wt\AIDLC\T0-UI-VERIFY-RUN-END
allow_paths:
  - templates/claude/skills/ui-verify/references/rows-and-runs.md
  - .claude/skills/ui-verify/references/rows-and-runs.md
  - tests/surface/ui-verify-reference.test.ts
  - changelog.d/T0-UI-VERIFY-RUN-END.md
  - specs/tasks/T0-UI-VERIFY-RUN-END.md
dod_command: npm run typecheck && node --test tests/surface/ui-verify-reference.test.ts tests/surface/templates.test.ts tests/surface/mirror.test.ts tests/surface/prose.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The section `Reads, actions and data` of `references/rows-and-runs.md` in `ui-verify` shall ask, at the end of a run, the system or the browser for a crash, a hang or an uncaught error of the app in that run.
  - R2. The same rule shall say (a) that the run fails on one, (b) that the evidence says so when there is no way to ask.
  - R3. The section `State events` shall ask for the seven rows or reasons for each affected page (issue 1832).
  - R4. The file shall stay in ASCII and within its cap of 4800 bytes, the same in both trees. Each sentence that gets shorter shall keep its rule.
acceptance:
  - 1. tests/surface/ui-verify-reference.test.ts :: the section stands whole and once in both trees, now with nine rules, and the file has the new SHA-256, ASCII and cap. RED on main. [R1] [R2] [R4] [dod arm 2]
  - 2. tests/surface/ui-verify-reference.test.ts :: the tests of T0-UI-VERIFY-RUN-ORDER and T0-UI-VERIFY-STATE-ROWS pass. Only the digest and the text block of the test file change. [R3] [R4] [dod arm 2]
  - 3. The first sentence of `State events` names each page, and each pair of the table below keeps its rule (reviewer-verified against the diff). [R3] [R4]
  - 4. Typecheck and tree checks pass, and the changelog fragment has its form. [R4] [dod arm 1] [dod arm 2]
depends_on: [T0-UI-VERIFY-STEADY-RUNS]
budget: 46
tdd: true
forbid:
  - a higher cap, or a change to SKILL.md, below src/ or docs/, or to another test file
  - a change to one of the eight rules that T0-UI-VERIFY-STEADY-RUNS added
  - a command of one platform, or the name of a project, a device or a tool in the skill text
non_goals:
  - A command that reads crashes. The project's own harness has it.
  - A rule that the keyboard covers the page. `SKILL.md` says in Keep evidence that presence is not visibility and asks to compare the bounds with what covers the element.
  - A device log as evidence of each run.
---

# T0-UI-VERIFY-RUN-END

## Deliverable
A run of a user interface also fails when the app crashed, hung or threw an uncaught error between two rows. A card that changes two pages gives the seven state rows or reasons for each of them.

## Why
- A row sees one page at one moment. An app that crashes after the last row, or that the system starts again between two rows, can leave each row Met. No rule of the skill asks for it.
- No green run with such a crash is known. Nobody asked for one, so this does not show that there was none. The card is for that reason of low priority.
- The review of T0-UI-VERIFY-STATE-ROWS left one suggestion open, issue 1832: a card that changes more than one page can read the rule as one set of rows. It changes the same file and the same digest.

## The text, exact
New, after `Fresh result`:
```text
- End of run: ask the system or browser if the app crashed, hung or threw an uncaught error in it. If so, the run fails. No way to ask: say so.
```
The file had 11 bytes free, so eight sentences get shorter. Each keeps its rule:

| Today | New |
|---|---|
| A card that adds a page, or changes what a page keeps, shows or loads, has one own row | Each page that a card adds, or changes in what it keeps, shows or loads, has one own row |
| Order and record of a card's interface runs. No check | No check |
| or one sentence that says why the event does not apply | or one sentence why it does not apply |
| belongs to the card if the card added or changed that page. Otherwise it becomes a follow-up issue. | belongs to the card if it added or changed that page, else to a follow-up issue. |
| use the command that the project's verify skill names for an end by the system | use the command of the project's verify skill for an end by the system |
| A project can add events in its own verify skill, and drops an event only | A project's verify skill can add events, and drops one only |
| Check of the environment: display on | Environment: display on |
| The rule of the section "Keep it" in `SKILL.md` alone decides | Only the section "Keep it" in `SKILL.md` decides |
| so that a failed flow runs again alone | to run a failed flow again alone |

The first pair is the change of R3 and adds 2 bytes. The file then has 4800 of 4800 bytes and the SHA-256 `b18bef56d5656d4670acbcba360b8bc5c8e80a90b52e4371ead22fe299347456`, from main 9f624beb.

## Notes for the lane
- Lines, added plus deleted: 21 for each copy, 3 for the test, 1 for the fragment. No device run.
- A tested draft patch exists and the lane gets it with the card. The text above stands without it.
- On 2027-01-02 two of the six tests of the file failed on the old text and all six passed on the new text. The five surface files of the DoD passed (153 tests). The typecheck and `tests/infra/init.test.ts` did not run on this patch.
- No byte is free after this card. The next rule needs a second reference file or has to replace a rule.
- After the merge, close issue 1832 with a link to the PR.

## How we see that it does not work
After 20 cards with interface rows: no evidence names an answer of the system or the browser at the end of a run. Or each says that there is no way to ask. Then the rule leaves the file.
