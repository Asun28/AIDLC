---
id: T1-ORCH-AGREE
title: "`aidlc orch agree` runs the configured agreement command with the item prompt on a closed stdin, records an agree verdict with exit 0, and records a disagree verdict with the holds and the claim end with exit 2"
status: merged
branch: T1-ORCH-AGREE
worktree: D:\wt\AIDLC\T1-ORCH-AGREE
plan_ref: plans/orchestrator.md
allow_paths:
  - src/cli/main.ts
  - tests/surface/orch-cli.test.ts
  - changelog.d/T1-ORCH-AGREE.md
  - specs/tasks/T1-ORCH-AGREE.md
dod_command: npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `orch.agree.command` is not empty, the command `aidlc orch agree ITEM` shall run it through `run` of `src/probes/exec.ts`, as an argv array, with the item prompt as `input` and `orch.agree.timeoutMs` as the timeout (spec R29).
  - R2. The item prompt shall hold the question line of section Prompt, the text of each member card file, the text of each card file of the other live claims and of the open goals, and the reply contract line (spec R30).
  - R3. The verdict shall be the last stdout line that holds a character that is not white space, parsed as JSON with `verdict` `agree` or `disagree` and a `reason` that holds a character that is not white space.
  - R4. WHEN the verdict is `agree`, one ledger section shall record `{ item, generation, verdict, reason, by, at }`, and the command shall print the verdict and exit 0 (spec R31).
  - R5. WHEN the verdict is `disagree`, one ledger section shall record the verdict, one hold per member card with the verdict reason, and the claim end with cause `disagree`, and the command shall print the verdict and exit 2 (spec R32).
  - R6. IF the agreement command exits non-zero or times out, or its stdout has no verdict line or a malformed one, THEN the command `aidlc orch agree` shall exit 1, name the cause and write nothing (spec R33).
  - R7. IF the acting session does not hold the live claim of ITEM, THEN the command `aidlc orch agree` shall exit 1, run no command and write nothing (spec R37).
  - R8. IF `orch.agree.command` is empty, THEN the command `aidlc orch agree` shall exit 1 with the message `orch.agree.command is empty`, run no command and write nothing.
  - R9. The command `aidlc orch agree` shall hold no lock while the agreement command runs, and enter the ledger section after the command exits.
  - R10. `changelog.d/T1-ORCH-AGREE.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
  - R11. WHEN the agreement command returns a verdict, the command shall call `recordVerdict` with the generation of the claim it read before the run and a check that, inside the section, reads the goal records with reads that take no lock and returns `live` when that claim is not among `liveClaims` of the ledger it receives, the time and `orch.claimTtlMs` (spec R24, R37).
  - R12. IF `recordVerdict` fails, THEN the command `aidlc orch agree` shall exit 1, print the name it returns (`generation`, `ended`, `session` or `live`) on stderr and write nothing (spec R37).
  - R13. The command shall print the verdict that `recordVerdict` returns and exit 0 for `agree` and 2 for `disagree`, also when that verdict was recorded during the run (spec R35).
acceptance:
  - 1. `tests/surface/orch-cli.test.ts`, test `agree`, through `runCliInProcess` as session `S1`, with the stub of section Test cases in mode `agree`. The ledger holds the live claim of `T1-A` by `S1` at generation 1 and a live claim of `T1-B` by `S2`; an open goal lists `T1-C`. Exit 0; stdout is the verdict; the ledger `verdicts` is the one literal record with `by` `S1`; `holds` and `claims` are unchanged. RED on the base. [R1] [R4] [R9] [dod arm 2]
  - 2. Same test. The prompt file that the stub wrote holds the question line, the text of `T1-A.md`, `T1-B.md` and `T1-C.md` as they are on disk, and the reply contract line as its last line. The stub returned, so stdin was closed. RED on the base. [R1] [R2] [dod arm 2]
  - 3. Same file, test `disagree`, mode `disagree`, with the claim of `group:T1-A+T1-D` by `S1`. Exit 2; the ledger holds the verdict, holds of `T1-A` and `T1-D` with the verdict reason and `by` `S1`, and the claim ends with cause `disagree`. Each field equals a literal. RED on the base. [R5] [dod arm 2]
  - 4. Same file, one test per row: stub modes `exit3`, `none`, `malformed` and `blank`; session `S2`, which holds no claim of `T1-A`; and a config with `command` `[]`. Each exits 1 with the stderr of its row, and the ledger file is byte-equal. For the `S2` row and the empty command, the prompt file stays absent. RED on the base on the stderr assertion. [R3] [R6] [R7] [R8] [dod arm 2]
  - 5. Same file, one test per row of section Run rows, as session `S1` with stub mode `swap`. Each ends with the exit and output of its row, and the ledger file equals the row's literal byte for byte. RED on the base. [R11] [R12] [R13] [dod arm 2]
  - 6. `npm run build && npm run bench -- --check` exits 0, and the diff does not change `bench/baseline.json` (reviewer-verified against the diff). [dod arm 3]
  - 7. `tests/surface/cli-cwd-paths.test.ts` and `tests/infra/cli-inprocess.test.ts` pass with no line changed, and the earlier tests of the same file pass with no line changed. [dod arm 2]
  - 8. In the diff, the `run` call of the agree action sits outside every ledger section and passes no `shell` option (reviewer-verified against the diff). [R1] [R9]
  - 9. The fragment holds its one line and `tests/surface/changelog-fragments.test.ts` passes. [R10] [dod arm 2]
  - 10. The typecheck is clean, and the `check:tree` list it runs passes. [dod arm 1]
  - 11. RED receipt: the new tests run on the build base fail on their exit-code or stderr assertion; the raw TAP summary is in the Attempt evidence. [R4] [R5] [R6] [R11] [R12] [R13]
depends_on: [T1-ORCH-HOLDS-CLI, T1-ORCH-LEDGER-VERDICT]
budget: 120
tdd: true
sweep: "Main 67832230, measured 2026-12-05. src/cli/main.ts:24 imports `run` statically, so the agree action adds no module to `cli.start`. src/probes/exec.ts: `createRun` (:290) spawns with `stdio` pipes, ends stdin after `input` (:388-389), and at `timeoutMs` ends the root and its tree (:343) and sets `timedOut` (:362); `ok` (:410) is exit 0 and no timeout; `needsShell` (:418) uses a shell on Windows only for npm-like names and `.cmd` or `.bat` paths. `codex` on this host is `codex.exe` (codex-cli 0.174.0), which runs with no shell. src/cli/main.ts:135-138 `fail` calls process.exit, so it runs after a ledger section returns (lesson T0-TAKEOVER-DONE-RACE); `process.exitCode` is one of the ten properties that tests/surface/cli-cwd-paths.test.ts:199-200 allows. aidlc.config.json:97-109 sets `formalReview.command` to Codex with `--output-schema {schema}`; this card leaves both config files as they are. Not on main, read at PREPARE against the merged code: `OrchVerdict` (T1-ORCH-CONTRACT R3); `orch.agree.command` default `[]` and `orch.agree.timeoutMs` default 600000 (T1-ORCH-LANES R8); `liveClaims` (T1-ORCH-GROUPS); `recordVerdict(file, { item, generation, verdict, reason, session, at }, check)` returning `LedgerResult<OrchVerdict>`, which replays a verdict at the latest generation before its claim conditions and `check`, and records the verdict, the holds and the claim end together (T1-ORCH-LEDGER-VERDICT R5 to R8); the fixture and lazy load of T1-ORCH-CLI and the hold records of T1-ORCH-HOLDS-CLI. `aidlc cards impact T1-ORCH-AGREE` lists the tests of `src/cli/main.ts` that T1-ORCH-CLI lists; this card adds one subcommand and changes no existing command."
forbid: [network, credentials]
non_goals:
  - "the `agreement timed out` message and the test that a timeout ends the process tree (spec R34): proposed card T1-ORCH-AGREE-2, split off for size; `run` already ends the tree, and R6 covers the exit"
  - "the replay of a recorded verdict (spec R35) and the manual `--verdict` and `--reason` with an empty command (spec R36): proposed card T1-ORCH-AGREE-2"
  - "`orch.agree.command` and `orch.agree.timeoutMs` in this repository's `aidlc.config.json`: proposed card T1-ORCH-AGREE-2, so the live Codex command is set only once the timeout message and the replay exist; `templates/aidlc.config.json` gets neither"
  - "a `{effort}` or `{schema}` expansion in `orch.agree.command`: the argv runs as written"
  - "the docs section on `aidlc orch agree` (T1-ORCH-SKILL)"
hygiene: "Lessons applied. T0-HOOK-LOAD-FAIL-CLOSED: the stub reads stdin to its end before it writes the prompt file, so a stdin left open shows as a timeout, not a pass. T0-HOOK-STDIN-EOF: each refusal row is its own `test` from a table. T0-TAKEOVER-DONE-RACE: no `fail` inside the ledger section. T1-BOARD-WATCH-2, T0-BIN-STALE-DIST-4 and T0-REVIEW-R3-AREAS: the fixture, environment and literal rules of T1-ORCH-CLI. The test writes the stub to a file in the fixture root and runs it as a file, with `process.execPath`; it never feeds a script on stdin. Leave no stub process running; the fixture `timeoutMs` is 30000."
doc_sync: "docs/OPERATIONS.md section on `aidlc orch agree`: T1-ORCH-SKILL"
---

# T1-ORCH-AGREE

## Deliverable
The lane session asks the configured model whether its claimed item may start. `aidlc orch agree` records the answer, and a disagreement holds the item's cards and ends the claim.

## Prompt
The prompt is plain text, joined by newlines, in this order:
1. The question line: `Can this work item start now beside the running lanes without a conflict of intent or design? Reply on the last line only.`
2. For each member card: the line `== member <card id> ==` and the card file text.
3. For each card of another live claim or of an open goal that no live claim binds, in that order: the line `== running <card id> ==` and the card file text.
4. The reply contract line: `{"verdict":"agree"|"disagree","reason":TEXT}`.

A card id that the registry does not hold adds no text. The files are read from the registry directories of the main checkout.

## Interfaces it reads
- `recordVerdict(file, { item, generation, verdict, reason, session, at }, check)` of `src/state/orch-ledger.ts`: T1-ORCH-LEDGER-VERDICT. One `updateJson` section records the verdict and, for `disagree`, the holds and the claim end. Its order: the replay of a verdict at the latest generation, then `generation`, `ended` and `session`, then `check`.
- This card owns the fresh liveness check after the run (R11). The check reads the goal records in the section and returns `live` when the claim is not among `liveClaims` (TTL, goal status).
- `liveClaims`: T1-ORCH-GROUPS. `OrchVerdict`: T1-ORCH-CONTRACT. `orch.agree.command` and `orch.agree.timeoutMs`: T1-ORCH-LANES.

A difference between the merged interfaces and this card stops the run at PREPARE for a planner ruling.

## Test cases
The fixture of T1-ORCH-CLI, with cards `T1-A`, `T1-B`, `T1-C` and `T1-D`. The test writes `agree-stub.cjs` to the fixture root. The stub reads stdin to its end and writes it to `prompt.txt` beside itself. Then, by its argument:
- `agree`: prints `thinking` and `{"verdict":"agree","reason":"disjoint"}`.
- `disagree`: prints `{"verdict":"disagree","reason":"same design"}`.
- `exit3`: prints the agree line and exits 3.
- `none`: prints `thinking`.
- `malformed`: prints `{"verdict":"maybe","reason":"x"}`.
- `blank`: prints `{"verdict":"agree","reason":" "}`.
- `swap`: copies `swap.json` beside it over the ledger file, whose path is its next argument, then prints the agree line. It stands for a change by another process during the run.

The fixture `aidlc.config.json` sets `orch.agree.command` to `[process.execPath, <stub path>, <mode>]`, with the ledger path after `swap`, and `orch.agree.timeoutMs` to 30000.

## Run rows
The ledger before the run holds the live claim of `T1-A` by `S1` at generation 1, unbound. `swap.json` of each row:
- The same claim with an `at` older than `orch.claimTtlMs` (expired during the run): exit 1, `live` on stderr.
- That claim ended with cause `release`, and a claim of `T1-A` by `S1` at generation 2 (generation replaced): exit 1, `generation` on stderr.
- A `disagree` verdict for `T1-A` at generation 1 by `S1`, holds of `T1-A`, and the claim ended with cause `disagree` (recorded by another process): exit 2, stdout is the stored verdict, though the stub printed `agree`.

## Budget
Estimated added plus deleted lines of the src, test and doc diff (owner ruling 2026-12-05). This file and the sections the lane adds to it do not count.

| Part | Lines |
|---|---|
| `src/cli/main.ts`: option wiring 4, claim check 4, prompt 8, run 3, verdict parse 5, record and exit 6, liveness check and its failure 6, empty command 1 | 37 |
| `tests/surface/orch-cli.test.ts`: stub and config 22 with mode `swap`, items 1 and 2 16, item 3 10, item 4 table 12, item 5 Run rows 14 | 74 |
| Changelog fragment | 1 |
| Margin for the prompt lines | 4 |
| Total | 116 |

## Acceptance
```powershell
npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/cli-cwd-paths.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts && npm run build && npm run bench -- --check
```
- Expected exit code: 0
- Assertion: the new tests and the earlier tests of the file pass, the bench check passes with the baseline unchanged, and the two CLI guard files pass unchanged.

## PR summary

### What
`aidlc orch agree ITEM` asks the configured agreement command whether a claimed item may start. It records the verdict. A disagreement also holds the member cards and ends the claim.

### Why / Intent
A lane session must check its item against the running lanes before it starts (plans/orchestrator.md, spec R29 to R33, R37). The ledger function `recordVerdict` existed; no command called it.

### How / Behaviour
The command reads the ledger with no lock and finds the live claim of ITEM by the session of the `-C` directory. With no session variable and no non-blank `session-default`, it refuses `claim` and creates no default session. It builds the prompt from the member cards, the other live claims and the unbound open goals. `run` of `src/probes/exec.ts` runs the argv with the prompt as input and `orch.agree.timeoutMs`. The command parses the last non-blank stdout line, then calls `recordVerdict` with a fresh liveness check. It exits 0 for agree and 2 for disagree.

### System impact
One subcommand is new. No existing command changes.
CLI/API/state compatibility: New subcommand `orch agree`, exit 0, 1 or 2. The ledger keeps its schema.
Performance and resource lifetime: The agreement command runs once, bounded by `orch.agree.timeoutMs`. `cli.start` loads no new module (263/254, as on main).
Concurrency and locking: No lock is held while the command runs. The record is one ledger section after the command exits.

### Security
Permissions and trust boundaries: The command starts the argv of `orch.agree.command` from the project configuration, with no shell for a plain executable.
Untrusted input: The verdict line is parsed as JSON and checked with the `OrchVerdict` schema fields. Any other output exits 1 and writes nothing.
Secrets and personal data: The prompt holds card file text only.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/orch-cli.test.ts` adds 15 in-process CLI tests with a Node stub run as a file.
Failure cases: exit 3, a timeout after a valid verdict and exit 0, no verdict line, malformed verdict, blank reason, another session, no session, a blank `session-default`, empty command, and three ledger swaps during the run.
Evidence and verification limits: The DoD ran on Windows 11 and Node 22 (Attempt evidence). The test of the process tree end at a timeout belongs to card T1-ORCH-AGREE-2.

