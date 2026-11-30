---
id: T1-WEB-DEVTOOLS-RUN
title: "runTool holds the session lock, launches a missing daemon with the settings and version of the record before the call, and stops the session and any replacement daemon when the read-back does not match"
status: merged
branch: T1-WEB-DEVTOOLS-RUN
worktree: D:\wt\AIDLC\T1-WEB-DEVTOOLS-RUN
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/delivery/web-devtools.ts
  - tests/infra/web-devtools-run.test.ts
  - changelog.d/T1-WEB-DEVTOOLS-RUN.md
  - specs/tasks/T1-WEB-DEVTOOLS-RUN.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-run.test.ts tests/infra/web-devtools-allow-url.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-checks.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R17. WHEN `aidlc web devtools run` finds that the daemon of its session is not running, the adapter shall launch it again with the fixed launch settings and the version of the ownership record before it calls the tool.
  - R18. IF the daemon that served a tool call reports another session or launch arguments other than the fixed launch settings, THEN the adapter shall stop that session by the path of R20 with that daemon among the pids it watches, print no tool output and exit with class `daemon-unreachable`.
  - R19. The adapter shall run the operations of one DevTools session, stop and cleanup included, one at a time under a lock of that session that only its holder releases and that no other operation takes while the holder is alive.
acceptance:
  - 1. `tests/infra/web-devtools-run.test.ts`, new file: a call with the tool `stop` and one with the argument `--workspace=/` end with class `refused` and no runner call (one test each; the full list is proven by T1-WEB-DEVTOOLS-CHECKS). RED on main: the export `runTool` is missing. [R17]
  - 2. When `status` says that no daemon of the session runs, `runTool` launches it with `launchArgs` of the record and the version and bin of the record, with the patterns of the record and no default added again, accepts it as `startSession` does, writes the new daemon to the record, runs the two probe calls of T1-WEB-DEVTOOLS-ALLOW-URL with the listing and the pid write after each, and only then calls the tool; it makes no registry call. The test compares the complete sequence of commands. [R17]
  - 3. A valid call reaches the tool as the tool name, the arguments of the caller unchanged, then `--sessionId` and the session id; it returns the tool output unchanged, and the record holds the browser pids found after the call as `{ pid, startMs: null }`. [R17]
  - 4. A `status` before the call that names a running daemon of the session whose pid or launch arguments differ from the record: no tool call is made, the pid joins the identity, the stop runs and the class is `daemon-unreachable`. [R18]
  - 5. When the `status` after the call reports the one-entry array `--viaCli` under another pid than the record holds (the daemon died after the check before the call and the tool restarted it): that pid joins the identity before the failure is thrown, the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it with both daemons in the set of the stop, the result holds no tool output and the class is `daemon-unreachable`. [R18]
  - 6. When the `status` after the call reports a `socket=` value without the session id: no pid is learned from it, no tool output is returned, the stop runs and the class is `daemon-unreachable`. [R18]
  - 7. When the `status` after the call fails or cannot be parsed: no pid is taken from it, no tool output is returned, the stop runs and the class is `daemon-unreachable`; with a `status` that also fails in the stop, the record stays. [R18]
  - 8. After the call, the pid `status` reports and the descendants of the recorded and of the reported daemon join the identity, and then the record, before the daemon is checked, so a check that fails loses no pid. [R18]
  - 9. Two concurrent `runTool` calls of one session: the runner calls of the second start after those of the first end. [R19]
  - 10. A `runTool` and a `stopSession` of one session, in both controlled orders: when the run takes the lock first it completes before the stop starts, and when the stop takes it first and removes the record the run ends with class `refused`. [R19]
  - 11. A tool call that passes its bound ends with class `timeout`, and one that exits with a code other than 0 or by a signal with class `tool-failed`; each returns no tool output, and the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it. [R19]
  - 12. A tool call that passes its bound while the tool started a daemon in place of the launched one (`status` names another pid during the cleanup): the replacement and its descendants are in the set of that stop too. [R19]
  - 13. When the stop cannot confirm (a pid stays listed, or a `status` cannot be read in the stop): the failure keeps its class, its detail names the groups of the stop (still listed, not confirmed, not in the record), and the record stays. [R19]
  - 14. An interrupt through the injected `onInterrupt` during the tool call: the call in flight ends, what it and the calls before it learned is in the identity, no further call or record write starts, and the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it. [R19]
  - 15. A record write that fails once after the call: the pids learned are in the identity before the write, the failure has class `internal`, no tool output is returned, and the session is cleaned up as T1-WEB-DEVTOOLS-GUARD defines it. [R19]
depends_on: [T1-WEB-DEVTOOLS-ALLOW-URL, T1-WEB-DEVTOOLS-CHECKS]
budget: 185
size_exception: "approved by the owner (asun28) in the session on 2026-11-29, who chose 13 cards with 1 exception, and kept on 2026-11-30 with 15 cards and 1 exception: the lock, the launch before the call and the read-back with its cleanup are one safety unit, since the upstream CLI starts a missing daemon with default arguments on any tool call, and a run that ships without one of them can leave a daemon with CrUX on and without the workspace and URL limits"
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "the refusal list and the comparison rules themselves (T1-WEB-DEVTOOLS-CHECKS)"
  - "the CLI commands (T1-WEB-DEVTOOLS-CLI)"
  - "a check of the address in a tool argument (the browser enforces the allowed patterns)"
