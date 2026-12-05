---
id: T1-ORCH-AGREE-2
title: "`aidlc orch agree` ends a command that passes its timeout with `agreement timed out`, replays a recorded verdict without a run, takes a manual verdict when no command is set, and this repository sets the Codex agreement command"
status: merged
branch: T1-ORCH-AGREE-2
worktree: D:\wt\AIDLC\T1-ORCH-AGREE-2
plan_ref: plans/orchestrator.md
allow_paths:
  - src/cli/main.ts
  - tests/surface/orch-cli.test.ts
  - aidlc.config.json
  - changelog.d/T1-ORCH-AGREE-2.md
  - specs/tasks/T1-ORCH-AGREE-2.md
dod_command: npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/cli-inprocess.test.ts tests/core/config.test.ts tests/surface/config.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF the agreement command has not exited after `orch.agree.timeoutMs`, THEN `aidlc orch agree` shall exit 1 with the message `agreement timed out` and write nothing, after `run` has ended the command's process tree (spec R34).
  - R2. WHEN the ledger holds a verdict for ITEM at the latest claim generation of ITEM, live or ended, `aidlc orch agree` shall print that verdict, run no command, write nothing, and exit 0 for `agree` and 2 for `disagree` (spec R35).
  - R3. The command `aidlc orch agree` shall make the check of R2 before the claim check of spec R37.
  - R4. WHEN `orch.agree.command` is empty, `aidlc orch agree ITEM --verdict agree|disagree --reason TEXT` shall record that verdict with the effects and exit code of an `agree` or `disagree` reply (spec R36).
  - R5. IF `--verdict` is given while `orch.agree.command` is set, or `orch.agree.command` is empty and `--verdict` or a reason that holds a character that is not white space is missing, THEN `aidlc orch agree` shall exit 1, name the failed check and write nothing.
  - R6. The file `aidlc.config.json` shall set `orch.agree.command` to `["codex", "exec", "-m", "gpt-6-astra", "-c", "model_reasoning_effort=medium", "--sandbox", "read-only", "-"]` and `orch.agree.timeoutMs` to 1200000, and `templates/aidlc.config.json` shall set no `orch` key.
  - R7. `changelog.d/T1-ORCH-AGREE-2.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/surface/orch-cli.test.ts`, test `timeout`, with the stub mode `hang` and `orch.agree.timeoutMs` 1000. The stub writes its pid and the pid of a child it starts to a file, then waits. Exit 1; stderr holds `agreement timed out`; the ledger file is byte-equal; within 5 s, `process.kill(pid, 0)` throws for both pids. RED on the base on the stderr assertion. [R1] [dod arm 2]
  - 2. Same file, one test per row: a ledger with an `agree` verdict for `T1-A` at generation 1 and its claim live, and a `disagree` verdict for `T1-B` at generation 1 with its claim ended. `agree` of each by session `S2`, which holds neither claim, exits 0 and 2, prints the stored verdict, leaves the prompt file absent and the ledger byte-equal. RED on the base. [R2] [R3] [dod arm 2]
  - 3. Same file, test `replay is per generation`, a preservation test: T1-ORCH-AGREE already runs the command for the live claim, so it passes on the base and after the change. The verdict of `T1-A` at generation 1 and a live claim of `T1-A` by `S1` at generation 2 run the stub, which writes the prompt file, and record a verdict at generation 2. [R2] [dod arm 2]
  - 4. Same file, test `manual verdict`, with `orch.agree.command` `[]`. `agree T1-A --verdict agree --reason "owner ran Codex"` as `S1` exits 0 and records the verdict; `agree T1-D --verdict disagree --reason "same design"` exits 2 and records the verdict, the holds and the claim end. RED on the base. [R4] [dod arm 2]
  - 5. Same file, one test per row: `--verdict agree` with the stub command set; an empty command with no `--verdict`; an empty command with `--reason "  "`. Each exits 1 with the name of its check on stderr, and the ledger file is byte-equal. RED on the base on the stderr assertion. [R5] [dod arm 2]
  - 6. Same file, test `repository config`: `ProjectConfig` of the repository `aidlc.config.json` gives the argv of R6 and 1200000, and the template file parses with `orch.agree.command` `[]`. RED on the base. [R6] [dod arm 2]
  - 7. The earlier tests of the same file pass with no line changed, except two rows. The AGREE row for an empty command may gain text after `orch.agree.command is empty` in its expected stderr, and nothing else. The AGREE `linger` row changes its expected stderr from `agreement command timed out` to `agreement timed out` (R1, spec R34), and nothing else. Owner amendment 2026-12-06, R3 decision 1 finding F1. [dod arm 2]
  - 8. `tests/core/config.test.ts`, `tests/surface/config.test.ts`, `tests/surface/cli-cwd-paths.test.ts` and `tests/infra/cli-inprocess.test.ts` pass with no line changed. [R6] [dod arm 2]
  - 9. `npm run build && npm run bench -- --check` exits 0, and the diff does not change `bench/baseline.json` (reviewer-verified against the diff). [dod arm 3]
  - 10. The fragment holds its one line and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 11. The typecheck is clean, and the `check:tree` list it runs passes. [dod arm 1]
  - 12. RED receipt: the new tests of items 1, 2, 4 and 5 run on the build base fail on their exit-code or stderr assertion, the test of item 6 fails on its configuration-value assertion, and the preservation test of item 3 passes there; the raw TAP summary is in the Attempt evidence. [R1] [R2] [R4] [R5]
