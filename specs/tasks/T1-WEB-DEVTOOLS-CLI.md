---
id: T1-WEB-DEVTOOLS-CLI
title: "aidlc web devtools start, run, status and stop on the CLI, with --allow-url on start, the version line from the ownership record, and a status that lists every record and starts no registry check"
status: merged
branch: T1-WEB-DEVTOOLS-CLI
worktree: D:\wt\AIDLC\T1-WEB-DEVTOOLS-CLI
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/cli/main.ts
  - src/delivery/web-devtools.ts
  - tests/surface/web-devtools-cli.test.ts
  - changelog.d/T1-WEB-DEVTOOLS-CLI.md
  - specs/tasks/T1-WEB-DEVTOOLS-CLI.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/web-devtools-cli.test.ts tests/infra/web-devtools-run.test.ts tests/infra/web-devtools-allow-url.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/web-guidance.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R22. WHEN `aidlc web devtools status` runs, the command shall print each ownership record of the state directory with the live state of its daemon pid and start no registry check.
acceptance:
  - 1. `tests/surface/web-devtools-cli.test.ts`, new file: `status` with one record whose daemon pid is listed, one whose pid is not listed and one whose daemon is null prints three lines: `<session id> <version> pid <n> live started <startedAt>`, the same with `ended`, and `<session id> <version> pid none unknown started <startedAt>`; it prints no version line and makes no npm call. `live` says that a process with that pid is listed, not that it is the daemon. RED on main: the handler is missing. [R22]
  - 2. `status` with no record prints exactly `no devtools sessions` and a line break and exits with code 0. `status` with a process listing that cannot be read prints no record line and ends with class `daemon-unreachable`. [R22]
  - 3. The `start` handler builds its deps from `webDeps` with the state root of the repository, selects the version, installs it, finds and checks the installed `chrome-devtools` bin, and starts the session with the selection, the bin file, the worktree root as the workspace, the user name and uid of `os.userInfo()` and the `--allow-url` patterns of the caller only; it prints the version line and `session <id>`. [R22]
  - 4. `start --allow-url` with a refused pattern (`*`) exits 1 with `web: refused:`, makes no runner call (no registry check, no install) and writes nothing under the state root or the cache root. [R22]
  - 5. The `run` handler passes `1 --url http://localhost:3000/` after the tool name `navigate_page` to `runTool` as three unchanged arguments, with no `--` separator and with tokens that look like options kept in their order (through `runCliInProcess`); it prints the version line built from the version, selection state and check time of the ownership record, with no npm call, and then the tool output. [R22]
  - 6. The `stop` handler prints that version line from the record, read before the stop, and then `stopped <id> daemon <pids|none> browser <pids|none>` from the two arrays of the result, with the registry unreachable. [R22]
  - 7. A failure of `start`, `run` or `stop` prints its failure line and exits 1. When the detail is longer than `failureLine` keeps, the rest follows on lines of at most 200 characters that hold only what the detail holds; a token cut at a boundary is repeated whole on the next line, and every pid of the detail is printed whole (one test with a detail of 100 pids). [R22]
  - 8. An interrupt signal during `start` and during `run` reaches the `deliver` of the guard as a `WebError` of class `refused` with the detail `interrupted by <signal name>` (one test each for SIGINT through the injected signal source, and one for SIGTERM). When the stop after it confirms, the command prints exactly `web: refused: interrupted by SIGINT` and exits 1; when it cannot, the output also holds the detail of the stop. The listener is removed when the action ends, also when it ends without an interrupt. [R22]
  - 9. The session functions take the probe of the daemon apart from the probe of the locks: the handlers give them a probe built from `listProcesses` with the platform and the clock of the deps, which gives a start time on every platform, and `webDeps().probe` keeps serving the locks. On an injected `linux` platform the `start` handler completes. A listing that fails, and a row without a start time, give no start time and never a made-up one, and the start then ends with class `daemon-unreachable`. Without that probe the session functions use `deps.probe` as before, and the tests of the earlier cards pass unchanged. [R22]
  - 10. Through `runCliInProcess`: `web devtools run <id> start` exits 1 with `web: refused:` on standard error and no line that starts `aidlc:`. [R22]
  - 11. The attempt evidence holds the output of `npm run build && npm run bench -- --check`, inside the ceilings of `bench/baseline.json` (reviewer-verified). [R22]