hygiene: "Main at c56da31c. Plus the cards before it. Upstream 1.14.0, read as data: `chrome-devtools.js:142-144` starts a missing daemon with default arguments on a tool call, which is why the adapter launches first (R17), holds the lock from the check before the call to the last record write (R19) and reads the session and the arguments back afterwards (R18). A daemon the tool restarted has a new pid that no record names, so the read-back takes its pid from `status` and its descendants from the process listing before the stop (Codex finding 5). Such a daemon still has usage statistics off, because the adapter sets the variable in the environment of every child and the daemon inherits it; CrUX, the workspaces and the allowed patterns are at their defaults, and a tool call it served has already run, which the adapter reports and cannot undo. Measured on 2026-11-29 and 2026-11-30 on the coordinator machine (Windows 11, Chrome 158, `chrome-devtools-mcp` 1.14.0): `start` with the fixed settings exits 0 in about 2 s and prints its notices on standard error; `status` then prints `chrome-devtools-mcp daemon is running.`, a line `pid=<n> socket=<path that holds the session id> start-date=<ISO time> version=1.14.0`, and a line `args=[--viaCli, --headless, --isolated, --allowed-url-pattern=*://localhost:*/*, --allowed-url-pattern=*://127.0.0.1:*/*, --no-performance-crux, --no-usage-statistics, --filesystem-root=<worktree>, --filesystem-root=<capture directory>]` written as a JSON array of strings: `--workspace <dir>` is reported as `--filesystem-root=<dir>`, `--allowedUrlPattern <p>` as `--allowed-url-pattern=<p>`, and the session id is not in the array (the daemon gets it through its environment, `daemon/client.js:97`). No browser process exists until the first tool call; after it seven chrome.exe processes are descendants of the daemon pid. `stop` ended the daemon and all seven within 2 s; `status` then prints `chrome-devtools-mcp daemon is not running.` A daemon the upstream CLI starts itself on a tool call reports the one-entry array `--viaCli`. `tests/infra/update-json.test.ts:221-233`: the session lock is the holder record of `recordLock`, no second scheme. The text of this card was checked against the merged code before its start (round 9 of the card review, 9 must findings, all applied): the identity exists before the guard; every awaited call is a step that says what it learned; a daemon launched again is accepted and probed before the tool call; pids are learned and written before the read-back decides; and when the stop cannot confirm, the guard throws a new error with the class of the failure, the failure as its cause and the groups of the stop in its detail. try/catch: the whole locked section after the record is read runs inside `guardSession`; a mismatch is a `WebError` and takes the same path; the lock release swallows only its own failure. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run. Second and third pass of that review on 2026-11-30 (6 more must findings on the DevTools cards, then 1 on the probe address, all applied) before this card started."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-RUN

## Deliverable
`runTool(deps, sessionId, tool, args)` in `src/delivery/web-devtools.ts`: the entry point for a tool call that a caller gives.

## Design
- Before any process and before the lock: `refuseToolArgs(tool, args)`.
- Under the session lock (`recordLock` on `<state>/web/devtools/<session id>.op.json`, wait 180000 ms): read and check the ownership record (none: class `refused`) and make the identity `{ record, pids: [] }` before entering `guardSession`, which holds everything that follows. Every awaited call of the action goes through `step(call, learn)`: a `status` learns the pid it reports when its socket holds the session id, a listing learns the descendants, any other call learns nothing. What a call learned joins the identity before the interrupt check and before any record write. After an interrupt the step in flight ends, no further call or write starts, and the guard runs the stop once.
- Before the call, read `status`. No daemon of the session runs: launch with `launchArgs(record)` and the version and bin of the record, with the patterns the record holds and no default added again; accept the daemon as `startSession` does (the session, the settings through `verifyLaunch`, the version, the pid alive with a start that agrees with the reported date); write the new daemon to the record; run the two probe calls of T1-WEB-DEVTOOLS-ALLOW-URL with the listing and the pid write after each. A daemon runs and its pid and settings are those of the record: go on. Anything else is a mismatch.
- The call: `<tool> <args...> --sessionId <session id>` through `runBin` with the cache root as working directory, bound 150000 ms. Then, whatever the call returned: read `status` and learn its pid; list the processes and learn the descendants of the recorded and of the reported daemon; write the pids the record lacks as `{ pid, startMs: null }`; and only then decide: the receipt of the tool (a code other than 0 or a signal is `tool-failed`), `verifyLaunch` with the session id and the settings of the record, and the pid equal to the recorded daemon. The output of the tool is returned only when every check and every write succeeded.
- A mismatch (another pid, other launch arguments such as the one-entry `--viaCli`, a socket without the session id), a `status` that fails, or output that cannot be parsed: no tool output, and class `daemon-unreachable` thrown into the guard. A pid that a parsed `status` reports joins the identity first when its socket holds the session id, whatever its launch arguments; an answer that cannot be parsed gives no pid.
- Classes: an error a call throws keeps its class; a record write that fails is `internal`; the guard runs `stopLocked` once with the record and the pids of the identity, and when that stop cannot confirm it throws a new error with the class of the failure, the failure as its cause and the groups of the stop in its detail. The record is removed only when the stop confirmed.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/web-devtools-run.test.ts tests/infra/web-devtools-allow-url.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-checks.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
`runTool(deps, sessionId, tool, args)` in `src/delivery/web-devtools.ts` runs one DevTools tool call of a session. It returns the standard output of the tool unchanged.

