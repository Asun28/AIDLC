---
id: T1-WEB-DEVTOOLS-CLI
title: "aidlc web devtools start, run, status and stop on the CLI, with --allow-url on start, the version line from the ownership record, and a status that lists every record and starts no registry check"
status: todo
branch: T1-WEB-DEVTOOLS-CLI
worktree: D:\wt\AIDLC\T1-WEB-DEVTOOLS-CLI
plan_ref: plans/web-platform-tools.md#order-of-work
allow_paths:
  - src/cli/main.ts
  - src/delivery/web-devtools.ts
  - tests/surface/web-devtools-cli.test.ts
  - changelog.d/T1-WEB-DEVTOOLS-CLI.md
  - specs/tasks/T1-WEB-DEVTOOLS-CLI.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/web-devtools-cli.test.ts tests/infra/web-devtools-run.test.ts tests/surface/web-guidance.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R22. WHEN `aidlc web devtools status` runs, the command shall print each ownership record of the state directory with the live state of its daemon pid and start no registry check.
acceptance:
  - 1. `tests/surface/web-devtools-cli.test.ts`, new file: `status` with one record whose daemon pid is alive and one whose pid has ended prints two lines of the form `<session id> <version> pid <n> live|ended started <ISO time>`, no version line, and makes no npm call. RED on main: the handler is missing. [R22]
  - 2. `status` with no record prints one line that says so and exits with code 0. [R22]
  - 3. The `start` handler selects the version, installs it, starts the session with each `--allow-url` pattern, and prints the version line and `session <id>`. [R22]
  - 4. `start --allow-url` with a refused pattern (`*`) exits 1 with `web: refused:`, makes no runner call (no registry check, no install) and writes nothing under the state root or the cache root. [R22]
  - 5. The `run` handler passes `1 --url http://localhost:3000/` after the tool name `navigate_page` to `runTool` as three unchanged arguments, and prints the version line built from the version, selection state and check time of the ownership record, with no npm call, and then the tool output. [R22]
  - 6. The `stop` handler prints that version line from the record, read before the stop, and then `stopped <id> daemon <pid> browser <pids|none>`, with the registry unreachable; a stop that ends with class `daemon-unreachable` prints its failure line and exits 1; when the detail is longer than the 300 characters `failureLine` keeps, the rest of it follows on lines of at most 200 characters split at spaces, so that every pid the detail names is printed (one test with a detail of 100 pids). The same holds for a `start` or a `run` whose failure names pids that stay. [R22]
  - 7. An interrupt signal during `start` and during `run` reaches the `deliver` of the guard as a `WebError` of class `refused` with the detail `interrupted by SIGINT` (one test each, through the injected signal source, and one for SIGTERM); the command prints `web: refused: interrupted by SIGINT`, exits 1, and the listener is removed when the action ends, also when it ends without an interrupt. [R22]
  - 8. On an injected `linux` platform the `start` handler completes: the session functions get their process probe from the process listing, which gives a start time on every platform, while the probe of `webDeps` gives none off win32 and serves the locks only. [R22]
  - 9. Through `runCliInProcess`: `web devtools run <id> start` exits 1 with `web: refused:` on standard error and no line that starts `aidlc:`. [R22]
  - 10. The attempt evidence holds the output of `npm run build && npm run bench -- --check`, inside the ceilings of `bench/baseline.json` (reviewer-verified). [R22]
depends_on: [T1-WEB-DEVTOOLS-RUN, T1-WEB-GUIDANCE-CMD]
budget: 140
tdd: true
forbid:
  - "network"
  - "a new package dependency"
  - "a configuration key"
  - "a change to the DoD or to the R2 R3 or SHIP gates or to REVIEW.md"
non_goals:
  - "new behaviour in the session functions"
  - "a `stop --all` form"
  - "the web-devtools skill (T1-WEB-SKILL-DEVTOOLS)"
hygiene: "Main at c56da31c. Plus the cards before it. The `web` group, the dynamic import and `webAction` come from T1-WEB-GUIDANCE-CMD; `bench/baseline.json:81-92` and the CI bench check apply as there. Spec R10 asks the version line of every command that runs a package bin: `start`, `run` and `stop` print it, `run` and `stop` from the record so they need no registry (Codex finding 9), and `status` runs no bin and prints none. Arguments after the tool name must reach `runTool` unparsed: commander passes unknown options through only when the command allows it (`allowUnknownOption` with `passThroughOptions`, or a `--` separator); the test of item 4 proves the form chosen. try/catch: each action runs in `webAction`, which prints `failureLine` of any error and sets exit code 1. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`. Card text reviewed by Codex gpt-6-astra on 2026-11-29 (read-only, 9 must findings, all applied) before any run. Second and third pass of that review on 2026-11-30 (6 more must findings on the DevTools cards, then 1 on the probe address, all applied) before this card started."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-CLI

## Deliverable
The four `aidlc web devtools` commands on top of `selectVersion`, `ensureInstall`, `startSession`, `runTool` and `stopSession`, and `listSessions` for `status`.

## Design
- `start [--allow-url <pattern>]...`: `checkAllowUrlPatterns` on the patterns first, before any process or record; then `selectVersion`, `ensureInstall`, `startSession` with the worktree root as the workspace and the patterns; prints the version line and `session <id>`.
- The session functions take a process probe built from `listProcesses` (alive, and the start time of the row on every platform): `startSession` compares that start with the start date `status` reports, and the probe of the locks gives no start time off win32 (T1-WEB-GUIDANCE-CMD, R3 decision 2).
- `run <session> <tool> [args...]`: `runTool`; prints the version line from the record and the tool output.
- `status`: one line per record of `<state>/web/devtools/`, `<session id> <version> pid <n> live|ended started <ISO time>`, from the record and the process listing only.
- `stop <session>`: reads the record for the version line, then `stopSession`; prints `stopped <id> daemon <pid> browser <pids|none>`, or the failure line of a stop that could not confirm, followed by the rest of a detail that `failureLine` cut, so that no pid is lost (T1-WEB-DEVTOOLS-STOP, R3 decision 4: the stop names every pid and the CLI decides how a long list is printed).
- `start` and `run` pass an `onInterrupt` in the deps of the session functions (`GuardDeps.onInterrupt`, T1-WEB-DEVTOOLS-GUARD): it listens for SIGINT and SIGTERM of the process and calls `deliver` with a `WebError` of class `refused` and the detail `interrupted by <signal name>`; the handler removes the listener when the action ends. The error is a `WebError` because the guard keeps the class of a failure only for one, when its stop cannot confirm; no twelfth class is added.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/web-devtools-cli.test.ts tests/infra/web-devtools-run.test.ts tests/surface/web-guidance.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
