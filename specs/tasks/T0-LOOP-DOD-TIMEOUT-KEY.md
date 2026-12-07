---
id: T0-LOOP-DOD-TIMEOUT-KEY
title: "The configuration key `loopDod.timeoutMs` sets the bound of the loop-run DoD of `aidlc card attempt --outcome success`; absent, the bound stays 540000 ms"
status: merged
branch: T0-LOOP-DOD-TIMEOUT-KEY
worktree: D:\wt\AIDLC\T0-LOOP-DOD-TIMEOUT-KEY
allow_paths:
  - src/config.ts
  - src/cli/main.ts
  - tests/core/config.test.ts
  - tests/scenarios/dod-record.test.ts
  - tests/surface/loop-evidence-docs.test.ts
  - .claude/agents/implementer.md
  - templates/claude/agents/implementer.md
  - docs/OPERATIONS.md
  - changelog.d/T0-LOOP-DOD-TIMEOUT-KEY.md
  - aidlc.config.json
  - tests/surface/config.test.ts
  - specs/tasks/T0-LOOP-DOD-TIMEOUT-KEY.md
dod_command: npm run typecheck && node --test tests/core/config.test.ts tests/scenarios/dod-record.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/guard-sweep.test.ts tests/surface/budget-doc.test.ts tests/surface/prose.test.ts tests/infra/stray-processes.test.ts tests/surface/changelog-fragments.test.ts tests/surface/config.test.ts tests/surface/doc-claims.test.ts tests/surface/release-version.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/enum-once.test.ts tests/surface/command-lines.test.ts tests/surface/readme.test.ts tests/core/roles.test.ts tests/surface/unattended.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE `aidlc.config.json` sets `loopDod.timeoutMs`, `aidlc card attempt <card> --outcome success` shall run the loop-run DoD with that bound and store it as the `timeoutMs` of the `loopDod` record.
  - R2. WHEN `loopDod.timeoutMs` is absent, the bound of the loop-run DoD shall be `LOOP_DOD_TIMEOUT_MS` (540000 ms), as on main.
  - R3. `ProjectConfig` shall refuse a `loopDod.timeoutMs` that is not an integer from 1 to 2147483647.
  - R4. Step 3 of both implementer agent copies shall state (a) that `card attempt --outcome success` runs the DoD again for up to `loopDod.timeoutMs`, 9 minutes when unset; (b) that with a bound of 540000 ms or less the worker runs it with the shell tool's timeout at its 10-minute maximum (600000 ms); (c) that with a larger bound the worker runs it in the background and awaits its end; (d) that a call stopped before it ends records nothing.
  - R5. `docs/OPERATIONS.md` shall state (a) in the `aidlc.config.json` key list, `loopDod.timeoutMs` with its range and its default of 540000 ms; (b) in the Loop-run DoD record paragraph, that the DoD is ended after `loopDod.timeoutMs`, 9 minutes when unset (`LOOP_DOD_TIMEOUT_MS`); (c) in that paragraph, the worker rule of R4 (b) and (c).
  - R6. `changelog.d/T0-LOOP-DOD-TIMEOUT-KEY.md` shall hold one line that states the deliverable.
  - R7. This repository's `aidlc.config.json` shall set `loopDod.timeoutMs` to 2700000; `templates/aidlc.config.json` sets no `loopDod` key.
