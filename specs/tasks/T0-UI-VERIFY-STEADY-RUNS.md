---
id: T0-UI-VERIFY-STEADY-RUNS
title: "The ui-verify skill says how a check waits, acts, proves an absence, puts data back and counts a result, so that a run does not fail or pass by timing"
status: todo
branch: T0-UI-VERIFY-STEADY-RUNS
worktree: D:\wt\AIDLC\T0-UI-VERIFY-STEADY-RUNS
allow_paths:
  - templates/claude/skills/ui-verify/references/rows-and-runs.md
  - .claude/skills/ui-verify/references/rows-and-runs.md
  - tests/surface/ui-verify-reference.test.ts
  - changelog.d/T0-UI-VERIFY-STEADY-RUNS.md
  - specs/tasks/T0-UI-VERIFY-STEADY-RUNS.md
dod_command: npm run typecheck && node --test tests/surface/ui-verify-reference.test.ts tests/surface/templates.test.ts tests/surface/mirror.test.ts tests/surface/prose.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The file `references/rows-and-runs.md` of `ui-verify` shall hold, between `State events` and `Order`, the section `Reads, actions and data` with the eight rules below, in ASCII and within its cap of 4800 bytes.
  - R2. The rule `Wait` shall ask (a) to read until the expected state shows or a limit ends, not for a fixed time or a still page, (b) to use a time in the requirement as the limit, (c) for all facts of a row from one read, (d) for the time of each read.
  - R3. The rule `Action` shall ask (a) for a target from a new read just before the action, naming the keyboard as a cause, (b) for a difference from that read, (c) for a failed row and no second action when there is none.
  - R4. The rule `Absence` shall ask (a) for something present in the same read, (b) to read until the limit ends when the text can still come, (c) for one proof that the check finds the text.
  - R5. The rule `Data put back` shall ask to flush to storage, restart and compare before the saved copy is deleted, and to read a changed setting back.
  - R6. The rule `Fresh result` shall count a report only if it started after the run did and ran at least one check.
  - R7. The rules `New shared flow` and `Repair` shall say (a) which three runs a new flow shows, (b) that a model gives no verdict that a fixed check can give, (c) that a repair changes what the flow expects only to match a requirement, which it names.
  - R8. The rule `Failed run` shall name what a failed run keeps, and ask to release the device before the diagnosis.
acceptance:
  - 1. tests/surface/ui-verify-reference.test.ts :: the section stands whole and once, between State events and Order, in both trees, and the file has, byte for byte, the SHA-256 that the test holds, so a change in any form fails. RED on main. [R1] [dod arm 2]
  - 2. tests/surface/ui-verify-reference.test.ts :: the tests of T0-UI-VERIFY-RUN-ORDER and T0-UI-VERIFY-STATE-ROWS pass with no line changed. [R1] [dod arm 2]
  - 3. The reference states each point of R2 to R8 once, and no sentence of the sections that exist changes (reviewer-verified against the diff). [R2] [R3] [R4] [R5] [R6] [R7] [R8]
  - 4. Attempt evidence - each of the five known faults of the section Why stands beside the rule that forbids it. [R2] [R3] [R4] [R5] [R6]
  - 5. Typecheck and tree checks pass, and the changelog fragment has its form. [R1] [dod arm 1] [dod arm 2]
depends_on: [T0-UI-VERIFY-STATE-ROWS]
budget: 60
tdd: true
forbid:
  - a change to SKILL.md, below src/ or docs/, or to another test file
  - a command of one platform as the only way to do a step
  - the name of a project, a device, a tool or a person in the skill text
non_goals:
  - A wait function, a driver or a test runner in AIDLC. The project's own harness does the waiting.
  - A repeat until green, a quarantine for a check, or a model that gives a verdict.
  - A test that judges the meaning of a rule. The review does.
  - The rule on cached results for unit tests. T0-TDD-CACHED-RESULT adds it to the skill tdd.
---

# T0-UI-VERIFY-STEADY-RUNS

## Deliverable
A project that uses AIDLC has eight rules for the inside of a device or browser run. The two cards of phase 1 (issue 1818) cover what stands around a run: which rows, in which order, how often, with which cause.

## Why
Five faults of one downstream project, seen on 2027-01-01 and 2027-01-02:
1. One read fell into the moment when the keyboard opened. The row failed, the app was right.
2. A tap went to a place from a read before the keyboard closed. The page had moved by 78 pixels, and the tap hit nothing. Faults 1 and 2 failed one step four times in two days, on three cards that change no such code.
3. Three absence checks look for a text that left the app on 2026-12-24. They cannot fail any more.
4. 137 files were put back by hand, and the emulator ended 8 s later without a flush. After the next start 12 of 13 files of the trial were empty.
5. A build tool gave back the test report of another worktree as a new file. The DoD passed without a test run.

