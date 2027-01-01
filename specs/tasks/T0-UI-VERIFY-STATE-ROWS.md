---
id: T0-UI-VERIFY-STATE-ROWS
title: "The ui-verify skill asks each new or changed page for a row on seven state events, or for the reason why one does not apply (issue 1818)"
status: todo
branch: T0-UI-VERIFY-STATE-ROWS
worktree: D:\wt\AIDLC\T0-UI-VERIFY-STATE-ROWS
allow_paths:
  - templates/claude/skills/ui-verify/references/rows-and-runs.md
  - .claude/skills/ui-verify/references/rows-and-runs.md
  - tests/surface/ui-verify-reference.test.ts
  - changelog.d/T0-UI-VERIFY-STATE-ROWS.md
  - specs/tasks/T0-UI-VERIFY-STATE-ROWS.md
dod_command: npm run typecheck && node --test tests/surface/ui-verify-reference.test.ts tests/surface/templates.test.ts tests/surface/mirror.test.ts tests/surface/prose.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The file `references/rows-and-runs.md` of `ui-verify` shall hold the seven state events of the table below, each with what to do and what to assert, and shall stay within its cap of 4800 bytes, in ASCII.
  - R2. Where a card adds a page or changes what a page keeps, shows or loads, the reference shall ask for one own row for each event, or one sentence that says why the event does not apply.
  - R3. The reference shall ask to write these rows before the first run, and shall say that R3 reviews each reason.
  - R4. When an event row finds a fault, the reference shall assign it to the card if the card added or changed that page, and to a follow-up issue otherwise.
  - R5. The reference shall say that a project can add events, and that a project drops an event only with a reason in its own verify skill.
  - R6. The reference shall say that a card which changes only text, colour or a picture needs no event row, apart from the event on large text.
acceptance:
  - 1. tests/surface/ui-verify-reference.test.ts :: the section State events has a table with seven rows, and each row has an event, an action and an assertion. RED on main. [R1] [dod arm 2]
  - 2. tests/surface/ui-verify-reference.test.ts :: the test of T0-UI-VERIFY-RUN-ORDER passes with no line changed. [R1] [dod arm 2]
  - 3. The reference states each point of R2 to R6 once (reviewer-verified against the diff). [R2] [R3] [R4] [R5] [R6]
  - 4. Attempt evidence - each of three known faults stands beside the event that would have asked for it (a report not ready after the process ended, private text in the overview, a closed page that opens with its old state). [R1]
  - 5. Typecheck and tree checks pass, and the changelog fragment has its form. [R1] [dod arm 1] [dod arm 2]
depends_on: [T0-UI-VERIFY-RUN-ORDER]
budget: 85
tdd: true
forbid:
  - a change to SKILL.md, below src/ or docs/, or to another test file
  - a command of one platform as the only way to make an event
  - the name of a project, a device or a person in the skill text
non_goals:
  - A field in the card template, or a check in `aidlc cards validate`.
  - A gate that counts the rows.
  - Rows for a page that the card does not change.
  - A test framework that makes these events without a device.
---

# T0-UI-VERIFY-STATE-ROWS

## Deliverable
Each card that adds or changes a page answers the same seven events, so that a finding does not depend on the author of the card. On one day three real faults were found in one project, each by a row that the card's author had thought of. No AIDLC text asked for these rows, and the shared flows were green while the third fault was present.

## The seven events
| Event | What to do | What to assert |
|---|---|---|
| Created again | Rotate the device, change the window size or reload the page | Input and place are kept, or are gone on purpose |
| Process ended | End the process in the background, then open the app again; on the web, restore a discarded tab | Each action that was possible before is possible again |
| Closed and opened again | Put another app or tab in front, come back, close the page, open it again | The page starts as new, or keeps its state on purpose |
| Overview or lost focus | Show private text, then open the overview of apps or move the focus to another window | The picture does not show the private text |
| Left with open input | Enter something, then go back or close | The app asks, keeps or drops the input as specified |
| Large text | Largest text size of the system, or 200 percent zoom, with the keyboard open | Each control can be read and reached |
| Refused or absent | Refuse the permission; remove the provider, the network or the free space | A message says what to do, and nothing is lost |

## Decisions
- **Text and not a gate.** The reviewer sees the rows and the reasons in the evidence. A gate would count rows and could not judge a reason.
- **Rows before the first run.** A row that is written after the run describes what the app does and not what it should do.
- **Seven events.** The first four cover the three known faults and the case beside them. The last three are common causes of loss of data or of a blocked page. This choice is a judgement and has no study behind it.
- The cost is estimated at 5 to 8 minutes of device time for each card with a page. The run lines of T0-UI-VERIFY-RUN-ORDER show the true value.
- If the rows take more than 15 minutes at the median and find nothing in 20 cards, the owner decides on a shorter list.

## Notes for the lane
- Start after T0-UI-VERIFY-RUN-ORDER is merged, because both cards write the same reference and test file.
- The picture of the overview needs a capture of the whole screen. A text dump can contain hidden text and can leave out the overview.
- "Ended by the system" is not "stopped by the user": a forced stop also deletes saved state on some platforms. The project's verify skill names the right command.
- Lines: about 26 for each copy of the reference, 18 for the test, 1 for the fragment. Nobody reviewed this draft.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/ui-verify-reference.test.ts`, the two tests of this card | both fail on main and pass here |
| 2 | The same file, the two tests of T0-UI-VERIFY-RUN-ORDER, no line changed | pass in the `dod_command`; the reference has 3605 of 4800 bytes |
| 3 | Diff of `references/rows-and-runs.md`, section "State events" | for the reviewer: R2 and R3 before the table, R4 to R6 after it |
| 4 | The table of known faults below | each fault has an event |
| 5 | `npm run typecheck`, `prose.test.ts`, `mirror.test.ts` and `changelog-fragments.test.ts` | pass in the `dod_command` |

| Known fault | Event that asks for it | Assertion that fails |
|---|---|---|
| A report is not ready after the process ended | Process ended | Each action that was possible before is possible again |
| Private text is visible in the overview | Overview or lost focus | The picture of the whole screen does not show the private text |
| A closed page opens with its old state | Closed and opened again | The page starts as new, or keeps its state on purpose |

Changed lines outside this file: 56 of 85.

## Approval
Phase 1 of the roadmap in issue 1818, approved by the owner in the session of 2027-01-01T20:40Z.