### Risk
Medium: the command runs an external process, but writes only after a verdict passes the checks.
Failure and detection: Every refusal exits 1 with its cause on stderr and leaves the ledger byte-equal.
Rollback and state recovery: Revert the commit. Recorded verdicts and holds stay in the ledger; `orch unhold` removes a hold.

### Ownership
Card T1-ORCH-AGREE, goal g-20261205053424-58ed4d.

### Docs
Not applicable: card T1-ORCH-SKILL writes the `aidlc orch` section of docs/OPERATIONS.md. `docs/` and `README.md` do not name `orch agree`.

## Attempt evidence

Attempt 1, 2026-12-05 UTC, Windows 11, Node 22, base origin/main 4a3da522 (T1-ORCH-HOLDS-CLI merged, PR 780). Effort: medium, as the directive gave.

| Item | Proof | Result |
|---|---|---|
| 1 | test "agree" as `S1`: exit 0, stderr empty; stdout and `verdicts` equal `{ item: 'T1-A', generation: 1, verdict: 'agree', reason: 'disjoint', by: 'S1', at }`; `holds` and `claims` deep-equal to before; the lock observer sees one ledger lock with no lock held | pass |
| 2 | test "agree": `prompt.txt` equals the question line, `== member T1-A ==` and its file, `== running T1-B ==` and `== running T1-C ==` with their files, and the contract line last. `T9-NONE` (no registry card) adds no text; `g-b`, bound by the live claim of `T1-B`, adds nothing twice. The stub reads stdin to its end, so it returned only on a closed stdin | pass |
| 3 | test "disagree" on `group:T1-A+T1-D`: exit 2; verdict, holds of `T1-A` and `T1-D` with reason `same design` and `by` `S1`, and `ended` `{ at, by: 'S1', cause: 'disagree', reason: 'same design' }` | pass |
| 4 | tests "agree exit3/linger/none/malformed/blank as S1" (`linger`: a valid verdict and exit 0, with a detached grandchild that holds stdout past `timeoutMs` 1000, gives `agreement command timed out`), "agree agree as S2 refuses claim", "agree agree as no session refuses claim", "... and a blank session-default refuses claim", "... with an empty command refuses orch.agree.command is empty": exit 1, stderr `aidlc: <cause>\n`, ledger byte-equal, the whole `.aidlc` snapshot unchanged; `prompt.txt` absent for the rows not as S1 and the empty command. Test "agree as the default session of the state directory": a non-blank `session-default` is the acting session (exit 0, `by` `default-s1`) | pass |
| 5 | tests "agree after a ledger swap: expired during the run" (exit 1, `live`), "generation replaced" (exit 1, `generation`), "recorded by another process" (exit 2, stdout the stored disagree verdict); ledger equals `swap.json` byte for byte | pass |
| 6 | `npm run build && npm run bench -- --check` in the DoD: `cli.start` modules 263/254 as on main; `bench/baseline.json` not in the diff | pass |
| 7 | `cli-cwd-paths.test.ts` and `cli-inprocess.test.ts` unchanged and in the DoD; the test file diff adds lines only | pass |
| 8 | the `run` call sits in the action before `recordVerdict`, outside every section, with options `cwd`, `input` and `timeoutMs` only | pass |
| 9 | `changelog.d/T1-ORCH-AGREE.md` one line; `changelog-fragments.test.ts` in the DoD | pass |
| 10 | `npm run typecheck` with `check:tree` in the DoD | pass |
| 11 | RED below, and the attempt 2 and 3 RED sections: the final test file on the base source fails 11 new tests, each on its exit-code assertion or the stderr element of a deepEqual | fail as expected |

