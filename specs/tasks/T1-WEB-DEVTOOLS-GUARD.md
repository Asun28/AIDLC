---
id: T1-WEB-DEVTOOLS-GUARD
title: "guardSession stops a session whose start fails, times out or is interrupted after the launch began, from the identity in memory when no record names it"
status: merged
branch: T1-WEB-DEVTOOLS-GUARD
worktree: D:\wt\AIDLC\T1-WEB-DEVTOOLS-GUARD
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/delivery/web-devtools.ts
  - tests/infra/web-devtools-guard.test.ts
  - tests/infra/web-devtools-start.test.ts
  - changelog.d/T1-WEB-DEVTOOLS-GUARD.md
  - specs/tasks/T1-WEB-DEVTOOLS-GUARD.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R21. IF a `start` or a `run` fails, times out or receives an interrupt after a launch began or while a tool call runs, THEN the adapter shall stop that session by the path of R20, from the ownership record and the identity it holds in memory together, and keep the class of the failure, before the command exits.
acceptance:
  - 1. `tests/infra/web-devtools-guard.test.ts`, new file: a `startSession` whose `status` fails once after the launch is cleaned up and still ends with the class of the status failure. In this card `cleaned up` means: `stopLocked` ran with the identity of the guard, and with a fixture whose tool stop ends every watched process no pid of the session is listed and the record is removed. RED on the base of this card, where the daemon and the record stay. [R21]
  - 2. A `startSession` whose record update after the launch fails (the write of the pid throws once) is cleaned up, and the pid that could not be written is in the set of the stop. RED on the base. [R21]
  - 3. An interrupt delivered through the injected `onInterrupt` after the launch began: the session is cleaned up. [R21]
  - 4. A `startSession` whose launch passes its bound is cleaned up and ends with class `timeout`. [R21]
  - 5. When the stop of the guard itself cannot confirm (a pid stays listed, or the stop is unsure), the command ends with the original failure and its class, its detail also names the pids that stay, and the record stays. [R21]
  - 6. A `startSession` that fails before the launch began (the first record write throws) runs no stop. [R21]
  - 7. A guarded action that fails after the tool replaced the daemon (`status` names another pid than the identity holds): both daemon pids are in the set of the stop, and the session is cleaned up. [R21]
  - 8. In `tests/infra/web-devtools-start.test.ts` only the tests of a start that fails after the launch began change, and only in what the guard changes: the calls of the stop follow the failure, asserted as the sequence of commands with the session id and not as a count alone, and the record is removed only when the stop confirmed and is kept when it could not. The answers to the calls of the stop are scripted apart from the answer that fails; each test keeps its failing input and every assertion on the class, the detail, the absence of tool output and a refused daemon identity; no test is deleted or skipped; every test of a refusal or of a failure before the launch passes unchanged. The attempt evidence shows the diff of that file and, for each assertion replaced, what it protected and where that protection is now (reviewer-verified). [R21]
depends_on: [T1-WEB-DEVTOOLS-STOP]
budget: 120
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "the guard around a tool call (T1-WEB-DEVTOOLS-RUN applies `guardSession` to its whole locked section)"
  - "signal handlers in the CLI (T1-WEB-DEVTOOLS-CLI passes `onInterrupt`)"
  - "an idle bound"
hygiene: "Main at c56da31c. Plus the cards before it. The guard keeps the identity of the session in memory from the moment the launch begins: the record as `startSession` first wrote it, the bin file and every pid it learned. The stop watches the pids of the record and of that identity together and writes the record again from it when none exists, so a pid the guard knows is not lost when a record update failed (Codex finding 2; round 7, finding 3). `startSession` holds the session lock for its whole run, and the guard calls `stopLocked`. try/catch: the guard catches every error of its action, runs the stop, and rethrows the original error; a failure of that stop is added to the detail of the original error and never replaces its class. tests/infra/web-devtools-start.test.ts asserts, for a start that fails after the launch, the behaviour before the guard (no call of the stop, the record kept), so that file is in allow_paths for those tests only (amended on 2026-11-30 under the delegation of the owner of 2026-11-24, before the build). Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run. Second and third pass of that review on 2026-11-30 (6 more must findings on the DevTools cards, then 1 on the probe address, all applied) before this card started."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-GUARD

## Deliverable
`guardSession(deps, identity, action)` in `src/delivery/web-devtools.ts`, and `startSession` run inside it under the session lock.

## Design
- `guardSession` runs the action; on an error, a bound that passed or the injected `onInterrupt`, it runs `stopLocked` for the identity and rethrows the original error. The stop takes the pids of the record and of the identity together, writes the record from the identity when none exists, and reads `status` for the current daemon of the session, so a daemon the tool started in place of the launched one is stopped too.
- `startSession` takes the session lock before its first write, enters the guard when the launch begins and leaves it after the record holds the pid.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary
### What
Adds `guardSession` to `src/delivery/web-devtools.ts` and runs the launch part of `startSession` inside it. `startSession` now holds the session lock for its whole run.

### Why / Intent
R21 of spec web-platform-tools. A start that fails after the launch must not leave a daemon and its browser behind without a stop.

### How / Behaviour
On a failure, a passed bound or an interrupt, the guard runs `stopLocked` with the record and learned pids. A pid joins when the `status` call that reported it returns, even if a later check refuses it. When the stop cannot confirm, every way out names its unconfirmed pids. The guard then throws a new error with the original as cause.

### System impact
One adapter module changes, and `stopLocked` now routes every exception through one exit. `startSession` takes `GuardDeps`, a superset of `WebDeps`. No command reaches a user before T1-WEB-DEVTOOLS-CLI.

### Security
The guard adds no signal and no new process; the stop of PR 683 does the work. Error details hold fixed words and pids, never tool or record text.

### Tests and review
`tests/infra/web-devtools-guard.test.ts` is new, with 39 tests named by acceptance item and finding. R3 decisions 1 and 2 found six defects; each has a regression test.

### Risk
An interrupt during the stop is ignored, so the stop runs to its own bound. A refused pid of this session is watched, so its record can stay while that process lives.

### Ownership
The web-platform-tools goal owns this module. T1-WEB-DEVTOOLS-RUN wraps its locked section in `guardSession`; T1-WEB-DEVTOOLS-CLI passes `onInterrupt`.

### Docs
None in this card; T1-WEB-DOCS documents the cleanup of a failed start.

## Attempt evidence
Attempt 1. Merge: `origin/main` 56580fec was a fast-forward of the branch (no merge commit). RED commit b9434bda. Base of the START lists: 56580fec.

### Signature and the shape of `onInterrupt`
`guardSession<T>(deps: GuardDeps, identity: GuardIdentity, action: (step: GuardStep) => Promise<T>): Promise<T>`, with `GuardIdentity = { record: DevtoolsSession; pids: number[] }` and `GuardStep = <R>(call: () => Promise<R>) => Promise<R>`.
`GuardDeps extends StopDeps { onInterrupt?: (deliver: (error: unknown) => void) => void }`. The guard calls `onInterrupt` once when it begins and hands it `deliver`. The caller calls `deliver(error)` and chooses that error, so the CLI card decides its class and text and no twelfth class is added. The first call wins; later calls change nothing. `onInterrupt` returns nothing: the handler's lifetime belongs to the caller, and a call after the guard ended is not read.
Every awaited call of the action goes through `step`. After an interrupt no step starts (`halt` before the call), the result of the step in flight is not used (`halt` after it), and the guard waits for that step, not for the action, before it runs the stop.