depends_on: [T1-ORCH-AGREE]
budget: 90
tdd: true
sweep: "Main 67832230, measured 2026-12-05. src/probes/exec.ts:290 `createRun`: at `timeoutMs` it ends the root and its tree (:343) and sets `timedOut` (:362); `needsShell` (:418) gives no shell for `codex`. `where codex` on this host gives `C:\\Users\\Admin\\AppData\\Local\\Programs\\OpenAI\\Codex\\bin\\codex.exe` (codex-cli 0.174.0), which Node finds from the name `codex` with no shell; the name `codex.exe` would fail off Windows. `codex exec --help` says the prompt is read from stdin when the prompt argument is `-`. aidlc.config.json:97-115 sets `formalReview.command` with `model_reasoning_effort={effort}` and `--output-schema {schema}`; the agree argv has no expansion, so it carries `medium` as a literal and no schema (spec gap reported 2026-12-05). The file has 167 lines and lists only the keys it sets. tests/core/config.test.ts:36-43 and :58-64 and tests/surface/config.test.ts:98-120 parse the repository and template files with `ProjectConfig` and assert other keys; the new `orch` block changes none of them. Not on main, read at PREPARE against the merged code: the `orch.agree` defaults (T1-ORCH-LANES R8); the replay lookup of the latest generation and its verdict (T1-ORCH-LEDGER-VERDICT); the agree action, its stub and its claim check (T1-ORCH-AGREE). `aidlc cards impact T1-ORCH-AGREE-2` lists the main.ts tests of T1-ORCH-CLI and 57 tests that mention `aidlc.config.json`; tests/surface/templates.test.ts:99, :240, :645 and :757 read this repository's file for `ci.scanSetupSteps` and `reviewPolicyVersion` only, which the `orch` block leaves as they are; the other tests write their own config file in a temporary root and do not read this repository's file."
forbid: [network, credentials]
non_goals:
  - "a run of the real Codex command in a test: the stub stands in, and no test reaches the network"
  - "`orch` keys in `templates/aidlc.config.json`: a new repository sets its own agreement command"
  - "a `{effort}` or `{schema}` expansion in `orch.agree.command`"
  - "a retry after a timeout or a malformed reply: the lane session decides whether to run `agree` again"
  - "the docs section on `aidlc orch agree` (T1-ORCH-SKILL)"
hygiene: "Lessons applied. T0-STRAY-LISTING-LOAD: the timeout test is timing-sensitive and lives in a new file's shard; run `npm test` once before the first review. CLAUDE.md, Hard limits: the timeout test ends any stub pid still alive in a `finally`, by pid, after checking it is the stub. T0-HOOK-LOAD-FAIL-CLOSED: the stub reads stdin to its end before it acts. T0-HOOK-STDIN-EOF: each row is its own `test`. T1-BOARD-WATCH-2, T0-BIN-STALE-DIST-4 and T0-REVIEW-R3-AREAS: the fixture, environment and literal rules of T1-ORCH-CLI."
doc_sync: "docs/OPERATIONS.md section on `aidlc orch agree`: T1-ORCH-SKILL"
---