acceptance:
  - 1. `tests/scenarios/dod-record.test.ts`, new test "T0-LOOP-DOD-TIMEOUT-KEY acceptance 1 - card attempt runs the loop DoD with the configured bound". The fixture of T1-DOD-GATE acceptance 6 with dod_command `node sleep.mjs`, a worktree file `sleep.mjs` that exits 0 after 10 s, and `aidlc.config.json` `{"loopDod":{"timeoutMs":3000}}` in the fixture directory. `card attempt ... --json` exits 0; attempt 1 has `outcome` `fail`, `cause` `loop DoD timed out after 3000 ms`, and its `loopDod` has `timedOut` true and `timeoutMs` 3000. Fails on main by assertion (`outcome` `success`, `timeoutMs` 540000). [R1] [dod arm 2]
  - 2. Same test, a second fixture with no `aidlc.config.json` and dod_command `node dod.mjs 0`. `card attempt ... --json` stores attempt 1 with `outcome` `success` and `loopDod.timeoutMs` 540000. Passes on main and after. [R2] [dod arm 2]
  - 3. `tests/core/config.test.ts`, new test "T0-LOOP-DOD-TIMEOUT-KEY acceptance 3". `ProjectConfig.parse({})` has no `loopDod.timeoutMs`; 1 and 2147483647 parse; 0, -1, 1.5, 2147483648 and `"600000"` throw. Fails on main. [R2] [R3] [dod arm 2]
  - 4. `tests/surface/loop-evidence-docs.test.ts`: the constants `I1` and `O1` become the new step 3 lines and the new paragraph; the implementer test (:67) takes `I1.length` lines after step 3 for its slice (:73) and its step 4 check (:74). RED: it fails with the new documents and the old constants, and passes with both changed. [R4] [R5] [dod arm 2]
  - 5. Doc text (reviewer-verified against the diff): both implementer copies make statements (a) to (d) of R4; `docs/OPERATIONS.md` makes statements (a) to (c) of R5. [R4] [R5]
  - 6. The fragment of R6 states the deliverable (reviewer-verified against the diff); `tests/surface/changelog-fragments.test.ts` passes. [R6] [dod arm 2]
  - 7. Every other test of the DoD files passes with no line changed. [R2] [dod arm 2]
  - 8. `tests/surface/config.test.ts`, new test "T0-LOOP-DOD-TIMEOUT-KEY acceptance 8". `ProjectConfig` parses this repository's `aidlc.config.json` with `loopDod.timeoutMs` 2700000, and the parsed `templates/aidlc.config.json` has no `loopDod` key. Fails on main. [R7] [dod arm 2]
depends_on: []
budget: 110
tdd: true
diagnosis:
  root_cause: "The bound of the loop-run DoD is the constant `LOOP_DOD_TIMEOUT_MS` = 540000 (src/loop/card-runner.ts:78). `CardRunner` takes `deps.dodTimeoutMs` (:74, :330), but the CLI builds it without one (src/cli/main.ts:803), and no configuration key sets it. Since T1-DOD-GATE (PR 867) a timed-out loop DoD refutes the success as a counted failure (card-runner.ts:1760), and two in a row with no `--progress` stop the card by `same-cause-stop` (src/core/effort.ts:79). T1-DOD-GATE assumed a recorded maximum of 234 s; issue 825 and docs/LESSONS.md:357, :361 and :377 record DoDs of 680 to 1488 s on a loaded host."
  same_class: "The record question of issue 825 is settled on main by T1-DOD-GATE: a timed-out loop DoD stores outcome `fail` and no `dodReceipt` (card-runner.ts:1760-1775; tests/scenarios/dod-record.test.ts 'a DoD past the timeout is ended with its process tree'). `new CardRunner(` has one call in src/ (main.ts:803)."
sweep: "Main 14d0be5a. `git grep -n -e dodTimeoutMs -e LOOP_DOD_TIMEOUT_MS`: card-runner.ts:73-78, :312, :330, :342, :357; tests/scenarios/dod-record.test.ts:31, :55, :131; tests/surface/public-surface.txt:106. Text of the bound: implementer.md step 3 (:25-28, both copies), pinned by `I1` in tests/surface/loop-evidence-docs.test.ts:18-23; docs/OPERATIONS.md:190, pinned whole by `O1` (:15); config key list docs/OPERATIONS.md:74, parts of it pinned by tests/core/roles.test.ts:98 and tests/surface/templates.test.ts:109. Readers of implementer.md: templates.test.ts, guard-sweep.test.ts, budget-doc.test.ts, prose.test.ts, stray-processes.test.ts:645. Text readers of main.ts: doc-claims.test.ts:24, release-version.test.ts:44, cli-cwd-paths.test.ts:772. 74 test files read docs/OPERATIONS.md. The DoD holds those that pin text of :74 or :190 (loop-evidence-docs.test.ts, roles.test.ts:98, templates.test.ts:109) and unattended.test.ts:67, which checks every quoted `--dod-receipt` example of the whole document. The other readers stay with CI: on main 14d0be5a all 81 reader files took 433 s. `E1` (the T1-DOD-RECORD-2 entry) keeps its 9 minutes."
forbid:
  - a change to src/loop/card-runner.ts, `LOOP_DOD_TIMEOUT_MS` or the refutation rule of T1-DOD-GATE
  - a value for `loopDod.timeoutMs` in templates/aidlc.config.json
