---
id: T0-CARD-LEASE-DONE
title: "The hook heartbeat does not renew the card lease of a DONE goal, so the lease of a finished card expires and a hook event no longer renews every card that its session has finished (issue 1525)"
status: todo
branch: T0-CARD-LEASE-DONE
worktree: D:\wt\AIDLC\T0-CARD-LEASE-DONE
allow_paths:
  - src/hooks/index.ts
  - tests/scenarios/heartbeat-done-goal.test.ts
  - changelog.d/T0-CARD-LEASE-DONE.md
  - specs/tasks/T0-CARD-LEASE-DONE.md
dod_command: npm run typecheck && node --test tests/scenarios/heartbeat-done-goal.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-activity.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the state directory holds a run with the card id of a due lease and every goal that holds such a run is terminal in DONE, the heartbeat scan shall not renew that lease.
  - R2. The scan shall renew each other due lease as before, also when only one of those goals is open or stopped, and when no run in the state directory has that card id.
  - R3. WHEN a revision has reopened such a goal, the next scan of the session that still holds the lease shall renew a due lease again, an expired one included.
  - R4. IF the card runs cannot be listed, THEN the scan shall renew each due lease as before; a goal record that cannot be read counts as a goal that is not DONE.
  - R5. The scan shall list the card runs only when a lease is due and the state has a directory of card runs.
  - R6. `changelog.d/T0-CARD-LEASE-DONE.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/scenarios/heartbeat-done-goal.test.ts :: `the lease of a closed card is renewed while its goal is open, and not after the goal is DONE`. It also counts the listings of a scan with no due lease. [R1] [R2] [R5] [dod arm 2]"
  - "2. tests/scenarios/heartbeat-done-goal.test.ts :: `a DONE goal leaves the lease of a second goal live, at the generation that the runs of both carry`. It covers the run of the second goal before and after it carries a generation. The fence of the second goal passes. [R2] [dod arm 2]"
  - "3. tests/scenarios/heartbeat-done-goal.test.ts :: `a revision that reopens a DONE goal brings the renewal back, and card close can record a step again`. [R1] [R3] [dod arm 2]"
  - "4. tests/scenarios/heartbeat-done-goal.test.ts :: `keeps the renewal`, one test for each of: a goal that stopped, a DONE goal that is not terminal, a goal record that cannot be read, a card with no run, a listing that fails. [R2] [R4] [dod arm 2]"
  - "5. The other tests of the DoD pass with no line changed. Acceptance 11 in tests/surface/lease-heartbeat.test.ts pins that a state with no card runs has only its leases listed. [R2] [R5] [dod arm 2]"
  - "6. Attempt evidence: each mutant alone fails a test of 1 to 5: no lease left out; one DONE goal is enough; a card with no run left out; every terminal goal counts as DONE; a DONE goal that is not terminal counts; a goal record that cannot be read counts as DONE; a listing that fails leaves every lease out; the letter case of the card id counts; no check for the directory of card runs; the runs listed with no due lease. [R1] [R2] [R3] [R4] [R5]"
  - "7. Attempt evidence: `npm run bench -- --check` exits 0. [R5]"
  - "8. reviewer-verified against the diff: the text of R6; no added or changed comment line of `src/` holds a card, requirement or acceptance id. [R6]"
depends_on: []
budget: 120
tdd: true
forbid:
  - network
  - "a release or any other write of a lease that is left out (`## Why no new release`)"
  - "a change of `LeaseStore`, the card runner or the goal controller"
non_goals:
  - "the lease files of finished cards, which stay in the scanned directory (`## Limits`)"
  - "the leases of a goal that stopped: a resume can continue its cards"
  - "the release in `close` of `card-closure.ts`, which ignores each error: the lease then expires"
  - "a renewal by `aidlc goal resume`, which would remove the regression in `## Limits`: a card of its own"
  - "a guide text: T0-REVIEW-FIXES-DOCS R22 adds it"
diagnosis:
  root_cause: "`renewSessionCardLeases` judges a lease by its session and its time only. No step of the normal path releases a card lease, so the scan renews the lease of each card that the session has finished."
  repro: "Issue 1525. In the first test the lease has 10 minutes left after a hook event that comes 6 minutes after DONE; with this change it has 4."
  same_class: "The hook renews no goal lease. An environment lease is released when its attempt ends (T0-STAGING-LEASE-RELEASE-2)."
doc_sync: "none: no verify skill names `src/hooks/index.ts`."
---

# T0-CARD-LEASE-DONE

Issue: 1525

## Deliverable
The hook stops the renewal of a card lease once each goal that holds a run of the card is terminal in DONE. The lease then expires after 10 minutes without a further renewal. A session no longer renews every card that it has finished.

## Contract change
This card narrows three requirements:
- T0-CARD-LEASE-HEARTBEAT-2 R1 renews each due lease of the session.
- T0-CARD-LEASE-HEARTBEAT-2 R3 lists no directory but the leases.
- T0-LEASE-RELEASED-DIR R7 reads no file but the leases. Its other half stays: the scan reads nothing under `leases/released/`.

The issue expects a release in the DONE step. R1 replaces that expectation, and this card adds no new release.

## Why no new release
A first prototype released the lease in the DONE step of the card and of the goal. Its worst case is a refused command:
- The runs of two goals can carry one lease at one generation (`tests/scenarios/two-windows.test.ts`, T0-CARD-TAKEOVER-2, across goals). DONE of the first goal then fences the active work of the second.
- A revision can reopen a DONE goal whose run says CLOSE with its merge verified. An immediate release can then cause `no live lease` at `aidlc card close`, and no scan renews a released lease.
- A release before the goal is saved as DONE stays when that save is refused.

