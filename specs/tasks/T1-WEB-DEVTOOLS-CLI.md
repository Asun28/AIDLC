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

## PR summary

### What
Four commands run DevTools sessions from the CLI: `aidlc web devtools start`, `run`, `status` and `stop`. The handlers are in `src/delivery/web-devtools.ts`; `src/cli/main.ts` wires them.

### Why / Intent
The session functions of the earlier cards had no command. Spec R22 asks for a `status` that lists every record and makes no registry check.

### How / Behaviour
`start` checks the patterns first, then selects, installs and starts. `run` and `stop` print the version line of the record, read before the call. The tokens after the tool name of `run` reach the tool unread, and another dash-led token before it is refused.

### System impact
`startSession` and `runTool` now take an optional daemon probe, built from the process listing. Without it they use `deps.probe`, and the earlier tests pass unchanged.

### Security
Refusals of patterns, lifecycle tools, launch arguments and malformed session ids come before any process. SIGINT and SIGTERM stop the session as class `refused`. A status line replaces control characters with spaces.

### Tests and review
`tests/surface/web-devtools-cli.test.ts` has 69 tests over items 1 to 10 and the R3 findings of decisions 1 and 2. A guard sweep loosened 39 guards: 37 failed a named test and two are equivalent.

### Risk
An option of aidlc before the tool name, such as `--version`, is read by aidlc, and the tool does not run. The source diff is about 225 lines against a budget of 140.

### Ownership
The CLI layer of `aidlc web devtools`. The skill follows in T1-WEB-SKILL-DEVTOOLS.

### Docs
None in this card; docs follow in T1-WEB-DOCS. The change is recorded in `changelog.d/T1-WEB-DEVTOOLS-CLI.md`.

## Attempt evidence

Attempt 1 RED: commit 2238ec6d, `tests/surface/web-devtools-cli.test.ts`, failing with `SyntaxError: The requested module '../../src/delivery/web-devtools.ts' does not provide an export named 'devtools'` (the handler is missing on main). After RED, the cut-token test was replaced by a test at the wrapper with a known detail (the stop detail gave no cut at a fixed place), the 100-pid test reads a pid before the `...` of the first line, and the tests of the guard sweep were added.

### Attempt 3: R3 decision 2 (F1 again, P0)

RED: commit 4569f394 added the tests below; at that commit 21 of them fail for the right reason (`0.2.0` or the help printed, the tool run after `--` or `--bogus`, the deps built before the refusal). The three "--json before web" cases passed there already: the splitter of attempt 2 skipped a dash-led token before `web`. The tests of `-C<dir>`, of another devtools command and of the four flags before the tool were added after RED, for the sweep.

| Input form or failure path | Test (name prefix) | Result |
| --- | --- | --- |
| `--json` before `web`; tail `--version`, `--help`, `--json` | "R3 F1 (decision 2): through the CLI, with --json before web" (3) | tail reaches the tool |
| `--no-json` between `web` and `devtools`; same tails | "... with --no-json between web and devtools" (3) | tail reaches the tool |
| `--json` between `devtools` and `run`; same tails | "... with --json between devtools and run" (3) | tail reaches the tool |
| `-C <dir>` between `run` and the session; same tails | "... with -C <dir> between run and the session" (3) | tail reaches the tool |
| `--cwd=<dir>` between the session and the tool; same tails | "... with --cwd=<dir> between the session and the tool" (3) | tail reaches the tool |
| `-C<dir>` as one token before the tool | "... -C<dir> as one token" | tail reaches the tool |
| `--version`, `-V`, `--help`, `-h` before the tool | "... before the tool name is read by aidlc" (4) | aidlc prints its version or help, the tool does not run |
| an option aidlc does not know before the tool (`--bogus`) | "... an option the CLI does not know" | `web: refused:`, exit 1 |
| `--` before the tool | "... the -- separator" | `web: refused:`, exit 1 |
| another devtools command (`stop <id> extra --help`) | "... an argv of another devtools command" | left to Commander whole |
| `run` of `start`, `stop`, `status` | "R3 P0: run of the lifecycle tool ..." (3) | refused, no deps, no process call |
| `run` with `--workspace=/` or `-u` | "R3 P0: run with the launch argument", "R3 P0: run with the one-dash group" | refused, no deps, no process call |
| `run` or `stop` with a session id outside the UUID form | "R3 P0: run with a session id", "R3 P0: stop with a session id" | refused, no deps, no process call |
| `start` with the pattern `*` | "R3 P0: start with the pattern *" | refused, no deps, no process call |