# T1-ORCH-AGREE-2

## Deliverable
`aidlc orch agree` is safe to run against the live Codex command: a hung command ends with a clear message, a second call replays the recorded verdict, and a session without a command records the verdict it obtained. This repository then sets the Codex command.

## Design
- Order of the checks: replay (R2), then the claim check of T1-ORCH-AGREE, then the command or the manual verdict.
- Replay reads the verdict of ITEM at the latest claim generation through `latestVerdict(ledger, item)` of T1-ORCH-LEDGER-VERDICT R9, live or ended claim alike. A verdict recorded after that read and before the section is replayed by `recordVerdict` (T1-ORCH-LEDGER-VERDICT R7).
- The manual verdict runs the same record section as a stub reply, with the liveness check of T1-ORCH-AGREE R11.
- The timeout reads `timedOut` from the receipt, before the exit-code check.

A difference between the merged interfaces and this card stops the run at PREPARE for a planner ruling.

## Test cases
The fixture and stub of T1-ORCH-AGREE, with one more stub mode, `hang`: it starts a child that waits, writes both pids to `pids.json`, and waits.

## Budget
Estimated added plus deleted lines of the src, test, doc and config diff (owner ruling 2026-12-05). This file and the sections the lane adds to it do not count.

| Part | Lines |
|---|---|
| `src/cli/main.ts`: timeout message 2, replay 8, manual verdict and its checks 9 | 19 |
| `aidlc.config.json`: the `orch` block 16 and the comma of the line before 2 | 18 |
| `tests/surface/orch-cli.test.ts`: `hang` mode 4, items 1 to 6 at 12, 8, 6, 8, 6 and 5 | 49 |
| Changelog fragment | 1 |
| Margin | 1 |
| Total | 88 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/cli-inprocess.test.ts tests/core/config.test.ts tests/surface/config.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: the new tests and the earlier tests of the file pass, both config tests pass unchanged, and the bench check passes with the baseline unchanged.

## PR summary

### What
`aidlc orch agree` now ends a hung agreement command with `agreement timed out`. A second call replays the recorded verdict. With no command set, `--verdict` and `--reason` record a verdict. This repository sets the Codex agreement command.

### Why / Intent
Spec R34 to R36 (plans/orchestrator.md) make the command safe to run against live Codex. Without replay, a repeated call ran Codex again and could fail the claim check.

### How / Behaviour
The command checks `--verdict` and `--reason` against `orch.agree.command` first. It then reads the ledger with no lock and calls `latestVerdict`; a stored verdict prints and exits 0 or 2. Next come the claim check, then the command or the manual verdict. A receipt with `timedOut` fails before the exit-code check. Read `src/cli/main.ts`, then `tests/surface/orch-cli.test.ts`, then `aidlc.config.json`.

### System impact
`orch agree` gains two options and one changed message.
CLI/API/state compatibility: New options `--verdict` and `--reason`. The timeout message changes from `agreement command timed out` to `agreement timed out`. The ledger schema does not change.
Performance and resource lifetime: Replay runs no process. A timeout ends the command tree through `run`; the test checks both pids end within 5 s.
Concurrency and locking: Replay reads with no lock and writes nothing. A verdict recorded later is replayed by `recordVerdict` inside its section.

