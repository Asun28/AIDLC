---
id: T0-EVALS-EXIT-LOAD
title: "The child rows of tests/surface/evals-exit.test.ts get 30 s, half the preload's 60 s timer, which exits 99 if it fires, so a slow healthy child passes and a held child still fails (issue 1046)"
status: todo
branch: T0-EVALS-EXIT-LOAD
worktree: D:\wt\AIDLC\T0-EVALS-EXIT-LOAD
allow_paths:
  - tests/surface/evals-exit.test.ts
  - specs/tasks/T0-EVALS-EXIT-LOAD.md
dod_command: npm run typecheck && node --test tests/surface/evals-exit.test.ts tests/surface/bug-properties.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `tests/surface/evals-exit.test.ts` shall derive the child's `spawnSync` limit from the preload's timer: `HOLD_MS`, 60 000 ms, sets the timer (main `:21`), and `LIMIT_MS = HOLD_MS / 2` sets the `timeout` of `child` (main `:72`).
  - R2. When the preload's timer fires, it shall end the child with exit code 99.
  - R3. The two `r.error` assertions (main `:79`, `:93`) shall name the limit from `LIMIT_MS`; every other assertion, spawn option and test title of the file stays as on main.
acceptance:
  - 1. The ten tests of the file pass. `tests/surface/bug-properties.test.ts` passes; it reads the acceptance 1 title as `docs/reliability/bug-properties.json:85` writes it. The typecheck is clean. [R1] [R2] [R3] [dod arm 1] [dod arm 2]
  - 2. The defect of issue 666 fails each of the six child rows at `the child ended before the 30 s limit` by `ETIMEDOUT`. The attempt evidence shows it with `process.exit(ok ? code : 1)` at `src/cli/main.ts:1824` replaced by `process.exitCode = ok ? code : 1`, then restored. The nominal limit falls at least 30 s before the timer's earliest expiry. Scheduling can delay the kill; item 3 covers a kill that comes after the timer. [R1]
  - 3. A held child whose kill comes after its timer still fails, at its status 99. The attempt evidence shows it with the defect of item 2 and the limit raised to `HOLD_MS + 10_000`. [R2]
  - 4. A healthy child that needs more than 10 s passes. The attempt evidence shows a scratch copy of the file, not committed, whose preload first blocks 12 s with `Atomics.wait`. At main's 10 s limit its six child rows fail by `ETIMEDOUT`; with this change they pass. [R1]
depends_on: []
budget: 30
tdd: false
diagnosis:
  root_cause: "Card T0-EVALS-EXIT gave each child row 10 s (`tests/surface/evals-exit.test.ts:72`) to catch a child that its 60 s timer holds. Under load a healthy child can need more. The issue's loaded `npm test` runs failed 1 or 2 rows by `ETIMEDOUT`, with nothing wrong in the code under test. T0-SUCCESS-NO-CANDIDATE recorded 4 such rows in one loaded run."
  same_class: "Only this file uses a parent limit shorter than a preload timer to reject a child that ends only when the timer runs out. `tests/infra/exec.test.ts:468-550` also holds children, to test the local `calibrate` helper and the process-tree cleanup. Tests of a production timeout or kill hold children too: `exec`, `dod-record`, `finding-repro`, `hook-git-prefetch`, `orch-cli`, `git-lookup-timeout`, `git-prefetch-timeout`, `toolchain-probe` and `web-run-bin`. They assert that aidlc's own bound ends the child, and they stay out of this card."
non_goals:
  - "issue 1046 option 1, a literal `30_000` beside the timer's `60_000`: the same limit, with two numbers to keep in step"
  - "issue 1046 option 3, the child rows run with no other test file beside them: it changes `package.json` or CI, and the issue names load from other sessions, which isolation does not remove"
  - "a check that reads no wall time, such as a marker the preload writes at exit: an outer limit above 60 s is still needed, and the RED of T0-EVALS-EXIT would no longer be a child still alive at the limit"
  - "a longer timer, such as 120 s with a 60 s limit: the acceptance 1 titles name a 60 s timer, which `docs/reliability/bug-properties.json:85` holds"
  - "the tests of same_class, and the fixture's git calls before the spawn"