### Acceptance, item by item (tests in `tests/infra/web-devtools-guard.test.ts` unless named)
| Item | Sentence | Test | Result |
|---|---|---|---|
| 1 | status fails once after the launch, cleaned up, class of the status failure | `acceptance 1: a startSession whose status fails once ...`: the log shows `status -> exits 1` served, then `status, list, stop, status, list, status` with the session id; class `daemon-unreachable`; no pid listed; record gone | pass; RED on the base (no stop calls, record kept) |
| 1 | `cleaned up` defined: `stopLocked` with the guard's identity, tool stop ends every watched pid, none listed, record removed | the same assertions, used by items 2, 3, 4, 7 through `stopOf(pid)`, `[...f.procs]` and `f.bytes()` | pass |
| 2 | record update after the launch throws once, cleaned up | `acceptance 2: ...`: the lock of the record is held at the update (flag `held`), class `internal`, the stop sequence follows `probe`, record gone | pass; RED on the base |
| 2 | the pid that could not be written is in the set of the stop | the record at the tool's `stop` call holds the daemon pid in `browsers` and `daemon: null`; the stop's own `status` named only the replacement | pass |
| 3 | interrupt through `onInterrupt` after the launch began, cleaned up | `acceptance 3: an interrupt delivered during the start call ...` (the start call returns before the stop, no status of the launch); `... between two steps ...` (the stop begins while the action waits; step 2 never starts); `... during the status call ...`; `... during the probe ...` (the record update did not run); `a second interrupt does not replace the first` | pass (5 tests) |
| 4 | launch passes its bound, cleaned up, class `timeout` | `acceptance 4: ...`: `start -> past its bound` served, stop sequence, class `timeout`, record gone | pass |
| 5 | stop cannot confirm (a pid stays listed): original failure and class, pids named, record stays | `acceptance 5: when a pid stays listed ...`: class `timeout`, detail starts with the original detail and names `still listed (1): <pid>`, record holds the pid | pass |
| 5 | (the stop is unsure) | `acceptance 5: when the stop of the guard is unsure ...`: class `tool-failed`, `unsure: status`, the pid named, record stays | pass |
| 5 | (decision: a stop error that is not a `WebError`) | `acceptance 5: a stop that fails with an error that is not a WebError ...`: detail is the original plus fixed words, none of the error's text | pass |
| 5 | (decision: a failure value that is not an `Error`) | `acceptance 5: an action that rejects with a value that is not an Error ...`: the same value, unchanged | pass |
| 6 | first record write throws, no stop | `acceptance 6: ...`: no call, no listing, the record left as it was | pass (also on the base) |
| 7 | the tool replaced the daemon: both daemon pids in the set, cleaned up | `acceptance 7: ...`: at the tool's `stop` the record holds the first daemon and the replacement, both end, record gone | pass |
| 8 | the START tests | see "Item 8" below | pass, 148 of 148 |
| lock | a `stopSession` started during a guarded start waits; lock file gone after a failed start | `a stopSession of the same id started during a guarded start waits ...` (its first `status` finds the record with the daemon pid); `the session lock is held during the launch and its file is gone after a failed start` | pass |

### Endings
`guardSession`:
| Ending | Launch began | Stop runs | Identity | Error that leaves |
|---|---|---|---|---|
| `deps.onInterrupt?.(...)` throws | no (the action is not called) | no | none | the caller's error, unchanged |
| `return out` (action resolved, no interrupt) | yes | no | none | none |
| race settles through `woken` (interrupt) | yes | yes, after the step in flight | record plus `pids` at that moment | the interrupt's error |
| action rejects (`catch`) | yes | yes | record plus `pids` | the original error, or the interrupt's error when one came |
| `await stopLocked` rejects | yes | yes, it failed | as above | the same error; an `Error` gets `; the stop after it ended <class>: <stop detail>` or fixed words for a stop error that is not a `WebError` |
| `throw failure.error` | yes | yes | as above | as above |

The guarded part of `startSession` (`launch`); every throw and rejection ends in the `catch` row above:
| Ending | Stop | Error |
|---|---|---|
| `step(start)` rejects: `runBin` `timeout` (bound passed), `tool-failed`, `internal`, or `halt` | yes | that error, or the interrupt's error |
| `chrome-missing`; `tool-failed` on exit or signal | yes | that error |
| `step(status)` rejects | yes | that error, or the interrupt's error |
| the seven `unreachable` throws after `status` (exit or signal, not running, launch mismatch, version, pid self or 1, start-date form, start outside) | yes | `daemon-unreachable` |
| `step(probe)` rejects or `halt` in it, caught as `unreachable` | yes | `daemon-unreachable`, or the interrupt's error |
| not alive; start time unknown or different | yes | `daemon-unreachable` |
| `internal(updateJson)` throws (record gone, changed, locked, unreadable) | yes, with the pid in `pids` | `internal` |
| `return done!` | no | none |

Outside the guard: `checkInputs` and `checkId` throw before the lock; `recordLock` fails to take the lock (no write of the record yet); every throw of `prepare` comes before the launch. None runs a stop. Each error of `prepare` and of the guard passes around `recordLock` unchanged, and `recordLock` releases the lock in its `finally` on every ending. "The launch began" is the statement `return guardSession(deps, identity, (step) => launch(...))`: the first call of `launch` is the start call (comment in the code).

### Item 8: `tests/infra/web-devtools-start.test.ts`
Names and results, before (56580fec, before any change) and after: 148 tests, all pass in both runs. The two lists are identical, name for name and in order.
61 tests of a start that fails after the launch changed their assertions; 87 tests kept their bodies and pass. The 87 hold every refusal, every failure before the launch (`acceptance 9`, the generated id, the existing record) and every success. Among the 87, six tests of a start that fails after the launch still pass with their old assertions: the Chrome-missing phrase on standard output (exits 0, and exits 1), a start that ends on a signal, the record that does not parse, the record update that fails, and the record that already names a daemon.
The fixture changed for every test: it scripts the stop's `status` calls apart from the launch's (`stopFrom`, `stopStatus`), answers `stop`, gives the stop a listing (the daemon pid listed by default), a monotonic clock and a delay, each with a cap that throws, and answers the probe of this process for the session lock. Each failing input stayed as it was.

| Test (or group) | Old assertion | What it protected | New assertion |
|---|---|---|---|
| acceptance 7; status not running; probe ended; probe throws; version other; status past its bound | `readSession(...)?.daemon === null` after the failure (and `sessionId`, `version`) | the start wrote no pid it had not confirmed | `recordAtStop(f)` (the record as the stop's first call found it) has `daemon: null`, the same `sessionId` and `version`; `stopCalls(f)` is `status, list, list, status`; the record is removed because the stop confirmed |
| acceptance 8 (Chrome-missing); start exits 3; start past its bound; F1 start with a signal; F1 start exits 1 | `f.calls.length === 1` | no status call after a failed start | `launchCalls(f)` is `['start ID']` and `stopCalls(f)` is the stop sequence; with `stopFrom: 1`, a status of the launch would be an extra call |
| the same, where present | `readSession(...)?.daemon === null` | no pid written | `recordAtStop(f)?.daemon === null`, record removed |
| F1, F2 and F3 groups (38 tests through `failsAfterLaunch`) | `kept`: the first record's bytes unchanged after the failure, `daemon: null` | the start wrote no refused daemon identity | `kept`: the bytes unchanged up to the stop's first call, `daemon: null` there; plus `stop` is the stop sequence and `removed: true`. The refused pid stays listed, so a refused pid in the identity would keep the record |
| acceptance 8 and phrase groups (11 tests through `startEnds`) | `calls: 1`, `kept` | no status call; record untouched | `launch: ['start ID']`, `stop` sequence, `kept` up to the stop, `removed: true` |
| a record removed before the update after the launch | `existsSync(file) === false` | the start does not write the record again | the record at the stop's first call has `daemon: null` and the pid in `browsers` with no start time (written by the stop from its identity, not by the start); the pid stays listed, the stop cannot confirm, the detail names `still listed (1): <pid>`, and the record stays |

Every class, detail and tool-text assertion stayed. The cases where the stop cannot confirm and the record stays: the record removed before the update, the record update that fails, the record that does not parse, the record that already names a daemon.

### Guard sweep
Script `sweep.mjs` (outside the worktree) applies each loosened form, runs the guard and start test files, and restores the source.
| Guard | Loosened form | Test that failed |
|---|---|---|
| G1 an error of the run passes around `recordLock` | `throw err` inside the lock | `acceptance 3: an interrupt delivered during the start call ...` (and 2 more) |
| G3 the first interrupt wins (`??=`) | `=` | `acceptance 3: a second interrupt does not replace the first ...` |
| G4 `halt()` before a step | removed | `acceptance 3: an interrupt delivered between two steps ...` |
| G5 `halt()` after a step | removed | `acceptance 3: an interrupt delivered during the probe ...` |
| G6 the step in flight is tracked | not tracked | `acceptance 3: an interrupt delivered during the start call ...` (and 1 more) |
| G7 the race against `woken` | `await action(step)` | `acceptance 3: ... between two steps ...` (13 fail) |
| G8 the race waits for the step in flight | `woken` alone | `acceptance 3: an interrupt delivered during the start call ...` (and 1 more) |
| G9 `if (!interrupt) return` | always return | `acceptance 3: ... during the start call ...` (and 2 more) |
| G10 `interrupt ??` in the catch | the action's error | `acceptance 3: ... during the probe ...` |
| G11 only an `Error` gets the detail | always | `acceptance 5: an action that rejects with a value that is not an Error ...` |
| G12 fixed words for a stop error that is not a `WebError` | any `Error`'s text | `acceptance 5: a stop that fails with an error that is not a WebError ...` |
| G13 the pid joins the identity before the update | removed | `acceptance 2: ...` (and 2 start tests) |
| G14 the session lock around the start | no lock | `a stopSession of the same id ... waits ...`, `the session lock is held ...` |
| G16 the status call is a step | a plain call | `acceptance 3: ... during the status call of the launch ...` |
| G17 the probe is a step | a plain call | `acceptance 3: ... during the probe ...` |
| G18 the start call is a step | a plain call | `acceptance 3: ... during the start call ...` |

`equivalent:` and removed from the code: `if (err instanceof WebError) throw err` in the lock's catch (`recordLock` returns a `WebError` unchanged, so both paths throw the same object); `run.catch(() => undefined)` (`Promise.race` already handles the action's rejection); `await inFlight` before the stop and a `decided` flag (no input reaches them after the race). 16 of 16 kept guards fail a named test.