Test correction before GREEN: "agree" and "disagree" first failed on base inside `within` (no verdict `at`). Each now asserts the exit first; the RED below uses the corrected file.

Budget: added plus deleted lines against origin/main: src 27 + 1 = 28, test 78, fragment 1, total 107 against 116 (attempt 2); attempt 3: src 27 + 1 = 28, test 79, fragment 1, total 108 against 116.

### Guard sweep

`sweep.cjs` outside the worktree applied each loosened form to `src/cli/main.ts`, ran `tests/surface/orch-cli.test.ts`, and restored the source.

| Guard | Loosened form | Tests failed |
|---|---|---|
| empty command gives `orch.agree.command is empty` | condition `false` | agree agree as S1 with an empty command |
| live claim held by the acting session, else `claim` | item only | agree agree as S2 refuses claim |
| own item not in the running cards | filter `true` | agree |
| open goal bound by a live claim not in the running cards | filter `true` | agree |
| card id with no registry file adds no text | condition `false` | agree |
| exit code not 0 | `timedOut` only | agree exit3 |
| `timedOut` | exit code only | attempt 3: agree linger as S1 (attempts 1 and 2: none) |
| attempt 3: a timeout names `timed out`, else the exit code | always the exit code | agree linger as S1 |
| last line with a non-white-space character | last line | agree, disagree, malformed, blank and the three swap rows |
| stdout line that is not JSON gives `no verdict line` | caught as malformed | agree none |
| verdict schema gives `malformed verdict` | condition `false` | agree malformed, agree blank |
| liveness check in the section | returns undefined | swap: expired during the run |
| exit 2 for `disagree` | always 0 | disagree; swap: recorded by another process |
| attempt 2: a session variable names the session | `false` | agree, disagree, the four S1 stub rows and the three swap rows |
| attempt 2: a `session-default` file names the session | `false` | agree as the default session of the state directory |
| attempt 2: `session-default` must hold a non-white-space character | exists only | agree agree as no session and a blank session-default |
| attempt 2: refuse `claim` when no session exists | always resolve | agree agree as no session; ... and a blank session-default |

