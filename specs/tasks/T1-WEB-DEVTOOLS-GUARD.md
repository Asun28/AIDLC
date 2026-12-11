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
