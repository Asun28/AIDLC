---
id: T0-HEARTBEAT-RUN-EXTENSION
title: "The hook heartbeat reads only a file whose name ends in `.json` as a card run, and the test of an empty `--replace` map checks the revision and its event (issues 1530 and 1527)"
status: todo
branch: T0-HEARTBEAT-RUN-EXTENSION
worktree: D:\wt\AIDLC\T0-HEARTBEAT-RUN-EXTENSION
allow_paths:
  - src/hooks/index.ts
  - tests/scenarios/heartbeat-done-goal.test.ts
  - tests/scenarios/report-command-form.test.ts
  - changelog.d/T0-HEARTBEAT-RUN-EXTENSION.md
  - specs/tasks/T0-HEARTBEAT-RUN-EXTENSION.md
dod_command: npm run typecheck && node --test tests/scenarios/heartbeat-done-goal.test.ts tests/scenarios/report-command-form.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The heartbeat scan shall count a file in the directory of card runs of a goal as a run only when its name ends in `.json` in lower case, as `listJsonFiles` does.
  - R2. The scan shall compare the card id of a run with the card id of a lease without letter case, as before.
  - R3. The test of `goal amend` and `goal resume` with `--replace` shall fail when an accepted map, an empty one included, gives no new revision or no `GOAL_REVISED` event.
  - R4. `changelog.d/T0-HEARTBEAT-RUN-EXTENSION.md` shall hold one line that states the change of R1.
acceptance:
  - "1. tests/scenarios/heartbeat-done-goal.test.ts :: `one scan leaves out the card of a DONE goal, in another repository too, and renews a card whose goal record cannot be read`. A file `T1-HELLO.JSON` of an open goal joins the fixture. The expected minutes stay. [R1] [dod arm 2]"
  - "2. tests/scenarios/report-command-form.test.ts :: `T0-REPLACE-PAIR-FORM acceptance 1`, for `amend` and `resume`. Each accepted map gives revision 1 and one `GOAL_REVISED` event with that revision. [R3] [dod arm 2]"
  - "3. The other tests of the DoD pass with no line changed. [R1] [R2] [dod arm 2]"
  - "4. Attempt evidence: each mutant alone fails a test of 1 to 3: every file name counts; `.json` in any letter case counts; no run counts; `goal resume` drops an empty map; `goal resume` or `goal amend` journals no `GOAL_REVISED` for an empty map. [R1] [R3]"
  - "5. reviewer-verified against the diff: the text of R4. [R4]"
depends_on: []
budget: 15
tdd: true
sweep: "`git grep -nE \"toLowerCase\\(\\)|endsWith\\('.json'\\)\" -- src/hooks src/state` on 2d9982b0: the run names in `leasesInUse` are the only list of record files that is put into lower case before its extension is checked."
forbid:
  - network
  - "a change of `goal amend`, `goal resume` or the goal controller"
non_goals:
  - "a card run opened by its name on a file system without letter case, where `T1-X.JSON` opens as `T1-X.json`: aidlc writes the lower-case extension only"
diagnosis:
  root_cause: "`leasesInUse` puts the whole file name into lower case and never checks the extension by itself."
  repro: "Through `bin/aidlc-hook.js` on a temporary state directory, a file `T1-X.JSON` in an open goal renews the lease of the finished card T1-X from 4 to 10 minutes. Without that file the lease keeps 4 minutes."
  same_class: "none: the lease scan above it checks `name.endsWith('.json')` on the name as it is."
doc_sync: "none: no verify skill names `src/hooks/index.ts`, and no guide sentence changes."
---

# T0-HEARTBEAT-RUN-EXTENSION

Issues: 1530, 1527

## Deliverable
A file that the store does not list as a card run no longer decides whether a lease is renewed. A resume that drops an empty map no longer passes its test.

## Why one card
Both points are optional remarks of a merged review, each with one changed line of a test. R3 changes no code: `goal resume --replace "{}"` already makes a revision.

## RED
On the base acceptance 1 fails: the finished card has 10 minutes left, not 4. Acceptance 2 passes there, because the code is right. Its proof is the mutant that drops the empty map: the old test passes with it, and the new one fails with revision 0 and no event.

## Order
It shares no file with T0-MUTANT-MARKER-FIRST-WRITE or T0-ORCH-READY-CAUSE. It changes one line of `src/hooks/index.ts`, in `leasesInUse`.

## Attempt evidence
RED commit 47500966, code commit 782baf1a. Each mutant ran alone on 782baf1a against `heartbeat-done-goal.test.ts` and the two `T0-REPLACE-PAIR-FORM acceptance 1` tests; the control was green.

| Item | Proof | Result |
|---|---|---|
| 1 | `heartbeat-done-goal.test.ts`, the test `one scan leaves out the card of a DONE goal, ...` | RED on 47500966 with minutes [10, 10, 10] for the expected [4, 10, 4]; passes on 782baf1a |
| 2 | `report-command-form.test.ts`, the two tests `T0-REPLACE-PAIR-FORM acceptance 1` | pass on 47500966 and 782baf1a, because the code is right; with an empty map dropped by `goal resume`, the test file of base 4b86e4f4 passes and this one fails |
| 3 | `dod_command` | exit 0, 36 tests pass; the diff changes one line in each of the two test files and no other test |
| 4 | the mutant table below | 7 mutants, 7 killed |
| 5 | `changelog.d/T0-HEARTBEAT-RUN-EXTENSION.md` | one line that states the change of R1; for the reviewer to read |

| Mutant | Failing test |
|---|---|
| every file name counts | item 1 |
| `.json` in any letter case counts | item 1 |
| no run counts | `the lease of a closed card is renewed while its goal is open, and not after the goal is DONE` |
| the card id is compared with letter case (R2) | the same test |
| `goal resume` drops an empty map | item 2, `resume` |
| `goal resume` journals no `GOAL_REVISED` for an empty map | item 2, `resume` |
| `goal amend` journals no `GOAL_REVISED` for an empty map | item 2, `amend` |

equivalent: `.json` anywhere in the name instead of at its end. The next filter compares the whole name with the card id plus `.json`, so a name with text after `.json` matches no lease.