The rule of this card writes nothing. Its worst case is an expired lease, as today in a session that makes no tool call. The expiry can now occur despite continued hook events. An eligible `aidlc card close` then fails until a renewal at the same generation succeeds.

The goal decides and not the run, since `aidlc card close` can record a step again until the goal is DONE. Each command that fences the card lease refuses a terminal DONE goal.

## Numbers
Read only, one state directory in daily use, 2026-12-24:
- 1,075 unreleased card leases. 42 were live, and R1 leaves out all 42. It leaves out 959 of the 1,075. Of the other 116, 115 have a goal that stopped, and one has a DONE goal that is not terminal.
- One hook process on a copy of that state, 42 due leases, six runs each, medians: `PreToolUse` 5.6 s before and 1.2 s with this change, `UserPromptSubmit` 5.8 s and 1.0 s.
- When a lease is due, the check lists the directory of card runs of every goal, 899 here. For the 132 due leases of one session it took 61 ms in one process. R1 leaves out 126 of them.
- Whole hook processes with 126 leases left out took 1,465 ms, and 1,319 ms with no due lease (medians of 12, on a busy machine).
- A session scans once in a UTC minute, so the check needs no marker of its own.

## Limits
- **One regression.** A goal is DONE with its run in CLOSE, and the session goes on for more than 10 minutes. `aidlc goal resume` then reopens the goal with that card. `aidlc card close` directly after it succeeds today. With this card it is refused with `lease expired`.
  - The way out: repeat `aidlc card close` as a tool call in the next UTC minute. The hook event of that call renews the lease first.
  - A lock can refuse that renewal. The next scan tries again while the lease is due.
  - `aidlc card next` renews the lease earlier. It is no way out when the closure is complete: it takes the run to DONE, and `aidlc card close` then refuses that run, as today.
- The lease still holds the card until 10 minutes have passed without a further renewal. Another session may then need `aidlc card takeover` for its own goal. A run in CLOSE with an open closure step takes an expired lease over by itself (`card-closure.ts`).
- When another session takes the expired lease over, the former session cannot record a step at its old generation, as after each takeover.
- A run of a second goal keeps the renewal, also when another session made that run and waits for the lease. This is as today.
- The rule compares card ids and not repositories. Two repositories can share one state directory. A due lease of one repository that has no run is then left out when the only runs with its card id belong to DONE goals of the other. aidlc stores a run before it claims the lease, so this needs a run that was lost or removed.
- A finished card of a goal that is still open keeps its renewal until that goal is DONE, as today.
- The lease files stay in `leases/`, and each scan reads them. The directory grew by 26 to 43 files a day in the six days before the count.

## RED
With `src/hooks/index.ts` of the base the tests of acceptance 1 and 3 fail. The six others pass there and guard what stays.

For the lane, before RED: the prototype leaves one line free, so shorten the test fixture first. Then:
- Count a file as a run only when its name ends in `.json`. Compare `terminal` with `true`.
- Check the directory of card runs itself with `isDirectory()`. The test of a listing that fails puts a file into it and stays.
- Test a lease of another repository key whose only run belongs to a DONE goal: it is left out, as R1 says.
- Test one scan with two due leases, where the goal record of one cannot be read: that lease is renewed, and the other is left out.

## Prototype
119 changed lines without this file: `src/hooks/index.ts` 27, the test 91, the changelog 1.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/scenarios/heartbeat-done-goal.test.ts`, test 1 | fails on the base source, passes here |
| 2 | same file, test 2 | passes on both |
| 3 | same file, test 3 | fails on the base source, passes here |
| 4 | same file, eight tests `keeps the renewal`; three are added: a malformed `terminal`, a record that fails its schema, a goal with no record | pass on both |
| 5 | the other test files of the DoD, no line changed | pass |
| 6 | the mutant table below | each mutant of the card is killed |
| 7 | `npm run bench -- --check` | exit 0 |
| 8 | the diff of `src/hooks/index.ts` and the changelog file | no id in an added or changed comment line |

The test `one scan leaves out the card of a DONE goal, in another repository too, and renews a card whose goal record cannot be read` covers three points of `## RED`: the other repository key, the file that is no run, and two due leases in one scan. It fails on the base source.

Each mutant ran alone against `heartbeat-done-goal.test.ts` and `lease-heartbeat.test.ts`.

| Mutant | Killed by |
|---|---|
| no lease left out | tests 1, 3 and `one scan` |
| one DONE goal is enough | test 2 |
| a card with no run left out | `a card with no run` |
| every terminal goal counts as DONE | `a goal that stopped` |
| a DONE goal that is not terminal counts | `a DONE goal that is not terminal` |
| the goal record is not validated | `a DONE goal record that fails its schema` |
| a goal with no record counts as DONE | `a goal with no record` |
| a goal record that cannot be read counts as DONE | `a goal record that cannot be read`, `one scan` and both malformed records |
| a goal record that cannot be read renews every due lease | `one scan` |
| a listing that fails leaves every lease out | `a listing that fails` |
| the letter case of the card id counts | tests 1, 3 and `one scan` |
| no check for the directory of card runs | acceptance 11 of `lease-heartbeat.test.ts` |
| the runs listed with no due lease | test 1 |
| a file without `.json` counts as a run | `one scan` |
| the end of a card id is enough | `one scan` |
| the directory check without `isDirectory()` | equivalent: the listing of a file fails, and then too every due lease is renewed |
| no return when no lease is in use | equivalent: the loop over no lease writes nothing; the return saves the load of the lease store |

R3 decision 1 blocked: a record with only `terminal` and `state` counted as DONE. The check now reads the record with `readJson` and the `Goal` schema. The test `a DONE goal record that fails its schema` failed before that repair.

Changed lines without this file: 134, 14 over the budget. The tests that `## RED` adds to the prototype and the R3 repair are the reason.