### Security
Permissions and trust boundaries: The command starts only the argv of `orch.agree.command`. The Codex argv runs with a read-only sandbox.
Untrusted input: `--verdict` and `--reason` pass the same `OrchVerdict` schema check as a command reply.
Secrets and personal data: No secrets. The prompt holds card text only.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/orch-cli.test.ts` adds tests for the timeout, two replay rows, replay per generation, the manual verdict, six refusal rows and the repository config.
Failure cases: a hung command with a child, a set command with `--verdict`, a missing `--verdict`, and a blank reason, each with no state change.
Evidence and verification limits: The DoD and `npm test` ran on Windows 11 and Node 22 (Attempt evidence). No test runs the real Codex command.

### Risk
Low: the change adds checks before the existing path and one config block.
Failure and detection: Every refusal exits 1 with its check on stderr and writes no state.
Rollback and state recovery: Revert the commit. Recorded verdicts stay in the ledger; `orch unhold` removes a hold.

### Ownership
Card T1-ORCH-AGREE-2, goal g-20261205053424-58ed4d.

### Docs
Not applicable: card T1-ORCH-SKILL writes the `aidlc orch` section of docs/OPERATIONS.md. `changelog.d/T1-ORCH-AGREE-2.md` records the change.

## Attempt evidence

Attempt 1, 2026-12-05 UTC, Windows 11, Node 22, base origin/main 364f246b (T1-ORCH-AGREE merged, PR 784). Effort: medium, as the directive gave. PREPARE: `latestVerdict(ledger, item)`, `recordVerdict` with its replay, `orch.agree` defaults (`command` `[]`, `timeoutMs` 600000) and the agree action match the Design; no planner ruling needed.

| Item | Proof | Result |
|---|---|---|
| 1 | test "timeout": stub `hang` starts a child (`stdio: 'ignore'`, not detached), writes both pids to `pids.json`, waits; `timeoutMs` 1000. Exit 1, stderr `aidlc: agreement timed out\n`, ledger byte-equal, the whole `.aidlc` snapshot unchanged (R3 decision 1 F2); within 5 s `process.kill(pid, 0)` throws for both pids. The `finally` ends a pid still alive only when `tasklist`/`ps` names a node image | pass |
| 2 | tests "agree of T1-A by S2 replays the stored verdict and exits 0" and "... T1-B ... exits 2" (T1-B claim ended): stdout the stored verdict, stderr empty, `prompt.txt` absent, ledger byte-equal | pass |
| 3 | test "replay is per generation": verdict at generation 1, live claim at generation 2; exit 0, verdict recorded at generation 2, `prompt.txt` written | pass (base and after) |
| 4 | test "manual verdict", command `[]`: `T1-A --verdict agree --reason "owner ran Codex"` exit 0; `T1-D --verdict disagree --reason "same design"` exit 2, verdict, hold of `T1-D` and claim end `disagree` | pass |
| 5 | tests "agree as S1 refuses orch.agree.command is set and --verdict is given", "... is empty and --verdict is missing", "... is empty and --reason has no text": exit 1, stderr `aidlc: <check>\n`, ledger byte-equal; each row runs as `S1` and as no session, and the whole `.aidlc` snapshot is unchanged (R3 decision 1 F3) | pass |
| 6 | test "repository config": repository `orch.agree` deep-equals the R6 argv and 1200000; the template gives `command` `[]` | pass |
| 7 | earlier tests unchanged except two expected strings. Row "empty command": `orch.agree.command is empty` gains ` and --verdict is missing` (item 7). Row `linger`: `agreement command timed out` becomes `agreement timed out`, R1 conformance with spec R34, permitted by the owner amendment of item 7 (2026-12-06, main 8b4f10c4); the row still tests the timeout, only the expected string moves to the spec's text | pass |
| 8 | config, cli-cwd-paths and cli-inprocess tests unchanged and in the DoD | pass |
| 9 | build and `bench --check` in the DoD: `cli.start` modules 263/254 as on main; `bench/baseline.json` not in the diff | pass |
| 10 | `changelog.d/T1-ORCH-AGREE-2.md` one line; `changelog-fragments.test.ts` in the DoD | pass |
| 11 | `npm run typecheck` with `check:tree` in the DoD | pass |
| 12 | RED below | fail as expected |

Hygiene: `npm test` ran once before the first review (result below the DoD receipt).

Budget: added plus deleted lines against origin/main: src 12 + 6 = 18, test 57 + 3 = 60, fragment 1, config 16. Owner ruling (src, test, doc only): 79 against 90; with config: 95 against the card's 88, under the cap 150.

### RED

The final test file on the base source (364f246b), raw TAP:

```text
ok 44 - agree blank as S1 refuses malformed verdict
not ok 45 - agree linger as S1 refuses agreement timed out
    +   'aidlc: agreement command timed out\n',
    -   'aidlc: agreement timed out\n',