depends_on: [T1-WEB-DEVTOOLS-RUN, T1-WEB-GUIDANCE-CMD]
budget: 140
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "new behaviour in the session functions beyond the probe of the daemon they take"
  - "a `stop --all` form"
  - "the web-devtools skill (T1-WEB-SKILL-DEVTOOLS)"
hygiene: "Main at c56da31c. Plus the cards before it. The `web` group, the dynamic import and `webAction` come from T1-WEB-GUIDANCE-CMD; `bench/baseline.json:81-92` and the CI bench check apply as there. Spec R10 asks the version line of every command that runs a package bin: `start`, `run` and `stop` print it, `run` and `stop` from the record so they need no registry (Codex finding 9), and `status` runs no bin and prints none. Arguments after the tool name must reach `runTool` unparsed and with no `--` separator: commander passes unknown options through only when the command allows it (`allowUnknownOption` with `passThroughOptions`); the test of item 5 proves it. `startSession` checks the daemon and takes the session lock through one `deps.probe`, and the probe of `webDeps` gives no start time off win32 (T1-WEB-GUIDANCE-CMD, R3 decision 2), so a start would fail there: this card gives the session functions a probe of the daemon of their own. `failureLine` cuts a detail at 300 characters and the stop names every pid in its detail (T1-WEB-DEVTOOLS-STOP, R3 decision 4), so the DevTools commands print what the cut left. The guard keeps the class of a failure only for a `WebError` when its stop cannot confirm (T1-WEB-DEVTOOLS-GUARD, R3 decision 2), so an interrupt is delivered as one, of class `refused`, and no twelfth class is added. The text of this card was checked against the merged code before its start (round 10 of the card review, 7 must findings, all applied). try/catch: each action runs in the wrapper of the DevTools commands, which prints the failure and sets exit code 1; nothing is swallowed. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run. Second and third pass of that review on 2026-11-30 (6 more must findings on the DevTools cards, then 1 on the probe address, all applied) before this card started."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-CLI

## Deliverable
The four `aidlc web devtools` commands on top of `selectVersion`, `ensureInstall`, `startSession`, `runTool` and `stopSession`, and `listSessions` for `status`.

## Design
- Each action loads the adapter inside the action, as the guidance commands do, and runs in a wrapper for the DevTools commands, in `src/cli/main.ts` or `src/delivery/web-devtools.ts`: it prints `failureLine` of an error, then the rest of a detail that line cut, on lines of at most 200 characters with a cut token repeated whole, and sets exit code 1.
- `start [--allow-url <pattern>]...`: `checkAllowUrlPatterns` on the patterns first, before any process or record; then deps from `webDeps` with the state root of the repository, `selectVersion`, `ensureInstall`, the installed bin found and checked as `startSession` requires, and `startSession` with the selection, the bin file, the worktree root as the workspace, the user name and uid of `os.userInfo()` and the patterns of the caller; prints the version line and `session <id>`.
- The probe of the daemon: `startSession` and `runTool` take it apart from `deps.probe`, which stays the probe of the session lock. The handlers build it from `listProcesses` with the platform and the clock of the deps: alive when a row has the pid, with the start time of that row. A listing that fails or a row without a start time gives no start time.
- `run <session> <tool> [args...]`: everything after the tool name reaches `runTool` as arguments, in order and with no `--` separator; prints the version line from the record and the tool output.
- `status`: one line per record of `<state>/web/devtools/`, from the record and one process listing: `<session id> <version> pid <n> live|ended started <startedAt>`, or `pid none unknown` for a record without a daemon; `no devtools sessions` when there is none; a listing that cannot be read ends the command with class `daemon-unreachable`.
- `stop <session>`: reads the record for the version line, then `stopSession`; prints `stopped <id> daemon <pids|none> browser <pids|none>` from the two arrays of the result. `daemonEnded` of the result says that the first `status` found no daemon; it is not printed as a result of the cleanup.
- `start` and `run` pass an `onInterrupt` in the deps of the session functions (`GuardDeps.onInterrupt`, T1-WEB-DEVTOOLS-GUARD): it listens for SIGINT and SIGTERM of the process and calls `deliver` with a `WebError` of class `refused` and the detail `interrupted by <signal name>`; the handler removes the listener when the action ends.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/web-devtools-cli.test.ts tests/infra/web-devtools-run.test.ts tests/infra/web-devtools-allow-url.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-start.test.ts tests/surface/web-guidance.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
