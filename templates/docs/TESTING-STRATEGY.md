# Testing strategy

This page helps to choose a check for a change and to act on its result. Read it when you write a plan or a card, or when a run fails.
Where a skill owns a rule, this page names its section in quotes. Read the rule there before you act. "Rows and runs" is the file `.claude/skills/ui-verify/references/rows-and-runs.md`. An entry is a line of its section "Reads, actions and data".
IF this page and a skill differ, THEN the skill decides.

## 1. Which check proves which change
Choose the cheapest kind of check that can fail for the fault you fear: first a test without a device, then a row on a device, then a flow. A check that cannot fail proves nothing. "Seams" of `tdd` decides where a test observes the behaviour.
A change can fit more than one line. Take the checks of each line that fits.

| The change touches | This check decides | Device or browser run |
|---|---|---|
| A rule, a calculation, a text that code builds | Unit test | Not for this reason alone |
| Stored data, schema, delete, restore | Test on the real database engine, with data of the version before | One restore before a release |
| What a page keeps, shows or loads | Test of the page state, and event rows | Yes: "State events" of Rows and runs names the rows |
| Only text, colour or a picture: use this line in place of the line above | Event row | Yes: "State events" has a rule for this case |
| Layout, keyboard, focus, text size | Row that compares bounds, as item 2 of "Evidence per acceptance item" of `ui-verify` says. For focus: row that names the element with the focus | Yes |
| A page of the system: permission, file choice, share, camera | Row on a device | Yes |
| A document or file that leaves the app | Test that reads the file back and compares it with the input | One row that opens it |
| A dependency, a platform version, the build | Full suite in CI | Yes: the shared flows |
| A flow or its driver | Its own checks without a device | Yes: each flow that it changes. For a new shared flow, the entry "New shared flow" of Rows and runs names the proof |

- A device row does not replace a unit test. A unit test does not replace a device row for layout, system pages or the end of a process.
- The last column is a minimum for a project with an interface. The card, `ui-verify` and the verify skill of the project can each ask for more. "Order" of Rows and runs says which flows belong to each device session.
- The description of `ui-verify` says when that skill starts. Name each run that you choose here in an acceptance item of the card.
- IF no check in the table can fail for your fault, THEN say so in the plan and open an issue.

## 2. When a model explores and when a fixed check decides
A model may walk through a new page and propose rows before its rows are written. It may walk through a release candidate, or a part where a fault reached a user. It may describe a picture and propose a cause for a failure.

A model may not:
- give a verdict on a row, a card or a release that a fixed check can give. The formal review is one more gate and replaces no check;
- find a target, act, repeat a run or change a check in a way that a skill refuses. For a flow, read "Set up once per interface" of `ui-verify`, and "Reads, actions and data" and "A failed run" of Rows and runs. For a test, read "The loop" of `tdd`.

Rules for an exploration:
1. Set a time limit before it starts. Thirty minutes for one page is a first value.
2. Work on a copy of the device state, with the data that item 4 of "Evidence per acceptance item" of `ui-verify` allows.
3. A finding is a fault when fixed steps show it again, or when the record shows line 2 of section 4. Otherwise it is a note.
4. "State events" of Rows and runs says when a fault belongs to the card and when to an issue. Use that rule here too.
5. Count the findings that were real and the ones that were not.

## 3. Order of a device session
1. Build, and run the checks that need no device. Only the `dod_command` waits for its place in "Order" of Rows and runs.
2. List the rows and flows that the change needs. "Keep it" of `ui-verify` decides which earlier capture still counts.
3. IF several sessions share the device, THEN claim it with card, process and planned end. One session has it at a time. Another session may take an open claim only when the process in it has ended.
4. Run the steps of "Order".
5. After a failure, the entry "Failed run" of Rows and runs says what to keep and when to diagnose.
6. Put back data and settings as the entry "Data put back" says. Then release the claim directly.

## 4. How to sort a failure
First ask if the run gave a result. The entries "Fresh result" and "End of run" of Rows and runs decide if a report counts and if the run failed.
A green run whose report does not count is no result and gets no cause. Each failed run gets one cause, also when its report does not count.
"A failed run" of Rows and runs defines the causes. Take the first line that the record of the run shows:

| Line | The record shows | Cause |
|---|---|---|
| 1 | A sign outside the app explains each failure of the run | `environment` |
| 2 | The app is wrong, such as a broken requirement, lost data, a control that does nothing, a crash, a hang or an uncaught error | `product` |
| 3 | The flow started without the state it needs | `order` |
| 4 | The flow or its expected value is wrong, such as a tap on the old place of a target that moved as designed, or a value that a requirement contradicts | `check` |
| 5 | None of these | `unknown` |

- A sign explains a failure when a correct app and a correct flow would fail in the same way. An overloaded host can explain a late page. It does not explain a wrong value in the stored data.
- Only a new sign changes a cause. A green repeat is no sign: a fault that shows only sometimes keeps its cause.

## 5. When to repeat
"A failed run" of Rows and runs limits the repeats without a change, and says what to keep and when a diagnosis comes first. Inside that limit, this table decides:

| Situation | Repeat |
|---|---|
| No result | This is no repeat. Force a new run |
| `environment` | Yes, when the sign is gone |
| `order` | Yes, from the start state that the flow needs |
| `unknown` | Yes |
| `product` or `check` | No. Repair it first |

## 6. Evidence that stays
- A run line for each run: "Run lines" of Rows and runs.
- The captures: "Keep it" of `ui-verify`.
- The record of a failed run, the time of each read, and the comparison after data was put back: the entries "Failed run", "Wait" and "Data put back" of Rows and runs.
- The start time and the number of checks from inside each test report.
- The red run of each new shared flow, with its planted fault.

Keep real user data and secrets out of each record.

## 7. Numbers to read after each 20 cards
The limits are first values. No study stands behind them, and each project sets its own.

| Number | Act when |
|---|---|
| Failed runs by cause | `unknown` is above 10 percent, or one cause has more than half |
| Rows that needed more than one read | The same row needs it in two runs of one build |
| Runs for each card, and their total time from the run lines | They rise, and the changes are not larger |
| Real faults for each flow | A flow found none. Show with a planted fault that it can still fail |
