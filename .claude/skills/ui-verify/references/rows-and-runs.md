# Rows and runs
No check that the skill or the card asks for is dropped.
## State events
Each page that a card adds, or changes in what it keeps, shows or loads, has one own row for each event
below, or one sentence why it does not apply. Write these rows and reasons before
the first run. The formal review (R3) reviews each reason.

| Event | What to do | What to assert |
|---|---|---|
| Created again | Rotate the device, change the window size or reload the page | Input and place are kept, or are gone on purpose |
| Process ended | End the process in the background, then open the app again; on the web, restore a discarded tab | Each action that was possible before is possible again |
| Closed and opened again | Put another app or tab in front, come back, close the page, open it again | The page starts as new, or keeps its state on purpose |
| Overview or lost focus | Show private text (made up), then open the overview of apps or move the focus to another window | The picture of the whole screen does not show the private text |
| Left with open input | Enter something, then go back or close | The app asks, keeps or drops the input as specified |
| Large text | Largest text size of the system, or 200 percent zoom, with the keyboard open | Each control can be read and reached |
| Refused or absent | Refuse the permission; remove the provider, the network or the free space | A message says what to do, and nothing is lost |

A card that changes only text, colour or a picture needs the event "Large text" alone.
A fault that an event row finds belongs to the card if it added or changed that page, else to a
follow-up issue.
For "Process ended", use the command of the project's verify skill for an end by the system: a
forced stop by the user can also delete saved state.
A project's verify skill can add events, and drops one only with a reason written there.
## Reads, actions and data
- Wait: read until the expected state shows or a limit ends, not for a fixed time or until the page is still. A time in the requirement is the limit. Take all facts of a row from one read. Log each read's time.
- Action: find the target in a new read just before the action: a keyboard that opens or closes moves it. Then wait for a difference from that read. Without one the row fails: do not act again.
- Absence: assert something present in the same read. If the text can still come, read until the limit ends. Show once that the check finds the text.
- Data put back: before you delete the saved copy, flush to storage, restart and compare. Read a changed setting back.
- Fresh result: a report counts only if it started after the run did and ran at least one check.
- End of run: ask the system or browser if the app crashed, hung or threw an uncaught error in it. If so, the run fails. No way to ask: say so.
- New shared flow: show two green runs from its start state, and one red run on a planted fault that breaks a requirement. A model gives no verdict that a fixed check can give.
- Repair: change how a flow gets there. Change what it expects only to match a requirement, and name it.
- Failed run: keep the page, the picture, the log and the host load. Release the device, then diagnose.
## Order
| Step | What runs |
|---|---|
| 1 | Environment: display on, device bridge answers, free disk space, no system dialog |
| 2 | The card's own rows, until all are met |
| 3 | Merge of the base branch, if it moved, and the `dod_command` |
| 4 | Own rows that the section "Keep it" asks for again |
| 5 | The shared flows, each once, on the build that the card hands to the review |

Only the section "Keep it" in `SKILL.md` decides which earlier capture still counts.
## A failed run
Repeat it at most once without a change and keep both results. Write a diagnosis before a third run.
Give each failed run exactly one cause:

| Cause | When |
|---|---|
| product | the app is wrong |
| check | the flow or its expected value is wrong |
| environment | a sign outside the app shows it, such as a black recording or a lost device bridge |
| order | the flow started without the state it needs |
| unknown | none of these is shown |

A row that passed only on the repeat names the first failure and its cause beside its verdict.
Where flows share stored data, the project's verify skill names each flow's start state and how to
restore it from a green run of the same build, to run a failed flow again alone.
## Run lines
Write one line of JSON for each run, beside the captures and outside the worktree: `flow`, `card`,
`commit`, `build` (sha256 of the installed build), `start`, `end` (both UTC), `exit`, `cause` (empty
after exit 0), `repeatOf` (`start` of the failed run, or empty).
## Cleanup
Stop a device recorder on the device. A Windows job object can hold the host processes.