hygiene: "Issue 1046. tdd false: the failure needs a loaded machine, so no committed RED reproduces it. A committed slowed row would add 12 s to each run. Prototype on f9c06f22, Windows 11, Node 22.23.1: 16 changed lines, all in the test file. Item 4: main's file failed 6 of 6 slowed child rows by ETIMEDOUT; the prototype passed 6 of 6, at 13.1 to 19.2 s. Item 2: 6 of 6 child rows failed by ETIMEDOUT at 30.2 to 30.3 s. Item 3: both rows run failed at status 99, at 60.3 to 60.4 s. With the defect, no exit 99 and the 70 s limit, both rows run passed at 60.3 s. A regression of issue 666 costs 30 s for each child row, 3 min for the six. No behaviour of aidlc changes, so no changelog fragment."
doc_sync: none
---

# T0-EVALS-EXIT-LOAD

## Deliverable
The six child rows use a 30 s limit derived from their 60 s preload timer, in place of 10 s (issue 1046). A slow healthy child gets 30 s. The issue 666 mutant still fails all six rows by `ETIMEDOUT`. The 30 s margin is nominal, since scheduling can delay the kill. The timer therefore exits 99 if it fires, so a held child fails at its status when the kill comes late. The RED of card T0-EVALS-EXIT stays: on the code before that card, the child is still alive when the limit ends.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/evals-exit.test.ts tests/surface/bug-properties.test.ts
```
- Expected exit code: 0
- Assertion: every listed test passes and the typecheck is clean.

## Attempt evidence
Attempt 1 on base d3d6ee45, Windows 11, Node 22. Each mutant and slowed run used its own scratch copy under `_local/lanes/T0-EVALS-EXIT-LOAD/`. The worktree source was not changed.

| Item | Proof | Result |
|---|---|---|
| 1 | DoD: `npm run typecheck && node --test tests/surface/evals-exit.test.ts tests/surface/bug-properties.test.ts` | exit 0; 14 pass, 0 fail; typecheck clean |
| 2 | Scratch copy with `process.exitCode = ok ? code : 1` at `src/cli/main.ts:1824` | 6 of 6 child rows fail at `the child ended before the 30 s limit` by `ETIMEDOUT`; 4 pass |
| 3 | Scratch copy with the item 2 defect and `timeout: HOLD_MS + 10_000` | 6 of 6 child rows fail at status 99 (`99 !== 0`, `99 !== 1`) |
| 4 | Scratch copies whose preload first blocks 12 s with `Atomics.wait` | main's 10 s file: 6 of 6 fail by `ETIMEDOUT`; changed file: 10 of 10 pass, at about 12.7 s a row |

Guard sweep: the change adds one bound, `timeout: LIMIT_MS`. Loosened to `HOLD_MS + 10_000`, the item 3 run fails 6 rows at status 99. Loosened back to 10 s, the item 4 run fails 6 rows by `ETIMEDOUT`. The timer exit `process.exit(99)` loosened to a no-op is the main file, which item 3's prototype evidence showed passes at the 70 s limit.

## PR summary

### What
The six child rows of `tests/surface/evals-exit.test.ts` now get 30 s in place of 10 s. The preload's 60 s timer now ends the child with exit 99.

### Why / Intent
Issue 1046: loaded `npm test` runs failed healthy child rows by `ETIMEDOUT`. A literal `30_000` beside `60_000` was not taken, because two numbers must then stay in step.

### How / Behaviour
`HOLD_MS` sets the preload timer and `LIMIT_MS = HOLD_MS / 2` sets the `spawnSync` timeout. A held child is still alive at the limit. If the kill comes late, the timer exits 99 and the row fails at its status.
CLI/API/state compatibility: Not applicable: only a test file changes.

### System impact
No caller, operator or stored state changes.
CLI/API/state compatibility: Not applicable: no command, option or record changes.
Performance and resource lifetime: A regression of issue 666 now costs 30 s a row, 3 min for six rows. A healthy run is unchanged.
Concurrency and locking: Not applicable: no lock or shared state changes.

### Security
Permissions and trust boundaries: Not applicable: test code only.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: nothing new is written.
Dependency changes: Not applicable: no package changes.

### Tests and review
The ten tests of the file and `bug-properties.test.ts` pass.
Failure cases: The issue 666 defect fails six rows by `ETIMEDOUT`. With a late kill they fail at status 99. A 12 s slow healthy child passes.
Evidence and verification limits: The DoD exited 0 on base d3d6ee45, Windows 11. The mutant runs used scratch copies. CI runs the full suite.

### Risk
Low: one test file changes, and its assertions and titles stay.
Failure and detection: A wrong limit shows as a failed row with `ETIMEDOUT` or status 99.
Rollback and state recovery: Revert the commit. No state remains.

### Ownership
Card T0-EVALS-EXIT-LOAD, goal g-20261213040739-5de63d, issue 1046.

### Docs
Not applicable: no behaviour of aidlc changes.
