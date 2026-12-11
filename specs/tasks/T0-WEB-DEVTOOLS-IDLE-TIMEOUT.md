---
id: T0-WEB-DEVTOOLS-IDLE-TIMEOUT
title: "`aidlc web devtools run` refuses the launch option `idleTimeout` of chrome-devtools-mcp 1.15.0 before any process starts"
status: merged
branch: T0-WEB-DEVTOOLS-IDLE-TIMEOUT
worktree: D:\wt\AIDLC\T0-WEB-DEVTOOLS-IDLE-TIMEOUT
allow_paths:
  - src/delivery/web-devtools-checks.ts
  - tests/infra/web-devtools-checks.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-WEB-DEVTOOLS-IDLE-TIMEOUT.md
  - specs/tasks/T0-WEB-DEVTOOLS-IDLE-TIMEOUT.md
dod_command: npm run typecheck && node --test tests/infra/web-devtools-checks.test.ts tests/infra/web-devtools-run.test.ts tests/surface/web-devtools-cli.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a tool call argument names `idleTimeout` in a written form that `refuseToolArgs` refuses for the launch options of the base, `refuseToolArgs` shall refuse it with class `refused` and a detail that names `idleTimeout` and no value text.
  - R2. `LAUNCH_OPTIONS` shall hold `idleTimeout` beside every name of the base, and its comment shall name chrome-devtools-mcp 1.15.0 and the read date 2026-12-06.
  - R3. The paragraph `Sessions and the stop.` of `docs/OPERATIONS.md` shall state the four statements of section Doc text.
  - R4. `changelog.d/T0-WEB-DEVTOOLS-IDLE-TIMEOUT.md` shall state in one line that `aidlc web devtools run` refuses the launch option `idleTimeout`.
acceptance:
  - 1. `tests/infra/web-devtools-checks.test.ts`. `CARD_OPTIONS` gains `idleTimeout`, so the loop of acceptance 2 refuses `--idleTimeout` with a detail that names it, and the list test at `:34` passes. Fails on the base. [R1] [R2] [dod arm 2]
  - 2. Same file, new rows in the style of acceptance 3. `--idle-timeout`, `--idleTimeout=2s`, `--idle-timeout=90s`, `--no-idle-timeout` and `--IDLETIMEOUT` are refused, the detail names `idleTimeout`, and the detail of a form with a value holds neither `2s` nor `90s`. Fails on the base. [R1] [dod arm 2]
  - 3. Same file, new test. `--idleTimeoutMs`, a name that only starts with the option, passes on the base and after. [R1] [dod arm 2]
  - 4. RED receipt, raw TAP lines. On the base, items 1 and 2 fail and every other test of the file passes. [R1]
  - 5. Reviewer-verified against the diff. The paragraph `Sessions and the stop.` states (a) to (d) of section Doc text, and its other sentences and all five existing bullets stay byte-equal. The comment of `LAUNCH_OPTIONS` states R2. The changelog line states R4, and `tests/surface/changelog-fragments.test.ts` passes. [R2] [R3] [R4] [dod arm 2]
  - 6. `npm run typecheck`, which also runs `npm run check:tree`, exits 0, and `tests/infra/web-devtools-run.test.ts` and `tests/surface/web-devtools-cli.test.ts` pass with no line changed. [dod arm 1] [dod arm 2]
depends_on: []
budget: 40
tdd: true
forbid: [network, credentials]
non_goals:
  - "passing `--idleTimeout` when aidlc launches a session, a ceiling on the release `aidlc web` selects, and reading the option names from the installed package"
  - "the comments that name 1.14.0 for the short aliases, the daemon directory name and the status lines: a diff of the 1.14.0 and 1.15.0 packages on 2026-12-06 found each unchanged"
hygiene: "`refuseToolArgs` stays a behavioural check: the new rows call it and assert the class and the detail. Overlap, main 4a3da522: `docs/OPERATIONS.md` is in the allow_paths of 22 active todo cards; run apart from each. No other active todo card names `src/delivery/web-devtools-checks.ts`."
doc_sync: required
---

# T0-WEB-DEVTOOLS-IDLE-TIMEOUT

## Deliverable
`aidlc web devtools run` refuses `--idleTimeout` in a tool call with `web: refused` before any process starts. `docs/OPERATIONS.md` states that aidlc passes no idle timeout.

## Why
`aidlc web` runs the newest release of chrome-devtools-mcp, which is 1.15.0 since 2026-12-02. That release adds one launch option, `idleTimeout`, off unless passed. `LAUNCH_OPTIONS` (`src/delivery/web-devtools-checks.ts:12`) holds the names of 1.14.0, read on 2026-11-30.

Measured on 2026-12-06 on Windows, against 1.15.0, in a scratch repository with its own state directory:

| Command | Result |
|---|---|
| `aidlc web devtools start` | `session <id>`, exit 0 |
| `run <id> list_pages` | the page list, exit 0 |
| `run <id> list_pages --headless` | `web: refused: the argument names the launch option headless, which aidlc fixes` |
| `run <id> list_pages --idleTimeout=2s` | `web: tool-failed: the tool call exited 1` |
| `status`, after the last row | `no devtools sessions` |

An option of the list costs nothing. The one option outside it reaches the tool, fails there, and the guard stops the session and removes its record. No process of the session was left.

Claude and Codex gpt-6-astra agreed this card on 2026-12-06 (`_local/upstream-refresh-consensus/`, not tracked).

## Doc text
R3 and acceptance 5. The paragraph `Sessions and the stop.` of `docs/OPERATIONS.md` (line 951 on main 4a3da522) states, in place of its first sentence:

(a) aidlc passes no `--idleTimeout` when it launches a session.
(b) The option exists from chrome-devtools-mcp 1.15.0 and is off unless passed.
(c) A session therefore stays, with its daemon and browser, until `aidlc web devtools stop <session>` stops it, and `status` lists it until then.
(d) `aidlc web devtools run` refuses `--idleTimeout` in a tool call, as it refuses every launch option.

## Budget
Added plus deleted lines of the lane outside this card file.

| Part | Lines |
|---|---|
| `src/delivery/web-devtools-checks.ts`: the comment line and one list line, each replaced | 4 |
| `tests/infra/web-devtools-checks.test.ts`: `CARD_OPTIONS` and its comment replaced, the new rows, one test | 16 |
| `docs/OPERATIONS.md`: one line replaced | 2 |
| Changelog fragment | 1 |
| Total | 23 |

## Acceptance
```powershell
npm run typecheck && node --test tests/infra/web-devtools-checks.test.ts tests/infra/web-devtools-run.test.ts tests/surface/web-devtools-cli.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on the base and pass after; every test that exists on the base passes with no assertion changed.