### R21 and the Design, read against the code
- R21 "a start ... fails ... after a launch began": `guardSession`'s `catch` runs `stopLocked` (items 1, 2).
- R21 "times out": `runBin` throws `timeout` into the same `catch` (item 4).
- R21 "receives an interrupt": `deliver` wakes the race; the stop runs after the step in flight (item 3).
- R21 "a run ... while a tool call runs": a non-goal here; T1-WEB-DEVTOOLS-RUN applies `guardSession`.
- R21 "by the path of R20": the guard calls `stopLocked` of PR 683, unchanged.
- R21 "from the ownership record and the identity it holds in memory together": `stopLocked` joins the record it reads, `identity.record` and `identity.pids` (items 2, 7).
- R21 "keep the class of the failure": the same error object is thrown; only its message grows (item 5).
- R21 "before the command exits": `startSession` rejects only after `stopLocked` settled (the stop's calls precede the rejection in every log).
- Design 1 "runs the action; on an error, a bound that passed or the injected `onInterrupt`, it runs `stopLocked` for the identity and rethrows the original error": `guardSession` as listed in Endings.
- Design 1 "The stop takes the pids of the record and of the identity together, writes the record from the identity when none exists, and reads `status` for the current daemon": `stopLocked`, unchanged; exercised by item 7 and by "a record removed before the update" (written from the identity).
- Design 2 "takes the session lock before its first write": `recordLock` comes before `mkdirSync(deps.cacheRoot)`, the first write.
- Design 2 "enters the guard when the launch begins and leaves it after the record holds the pid": the guard wraps `launch` from the start call to `return done!` after `updateJson`.

### Rules added that the card does not state (as of attempt 3)
- The first interrupt wins; an interrupt during the stop is not read.
- When the stop confirms, the failure leaves unchanged; when it cannot, the guard throws a new `WebError` (the original's class if a `WebError`, else `internal`), the original message read without assuming its form, the stop's detail, and the original as `cause` (attempt 3, finding 3; replaces attempt 2's rules for an `Error` and for a value that is not an `Error`).
- The detail form is `<original message>; the stop after it ended <class>: <stop detail>`; the stop's detail holds the pids it could not confirm.
- A `status` pid joins the identity when that call returns, if the stop itself would accept that answer (attempt 2, F1).
- Any error of the locked run passes around `recordLock` unchanged, not only the interrupt's.
- In the stop, a pid counts as confirmed gone only through a successful listing taken after it was last reported; every exception after the set exists leaves as `daemon-unreachable` naming the groups (attempt 3, findings 1 and 2).

### Attempt 2 (R3 decision 1, findings F1 and F2)
RED commit 3d13a4e6 on e2e14fe8: 9 new or changed tests failed there for the reason each names (F1: the pid missing from the set or the record gone too early; F2: a raw value instead of a `WebError`, or no pid named). Both findings hold; attempt 1 discarded the probe's result before `identity.pids.push`, and a non-Error got no detail.

#### F1: what a completed step learned stays in the identity
The rule "a pid joins only after the probe confirms it" is gone, and so is "the result of the step in flight is not used". In their place, `step(call, learn)` takes a required `learn`. When the call returns, `step` pushes the pids `learn` names into `identity.pids` before it checks for an interrupt. The action gets the result only through `step`, so no step can skip it. An interrupt, a failed probe or a refused daemon identity cannot remove a pid that joined. Only positive safe integers join, the form `stopLocked` accepts.
Which `status` pid joins: the pid of an answer the stop itself accepts (exit 0, no signal, running, a socket of this session; `reportedPid`, the same test `stopLocked` applies to its own `status`). This is my choice: a pid in an answer that failed, or with another session's socket, is not reported as this session's daemon. The stop would name it as a pid that stays and invite a person to end another session's process. Coordinator: say if every printed pid should join instead.

| Step of the guarded start | What it can learn | Where it is retained |
|---|---|---|
| `step(start)` | nothing: the start call reports an exit code, a signal and output, no pid | `learn` is `() => []` |
| `step(status)` | the daemon pid of this session | `learn` is `(r) => reportedPid(r, record)`; `step` pushes it into `identity.pids` when the call returns, before `halt()` |
| `step(probe)` | a start time of a pid already in the identity; no new pid | `learn` is `() => []` (the identity holds pids, not start times) |
| record update (`updateJson`) | not a step; it writes, and its pid joined at the status step | none needed |
No other guarded action exists in this file; T1-WEB-DEVTOOLS-RUN adds one and must give each of its steps a `learn`.

Tests: `F1: an interrupt during a probe that succeeds, and the cleanup status names a replacement ...` (the finding's reproduction: both pids in the record at the tool's stop, the record still there at the third listing while the first daemon is listed, gone when neither is); `F1: an interrupt during the status call that returns a pid ...`; `F1: a probe that refuses the daemon identity ...`; `F1: an interrupt delivered after the last step returned and before the action resolves ...`; `F1: a step that reports values that are not positive integers adds none of them ...`. Each asserts its interrupt was delivered while that call ran (a flag set inside the call, or the log order).

#### F2: the pids that stay are named
Replaced test, with the finding: "acceptance 5: an action that rejects with a value that is not an Error ends with that value unchanged when the stop cannot confirm; the record stays [R21]" expected the cleanup detail to be dropped. Its replacements are the three tests `acceptance 5: an action that rejects with a string / undefined / an object, and a pid stays ...`.
Class of a failure that is not an `Error`: `internal`. Neither the tool nor a bound produced it, and `recordLock` already maps any failure that is not a `WebError` to `internal`. The value is the error's `cause`; the message is fixed words plus the cleanup detail. An `Error` that is not a `WebError` keeps its own object and gets no class from the guard. It is the caller's interrupt error, and attempt 1's design leaves its class to the CLI; the cleanup detail goes into its message the same way (test `acceptance 5: an action that rejects with an Error that is not a WebError, and a pid stays ...`).
Whenever the stop throws, the guard adds `; not confirmed (n): <pids>`, listing the pids of the identity (its record and `pids`). One gap was in the stop itself: when its own `status` found a pid and no listing was ever read, its detail named no pid. `stopLocked` now adds `not confirmed, no listing was read (n): <its set>` there (one line).

| Stop's ending | `WebError` | `Error`, not a `WebError` | not an `Error` |
|---|---|---|---|
| confirms | unchanged | unchanged | `internal`, cause = the value, fixed message |
| `daemon-unreachable`, a listing read | `; the stop after it ended daemon-unreachable: <its detail: still listed, not in the record>` plus `; not confirmed (n): <identity pids>` | same | same, on the `internal` error |
| `daemon-unreachable`, no listing read | as above, its detail holds `not confirmed, no listing was read (n): <its set>` | same | same |
| another `WebError` (record unreadable or of another session, removal failed, identity outside its form) | `; the stop after it ended internal: <fixed text>; not confirmed (n): <identity pids>` | same | same |
| not a `WebError` | `; the stop after it ended unexpectedly and confirmed nothing; not confirmed (n): <identity pids>` | same | same |
| interrupted | cannot happen: the guard reads no interrupt once its ending is decided (test `an interrupt delivered during the stop of the guard is not read ...`) | | |
| lock lost | cannot happen while the start lives: `recordLock` replaces a holder only when its process has ended or its pid belongs to another process | | |
Tests per row: `acceptance 5: when a pid stays listed ...`, `... when the stop of the guard is unsure ...`, `... a stop whose every listing fails ...`, `... a stop that found a pid by its own status and read no listing ...`, `... a stop that fails with an error that is not a WebError ...` (now expects `not confirmed (1): <pid>`), and the four tests by failure kind.

#### C: the other added rules against the card
- "The first interrupt wins": a choice the card leaves open (Design 1 names one injected `onInterrupt` and one error to rethrow). Test: `acceptance 3: a second interrupt does not replace the first ...`.
- "An interrupt during the stop is not read": serves Design 1, "rethrows the original error", and lets the stop end inside its own bounds. Test: `an interrupt delivered during the stop of the guard is not read ...`.
- "The detail form `<original>; the stop after it ended <class>: <stop detail>; not confirmed (n): <pids>`": serves acceptance 5, "its detail also names the pids that stay", and R21, "keep the class". Tests: the acceptance 5 rows above.
- "Every error of the locked run passes around `recordLock` unchanged": serves Design 1, "rethrows the original error", since `recordLock` would turn an interrupt's `Error` into `internal`. Test: `acceptance 3: an interrupt delivered during the start call ...` (`err === interrupt`), sweep G1.

#### Endings (replaces the attempt 1 table for these rows)
| Ending | Launch began | Stop | Identity | Error that leaves |
|---|---|---|---|---|
| a step's call returns | yes | not yet | `learn`'s pids pushed first | none, or the interrupt's error from `halt()` after the push |
| action rejects or interrupt | yes | yes | record, `pids` with every pid a returned step learned | a `WebError` or an `Error` unchanged; a value that is not an `Error` as `internal` with `cause` |
| `stopLocked` rejects | yes | yes, failed | as above | the same error, its message plus the stop's detail and `not confirmed (n): <identity pids>` |
In the guarded start, the `status` pid joins at the step for every later ending: the seven `unreachable` throws, the probe's failure or refusal, an interrupt during the probe, and the failed record update.

#### START tests in attempt 2
29 tests of a start that fails after the launch, whose `status` named a pid of this session, now see that pid watched. The fixture lists it throughout, so the stop names it and keeps the record. They change from `unreachable` (stop confirmed, record removed) to `watched`: `stop` is `STOP_WATCHED` (status, then 151 listings to the bound), `removed: false`, and the new field `named` is true. The other expectations (`cls`, `kept` up to the stop, `tool`) are unchanged. Groups: F2 (14 tests: reused pid, plus or minus 2001 ms, no start time, ended, throws, the five start-date forms, the two starts outside, ended with a matching time), F3 args (11), F3 probe NaN, and the probe ended, probe throws and other version tests. Tests whose status named no pid of this session keep `unreachable` with `named: false`: F1 (5), the F3 sockets (4), and the reported pids 0, 1 and this process. Names and results: 148 of 148 pass, identical in order to the list before any change (56580fec).

#### Sweep (attempt 2, all on the final source)
| Guard | Loosened form | Tests failed |
|---|---|---|
| G1 an error of the run passes around `recordLock` | `throw err` | 5 |
| G3 first interrupt wins | `=` | 1 |
| G4 no step starts after an interrupt | removed | 1 |
| G5 a returned result is not handed on after an interrupt | `halt()` after the push removed | 2 |
| G6 the step in flight is tracked | not tracked | 3 |
| G7 the stop does not wait for the action | `await action(step)` | 22 |
| G8 the stop waits for the step in flight | `woken` alone | 3 |
| G9 an interrupt is a failure | always return | 5 |
| G10 a rejection after an interrupt ends with the interrupt | the action's error | 2 |
| G12 fixed words for a stop error that is not a `WebError` | any `Error`'s text | 1 |
| G14 the session lock around the start | no lock | 2 |
| G16, G17, G18 the status, probe and start calls are steps | plain calls | 36, 2, 1 |
| L1 a returned step's pids join the identity | push removed | 36 |
| L2 they join before the interrupt check | push after `halt()` | 1 (`F1: an interrupt during the status call that returns a pid ...`) |
| L3 only positive safe integers join | no filter | 1 (`F1: a step that reports values that are not positive integers ...`) |
| L4 a status pid joins only from exit 0 with no signal | any exit | 3 (F1 status tests) |
| L5 ... only with a socket of this session | any socket | 4 (F3 sockets) |
| L6 the status step learns its pid | `() => []` | 35 |
| N1 a value that is not an Error leaves as `internal` with its cause | the raw value | 3 |
| N2 the identity pids are named as not confirmed | list dropped | 2 |
| S1 the stop names its set when no listing was read | line removed | 1 (`acceptance 5: a stop that found a pid by its own status and read no listing ...`) |
Removed with attempt 1's rules: G11 (only an `Error` got the detail) and G13 (the pid joined after the probe). 23 of 23 guards fail a named test.

### Attempt 3 (R3 decision 2, findings 1 to 4)
RED commit d93781c0, run on the source of 59ea33ca: 19 tests failed there. The three reproductions failed for the reason their finding gives. Finding 1: the replacement was not named. Finding 2: a raw `Error` of the clock left the stop. Finding 3: `TypeError: Cannot set property message ... which has only a getter`. All four findings hold. One more test, `A: a pid a listing showed gone that status reports again ...`, was added after the RED commit; it failed on the first form of `joinedAt` (first report only) and passes now that the latest report counts.

#### A: the rule and the structure
Rule: whenever `stopLocked` leaves without having confirmed, by any way at all, its error names every pid of its set that no successful listing taken after that pid was last reported showed as gone.
- One piece of state: the set, and for each pid `joinedAt`, the number of successful listings taken before it was last reported (`seen`). A successful listing adds 1 to `seen` before its children join.
- One function builds the detail: `fail`. It has three groups: `still listed` (in the last successful listing), `joined after the last listing, not confirmed` (not in it and reported at or after it, including every pid when no listing succeeded), and `not in the record, a later stop cannot find them`. No group comes from `lastRows` alone or from the identity alone.
- Every way out: `stopLocked` is now a wrapper around `stopRun`, the former body, whose lines keep their place. `stopRun` registers `exit.end` once the set exists, before it reads the record. Any exception after that (the clock, the delay, the listing function, the runner, the store, or anything else) leaves through `end`: one more record write, then `daemon-unreachable` with `; the stop ended unexpectedly (<a WebError's fixed message, or "no detail">)` and the three groups. Two kinds of error leave unchanged: those `stopRun` built itself (`fail`, and the `internal` of a removal that failed after the stop confirmed), and an exception before the set exists (the identity outside its form).
- The guard takes the pids only from the stop's error message, which holds them in fixed words. It no longer builds a list from its own identity.

Ways out of `stopLocked`, against where the set stood:
| Way out | Set empty | Pids of the record or identity only | Pids found by this call before the last successful listing | Found after it |
|---|---|---|---|---|
| identity outside its form (`internal`) | before the set exists; stays `internal` (stop test `stopLocked refuses an identity whose record is outside its schema ...`) | cannot happen: nothing has joined | cannot happen | cannot happen |
| the store throws reading the record (`readRecord`) | named nothing: no pid to name | `A: pids of the record and the record cannot be read ...` | cannot happen: no call yet | cannot happen |
| record write from the identity fails (`throw fail()`) | cannot happen: no record and no pid means nothing to write | stop test `9: a write of the record from an identity that fails: ...` | cannot happen: before the first `status` | cannot happen |
| record write fails after the first listing (`throw end()`) | write has nothing to add, so cannot fail | stop test `9: a record write that fails before the stop of the tool ...` | same test (the child found by the listing) | cannot happen: no report after it yet |
| the clock throws (any read) | `A: an empty set and the clock throws ...` | `A: a pid of the record that a successful listing showed gone is not named ...` (confirmed, not named) | `A: decision 2 finding 2: ...` (daemon and child, still listed) | `A: a pid found before the last successful listing and one found after it ...` |
| the delay rejects (`break`, then `end()`) | same function as the row below | stop test `9: a delay rejects: ...` | same test | same function |
| listings fail until the bound (`end()`) | named nothing | guard test `acceptance 5: a stop whose every listing fails ...` | `A: a pid a listing showed gone that status reports again ...` | `A: decision 2 finding 1: ...` |
| a listing or status past the bound (`end()`) | as above | stop tests `11: a listing that returns after the bound ...`, `11: a status that returns after the bound ...` | same tests | same function |
| status unsure or failing (`break` or bound, `end()`) | as above | guard test `acceptance 5: when the stop of the guard is unsure ...` | stop tests `6: a status that ...` | same function |
| the runner, the listing function or a record write throws | caught inside `status`, `listing` and `write`; becomes "unsure" and leaves by a row above | | | |
| the removal fails after confirming (`internal`) | confirmed: every pid shown gone by a listing after its last report, and `status` said stopped | | | |
| `return result()` | confirmed | | | |

#### B: the wrapper rule as built (finding 3)
The guard never writes to a failure. When the stop confirms, the original value leaves unchanged (test `B: a string and a stop that confirms ...`, and `err === interrupt` in the interrupt tests). When the stop could not confirm, the guard throws a new `WebError`. Its class is the original's when the original is a `WebError`, else `internal`. Its file-system mark is the original's. Its message is `messageOf(original)`, then `; the stop after it ended <class>: <stop detail>`. Its `cause` is the original. `messageOf` reads an `Error`'s `message` once, inside a try. A string message is used; anything else gives fixed words; a getter that throws gives `the run failed with an error whose message could not be read`.
This replaces attempt 2's "an Error that is not a WebError keeps its own object". Consequence for T1-WEB-DEVTOOLS-CLI: when a cleanup cannot confirm, an interrupt error survives only as `cause`. For its class to survive, the CLI must deliver a `WebError`; any other value leaves as `internal`.
Tests: `B: decision 2 finding 3: a DOMException AbortError ...`, `B: a frozen Error ...`, `B: an Error whose message getter throws ...`, `B: a WebError and a stop that cannot confirm ...`, and the three tests `acceptance 5: an action that rejects with a string / undefined / an object ...`. Each asserts the class, the pid named and the cause.

#### C: assertions on the calls of the stop (finding 4)
| Test | Old form | New form |
|---|---|---|
| START `a record removed before the update after the launch is internal and is not written again` | `calls[0]` and `new Set(calls.slice(1))` | `calls` equals `STOP_WATCHED` |
| guard `acceptance 5: when a pid stays listed ...` | `f.after(...)[2]` | the full sequence after the failing status (status, list, stop, status, 150 listings) |
| guard `acceptance 5: a stop that fails with an error that is not a WebError ...` | `f.log.some(stop)` | the full log |
| guard `F1: an interrupt during the status call that returns a pid ...` | `f.after(...)[0]` | the full sequence |
| guard `F1: an interrupt delivered after the last step returned ...` | `f.after(...)[0]` | the full sequence |
Five assertions changed. Every other assertion on stop calls in both files was already equality on the complete sequence. Loosened polling (sweep C1: one listing in place of the watch) makes 52 tests fail, among them every test that asserts a watch to the bound.

#### Sweep (attempt 3, all on the final source; guard, start and stop test files)
| Guard | Tests failed | First failing test |
|---|---|---|
| G1 an error of the run passes around recordLock | 5 | `acceptance 3: an interrupt delivered during the start call: no further call of the launch, the start call ends ...` |
| G3 first interrupt wins | 1 | `acceptance 3: a second interrupt does not replace the first: the guard rejects with the first error [R21]` |
| G4 no step starts after an interrupt | 1 | `acceptance 3: an interrupt delivered between two steps of a guarded action: the stop does not wait for the act ...` |
| G5 a returned result is not handed on after an interrupt | 2 | `acceptance 3: an interrupt delivered during the probe of the daemon pid ends with the interrupt error, not wit ...` |
| G6 the step in flight is tracked | 3 | `acceptance 3: an interrupt delivered during the start call: no further call of the launch, the start call ends ...` |
| G7 the stop does not wait for the action | 36 | `acceptance 3: an interrupt delivered between two steps of a guarded action: the stop does not wait for the act ...` |
| G8 the stop waits for the step in flight | 3 | `acceptance 3: an interrupt delivered during the start call: no further call of the launch, the start call ends ...` |
| G9 an interrupt is a failure | 5 | `acceptance 3: an interrupt delivered during the start call: no further call of the launch, the start call ends ...` |
| G10 a rejection after an interrupt ends with the interrupt | 2 | `acceptance 3: an interrupt delivered during the probe of the daemon pid ends with the interrupt error, not wit ...` |
| G14 the session lock around the start | 2 | `a stopSession of the same id started during a guarded start waits for the start to end under the session lock` |
| G16 the status call is a step | 36 | `acceptance 2: a startSession whose record update after the launch throws once is cleaned up, and the pid it co ...` |
| G17 the probe is a step | 2 | `acceptance 3: an interrupt delivered during the probe of the daemon pid ends with the interrupt error, not wit ...` |
| G18 the start call is a step | 1 | `acceptance 3: an interrupt delivered during the start call: no further call of the launch, the start call ends ...` |
| L1 a returned step's pids join the identity | 37 | `acceptance 2: a startSession whose record update after the launch throws once is cleaned up, and the pid it co ...` |
| L2 they join before the interrupt check | 1 | `F1: an interrupt during the status call that returns a pid: the pid is watched though the cleanup status says  ...` |
| L3 only positive safe integers join | 1 | `F1: a step that reports values that are not positive integers adds none of them, so the stop still runs on the ...` |
| L4 a status pid joins only from exit 0 with no signal | 3 | `F1: a status that exits 3 after printing running output is daemon-unreachable, adds no pid and keeps the first ...` |
| L5 a status pid joins only with a socket of this session | 4 | `F3: a status socket of another session id (everything else matching) is daemon-unreachable, adds no pid and ke ...` |
| L6 the status step learns its pid | 35 | `acceptance 2: a startSession whose record update after the launch throws once is cleaned up, and the pid it co ...` |
| W1 an exception after the set exists leaves through end | 6 | `acceptance 5: a stop that fails with an error that is not a WebError leaves the original failure and class, wi ...` |
| W2 an error the stop built leaves unchanged | 1 | `9: the removal of the record fails: the error is internal, with fixed text, and every pid of the set was in th ...` |
| W3 an exception before the set exists leaves unchanged | 4 | `stopLocked refuses an identity with a pid 0 as internal before any call` |
| W4 end is registered before the record is read | 1 | `A: pids of the record and the record cannot be read (the store throws): no call, the pids are named as not con ...` |
| W5 end writes the record once more | 3 | `A: a pid found before the last successful listing and one found after it, then the clock throws: the first is  ...` |
| J1 a pid reported after the last listing is named as not confirmed | 6 | `acceptance 5: a stop whose every listing fails names no pid itself: the detail names the pids of the identity  ...` |
| J2 a successful listing counts | 2 | `A: decision 2 finding 1: status names a replacement after an empty successful listing, then every listing fail ...` |
| J3 the latest report counts | 1 | `A: a pid a listing showed gone that status reports again, then every listing fails: it is named as not confirm ...` |
| J4 the pids still listed are named | 51 | `acceptance 5: when a pid stays listed after the stop of the guard, startSession ends with the original failure ...` |
| B1 a WebError keeps its class | 38 | `acceptance 5: when a pid stays listed after the stop of the guard, startSession ends with the original failure ...` |
| B2 a message that is not a string is not used | 3 | `acceptance 5: an action that rejects with a string, and a pid stays: internal, the value as the cause, the pid ...` |
| B3 a message getter that throws is caught | 1 | `B: an Error whose message getter throws and a stop that cannot confirm: fixed words for the message, none of t ...` |
| B4 the file-system mark is kept | 1 | `B: a WebError and a stop that cannot confirm: a new error of the same class and file-system mark, the original ...` |
| B5 the original is the cause | 12 | `acceptance 5: when the stop of the guard is unsure, the guard ends with the original failure and class, the de ...` |
| B6 nothing to add leaves the original unchanged | 47 | `acceptance 1: a startSession whose status fails once after the launch is cleaned up and ends with the class of ...` |
| B7 a stop error that is not a WebError gets fixed words | 0 | equivalent: `stopLocked` throws only a `WebError` now (before the set: the identity check; after it: every exception leaves through `end`), so no input reaches the other branch |
| C1 the watch polls until the bound (one listing in its place) | 52 | `acceptance 5: when a pid stays listed after the stop of the guard, startSession ends with the original failure ...` |

35 of 36 loosened forms fail a named test; B7 is equivalent. Attempt 2's N2 (identity pids named by the guard) and S1 (`not confirmed, no listing was read`) went with the code they guarded.

#### Endings of `guardSession` (replaces the earlier tables for these rows)
| Ending | Stop | Error that leaves |
|---|---|---|
| action resolves, no interrupt | no | none |
| action rejects or interrupt, and the stop confirms | yes | the original value, unchanged |
| action rejects or interrupt, and the stop cannot confirm | yes | a new `WebError`: the original's class if a `WebError`, else `internal`; its message plus the stop's detail; the original as `cause` |
| `onInterrupt` registration throws | no (the action was not called) | the caller's error, unchanged |

### DoD
`npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/changelog-fragments.test.ts` (attempt 3): exit 0; check:tree 102 tests, 102 pass; card tests 299 tests, 299 pass, 0 fail, 0 skipped.

### Size
`src/` diff against main (attempt 3): 169 lines added, 26 removed (195), over the budget of 120. It holds the guard and the guarded start of attempts 1 and 2 (115 lines at 59ea33ca) and this attempt's 71 added and 23 removed. Those are the wrapper `stopLocked` and `StopExit` (14 lines), the confirmation state and the three-group `fail` in the stop, the registration of `end` before the record is read (which moves the record read below the definitions), and the guard's new-error ending with `messageOf`. The stop's body keeps its lines in place, so nothing is re-indented. The coordinator's instruction for attempt 3 required the structural wrap and the single detail function; the card's budget was set before them.

### Diff of `tests/infra/web-devtools-start.test.ts` (against main, attempt 3)
```diff
diff --git a/tests/infra/web-devtools-start.test.ts b/tests/infra/web-devtools-start.test.ts
index 472162fc..37d46046 100644
--- a/tests/infra/web-devtools-start.test.ts
+++ b/tests/infra/web-devtools-start.test.ts
@@ -6,7 +6,7 @@ import { userInfo } from 'node:os';
 import path from 'node:path';
 import type { ExecOptions, ExecReceipt, Runner } from '../../src/probes/exec.ts';
 import { WebError, type WebDeps, type WebSelection } from '../../src/delivery/web.ts';
-import { captureDirPath, launchArgs, listSessions, readSession, sessionRecordPath, startSession, type DevtoolsSession, type StartOptions } from '../../src/delivery/web-devtools.ts';
+import { captureDirPath, launchArgs, listSessions, readSession, sessionRecordPath, startSession, type DevtoolsSession, type StartOptions, type StopDeps } from '../../src/delivery/web-devtools.ts';
 import { tmpDir } from './helpers.ts';
 
 /** Where an install puts the bin, relative to the cache root. */
@@ -28,7 +28,15 @@ interface Setup {
   probe?: WebDeps['probe'];
   /** Runs when the runner receives the `start` or the `status` call, before it answers. */
   onCall?: (verb: string, sessionId: string) => void;
+  /** The number of the first `status` call that belongs to the stop of the guard: 2 by default, 1 for a start that fails. */
+  stopFrom?: number;
+  /** The answer to the stop's `status` call n (from 1); not running when not given. */
+  stopStatus?: (n: number) => Partial<ExecReceipt>;
+  /** The pids the listing of the stop shows, each with parent 1; the daemon pid when not given. */
+  listed?: number[];
 }
+/** A listing or a clock read past this count throws, so a loop of the stop that does not end fails the test instead of hanging it. */
+const FIXTURE_MAX = { listings: 400, sleeps: 400, clockReads: 20_000 };
 
 /** The args array 1.14.0 reports for a daemon launched with `startArgs` (measured order and forms; the session id is not in it). */
 function measuredArgs(startArgs: readonly string[]): string[] {
@@ -49,28 +57,61 @@ function receipt(args: string[], partial: Partial<ExecReceipt>): ExecReceipt {
 
 function fixture(setup: Setup = {}) {
   const calls: Call[] = [];
+  /** Every call in order, `<verb> <session id>`, `probe <pid>` or `list`, with the record's bytes at it; `stopAt` is where the stop begins. */
+  const log: Array<{ entry: string; record: string | undefined }> = [];
+  const at = { stopAt: -1, status: 0, stopStatus: 0, listings: 0, sleeps: 0, clockReads: 0, mono: 0 };
+  let sessionFile = '';
+  const note = (entry: string) => log.push({ entry, record: sessionFile && existsSync(sessionFile) ? readFileSync(sessionFile, 'utf8') : undefined });
   let startArgs: string[] = [];
   const runner: Runner = async (_command, args, options = {}) => {
     calls.push({ args, options });
     const [verb, , sessionId] = [args[1]!, args[2], args[3]!];
+    sessionFile = sessionRecordPath(deps.stateRoot, sessionId);
+    // The status calls are counted from the start call of each session.
+    if (verb === 'start') at.status = 0;
+    const ofStop = verb === 'stop' || (verb === 'status' && ++at.status >= (setup.stopFrom ?? 2));
+    if (ofStop && at.stopAt < 0) at.stopAt = log.length;
+    note(`${verb} ${sessionId}`);
     setup.onCall?.(verb, sessionId);
     if (verb === 'start') {
       startArgs = args.slice(2);
       return receipt(args, setup.start ?? {});
     }
+    if (verb === 'stop') return receipt(args, {});
+    if (ofStop) return receipt(args, setup.stopStatus?.(++at.stopStatus) ?? { stdout: 'chrome-devtools-mcp daemon is not running.\n' });
     return receipt(args, (setup.status ?? running)(sessionId, startArgs));
   };
-  const deps: WebDeps = {
+  const probe = setup.probe ?? (async () => ({ alive: true, startMs: DAEMON_START }));
+  const deps: StopDeps = {
     runner,
     now: () => NOW,
-    probe: setup.probe ?? (async () => ({ alive: true, startMs: DAEMON_START })),
+    // The session lock probes this process; every other pid is the daemon's and gets the probe of the test.
+    probe: async (pid) => {
+      if (pid === process.pid) return { alive: true, startMs: NOW - 60_000 };
+      note(`probe ${pid}`);
+      return probe(pid);
+    },
     cacheRoot: tmpDir('start-cache-'),
     stateRoot: tmpDir('start-state-'),
     env: { PATH: 'x' },
+    limits: { lockPollMs: 5 },
+    listProcesses: async () => {
+      if (++at.listings > FIXTURE_MAX.listings) throw new Error('the fixture stopped a loop that did not end');
+      note('list');
+      return (setup.listed ?? [DAEMON_PID]).map((pid) => ({ pid, ppid: 1, startMs: DAEMON_START, cpuMs: 0, command: TOOL_TEXT }));
+    },
+    monotonic: () => {
+      if (++at.clockReads > FIXTURE_MAX.clockReads) throw new Error('the fixture stopped a loop that did not end');
+      return at.mono;
+    },
+    sleep: async (ms) => {
+      if (++at.sleeps > FIXTURE_MAX.sleeps) throw new Error('the fixture stopped a wait that did not end');
+      at.mono += ms;
+    },
   };
   const workspace = tmpDir('start-ws-');
   const options: StartOptions = { selection: SELECTION, binFile: '', workspace, allowedUrlPatterns: PATTERNS, userName: 'tester', uid: -1 };
-  const f = { calls, deps, workspace, options };
+  const f = { calls, log, at, deps, workspace, options };
   placeBin(f);
   return f;
 }
@@ -96,6 +137,29 @@ async function failure(promise: Promise<unknown>): Promise<{ cls: string; detail
 /** The session id the `start` call carried. */
 const idOf = (calls: Call[]): string => calls.find((c) => c.args[1] === 'start')!.args[3]!;
 
+// Card T1-WEB-DEVTOOLS-GUARD: a start that fails after the launch began runs the stop of the guard (R21).
+type Fixture = ReturnType<typeof fixture>;
+/** The calls of the launch, before the stop began, with the session id written as ID. */
+const launchCalls = (f: Fixture): string[] => f.log.slice(0, f.at.stopAt).map((e) => e.entry.replace(idOf(f.calls), 'ID'));
+/** The calls of the stop of the guard, in order, with the session id written as ID; none when no stop ran. */
+const stopCalls = (f: Fixture): string[] => (f.at.stopAt < 0 ? [] : f.log.slice(f.at.stopAt).map((e) => e.entry.replace(idOf(f.calls), 'ID')));
+/** The record as the stop of the guard found it at its first call: what the start left. */
+const recordAtStop = (f: Fixture): DevtoolsSession | undefined => {
+  const bytes = f.log[f.at.stopAt]?.record;
+  return bytes === undefined ? undefined : (JSON.parse(bytes) as DevtoolsSession);
+};
+/** Whether the record of the session is gone. */
+const removed = (f: Fixture): boolean => !existsSync(sessionRecordPath(f.deps.stateRoot, idOf(f.calls)));
+/** The stop that confirms: status says no daemon runs, two listings show no pid of the session, status says so again. */
+const STOP_CONFIRMED = ['status ID', 'list', 'list', 'status ID'];
+/**
+ * The stop that watches a pid the launch's status named, still listed: status says no daemon runs, then a listing every
+ * 100 ms up to the 15000 ms bound (151 listings); the record stays and the detail names the pid.
+ */
+const STOP_WATCHED = ['status ID', ...Array.from({ length: 151 }, () => 'list')];
+/** Whether a detail names the daemon pid as still listed. */
+const namesDaemon = (detail: string): boolean => detail.includes(`still listed (1): ${DAEMON_PID}`);
+
 // --- R14: the record before the launch ---
 
 test('acceptance 1: when the start call begins, the record exists with every field and no pid [R14]', async () => {
@@ -274,39 +338,39 @@ test('a generated session id outside the UUID form is internal and starts nothin
 test('acceptance 7: a status output without pid= ends with daemon-unreachable and keeps the record written before the launch [R14]', async () => {
   const f = fixture({ status: () => ({ stdout: `chrome-devtools-mcp daemon is running.\nargs=["${TOOL_TEXT}"]\n` }) });
   const r = await failure(startSession(f.deps, f.options));
-  const s = readSession(f.deps, idOf(f.calls));
-  assert.deepEqual([r.cls, s?.daemon, s?.sessionId, r.detail.includes(TOOL_TEXT)], ['daemon-unreachable', null, idOf(f.calls), false]);
+  const s = recordAtStop(f);
+  assert.deepEqual([r.cls, s?.daemon, s?.sessionId, r.detail.includes(TOOL_TEXT), stopCalls(f), removed(f)], ['daemon-unreachable', null, idOf(f.calls), false, STOP_CONFIRMED, true]);
 });
 
 test('a status that says the daemon is not running ends with daemon-unreachable and keeps the record', async () => {
   const f = fixture({ status: () => ({ stdout: 'chrome-devtools-mcp daemon is not running.\n' }) });
   const r = await failure(startSession(f.deps, f.options));
-  assert.deepEqual([r.cls, readSession(f.deps, idOf(f.calls))?.daemon], ['daemon-unreachable', null]);
+  assert.deepEqual([r.cls, recordAtStop(f)?.daemon, stopCalls(f), removed(f)], ['daemon-unreachable', null, STOP_CONFIRMED, true]);
 });
 
 test('a daemon pid the probe reports as ended gives daemon-unreachable and the record keeps no pid', async () => {
   const f = fixture({ probe: async () => ({ alive: false }) });
   const r = await failure(startSession(f.deps, f.options));
-  assert.deepEqual([r.cls, readSession(f.deps, idOf(f.calls))?.daemon], ['daemon-unreachable', null]);
+  assert.deepEqual([r.cls, recordAtStop(f)?.daemon, launchCalls(f), stopCalls(f), removed(f), namesDaemon(r.detail)], ['daemon-unreachable', null, ['start ID', 'status ID', `probe ${DAEMON_PID}`], STOP_WATCHED, false, true]);
 });
 
 test('a probe that throws gives daemon-unreachable and the record keeps no pid', async () => {
   const f = fixture({ probe: async () => { throw new Error(TOOL_TEXT); } });
   const r = await failure(startSession(f.deps, f.options));
-  assert.deepEqual([r.cls, readSession(f.deps, idOf(f.calls))?.daemon, r.detail.includes(TOOL_TEXT)], ['daemon-unreachable', null, false]);
+  assert.deepEqual([r.cls, recordAtStop(f)?.daemon, r.detail.includes(TOOL_TEXT), launchCalls(f), stopCalls(f), removed(f), namesDaemon(r.detail)], ['daemon-unreachable', null, false, ['start ID', 'status ID', `probe ${DAEMON_PID}`], STOP_WATCHED, false, true]);
 });
 
 test('a daemon that reports a version other than the one launched gives daemon-unreachable; the record keeps the launched version', async () => {
   const f = fixture({ status: (id, a) => running(id, a, { version: '1.15.0' }) });
   const r = await failure(startSession(f.deps, f.options));
-  const s = readSession(f.deps, idOf(f.calls));
-  assert.deepEqual([r.cls, s?.version, s?.daemon], ['daemon-unreachable', '1.14.0', null]);
+  const s = recordAtStop(f);
+  assert.deepEqual([r.cls, s?.version, s?.daemon, stopCalls(f), removed(f), namesDaemon(r.detail)], ['daemon-unreachable', '1.14.0', null, STOP_WATCHED, false, true]);
 });
 
 test('acceptance 8: a start output that holds the Chrome-missing phrase ends with chrome-missing, without its text [R14]', async () => {
-  const f = fixture({ start: { exitCode: 1, stderr: `Error: Could not find Google Chrome executable for channel 'stable' at ${TOOL_TEXT}` } });
+  const f = fixture({ start: { exitCode: 1, stderr: `Error: Could not find Google Chrome executable for channel 'stable' at ${TOOL_TEXT}` }, stopFrom: 1 });
   const r = await failure(startSession(f.deps, f.options));
-  assert.deepEqual([r.cls, r.detail.includes(TOOL_TEXT), r.detail.includes('Could not find'), f.calls.length], ['chrome-missing', false, false, 1]);
+  assert.deepEqual([r.cls, r.detail.includes(TOOL_TEXT), r.detail.includes('Could not find'), launchCalls(f), stopCalls(f)], ['chrome-missing', false, false, ['start ID'], STOP_CONFIRMED]);
 });
 
 test('the Chrome-missing phrase on standard output of a start that exits 0 is chrome-missing too', async () => {
@@ -315,9 +379,9 @@ test('the Chrome-missing phrase on standard output of a start that exits 0 is ch
 });
 
 test('a start that exits 3 is tool-failed with the exit code and without its output; the record is kept and status is not run', async () => {
-  const f = fixture({ start: { exitCode: 3, stderr: TOOL_TEXT, stdout: TOOL_TEXT } });
+  const f = fixture({ start: { exitCode: 3, stderr: TOOL_TEXT, stdout: TOOL_TEXT }, stopFrom: 1 });
   const r = await failure(startSession(f.deps, f.options));
-  assert.deepEqual([r.cls, r.detail.includes('3'), r.detail.includes(TOOL_TEXT), f.calls.length, readSession(f.deps, idOf(f.calls))?.daemon], ['tool-failed', true, false, 1, null]);
+  assert.deepEqual([r.cls, r.detail.includes('3'), r.detail.includes(TOOL_TEXT), launchCalls(f), stopCalls(f), recordAtStop(f)?.daemon, removed(f)], ['tool-failed', true, false, ['start ID'], STOP_CONFIRMED, null, true]);
 });
 
 test('a start that ends on a signal is tool-failed', async () => {
@@ -326,15 +390,15 @@ test('a start that ends on a signal is tool-failed', async () => {
 });
 
 test('a start past its bound is timeout with the record kept', async () => {
-  const f = fixture({ start: { exitCode: null, timedOut: true } });
+  const f = fixture({ start: { exitCode: null, timedOut: true }, stopFrom: 1 });
   const r = await failure(startSession(f.deps, f.options));
-  assert.deepEqual([r.cls, f.calls.length, readSession(f.deps, idOf(f.calls))?.daemon], ['timeout', 1, null]);
+  assert.deepEqual([r.cls, launchCalls(f), stopCalls(f), recordAtStop(f)?.daemon, removed(f)], ['timeout', ['start ID'], STOP_CONFIRMED, null, true]);
 });
 
 test('a status past its bound is timeout with the record kept', async () => {
   const f = fixture({ status: () => ({ exitCode: null, timedOut: true }) });
   const r = await failure(startSession(f.deps, f.options));
-  assert.deepEqual([r.cls, readSession(f.deps, idOf(f.calls))?.daemon], ['timeout', null]);
+  assert.deepEqual([r.cls, recordAtStop(f)?.daemon, stopCalls(f), removed(f)], ['timeout', null, STOP_CONFIRMED, true]);
 });
 
 // --- R14: the record writes ---
@@ -369,9 +433,16 @@ test('a record update that fails after the launch is internal and leaves the fir
 
 test('a record removed before the update after the launch is internal and is not written again', async () => {
   let file = '';
-  const f = fixture({ onCall: (verb, id) => { if (verb === 'status') { file = sessionRecordPath(f.deps.stateRoot, id); unlinkSync(file); } } });
+  const f = fixture({ onCall: (verb, id) => { if (verb === 'status' && file === '') { file = sessionRecordPath(f.deps.stateRoot, id); unlinkSync(file); } } });
   const r = await failure(startSession(f.deps, f.options));
-  assert.deepEqual([r.cls, existsSync(file)], ['internal', false]);
+  // The stop of the guard writes the record from its identity (the daemon pid in browsers, no start time), and the pid stays
+  // listed, so the stop cannot confirm and the record stays; a record written again by the start would hold the daemon.
+  const s = recordAtStop(f);
+  const calls = stopCalls(f);
+  assert.deepEqual(
+    [r.cls, s?.daemon, s?.browsers, calls, r.detail.includes(`still listed (1): ${DAEMON_PID}`), existsSync(file)],
+    ['internal', null, [{ pid: DAEMON_PID, startMs: null }], STOP_WATCHED, true, true],
+  );
 });
 
 test('a record that already names a daemon at the update after the launch is internal and keeps that daemon', async () => {
@@ -516,19 +587,23 @@ test('a caller without a uid gives a record without one', async () => {
 // --- Repair of R3 decision 1: F1 (a failed status receipt) and F2 (a reused pid) ---
 
 /**
- * Runs a start that fails after the launch and returns its class, its detail and whether the first record kept its bytes:
- * the bytes are read when the runner receives the status call, and again after the failure.
+ * Runs a start that fails after the launch and returns its class, its detail, whether the first record kept its bytes up to
+ * the stop of the guard (the bytes are read when the runner receives the launch's status call, and again at the stop's first
+ * call), the calls of that stop and whether it removed the record. The daemon pid stays listed, so the stop removes the
+ * record only when the start put no pid it refused into the identity.
  */
-async function failsAfterLaunch(setup: Setup): Promise<{ cls: string; detail: string; kept: boolean }> {
+async function failsAfterLaunch(setup: Setup): Promise<{ cls: string; detail: string; kept: boolean; stop: string[]; removed: boolean }> {
   let before = '';
-  let file = '';
-  const f = fixture({ ...setup, onCall: (verb, id) => { if (verb === 'status') before = readFileSync((file = sessionRecordPath(f.deps.stateRoot, id)), 'utf8'); } });
+  const f = fixture({ ...setup, onCall: (verb, id) => { if (verb === 'status' && before === '') before = readFileSync(sessionRecordPath(f.deps.stateRoot, id), 'utf8'); } });
   const r = await failure(startSession(f.deps, f.options));
-  const kept = before !== '' && readFileSync(file, 'utf8') === before && readSession(f.deps, idOf(f.calls))?.daemon === null;
-  return { ...r, kept };
+  const kept = before !== '' && f.log[f.at.stopAt]?.record === before && recordAtStop(f)?.daemon === null;
+  return { ...r, kept, stop: stopCalls(f), removed: removed(f) };
 }
-const unreachable = { cls: 'daemon-unreachable', kept: true, tool: false };
-const shape = (r: { cls: string; detail: string; kept: boolean }) => ({ cls: r.cls, kept: r.kept, tool: r.detail.includes(TOOL_TEXT) });
+/** A status that names no pid of this session: the stop confirms and removes the record. */
+const unreachable = { cls: 'daemon-unreachable', kept: true, tool: false, stop: STOP_CONFIRMED, removed: true, named: false };
+/** A status that named a pid of this session, refused later: the stop watches the listed pid, names it and keeps the record. */
+const watched = { cls: 'daemon-unreachable', kept: true, tool: false, stop: STOP_WATCHED, removed: false, named: true };
+const shape = (r: { cls: string; detail: string; kept: boolean; stop: string[]; removed: boolean }) => ({ cls: r.cls, kept: r.kept, tool: r.detail.includes(TOOL_TEXT), stop: r.stop, removed: r.removed, named: namesDaemon(r.detail) });
 /** Running output that also carries the canary, so a detail that copied the output would hold it. */
 const runningWithText = (id: string, a: string[]): Partial<ExecReceipt> => ({ ...running(id, a), stderr: TOOL_TEXT });
 
@@ -553,19 +628,19 @@ test('F1: a status that exits 0 with its lines on standard error only is daemon-
 });
 
 test('F1: a start that exits 0 with a signal recorded is tool-failed and status is not run', async () => {
-  const f = fixture({ start: { signal: 'SIGTERM', stderr: TOOL_TEXT } });
+  const f = fixture({ start: { signal: 'SIGTERM', stderr: TOOL_TEXT }, stopFrom: 1 });
   const r = await failure(startSession(f.deps, f.options));
-  assert.deepEqual([r.cls, r.detail.includes(TOOL_TEXT), f.calls.length, readSession(f.deps, idOf(f.calls))?.daemon], ['tool-failed', false, 1, null]);
+  assert.deepEqual([r.cls, r.detail.includes(TOOL_TEXT), launchCalls(f), stopCalls(f), recordAtStop(f)?.daemon, removed(f)], ['tool-failed', false, ['start ID'], STOP_CONFIRMED, null, true]);
 });
 
 test('F1: a start that exits 1 without the Chrome-missing phrase is tool-failed with the exit code', async () => {
-  const f = fixture({ start: { exitCode: 1, stderr: TOOL_TEXT } });
+  const f = fixture({ start: { exitCode: 1, stderr: TOOL_TEXT }, stopFrom: 1 });
   const r = await failure(startSession(f.deps, f.options));
-  assert.deepEqual([r.cls, r.detail.includes('exited 1'), r.detail.includes(TOOL_TEXT), f.calls.length], ['tool-failed', true, false, 1]);
+  assert.deepEqual([r.cls, r.detail.includes('exited 1'), r.detail.includes(TOOL_TEXT), launchCalls(f), stopCalls(f)], ['tool-failed', true, false, ['start ID'], STOP_CONFIRMED]);
 });
 
 test('F2: a reused pid (the probe start 60 s after the reported start) is daemon-unreachable and nothing of it is recorded', async () => {
-  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: true, startMs: DAEMON_START + 60_000 }) })), unreachable);
+  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: true, startMs: DAEMON_START + 60_000 }) })), watched);
 });
 
 for (const delta of [2000, -2000]) {
@@ -577,32 +652,32 @@ for (const delta of [2000, -2000]) {
 }
 for (const delta of [2001, -2001]) {
   test(`F2: a probe start ${delta} ms from the reported start is another process: daemon-unreachable, first record kept`, async () => {
-    assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: true, startMs: DAEMON_START + delta }) })), unreachable);
+    assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: true, startMs: DAEMON_START + delta }) })), watched);
   });
 }
 
 test('F2: a probe that gives no start time proves nothing: daemon-unreachable, first record kept', async () => {
-  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: true }) })), unreachable);
+  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: true }) })), watched);
 });
 
 test('F2: a probe that reports the pid as ended is daemon-unreachable, first record kept', async () => {
-  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: false }) })), unreachable);
+  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: false }) })), watched);
 });
 
 test('F2: a probe that throws is daemon-unreachable, first record kept, its message not copied', async () => {
-  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => { throw new Error(TOOL_TEXT); } })), unreachable);
+  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => { throw new Error(TOOL_TEXT); } })), watched);
 });
 
 for (const [form, date] of [['a word', 'yesterday'], ['an impossible date', '2026-13-45T10:00:01.000Z'], ['a time without a zone', '2026-11-30T10:00:01.000'], ['a number', '1796032801000'], ['a time without milliseconds', '2026-11-30T10:00:01Z']] as const) {
   test(`F2: a reported start-date that is ${form} is daemon-unreachable, first record kept`, async () => {
-    assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => running(id, a, { startDate: date }) })), unreachable);
+    assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => running(id, a, { startDate: date }) })), watched);
   });
 }
 
 for (const [form, ms] of [['later than now by 2001 ms', NOW + 2001], ['earlier than the session start by 2001 ms', NOW - 2001]] as const) {
   test(`F2: a reported start ${form} cannot be the daemon this call launched: daemon-unreachable, first record kept`, async () => {
     const date = new Date(ms).toISOString();
-    assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => running(id, a, { startDate: date }), probe: async () => ({ alive: true, startMs: ms }) })), unreachable);
+    assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => running(id, a, { startDate: date }), probe: async () => ({ alive: true, startMs: ms }) })), watched);
   });
 }
 for (const [form, ms] of [['later than now by 2000 ms', NOW + 2000], ['earlier than the session start by 2000 ms', NOW - 2000]] as const) {
@@ -635,22 +710,24 @@ test('a start that exits 1 with the Chrome-missing phrase on standard output is
 });
 
 test('F2: a probe that reports the pid as ended with a matching start time is daemon-unreachable, first record kept', async () => {
-  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: false, startMs: DAEMON_START }) })), unreachable);
+  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: false, startMs: DAEMON_START }) })), watched);
 });
 
 // --- Attempt 3: acceptance 8 by its words, the phrase in a start output whatever the exit code ---
 
-/** A start that ends before status: its class, whether its detail copied tool text, the calls made and the record's bytes kept. */
-async function startEnds(start: Partial<ExecReceipt>): Promise<{ cls: string; tool: boolean; calls: number; kept: boolean }> {
+/**
+ * A start that ends before status: its class, whether its detail copied tool text, the calls of the launch and of the stop of
+ * the guard, whether the record kept its bytes up to that stop, and whether the stop removed it.
+ */
+async function startEnds(start: Partial<ExecReceipt>): Promise<{ cls: string; tool: boolean; launch: string[]; stop: string[]; kept: boolean; removed: boolean }> {
   let before = '';
-  let file = '';
-  const f = fixture({ start, onCall: (verb, id) => { if (verb === 'start') before = readFileSync((file = sessionRecordPath(f.deps.stateRoot, id)), 'utf8'); } });
+  const f = fixture({ start, stopFrom: 1, onCall: (verb, id) => { if (verb === 'start') before = readFileSync(sessionRecordPath(f.deps.stateRoot, id), 'utf8'); } });
   const r = await failure(startSession(f.deps, f.options));
-  return { cls: r.cls, tool: r.detail.includes(TOOL_TEXT), calls: f.calls.length, kept: before !== '' && readFileSync(file, 'utf8') === before };
+  return { cls: r.cls, tool: r.detail.includes(TOOL_TEXT), launch: launchCalls(f), stop: stopCalls(f), kept: before !== '' && f.log[f.at.stopAt]?.record === before, removed: removed(f) };
 }
 const PHRASE = 'Could not find Google Chrome executable';
-const missing = { cls: 'chrome-missing', tool: false, calls: 1, kept: true };
-const failed = { cls: 'tool-failed', tool: false, calls: 1, kept: true };
+const missing = { cls: 'chrome-missing', tool: false, launch: ['start ID'], stop: STOP_CONFIRMED, kept: true, removed: true };
+const failed = { cls: 'tool-failed', tool: false, launch: ['start ID'], stop: STOP_CONFIRMED, kept: true, removed: true };
 
 for (const [exit, stream] of [[0, 'stderr'], [0, 'stdout'], [1, 'stderr'], [1, 'stdout']] as const) {
   test(`acceptance 8: a start that exits ${exit} with the phrase on ${stream} is chrome-missing, record kept, no status call [R14]`, async () => {
@@ -724,7 +801,7 @@ const ARGS_FORMS: Array<[string, (args: string[]) => string[]]> = [
 ];
 for (const [form, change] of ARGS_FORMS) {
   test(`F3: a status args array ${form} is daemon-unreachable, adds no pid and keeps the first record`, async () => {
-    assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => running(id, a, { args: argsWith(a, change) }) })), unreachable);
+    assert.deepEqual(shape(await failsAfterLaunch({ status: (id, a) => running(id, a, { args: argsWith(a, change) }) })), watched);
   });
 }
 
@@ -766,7 +843,7 @@ test('F3: a user name as os.userInfo gives it is accepted when the socket names
 });
 
 test('F3: a probe start time that is not a number is daemon-unreachable, first record kept', async () => {
-  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: true, startMs: Number.NaN }) })), unreachable);
+  assert.deepEqual(shape(await failsAfterLaunch({ probe: async () => ({ alive: true, startMs: Number.NaN }) })), watched);
 });
 
 for (const [form, bin] of [
```
