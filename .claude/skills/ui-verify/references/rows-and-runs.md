# Rows and runs
Order and record of a card's interface runs. No check that the skill or the card asks for is dropped.
## Order
| Step | What runs |
|---|---|
| 1 | Check of the environment: display on, device bridge answers, free disk space, no system dialog |
| 2 | The card's own rows, until all are met |
| 3 | Merge of the base branch, if it moved, and the `dod_command` |
| 4 | Own rows that the section "Keep it" asks for again |
| 5 | The shared flows, each once, on the build that the card hands to the review |

The rule of the section "Keep it" in `SKILL.md` alone decides which earlier capture still counts.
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
restore it from a green run of the same build, so that a failed flow runs again alone.
## Run lines
Write one line of JSON for each run, beside the captures and outside the worktree: `flow`, `card`,
`commit`, `build` (sha256 of the installed build), `start`, `end` (both UTC), `exit`, `cause` (empty
after exit 0), `repeatOf` (`start` of the failed run, or empty).
## Cleanup
Stop a device recorder on the device. A Windows job object can hold the host processes.