### DoD receipt

`dod_command` exit 0 (attempt 3):

```text
# tests 193
# pass 193
# fail 0
# skipped 0
# tests 95
# pass 92
# fail 0
# skipped 3
ok   cli.start            [dist] modules 263/254  depBytes 1.27M/1.27M  startFsCalls 142/117  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet
```

The first summary is `check:tree`; the second is the four DoD test files (3 skips are Windows skips in `cli-cwd-paths`).

### RED receipt (raw TAP)

`node --test tests/surface/orch-cli.test.ts`, final test file, source of base 4a3da522. Each failure is cut to its error lines.

```text
not ok 39 - agree
    1 !== 0
not ok 40 - disagree
    1 !== 2
not ok 41 - agree exit3 as S1 refuses agreement command exited 3
    +   "error: too many arguments for 'orch'. Expected 0 arguments but got 2.\n",
    -   'aidlc: agreement command exited 3\n',
not ok 42 - agree none as S1 refuses no verdict line
    +   "error: too many arguments for 'orch'. Expected 0 arguments but got 2.\n",
    -   'aidlc: no verdict line\n',
not ok 43 - agree malformed as S1 refuses malformed verdict
    +   "error: too many arguments for 'orch'. Expected 0 arguments but got 2.\n",
    -   'aidlc: malformed verdict\n',
not ok 44 - agree blank as S1 refuses malformed verdict
    +   "error: too many arguments for 'orch'. Expected 0 arguments but got 2.\n",
    -   'aidlc: malformed verdict\n',
not ok 45 - agree agree as S2 refuses claim
    +   "error: too many arguments for 'orch'. Expected 0 arguments but got 2.\n",
    -   'aidlc: claim\n',
not ok 46 - agree agree as S1 with an empty command refuses orch.agree.command is empty
    +   "error: too many arguments for 'orch'. Expected 0 arguments but got 2.\n",
    -   'aidlc: orch.agree.command is empty\n',
not ok 47 - agree after a ledger swap: expired during the run
    +   "error: too many arguments for 'orch'. Expected 0 arguments but got 2.\n",
    -   'aidlc: live\n',
not ok 48 - agree after a ledger swap: generation replaced
    +   "error: too many arguments for 'orch'. Expected 0 arguments but got 2.\n",
    -   'aidlc: generation\n',
not ok 49 - agree after a ledger swap: recorded by another process
    +   "error: too many arguments for 'orch'. Expected 0 arguments but got 2.\n",
# tests 49
# pass 38
# fail 11
```

