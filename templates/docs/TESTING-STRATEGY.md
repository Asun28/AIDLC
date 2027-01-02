# Testing strategy

This page helps to choose a check for a change and to act on its result. Read it when you write a plan or a card, or when a run fails.
The skill `tdd` has the rules for a test. The skill `ui-verify` has the rows, the order of runs, the causes and the captures. IF this page and a skill differ, THEN the skill decides.

## 1. Which check proves which change
Choose the cheapest kind of check that can fail for the fault you fear. A check that cannot fail proves nothing. The skill `tdd` decides where a test observes the behaviour.

| The change touches | This check decides | Device or browser run |
|---|---|---|
| A rule, a calculation, a text that code builds | Unit test | None, unless `ui-verify` applies |
| Stored data, schema, delete, restore | Test on the real database engine, with data of the version before | One restore before a release |
| What a page keeps, loads, shows, offers or hides | Test of the page state | Own rows for each such page, with the state events of `ui-verify` |
| Layout, keyboard, focus, text size | Row that compares bounds. For focus: row that names the element with the focus | Always |
| Only text, colour or a picture | Row for the event "Large text" | No other event of the list in `ui-verify` |
| A page of the system: permission, file choice, share, camera | Row on a device | Always |
| A document or file that leaves the app | Test that reads the file back and compares it with the input | One row that opens it |
| A dependency, a platform version, the build | Full suite in CI | Each shared flow once |
| A flow or its driver | Its own checks without a device | Each flow that it changes, once. A new shared flow: section 5 |

- A device row does not replace a unit test. It is slower and shows less of the cause.
- A unit test does not replace a device row for layout, system pages or the end of a process.
- The last column is a minimum. The card, `ui-verify` and the verify skill of the project can each ask for more, also for a file whose page looks the same. Name each run that you choose here in an acceptance item of the card.
- IF no check in the table can fail for your fault, THEN say so in the plan and open an issue.

## 2. When a model explores and when a fixed check decides
A model may walk through a new page and propose rows before its rows are written. It may walk through a release candidate, or a part where a fault reached a user. It may describe a picture and propose a cause for a failure.

A model may not:
- pass a row, a card or a release in place of a check that can decide it. The formal review is one more gate and replaces no check;
- choose from a picture where a check taps or clicks;
- repeat an action that had no effect, or repeat a run until it passes;
- change what a check expects, except to match a requirement that it names.

Rules for an exploration:
1. Set a time limit before it starts. Thirty minutes for one page is a first value.
2. Use made-up data, no account, and a copy of the device state.
3. Repeat each finding with fixed steps. Without that it is a note and not a fault.
4. A fault on a page that the card added or changed belongs to that card. Open an issue for each other repeated finding on the same day.
5. Count the findings that were real and the ones that were not.

## 3. Order of a device session
1. Build, and run the unit tests and the checks of the flow that need no device. The `dod_command` keeps its place in the order of `ui-verify`.
2. List the rows and the shared flows that the change needs. The section "Keep it" of `ui-verify` decides which earlier capture still counts.
3. IF several sessions share the device, THEN claim it with card, process and planned end. One session has it at a time.
4. Run the flows in the order of `ui-verify`.
5. After a failure keep the record that `ui-verify` names. Diagnose after step 7, when the device is free.
6. Put back data and settings, and compare them as `ui-verify` says.
7. Release the claim directly after that. Another session may take a claim only when its process has ended.

## 4. How to sort a failure
Answer in this order and stop at the first answer that fits.

| Question | If yes |
|---|---|
| Did no check run, or is it not shown that the report started after the run did? | The report does not count. A green run is then no result: force a new run. For a failed run, go to the next question |
| Did the device, its connection, the recorder or the host fail? | `environment` |
| Did the app crash, hang or throw an uncaught error in the run? | `product`, also when each row passed. The app only hung, and the record shows an overloaded host: `environment` |
| Did the flow start from another state than it needs? | The app lost or changed that state: `product`. Otherwise: `order` |
| Do the readings still change when the limit ends? | The record shows an overloaded host: `environment`. If not, and the app is later than a time in the requirement: `product`. Otherwise: `unknown` |
| Did the action go to an old place, or have no effect? | The target moved as designed: `check`. The control does nothing at the right place: `product` |
| Is the same wrong value in every reading? | The value breaks the requirement: `product`. The expected value does not match the requirement: `check` |
| Does nothing fit? | `unknown` |

A cause needs a sign in the record. "It passed the second time" is not a sign.

## 5. When to repeat
Repeat a failed run at most once without a change, whatever the causes of the two runs are. Write a diagnosis before a third run.

| Situation | Repeat |
|---|---|
| Green, but it is no result | Force a new run. It does not count as a repeat |
| `environment`, and the sign is gone | Once |
| `order` | Once, from the right start state |
| `product` or `check`, not repaired yet | No. The result is known |
| `unknown` | Once |
| A new shared flow | Two green runs from its start state, and one red run on a planted fault that breaks a requirement. These are no repeats |
| Green on the repeat | Keep both results. The verdict names the first failure and its cause |

## 6. Evidence that stays
- One run line for each run, also for a failed one.
- The start time and the number of checks from inside each test report.
- The captures, and the record of each failed run, as `ui-verify` names them.
- The time of each read.
- The comparison after data was put back.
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