### Why / Intent
The upstream CLI starts a missing daemon with default arguments on any tool call. Without a launch first, a call could run without the URL and workspace limits.

### How / Behaviour
Under the session lock, a `status` before the call decides: launch and probe, go on, or mismatch. The call passes `--sessionId`. Afterwards `status`, the listing and the write each run, and a failure is held. One function then decides, the tool receipt first.

### System impact
One new export. `startSession` shares its launch, lock wrapper, cache root resolution, browser write and decision order with `runTool`. Its tests pass unchanged. A failed probe call of a start is now `tool-failed` even when the listing after it also fails.

### Security
Tool output reaches the caller only on the success path. No error detail or record holds it, and a mismatched daemon ends the session.

### Tests and review
`tests/infra/web-devtools-run.test.ts` has 120 tests over the fifteen acceptance items and the repairs of attempts 2 to 4. A guard sweep loosened 52 guards; 50 failed a named test and two are equivalent.

### Risk
Two rules go beyond the card's words. A relaunch keeps the old daemon pid in `browsers`, because R20 removes a record only when no pid is listed. A failed listing ends the run with `daemon-unreachable`, unless the tool receipt or the `status` failed first. The probe of a start now reports a failed probe call as `tool-failed` when the listing after it also fails.

### Ownership
The delivery layer of `aidlc web devtools`. The CLI command arrives in T1-WEB-DEVTOOLS-CLI.

### Docs
None in this card; docs follow in T1-WEB-DOCS. The change is recorded in `changelog.d/T1-WEB-DEVTOOLS-RUN.md`.

## Attempt evidence

Attempt 1 RED: commit e54c202a, `tests/infra/web-devtools-run.test.ts` with 36 tests, all failing with `devtools.runTool is not a function` (the export is missing on main). The test "acceptance 8: a listing after the call that fails while status reports a replacement" was added after RED, for the guard sweep of the listing step.

### Attempt 4: the probe calls decide as the tool call does (R3 decision 2, F1 again)

F1, round 1 (decision 1): a failed listing after the tool call masked a failed tool call; repaired in attempt 3. F1, round 2 (decision 2): the same class in the probe loop that a relaunch shares with `startSession`; held on 9925f1f9: a probe call that exited 2 or by SIGKILL, followed by a failed listing, ended `daemon-unreachable`, and with a failed write `internal`. RED: commit 40e79546, 20 of 44 new tests failed (every pair of a probe receipt with a failed listing or write, on both paths and both probe calls).

The coordinator lifted the limit on changing the start for this finding only. In the probe loop, after a probe call that returned, the listing runs and learns, the write of the pids runs, and a failure of either is held. Then `decideReceiptFirst` decides, the function the tool call's decision now uses too, so the order is written once: the receipt of the call (exit code, then signal: `tool-failed`; acceptance 9 of T1-WEB-DEVTOOLS-ALLOW-URL, Design 4 of this card), then the held failures in the order the steps ran (the listing: `daemon-unreachable`; the write: `internal`). Then the probe output is read against what the call must prove (`chrome-missing`), and after the tool call `verifyLaunch` and the pid. A probe call that throws (its bound, a spawn failure) keeps its class and reaches no step after it.

Pairs for a probe call (E exit code not 0, S signal with exit 0, E+S no exit code and a signal, L listing fails, W write fails, P output does not prove the block or the pass). Each row holds for probe call 1 and probe call 2, on the relaunch path (`runTool`) and on the start path (`startSession`): 4 tests per row, named "F1 round 2: on the <path> path, probe call <n> with <pair>".

| Pair | Class |
| --- | --- |
| E + L | tool-failed |
| E+S (killed) + L | tool-failed |
| S + L | tool-failed |
| E + W | tool-failed |
| S + W | tool-failed |
| E + P | tool-failed |
| S + P | tool-failed |
| E + S (one receipt: no exit code and SIGKILL) | tool-failed, exit code checked first |
| L + W | daemon-unreachable, listing detail |
| L + P | daemon-unreachable, listing detail |
| W + P | internal |