In the CLI, git runs only inside `env.deps` and `env.workspace` (the lazy `ctx` of `runDevtools`); the P0 tests assert that neither is called and that the injected runner has no call. The `run` refusal of a session with no record still follows the deps: the state root comes from the repository lookup.

Repair guard sweep (each loosened, then `node --test tests/surface/web-devtools-cli.test.ts`, restored after):

| Guard | Loosened form | Failing test |
| --- | --- | --- |
| T1 `--json` skipped as a program option | removed from the set | the placements with `--json` (6) |
| T1b `--no-json` skipped | removed from the set | the placement between web and devtools (3) |
| T1c to T1f `--version`, `-V`, `--help`, `-h` skipped | each removed from the set | "... before the tool name is read by aidlc" for that flag |
| T2 `--cwd=<dir>` skipped | removed | the placement between the session and the tool (3) |
| T3 `-C<dir>` skipped | removed | "... -C<dir> as one token" |
| T4 another dash-led token is a refusal | skipped instead | "... the -- separator" (Commander still refuses `--bogus`) |
| T5 the operands start with `web devtools run` | check removed | "... an argv of another devtools command" |
| T6 the tool is the fifth operand | fourth | every split test |
| T7 the value of `-C` and `--cwd` skipped | skip removed | "... with -C <dir> between run and the session" |
| T8 the refusal is thrown in `main` | returns quietly | "... an option the CLI does not know", "... the -- separator" |
| T9 `refuseToolArgs` before the deps | removed | R3 P0 run tests (5) |
| T10 session id checked before the deps | removed | R3 P0 session id tests (2) |

### Attempt 3 receipts

DoD (`dod_command`) on the repaired source, exit 0: typecheck clean; `check:tree` 102 tests, 102 pass; card tests 773 tests, 773 pass, 0 fail, 0 skipped.

Item 11 on the repaired source (`npm run build && npm run bench -- --check`, exit 0; `dist/` not committed):

```
ok   hook.pre-bash        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 136/113  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.pre-edit        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 136/113  fsCalls 9/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.prompt          [dist] modules 115/110  depBytes 854k/853k  startFsCalls 136/113  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 258/258  | deps zod 854k
ok   hook.stop            [dist] modules 118/113  depBytes 854k/853k  startFsCalls 136/113  fsCalls 8/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.stop.200-goals  [dist] modules 118/113  depBytes 854k/853k  startFsCalls 136/113  fsCalls 208/409  fsBytesRead 310k/307k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   cli.start            [dist] modules 260/254  depBytes 1.27M/1.27M  startFsCalls 136/113  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet
```

### Attempt 2: R3 decision 1 (F1, F2)

RED: commit 47ba6cc7 added the tests below; three of the F1 cases failed there for a wrong reason (the bin script of the test had a raw line feed in a string). Commit a9d30452 corrected the script; at that commit all nine fail for the right reason (the CLI printed the version or the help, or the tool lacked the token; the run ended `web: internal: the session record is gone after the tool call`). The test with `-C` before `web` was added after RED, for the sweep of S2.