non_goals:
  - "a not-counted outcome for a timed-out loop DoD: T1-DOD-GATE made it a counted failure"
  - "a lease heartbeat during a long loop DoD: `recordAttempt` applies no fence (card-runner.ts:1679)"
  - "a per-card bound in the card frontmatter"
  - "docs/LESSONS.md:377, which describes main before PR 867: lessons are appended, not edited"
hygiene: "Issue 825, which T1-DOD-GATE (PR 867, 3c8a59f1) settles in part. docs/OPERATIONS.md is needed: its key list (:74) documents the configuration keys, and :190 states the bound and the worker's shell timeout. src/loop/card-runner.ts is not edited. Fifteen newest lessons of docs/LESSONS.md (:373-387) checked on 2026-12-07: check `loopDod.timedOut` (T0-JOURNAL-PAYLOAD-GOAL, :377); put the loopDod duration beside a hand-run time (T0-SHIP-CI-WAIT-FAULTS, :378); keep each clause as its own assertion (T1-SHIP-SCAN, :385); the rest do not apply. DoD tests on main 14d0be5a: 59 s, 346 tests, 0 fail, 4 skipped. Estimate, added plus deleted: config.ts 3, main.ts 2, implementer.md 2x10, OPERATIONS.md 4, loop-evidence-docs.test.ts 14, config.test.ts 12, dod-record.test.ts 30, changelog 1; 86. Bound of this repository, added before the run (2026-12-08): 2700000 ms (45 minutes) in aidlc.config.json (R7, acceptance 8, budget 100 to 110). A fresh read-only Codex session (_local/loop-dod-bound-consult/answer.txt) and the Fable 5.2 tie-break the owner named on 2026-12-08 both chose raising the bound over a DoD amendment and both called the decision small; Codex proposed 3600000 and Fable 2700000 (1.6 times the 28-minute DoD of issue 825), and the owner's tie-break rule gave 2700000. With a bound above 540000 ms the worker runs `card attempt --outcome success` in the background and awaits it (R4 (c))."
doc_sync: docs/OPERATIONS.md
---

# T0-LOOP-DOD-TIMEOUT-KEY

From issue 825.

## Deliverable
`aidlc.config.json` key `loopDod.timeoutMs` sets how long the loop-run DoD of `card attempt --outcome success` may take; absent, it stays 540000 ms.

## Why
Since T1-DOD-GATE a loop-run DoD that times out is a counted failed attempt. A truthful DoD that takes longer than 540 s on a loaded host now fails every attempt, and two in a row with no `--progress` stop the card. The key lets a repository whose DoDs take longer raise the bound. A worker then runs the call in the background, since its shell tool stops a call at 10 minutes.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/config.test.ts tests/scenarios/dod-record.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/guard-sweep.test.ts tests/surface/budget-doc.test.ts tests/surface/prose.test.ts tests/infra/stray-processes.test.ts tests/surface/changelog-fragments.test.ts tests/surface/config.test.ts tests/surface/doc-claims.test.ts tests/surface/release-version.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/enum-once.test.ts tests/surface/command-lines.test.ts tests/surface/readme.test.ts tests/core/roles.test.ts tests/surface/unattended.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 3 fail on main and pass after; item 4 fails with the new documents and the old constants and passes with both changed; every other DoD test passes.

## PR summary

### What
The `aidlc.config.json` key `loopDod.timeoutMs` sets how long the loop-run DoD of `aidlc card attempt --outcome success` may take. Absent, the bound stays 540000 ms. This repository sets 2700000 ms (45 minutes).

### Why / Intent
Issue 825. Since T1-DOD-GATE, a loop-run DoD that times out is a counted failed attempt. On a loaded host a truthful DoD can take longer than 540 s, so every attempt fails and the card stops. A per-card bound and a not-counted timeout were not taken (non-goals of the card).

### How / Behaviour
`ProjectConfig` in `src/config.ts` gains the optional object `loopDod` with an optional integer `timeoutMs` from 1 to 2147483647. `src/cli/main.ts` passes it to `CardRunner` as `dodTimeoutMs`. `CardRunner` already falls back to `LOOP_DOD_TIMEOUT_MS` and stores the bound in the `loopDod` record; it does not change.
CLI/API/state compatibility: one new optional configuration key. No command, option, exit code or stored record shape changes. A configuration without the key behaves as on main.