Each test asserts the class, the exact detail (the store's text for a write failure), that no tool text is in it, the complete log of commands with the stop, the daemon and `browsers` of the record at the stop call (NEW as daemon; B1, after the old daemon on a relaunch), and that the record is gone and no pid is listed afterwards.

The other places where two failures can meet, read through the file:
- The start call: the Chrome-missing phrase decides before the exit code. Acceptance 8 of T1-WEB-DEVTOOLS-START says the phrase ends the start whatever the exit code; kept.
- The `status` after the start, the probe of the pid and the daemon write: each is one call whose answer is checked field by field before the next call starts, so no second step's failure is gathered with it. No change.
- The `status` before the tool call: one receipt (exit code, signal, output). No change.
- After the tool call: `decideAfterCall` (attempt 3), now through `decideReceiptFirst`.
- The guard: a failure of the action and a stop that cannot confirm meet there; the action's failure keeps its class (T1-WEB-DEVTOOLS-GUARD). Not changed by this card.
- The lock: the body's failure decides; a failure of the release is swallowed by `recordLock`. Not changed.
- The stop (`stopLocked`) is outside this card and not read for this.

Other test files, run before (9925f1f9) and after the change, compared by test name and result: allow-url 86 top-level tests, start 148, guard 39, stop 108; all identical, all pass.

### Attempt 3: gather first, decide once (R3 decision 1, finding F1)

F1 held: on b53c7982 a tool call that exited 2 followed by a failed listing ended `daemon-unreachable`, as did a write that failed (`internal`) and a status that passed its bound (`timeout`, and the listing was skipped). RED: commit 69f36152, 15 of the 28 new tests failed, each on its class, detail or log.

After the tool call returned, `status`, the listing and the record write each run and learn. A `status` call that rejects is held as a value, so it does not skip the listing; a listing that failed does not skip the write of the pid `status` reported; a write that failed is held. Only an interrupt, thrown by `step`, ends the gathering, and then no later call or write starts. Then `decideAfterCall` decides once, in this order, and the earlier fact decides:

1. The tool receipt: exit code, then signal: `tool-failed`. Design 4 names the receipt first.
2. The gathering steps, in the order Design 4 runs them: `status` (a call that threw keeps its class, Design 6; an exit code or a signal is `daemon-unreachable`, Design 5), then the listing (`daemon-unreachable`), then the record write (`internal`, Design 6). The card does not order these; the earlier step in Design 4 decides.
3. `verifyLaunch` with the record's settings, which also refuses a status that is not running or cannot be parsed. The card does not say whether a failed step decides before it; a failed step does, because the facts the decision reads are then incomplete, and the step comes earlier in Design 4.
4. The pid equal to the recorded daemon.

A tool call that throws (its bound passed: `timeout`) reaches no step after it, so nothing can decide before it: "acceptance 11: a tool call that passes its bound" shows the stop directly after the call.

Before the call and in a relaunch: the `status` before the call is one receipt, checked as exit code, signal, then its output; nothing else is gathered with it. In a relaunch each call of `launch` throws at its own point before the next call runs, so two failures meet only after a probe call: there `launch` (shared with `startSession`, the probe of T1-WEB-DEVTOOLS-ALLOW-URL) checks the listing, then the write, then the probe receipt. The card adopts that probe by reference ("run the two probe calls of T1-WEB-DEVTOOLS-ALLOW-URL"), and changing it changes `startSession`, so it is kept: a probe call that exited non-zero with a failed listing ends `daemon-unreachable` there. This is the same class as F1 and is reported as a follow-up, not changed in this card.

Pairs of things that can fail after the call (E tool exit code, S tool signal, F status fails: rejects, exit code or signal, U status cannot be parsed, M status mismatch, L listing fails, W record write fails). Test names start with "F1:".

| Pair | Class | Test |
| --- | --- | --- |
| E + S | tool-failed (exit code checked first) | acceptance 11: a tool call that ends by a signal (exit code null and a signal) |
| E + F | tool-failed | a tool call that exits 2 and then status-bound; ... and then status-exit |
| E + U | tool-failed | a tool call that exits 2 and then unparsed |
| E + M | tool-failed | a tool call that exits 2 and then mismatch |
| E + L | tool-failed | a tool call that exits 2 and then listing (the finding's reproduction); also ends by a signal (exit code null) and then listing |
| E + W | tool-failed | a tool call that exits 2 and then write |
| S + F | tool-failed | a tool call that exits 0 with a signal and then status-bound; ... status-exit |
| S + U | tool-failed | a tool call that exits 0 with a signal and then unparsed |
| S + M | tool-failed | a tool call that exits 0 with a signal and then mismatch |
| S + L | tool-failed | a tool call that exits 0 with a signal and then listing |
| S + W | tool-failed | a tool call that exits 0 with a signal and then write |
| F + U, F + M, U + M | cannot occur: one status answer; U and M need exit 0, no signal and output, and M needs output that parses | none |
| F + L | the status: its own class when it rejected (timeout), else daemon-unreachable with the status detail | after a tool call that succeeded, status-bound and listing; status-exit and listing |
| F + W | the status, as above | after a tool call that succeeded, status-bound and write; status-exit and write |
| U + L | daemon-unreachable, listing detail | after a tool call that succeeded, unparsed and listing |
| U + W | internal | after a tool call that succeeded, unparsed and write |
| M + L | daemon-unreachable, listing detail | after a tool call that succeeded, mismatch and listing |
| M + W | internal | after a tool call that succeeded, mismatch and write |
| L + W | daemon-unreachable, listing detail | after a tool call that succeeded, listing and write |

Each of these tests asserts the class, the exact detail (the store's own text for a write failure), that the detail holds no tool output, the complete log of commands including the stop, the record at the stop's first call (what the run wrote: the reported pid and B1, none when the write failed), the record at the stop call (the stop's set: B1, and REPLACEMENT for a mismatch), and that the record is gone and no pid is listed after the stop. "F1: a status after the call that passes its bound does not skip the listing or the write" shows a failed status alone.

### Attempt 2: three repairs

RED: commit 9ac256f4 on candidate 648101bc. Nine tests failed for the reason each names: the old daemon pid missing from `browsers` (acceptance 2 and four R20 tests), a working directory of the link instead of the resolved cache root, and a listing failure that returned output or gave another detail (three listing tests).

1. A relaunch keeps the old daemon pid. This rule is not in the card's words. R20 lets the record go only when a listing shows no pid of the session, and a `status` that says no daemon runs does not show that the old process ended: a daemon that lost its socket still runs and is listed. In the write that sets the new daemon (`launch`), the pid of the daemon the record named moves into `browsers` as `{ pid, startMs: null }`, unless `browsers` holds it already. A start has no daemon in its record, so `startSession` writes as before.
2. A listing that fails or cannot be read ends the run. After the tool call, the listing step is followed by the record write of what `status` reported, then `throw listingFailed('the tool call')`, class `daemon-unreachable`, detail "the process listing after the tool call failed or could not be read; the record is kept for a stop". The probe listings of a relaunch use the same `listing` function and the same `listingFailed` rule (detail unchanged: "the process listing after a probe call ..."). A listing that was read but holds no row of the daemon is a listing that succeeded: the rows whose parent chain reaches the daemon pid are learned and written, and whether the daemon is the one of the record is decided by the `status` read-back (pid and settings), not by the listing.
3. One working directory rule. `resolvedCacheRoot(deps)` (create when missing, then `realpathSync`, failures `internal`) is the line `prepare` used; `startSession` and `runTool` both call it, and every call of `runTool` (status before, the relaunch, the tool call, status after) runs there. `startSession` resolves the path so that a cache root given through a link is compared and used where it lies; the relaunch has the same reason.

Tests whose expectation changed in attempt 2, each named here: "acceptance 2: status says no daemon runs" (the record's `browsers` is now `[DAEMON, B1]`, was `[B1]`); "acceptance 8: a listing after the call that fails while status reports a replacement" (now also asserts the listing detail; its name says the failed listing ends the run); "acceptance 14: an interrupt during the tool call" (`browsers` at the stop is `[DAEMON, B1]`, was `[B1, DAEMON]`: the old daemon is written before the probe listings). The acceptance 14 change was made after the RED commit; on 648101bc it fails too.

| Repair | Tests | Result |
| --- | --- | --- |
| 1 | "R20: after a relaunch that succeeds ..." (daemon NEW, browsers `[{ pid: DAEMON, startMs: null }]`), "R20: a stopSession after a relaunch, with the old daemon pid still listed, keeps the record and names that pid", "R20: ... gone from the listing, removes the record", "R20: a second relaunch keeps both earlier daemon pids in browsers, each once", "R20: a relaunch whose record already holds the old daemon pid in browsers does not add it again", "R20: a relaunch whose write of the new daemon fails hands the old daemon pid to the stop ..." | pass |
| 2 | "acceptance 8: a listing after the call that fails ...", "a listing after a tool call that succeeded answers text ...", "a listing after a tool call that succeeded throws ...", "a listing during a relaunch that fails ...", "a listing after the call that succeeds without a row of the daemon ..." | pass |
| 3 | "a cache root given through a link: every call of a relaunch and of the tool call runs in the resolved cache root" | pass |

### Acceptance

| Item | Tests (prefix of the name in `tests/infra/web-devtools-run.test.ts`) | Result |
| --- | --- | --- |
| 1 | "acceptance 1: a call with the tool stop", "acceptance 1: a call with the argument --workspace=/" | pass |
| 2 | "acceptance 2: status says no daemon runs" (complete sequence and argv: status, start with `launchArgs`, status, probe of the pid, two probe calls each with a listing, the tool call; every call runs the record's bin, no npm), "acceptance 2: a launched daemon is accepted as startSession accepts one" (version), "acceptance 2: a launched daemon whose probe finds the patterns not enforced" | pass |
| 3 | "acceptance 3: a valid call reaches the tool" (argv, cwd, bound 150000 ms, output, `{ pid, startMs: null }`), "acceptance 3: a browser the record holds already" | pass |
| 4 | "acceptance 4: ... under another pid" (pid in the identity: listed until listing 3, held at listing 2), "... --viaCli only", "... a record with no daemon", "... exits 1 while it says no daemon runs", "... exits 0 with a signal ...", "... cannot be parsed" | pass |
| 5 | "acceptance 5: ... reports --viaCli under another pid" (record at the stop's first call holds it), "acceptance 5: ... the settings of the record under another pid" | pass |
| 6 | "acceptance 6: a status after the call whose socket= value lacks the session id" (the foreign pid stays listed and the record goes) | pass |
| 7 | "acceptance 7: ... fails (exit 1) while it names a pid", "... exits 0 with a signal while it names a pid", "... cannot be parsed (no args= line)", "... exits 1 while its output names the daemon and settings of the record", "... exits 0 with a signal while its output names ...", "acceptance 7: ... every status of the stop fails too" (record stays) | pass |
| 8 | "acceptance 8: after the call the reported pid and the descendants ...", "acceptance 8: a listing after the call that fails ...", "acceptance 8: a tool call that fails after browsers were found" | pass |
| 9 | "acceptance 9: two concurrent runTool calls of one session" | pass |
| 10 | "acceptance 10: a runTool that takes the lock first ...", "acceptance 10: a stopSession that takes the lock first ..." (the second caller starts from inside a runner call of the first) | pass |
| 11 | "acceptance 11: a tool call that exits with code 2", "... ends by a signal", "... exits 0 with a signal", "acceptance 11: a tool call that passes its bound" | pass |
| 12 | "acceptance 12: a tool call that passes its bound while the tool started a replacement" | pass |
| 13 | "acceptance 13: a pid that stays listed after the stop" (exact detail), "acceptance 13: a status that cannot be read in the stop and listings that fail" (exact detail) | pass |
| 14 | "acceptance 14: an interrupt during the tool call" (relaunch path; the record at the stop's first call equals the record at the tool call) | pass |
| 15 | "acceptance 15: a record write after the call that fails once" | pass |

`startSession` tests unchanged: `node --test tests/infra/web-devtools-start.test.ts tests/infra/web-devtools-allow-url.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-checks.test.ts` gave tests 771, pass 771, fail 0; none of these files is in the diff.

### Steps of the action (every awaited call inside the guard)

| Call | What it can learn | Line that keeps it |
| --- | --- | --- |
| `status` before the call | its pid when exit 0, no signal, running and the socket holds the session id (`reportedPid`) | `step(statusCall, (r) => reportedPid(r, record))` |
| `start` (relaunch, shared `launch`) | nothing | `step(() => runBin(... 'start' ...), () => [])` |
| `status` after the start | its pid as above | `step(..., (r) => reportedPid(r, record))` |
| `deps.probe(pid)` | nothing | `step(() => deps.probe(status.pid), () => [])` |
| probe calls 1 and 2 (`evaluate_script`) | nothing | `step(() => runBin(... 'evaluate_script' ...), () => [])` |
| listing after each probe call | descendants of the new daemon; a failed listing learns nothing and is held, the write still runs (attempt 4) | `step(() => listing(deps), (found) => (browsers = ...))` |
| the tool call | nothing | `step(() => runBin(deps, binFile, [tool, ...args, '--sessionId', sessionId], ...), () => [])` |
| `status` after the call | its pid as above; a call that rejects is held as `{ error }` and learns nothing, so only an interrupt ends the gathering | `step(() => statusCall().then((value) => ({ value }), (error) => ({ error })), (s) => ('value' in s ? (reported = ...) : []))` |
| listing after the call | descendants of the recorded and of the reported daemon; a failed listing learns nothing and is held | `const rows = await step(() => listing(deps), (m) => (found = ...))` |

`deps.now()` before the relaunch and `probeAddress` are synchronous and are not steps.

### Endings of the added code

| Ending | Identity holds | Record holds it | Class | Tool output |
| --- | --- | --- | --- | --- |
| `refuseToolArgs` throws | no identity, no lock | unchanged | refused | none (no call) |
| `locked`: bad session id, lock wait passed, lock store fails | no identity | unchanged | refused / timeout / internal | none |
| `readRecord` throws | no identity | unchanged | internal | none |
| no record | no identity | none | refused | none |
| status before rejects (`runBin`) | nothing learned | the record's pids | its class (timeout, tool-failed, internal), then the stop | none |
| status before exits non-zero or with a signal | nothing learned | the record's pids | daemon-unreachable, then the stop | none |
| mismatch before the call | the reported pid when the socket is the session's | the stop writes it | daemon-unreachable, then the stop | none |
| `probeAddress` throws | nothing new | the record's pids | refused, then the stop | none |
| any ending of `launch` before the probe | what its steps learned | the daemon it wrote | the class `startSession` gives, then the stop | none |
| after a probe call, `decideReceiptFirst` (attempt 4) | what the listing learned | yes, unless the write failed (then the stop writes it) | the first that holds: probe exit code, probe signal (tool-failed); listing failed (daemon-unreachable); write failed (internal); output not as required (chrome-missing); then the stop | none |
| the tool call rejects (bound, spawn) | as before the call | yes | timeout / tool-failed / internal, then the stop (its status finds a replacement) | none |
| interrupt at any step | what that step and earlier steps learned | no write after it | the interrupt's error, then the stop | none |
| `resolvedCacheRoot` throws | nothing learned | the record's pids | internal, inside the guard, then the stop | none |
| after the call, `decideAfterCall` (attempt 3): every ending below leaves only after status, the listing and the write ran | what status and the listing learned | yes, unless the write failed (then the stop writes it) | the first that holds, in this order | none |
| 1. tool exit code not 0 | as above | as above | tool-failed, then the stop | none |
| 2. tool signal | as above | as above | tool-failed, then the stop | none |
| 3. status call rejected (bound, spawn) | descendants of the recorded daemon | as above | its own class (timeout, tool-failed, internal), then the stop | none |
| 4. status exit code not 0, 5. status signal | descendants of the recorded daemon | as above | daemon-unreachable, then the stop | none |
| 6. listing failed or unreadable | reported pid | as above | daemon-unreachable, then the stop | none |
| 7. record write failed | reported pid and descendants | no | internal (the error of `internal()`), then the stop | none |
| 8. status not running, other socket, other arguments, unreadable (`verifyLaunch`) | reported pid when the socket is the session's, and descendants | yes | daemon-unreachable, then the stop | none |
| 9. status reports another pid | that pid and descendants | yes | daemon-unreachable, then the stop | none |
| `return r.stdout` | all learned | yes | none | the standard output, unchanged |

When the stop of the guard cannot confirm, the guard throws a new `WebError` with the class of the failure, the failure as cause and the groups of the stop; `runTool` adds nothing to it.

### Guard sweep

Each guard loosened in turn, then `node --test tests/infra/web-devtools-run.test.ts` (G21 also with the start, allow-url and guard files); the source was restored after each.

| Guard | Loosened form | Failing test |
| --- | --- | --- |
| G1 no record is refused | check removed | acceptance 10: a stopSession that takes the lock first |
| G2 status before: exit code | removed | acceptance 4: ... exits 1 while it says no daemon runs |
| G3 status before: signal | removed | acceptance 4: ... exits 0 with a signal while it says no daemon runs |
| G4 not running launches | `running !== true` launches | acceptance 4: ... cannot be parsed |
| G5 `seen.running !== true` before | equivalent: an unreadable status has no pid, so the pid check or `verifyLaunch` refuses it | none |
| G6 pid of the record before | removed | acceptance 4: ... under another pid; ... a record with no daemon |
| G7 `verifyLaunch` before | removed | acceptance 4: ... --viaCli only |
| G8 tool exit code | removed | acceptance 11: ... exits with code 2; acceptance 8: a tool call that fails |
| G9 tool signal | removed | acceptance 11: ... exits 0 with a signal |
| G10 status after: exit code | removed | acceptance 7: ... exits 1 while its output names the daemon |
| G11 status after: signal | removed | acceptance 7: ... exits 0 with a signal while its output names the daemon |
| G12 `after.running !== true` | equivalent: `verifyLaunch` returns no match for a status that is not running | none |
| G13 `verifyLaunch` after | removed | acceptance 5: ... reports --viaCli under another pid |
| G14 pid of the record after | removed | acceptance 5: ... the settings of the record under another pid |
| G15 each pid once in the write | no dedupe | acceptance 3: a valid call reaches the tool |
| G16 only pids the record lacks | filter removed | acceptance 2: status says no daemon runs; acceptance 3 |
| G17 a failed listing learns nothing | `rows!` | acceptance 8: a listing after the call that fails |
| G18 descendants of the reported daemon | root dropped | acceptance 8: after the call the reported pid |
| G19 descendants of the recorded daemon | root dropped | acceptance 8: after the call the reported pid |
| G20 reported pid written | dropped from the write | acceptance 5: ... --viaCli; acceptance 8 |
| G21 launch write: the record's daemon unchanged | `false` | web-devtools-start: a record that already names a daemon at the update after the launch is internal and keeps that daemon |
| G22 `refuseToolArgs` first | removed | both acceptance 1 tests |
| G23 write before the checks | write moved after the checks | acceptance 5: ... --viaCli; acceptance 8 |
| N1 old daemon moved into browsers (attempt 2) | not moved | acceptance 2: status says no daemon runs; R20: after a relaunch that succeeds; R20: a stopSession ... still listed (6 tests) |
| N2 unless `browsers` holds it already | check removed | R20: a relaunch whose record already holds the old daemon pid |
| N3 only when the record named a daemon | check removed (start tests run too) | 81 tests, first: allow-url acceptance 1 (a start fails on a null daemon) |
| N4 a failed listing after the call ends the run | check removed | acceptance 8: a listing after the call that fails; both "a listing after a tool call that succeeded" tests |
| N5 the listing check after the write | moved before the write | acceptance 8: a listing after the call that fails (the replacement is not in the record) |
| N6 every call of `runTool` in the resolved cache root | `deps.cacheRoot` | a cache root given through a link |
| P1 the tool receipt before the listing failure (attempt 3) | listing check moved first | F1: a tool call that exits 2 and then listing (5 tests) |
| P2 the tool receipt before the write failure | write check moved first | F1: a tool call that exits 2 and then write (6 tests) |
| P3 the tool receipt before a status call that rejected | status error moved first | F1: a tool call that exits 2 and then status-bound (3 tests) |
| P4 status exit code and signal before the listing | moved after the write check | F1: after a tool call that succeeded, status-exit and listing |
| P5 the listing before the write | write check moved before it | F1: after a tool call that succeeded, listing and write |
| P6 a status call that rejected is thrown | removed | F1: after a tool call that succeeded, status-bound and listing (3 tests) |
| P7 a status call that rejected is held, the listing still runs | rejection not caught | F1: a tool call that exits 2 and then status-bound (6 tests) |
| P8 a write failure is thrown | removed | acceptance 15; F1: after a tool call that succeeded, unparsed and write (3 tests) |
| P9 a failed listing does not skip the write | write only when the listing was read | acceptance 8: a listing after the call that fails; F1: mismatch and listing |
| P10 a failed listing is thrown | removed | acceptance 8: a listing after the call that fails (6 tests) |
| Q1 the receipt before the held failures (attempt 4, `decideReceiptFirst`, both callers) | held failures moved first | F1: a tool call that exits 2 and then status-bound (32 tests) |
| Q2 receipt: exit code | removed | allow-url acceptance 9: probe call 1 that exits 1 (24 tests) |
| Q3 receipt: signal | removed | allow-url acceptance 9: probe call 1 that exits 0 with a signal (21 tests) |
| Q4 held failures are thrown | loop removed | allow-url acceptance 10: a listing after a probe call that returns text (33 tests) |
| Q5 probe: the listing before the write | write held first | F1 round 2: on the relaunch path, probe call 1 with listing and write (4 tests) |
| Q6 probe: a failed listing is thrown | dropped from the held list | allow-url acceptance 10: a listing after a probe call that returns text (11 tests) |
| Q7 probe: a failed write is held | write thrown at once | F1 round 2: ... probe call 1 with exit and write (12 tests) |
| Q8 probe: a failed listing does not skip the write or the receipt | listing thrown before the write | F1 round 2: ... probe call 1 with exit and listing (12 tests) |
| Q9 probe: the output is read after the decision | output read first | allow-url acceptance 9: probe call 2 that exits 1 (19 tests) |
| Q10 after the call: the status before the listing | listing held first | F1: after a tool call that succeeded, status-bound and listing (2 tests) |
| Q11 after the call: the listing before the write | write held first | F1: after a tool call that succeeded, listing and write |
| Q12 after the call: status exit code held | removed | acceptance 7: a status after the call that exits 1 while its output names the daemon (3 tests) |
| Q13 after the call: status signal held | removed | acceptance 7: a status after the call that exits 0 with a signal while its output names the daemon |

The P rows of attempt 3 loosened the same order before it moved into `decideReceiptFirst`; Q1 and Q10 to Q13 loosen it in its new place.

### Requirements and Design read against the code

- R17: a `status` that reports no daemon running calls `launch` with `launchArgs(record)`, the record's bin, its patterns and its version check, before the tool call.
- R18: a daemon after the call with another socket, other arguments or another pid throws `daemon-unreachable` inside the guard; its pid is learned first; no output leaves.
- R19: `runTool` runs inside `locked` (the `recordLock` of `startSession` and `stopSession`); concurrent calls and a stop wait for it.
- Design 1: `refuseToolArgs(tool, args)` is the first line of `runTool`, before the lock.
- Design 2: `recordLock` on `<id>.op.json` with `STOP_LIMITS.lockWaitMs` (180000); no record is `refused`; the identity `{ record, pids: [] }` exists before `guardSession`; every awaited call is a step.
- Design 3: before the call, not running launches, accepts, writes the daemon and probes (shared `launch`); the record's daemon goes on; anything else is a mismatch.
- Design 4: the call argv is `<tool> <args...> --sessionId <id>` in the cache root with bound 150000 ms; then status, listing, write, and the checks in the order receipt, `verifyLaunch`, pid.
- Design 5: a mismatch, a failed status or unreadable output throws `daemon-unreachable`; a parsed status with the session's socket gives its pid whatever its arguments.
- Design 6: thrown errors keep their class; a failed write is `internal` through `internal()`; the guard runs `stopLocked` once and builds the error when the stop cannot confirm.

Shared with `startSession`: `launch` (now given the record's previous daemon, null for a start), `locked` (the lock wrapper moved out of `startSession`), `resolvedCacheRoot` (the line of `prepare`), `addBrowsers` (the browser write of the probe), `listingFailed` (the listing rule of the probe), `ended` and `settingsOf` (moved out of `launch`).

`src/` diff against main: 134 insertions, 21 deletions (155 lines; budget 185).