### Attempt 2: R3 decision 1 repair

R3 decision 1 (verdict `.review/T1-ORCH-AGREE.r3.1.77ac0d33.json`) blocked: with no session variable and no `session-default`, `resolveSessionId` wrote `session-default` before the `claim` refusal. The action now resolves the session only when a session variable or a non-blank `session-default` names one. Else it refuses `claim` and writes nothing. Each refusal row now also holds the whole `.aidlc` snapshot unchanged.

RED of the new row on candidate 93c76a18, raw TAP (`--test-name-pattern "^agree agree as"`):

```text
ok 1 - agree agree as S2 refuses claim
not ok 2 - agree agree as no session refuses claim
    + actual - expected
    +   'session-default': 'ZGVmYXVsdC00MTlmNjFiZQo=',
ok 3 - agree agree as S1 with an empty command refuses orch.agree.command is empty
# pass 2
# fail 1
```

### Attempt 3: R3 second-pass repair

The second R3 pass (verdict `.review/T1-ORCH-AGREE.r3.3.8eab34c2.json`) blocked: no test ran a timeout, so removing the `timedOut` guard went undetected. Stub mode `linger` prints a valid agree line and exits 0, and a detached grandchild holds stdout for 2500 ms. With `timeoutMs` 1000, `run` reports `timedOut` with exit 0. The refusal now names `agreement command timed out`. The grandchild ends itself; a process listing after the run found no stub process.

RED of the new row on candidate 9d4844bd, raw TAP (`--test-name-pattern "^agree linger"`). Before `detached`, the same row on Windows failed with exit 0, because the grandchild did not keep the pipe open and the verdict was recorded:

```text
not ok 1 - agree linger as S1 refuses agreement command timed out
    +   'aidlc: agreement command exited 0\n',
    -   'aidlc: agreement command timed out\n',
# pass 0
# fail 1
```