## The section, whole
```text
## Reads, actions and data
- Wait: read until the expected state shows or a limit ends, not for a fixed time or until the page is still. A time in the requirement is the limit. Take all facts of a row from one read. Log each read's time.
- Action: find the target in a new read just before the action: a keyboard that opens or closes moves it. Then wait for a difference from that read. Without one the row fails: do not act again.
- Absence: assert something present in the same read. If the text can still come, read until the limit ends. Show once that the check finds the text.
- Data put back: before you delete the saved copy, flush to storage, restart and compare. Read a changed setting back.
- Fresh result: a report counts only if it started after the run did and ran at least one check.
- New shared flow: show two green runs from its start state, and one red run on a planted fault that breaks a requirement. A model gives no verdict that a fixed check can give.
- Repair: change how a flow gets there. Change what it expects only to match a requirement, and name it.
- Failed run: keep the page, the picture, the log and the host load. Release the device, then diagnose.
```
The file then has 4789 of 4800 bytes. Its SHA-256 is `c7e25d135c87b4ca88019994ae4bcbcdd075eeaff14ff62cef6723c019880008` on main a2f76489.

## Decisions
- **Text and no gate.** The reviewer sees the reads, the difference and the start time in the evidence. A gate could not judge them.
- **No number for the limit.** A browser answers in milliseconds, and a dump of a device takes up to 4 s. The project sets its limit, but a time in the requirement is the limit, so that a wait does not pass a page that is too late.
- **"Still page" is named on purpose.** One tool waits for a quiet window of fixed length. After its taps became faster, it missed a late update in 8 of 8 runs (callstack/agent-device, ADR 0011).
- **The expected value can change, but only to match a requirement.** The cause `check` of this file covers a wrong expected value, so "never" would contradict it.
- **A read inside the limit is no repeat.** The section `A failed run` counts runs and stays as it is.
- **The planted fault comes from the requirement.** In issue 1834, 13 of 20 findings were blind spots that the code and its own test shared.
- **SHA-256 in the test.** T0-TDD-MISSED-FAULTS had four blocks for a test that read parts of a Markdown file with patterns. The digest of the whole file ended them (decision D57).
- The wording is ours. The ideas have their sources in the research report of 2027-01-02.

## Notes for the lane
- A later change of the reference replaces the digest in the test. Issue 1832 asks for such a change: it can reword the first sentence of `State events`, because only a few bytes are free.
- Lines: 9 for each copy, 21 for the test, 1 for the fragment. No device run.
- The judge ran the surface tests and the init tests of the DoD on this text in a scratch copy on 2027-01-02. The typecheck did not run there.
- No path is shared with T0-TDD-CACHED-RESULT or T0-RELEASE-REPORT-SECTION, so the three can run side by side.
- IF the reference in a downstream project is a copy (T0-AIDLC-SYNC-UI-ROWS of MyInspection), THEN merge this card first, so that the copy is made once.

## How we see that it does not work
After 20 cards with interface rows: a flow that follows the rules still fails because of a fixed pause or an old place. Or the evidence of no card names a read, a difference or a start time. Then the text is not used, and the section leaves the file.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `ui-verify-reference.test.ts`, acceptance 1, both trees. RED at bba418a3 with the test alone: pass 4, fail 2, because the section is absent | pass |
| 2 | `ui-verify-reference.test.ts`, the tests of the two earlier cards; `git diff --numstat` removes no line of the file | pass |
| 3 | `git diff`: 9 lines added in each tree, 0 removed; `diff` of the section against the block above: equal | pass |
| 4 | The table below | 5 of 5 |
| 5 | `dod_command`: the typecheck with the tree checks, then the six test files | pass |

| Fault | Rule | Words that forbid it |
|---|---|---|
| 1 | Wait | read until the expected state shows or a limit ends |
| 2 | Action | find the target in a new read just before the action: a keyboard that opens or closes moves it |
| 3 | Absence | Show once that the check finds the text |
| 4 | Data put back | before you delete the saved copy, flush to storage, restart and compare |
| 5 | Fresh result | a report counts only if it started after the run did and ran at least one check |

Guard sweep, in a copy of both trees: 10 of 10 wrong files fail acceptance 1.
- Digest removed: a changed word in `State events` and a missing last line feed pass, so the digest is needed.
- Order check or text check removed: `equivalent:` the digest refuses every other file. The two checks stay for their messages.