### System impact
A repository that sets the key gets a longer or shorter DoD bound for `card attempt --outcome success`. The implementer agents now run that call in the background when the bound is above 540000 ms, because the shell tool stops a call at 10 minutes.
Performance and resource lifetime: the DoD process runs up to the configured bound. The existing tree kill ends it at the bound.
Concurrency and locking: Not applicable: no lock changes.

### Security
Permissions and trust boundaries: Not applicable: the key is read from the repository configuration, as every other key is.
Untrusted input: the schema refuses a value that is not an integer from 1 to 2147483647, a string included.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.

### Tests and review
`tests/scenarios/dod-record.test.ts` runs `card attempt` through the CLI with a 3000 ms bound and a 10 s DoD, and with no configuration. `tests/core/config.test.ts` checks the range of the key. `tests/surface/config.test.ts` checks the value of this repository and its absence in the template. `tests/surface/loop-evidence-docs.test.ts` pins the new implementer step 3 and the new OPERATIONS.md paragraph.
Failure cases: 0, -1, 1.5, 2147483648 and the string `"600000"` are refused; a DoD past the configured bound is a counted failure with cause `loop DoD timed out after 3000 ms`.
Evidence and verification limits: the DoD command passed in the card worktree on Windows. The full suite runs in CI.

### Risk
Low. The key is optional and the default path is unchanged.
Failure and detection: a wrong value stops every command with a `ConfigError` that names `loopDod.timeoutMs`. A bound that is too short shows as `loop DoD timed out after <n> ms` on the attempt.
Rollback and state recovery: remove the key or revert the commit; stored attempts keep their recorded `timeoutMs`.

### Ownership
Card T0-LOOP-DOD-TIMEOUT-KEY, goal g-20261207211138-51d686, issue 825.

### Docs
docs/OPERATIONS.md (key list and Loop-run DoD record paragraph) and both implementer agent copies.

## Attempt evidence

RED: commit 5a43a879 holds the test changes alone. On base 849450d1, acceptance 1 failed by assertion (`outcome` `success`, expected `fail`), acceptance 3 failed (`timeoutMs` 1 parsed as undefined), acceptance 8 failed (no `loopDod`), and the two loop-evidence-docs tests failed on the old documents. Acceptance 2 passed. Item 4 RED in the card's form: the base version of `tests/surface/loop-evidence-docs.test.ts`, run against the new documents, failed its O1 and implementer tests (2 of 4).

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/dod-record.test.ts` `T0-LOOP-DOD-TIMEOUT-KEY acceptance 1` | RED on base, pass |
| 2 | same file, `T0-LOOP-DOD-TIMEOUT-KEY acceptance 2` | pass on base and candidate |
| 3 | `tests/core/config.test.ts` `T0-LOOP-DOD-TIMEOUT-KEY acceptance 3` | RED on base, pass |
| 4 | `tests/surface/loop-evidence-docs.test.ts` (new `I1`, `O1`, slice by `I1.length`) | fails with new docs and old constants, pass with both |
| 5 | both implementer copies step 3, docs/OPERATIONS.md key list and paragraph | reviewer-verified |
| 6 | `changelog.d/T0-LOOP-DOD-TIMEOUT-KEY.md`; `tests/surface/changelog-fragments.test.ts` | pass (DoD) |
| 7 | every other test of the DoD files, no line changed | pass (DoD) |
| 8 | `tests/surface/config.test.ts` `T0-LOOP-DOD-TIMEOUT-KEY acceptance 8` | RED on base, pass |

Guard sweep (each guard loosened, its test file run, then restored):

| Guard | Loosened form | Failing test |
|---|---|---|
| G1 `.min(1)` | `.min(0)` | core/config.test.ts acceptance 3 |
| G2 `.max(2147483647)` | `.max(2147483648)` | core/config.test.ts acceptance 3 |
| G3 `.int()` | removed | core/config.test.ts acceptance 3 |
| G4 `z.number()` (no string) | `z.coerce.number()` | core/config.test.ts acceptance 3 |
| G5 outer `.optional()` (template has no `loopDod`) | `.prefault({})` | surface/config.test.ts acceptance 8 |
| G6 CLI passes `loopDod.timeoutMs` | passes nothing | dod-record.test.ts acceptance 1 |