| Input form or failure path | Test (name prefix) | Result |
| --- | --- | --- |
| `--version` after the tool name | "R3 F1: through the CLI, --version" | reaches the tool |
| `--help` after the tool name | "R3 F1: through the CLI, --help" | reaches the tool |
| `--json` after the tool name | "R3 F1: through the CLI, --json" | reaches the tool |
| `--no-json` after the tool name | "R3 F1: through the CLI, --no-json" | reaches the tool |
| `--cwd <dir>` after the tool name | "R3 F1: through the CLI, --cwd" | reaches the tool |
| `-V`, `-h`, `-C <dir>` after the tool name | "R3 F1: through the CLI, -V", "... -h", "... -C" | reach `refuseToolArgs`, refused as one-dash groups |
| `-C <dir>` before `web`, `--json` after the tool name | "R3 F1: through the CLI, with -C before web" | reaches the tool |
| `1 --url http://localhost:3000/` after the tool name | "acceptance 5: through the CLI" | reaches the tool |
| a stop removes the record after `runTool` released the lock | "R3 F2: a stop that removes the record" | exit 0, version line and output |
| `run` of a session with no record | "acceptance 10: aidlc web devtools run <id> start" | `web: refused:`, no process |

Repair guard sweep (each loosened, then `node --test tests/surface/web-devtools-cli.test.ts`, restored after):

| Guard | Loosened form | Failing test |
| --- | --- | --- |
| S1 `run` takes the tokens split off by `main` | Commander's `args` used | acceptance 5 through the CLI and the R3 F1 tests (10 tests) |
| S2 the `-C` value before `web` is skipped | skip removed | R3 F1: through the CLI, with -C before web |
| S3 `run` of a session with no record is refused before the call | check removed | acceptance 10 |

Removed by the repair: G17 (the read of the record after `runTool`) and G23 (`allowUnknownOption`, `passThroughOptions` and positional options on the group), which no longer exist.

DoD and item 11 of attempt 2: under "Attempt 2 receipts", superseded by "Attempt 3 receipts".

### Acceptance

| Item | Test (name prefix in `tests/surface/web-devtools-cli.test.ts`) or command | Result |
| --- | --- | --- |
| 1 | "acceptance 1: status prints a live, an ended and a daemon-less record", "acceptance 1: a status line holds no control character" | pass |
| 2 | "acceptance 2: status with no record prints no devtools sessions", "acceptance 2: status with a listing that cannot be read" | pass |
| 3 | "acceptance 3: start selects, installs, checks the bin" (bin, workspace, patterns, output), "acceptance 3: start with a bin outside its package", "acceptance 3: start with a bin that is a directory" | pass |
| 4 | "acceptance 4: start --allow-url * is refused with no runner call" | pass |
| 5 | "acceptance 5: run prints the version line of the record with no npm call", "acceptance 5: through the CLI, run passes 1 --url http://localhost:3000/" (`runCliInProcess`, a bin script that prints its argv) | pass |
| 6 | "acceptance 6: stop prints the version line of the record", "acceptance 6: stop of a record with no daemon", "acceptance 6: stop of a session with no record is refused" (no npm call in any) | pass |
| 7 | "acceptance 7: a failed stop of 100 pids", "acceptance 7: a token cut by the failure line", "acceptance 7: a detail of exactly 300 characters", "acceptance 7: a cut at a space", "acceptance 7: a detail with no space" | pass |
| 8 | "acceptance 8: SIGINT during start", "acceptance 8: SIGTERM during start", "acceptance 8: SIGINT during run", "acceptance 8: an interrupt whose stop cannot confirm", "acceptance 8: a start with no interrupt removes its listener" | pass |
| 9 | "acceptance 9: on an injected linux platform", "acceptance 9: a listing that fails", "acceptance 9: a row without a start time", "acceptance 9: a listing without the pid"; the files of the earlier cards in the DoD pass with no change | pass |
| 10 | "acceptance 10: aidlc web devtools run <id> start exits 1 with web: refused" | pass |
| 11 | `npm run build && npm run bench -- --check`, output below | exit 0 |

DoD (`dod_command`), exit 0: typecheck clean; `check:tree` 102 tests, 102 pass; card tests 732 tests, 732 pass, 0 fail, 0 skipped.

Item 11 output of attempt 1 (`npm run build && npm run bench -- --check`, exit 0; superseded by "Attempt 3 receipts"):