not ok 49 - agree agree as S1 with an empty command refuses orch.agree.command is empty and --verdict is missing
    +   'aidlc: orch.agree.command is empty\n',
    -   'aidlc: orch.agree.command is empty and --verdict is missing\n',
not ok 54 - timeout
    +   'aidlc: agreement command timed out\n',
    -   'aidlc: agreement timed out\n',
not ok 55 - agree of T1-A by S2 replays the stored verdict and exits 0
    +   1,
    +   'aidlc: claim\n',
    -   0,
not ok 56 - agree of T1-B by S2 replays the stored verdict and exits 2
    +   1,
    +   'aidlc: claim\n',
    -   2,
ok 57 - replay is per generation
not ok 58 - manual verdict
    +   1,
    +   "error: unknown option '--verdict'\n(Did you mean --version?)\n",
    -   0,
not ok 59 - agree refuses orch.agree.command is set and --verdict is given
    +   "error: unknown option '--verdict'\n(Did you mean --version?)\n",
    -   'aidlc: orch.agree.command is set and --verdict is given\n',
not ok 60 - agree refuses orch.agree.command is empty and --verdict is missing
    +   "error: unknown option '--reason'\n(Did you mean one of --json, --version?)\n",
    -   'aidlc: orch.agree.command is empty and --verdict is missing\n',
not ok 61 - agree refuses orch.agree.command is empty and --reason has no text
    +   "error: unknown option '--verdict'\n(Did you mean --version?)\n",
    -   'aidlc: orch.agree.command is empty and --reason has no text\n',
not ok 62 - repository config
    +     command: [],
    +     timeoutMs: 600000
    -     command: [
# tests 62
# pass 52
# fail 10
```

### Guard sweep

`sweep.mjs` outside the worktree applied each loosened form to `src/cli/main.ts`, ran `tests/surface/orch-cli.test.ts`, and restored the source.

| Guard | Loosened form | Tests failed |
|---|---|---|
| command set and `--verdict` given | `false` | agree refuses orch.agree.command is set and --verdict is given |
| command empty and `--verdict` missing | `false` | the empty-command row; agree refuses ... --verdict is missing |
| reason with a non-white-space character | `o.reason === undefined` | agree refuses ... --reason has no text |
| replay when a verdict is stored | `false` | both replay rows |
| replay exit 2 for `disagree` | always 0 | replay of T1-B |
| `timedOut` before the exit code | removed | agree linger; timeout |
| exit code not 0 | `false` | agree exit3 |
| manual line carries `--verdict` | verdict `agree` always | manual verdict |

### DoD receipt

`dod_command` exit 0 (attempt 3, after the R3 decision 1 repair and the merge of main 8b4f10c4):

```text
# tests 193
# pass 193
# fail 0
# tests 166
# pass 163
# fail 0
# skipped 3
ok   cli.start            [dist] modules 263/254  depBytes 1.27M/1.27M  startFsCalls 142/117  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
```

`npm test` once before the first review: exit 0, tests 7237, pass 7195, fail 0, cancelled 0, skipped 42.

### R3 decision 1 (block) and repair

Verdict `.review/T1-ORCH-AGREE-2.r3.1.ed0f2e1e.json`, three findings.

- F1 (scope, `linger` row expected text): resolved by the owner amendment of item 7 (2026-12-06, main 8b4f10c4, `aidlc card amend` recorded). Item 7 now permits the `linger` row to change its expected stderr to `agreement timed out`. The branch merged main 8b4f10c4 (merge-based sync).
- F2 (timeout test checked the ledger only): repaired. Test "timeout" now also asserts the whole `.aidlc` snapshot unchanged.
- F3 (manual refusal rows checked the ledger only): repaired. Each row runs as `S1` and as no session (no `session-default`), and asserts the whole `.aidlc` snapshot unchanged. Test count 62 to 65.
