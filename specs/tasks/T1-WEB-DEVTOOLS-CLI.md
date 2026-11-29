---
id: T1-WEB-DEVTOOLS-CLI
title: "aidlc web devtools start, run, status and stop on the CLI, where status lists every ownership record with the live state of its pid and starts no registry check"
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
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/web-devtools-cli.test.ts tests/infra/web-devtools-run.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R22. WHEN `aidlc web devtools status` runs, the command shall print each ownership record of the state directory with the live state of its daemon pid and start no registry check.
acceptance:
  - 1. `tests/surface/web-devtools-cli.test.ts`, new file: `status` with one record whose daemon pid is alive and one whose pid has ended prints two lines of the form `<session id> <version> pid <n> live|ended started <ISO time>` and makes no npm call. RED on main: the handler is missing. [R22]
  - 2. `status` with no record prints one line that says so and exits with code 0. [R22]
  - 3. The `start` handler selects the version, installs it, starts the session, and prints the version line and `session <id>`. [R22]
  - 4. The `run` handler passes `--pageId 1` after the tool name to `runTool` as two unchanged arguments and prints the version line and the tool output. [R22]
  - 5. The `stop` handler prints `stopped <id> daemon <pid> browser <pids|none> killed <pids|none>`. [R22]
  - 6. Through `runCliInProcess`: `web devtools run <id> start` exits 1 with `web: refused:` on standard error. [R22]
  - 7. The attempt evidence holds the output of `npm run build && npm run bench -- --check`, inside the ceilings of `bench/baseline.json` (reviewer-verified). [R22]
depends_on: [T1-WEB-DEVTOOLS-RUN, T1-WEB-GUIDANCE-CMD]
budget: 120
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
hygiene: "Main at 126f485c plus the cards before it. The `web` group and the dynamic import come from T1-WEB-GUIDANCE-CMD; `bench/baseline.json:81-92` and the CI bench check apply as there. Arguments after the tool name must reach `runTool` unparsed: commander passes unknown options through only when the command allows it (`allowUnknownOption` with `passThroughOptions`, or a `--` separator); the test of item 4 proves the form chosen. try/catch: each action catches only `WebError` (prints `failureLine`, exit code 1); any other error is rethrown. Spec `specs/web-platform-tools.md`, plan `plans/web-platform-tools.md` (Defaults, Locks), intent `intent/web-platform-tools.md`."
doc_sync: none in this card; through T1-WEB-DOCS
---

# T1-WEB-DEVTOOLS-CLI

## Deliverable
The four `aidlc web devtools` commands on top of `selectVersion`, `ensureInstall`, `startSession`, `runTool` and `stopSession`, and `listSessions` for `status`.

## Design
- `start`: `selectVersion`, `ensureInstall`, `startSession` with the worktree root as the workspace; prints the version line and `session <id>`.
- `run <session> <tool> [args...]`: `runTool`; prints the version line with the version of the record and the tool output.
- `status`: one line per record of `<state>/web/devtools/`, `<session id> <version> pid <n> live|ended started <ISO time>`, from the record and the process listing only.
- `stop <session>`: `stopSession`; prints `stopped <id> daemon <pid> browser <pids|none> killed <pids|none>`.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/web-devtools-cli.test.ts tests/infra/web-devtools-run.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