```
ok   hook.pre-bash        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 136/113  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.pre-edit        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 136/113  fsCalls 9/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.prompt          [dist] modules 115/110  depBytes 854k/853k  startFsCalls 136/113  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 258/258  | deps zod 854k
ok   hook.stop            [dist] modules 118/113  depBytes 854k/853k  startFsCalls 136/113  fsCalls 8/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.stop.200-goals  [dist] modules 118/113  depBytes 854k/853k  startFsCalls 136/113  fsCalls 208/409  fsBytesRead 310k/307k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   cli.start            [dist] modules 260/254  depBytes 1.27M/1.27M  startFsCalls 136/113  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet
```

### Guard sweep

Each guard loosened in turn, then `node --test tests/surface/web-devtools-cli.test.ts`; the source was restored after each.

| Guard | Loosened form | Failing test |
| --- | --- | --- |
| G1 rest only past 300 characters | `<` for `<=` | acceptance 7: a detail of exactly 300 characters |
| G2 back up only for a cut token | always back up | acceptance 7: a cut at a space repeats no token |
| G3 back up only when a space exists | check removed | acceptance 7: a detail with no space |
| G4 skip spaces at a line start | removed | acceptance 7: a cut at a space repeats no token |
| G5 line bound 200 | 400 | acceptance 7: a failed stop of 100 pids |
| G6 end a line before a token that does not fit | removed | acceptance 7: a failed stop of 100 pids |
| G7 `space > at` | `space >= at` | equivalent: `at` is never a space after the skip, so `space === at` cannot occur |
| G8 a failed listing gives no start time | made-up start time | acceptance 9: a listing that fails |
| G9 a row without a start time gives none | made-up start time | acceptance 9: a row without a start time |
| G10 an unlisted pid has ended | alive with a start time | acceptance 9: a listing without the pid |
| G11 the daemon probe reaches the session functions | not passed | acceptance 3 and acceptance 9 (5 tests) |
| G12 listeners removed when the action ends | removal removed | acceptance 8 (5 tests) |
| G13 bin inside its package | check removed | acceptance 3: start with a bin outside its package |
| G14 bin is a regular file | check removed | acceptance 3: start with a bin that is a directory |
| G15 bin value is a string | check removed | equivalent: `path.resolve` throws on a value that is not a string, and the catch gives the same `install-failed` |
| G16 patterns checked before anything else | checked after `selectVersion` | acceptance 4 |
| G17 `run`: record gone after the call | check removed | uncaught: the record would have to go between the return of `runTool` and the next synchronous read; the loosened form also ends with class `internal`, with another detail |
| G18 `stop`: no record is refused | check removed | acceptance 6: stop of a session with no record is refused |
| G19 `status`: no record before the listing | listing first | acceptance 2: status with no record ... reads no listing |
| G20 `status`: failed listing | prints nothing, exit 0 | acceptance 2: status with a listing that cannot be read |
| G21 `status`: live only when listed | always live | acceptance 1: status prints a live, an ended ... |
| G22 `status`: control characters replaced | not replaced | acceptance 1: a status line holds no control character |
| G23 `run`: `allowUnknownOption` and `passThroughOptions` | removed | acceptance 5: through the CLI |
| G24 `launch` uses the daemon probe | `deps.probe` | acceptance 3 and acceptance 9 (5 tests) |

### Attempt 2 receipts

DoD (`dod_command`) of attempt 2, exit 0 (superseded by "Attempt 3 receipts"): typecheck clean; `check:tree` 102 tests, 102 pass; card tests 742 tests, 742 pass, 0 fail, 0 skipped.

Item 11 output of attempt 2 (`npm run build && npm run bench -- --check`, exit 0; superseded by "Attempt 3 receipts"):

```
ok   hook.pre-bash        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 136/113  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.pre-edit        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 136/113  fsCalls 9/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.prompt          [dist] modules 115/110  depBytes 854k/853k  startFsCalls 136/113  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 258/258  | deps zod 854k
ok   hook.stop            [dist] modules 118/113  depBytes 854k/853k  startFsCalls 136/113  fsCalls 8/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.stop.200-goals  [dist] modules 118/113  depBytes 854k/853k  startFsCalls 136/113  fsCalls 208/409  fsBytesRead 310k/307k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   cli.start            [dist] modules 260/254  depBytes 1.27M/1.27M  startFsCalls 136/113  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet
```
