---
id: T1-DOD-GATE
title: A success whose loop-run DoD ran and did not end with dod_exit (another exit code, a timeout, no exit code) is stored as a counted failed attempt with the DoD result as its cause; it keeps the loopDod record, binds no candidate, stores no DoD receipt and leaves the card in BUILD (closes issue 124)
status: merged
branch: T1-DOD-GATE
worktree: D:\wt\AIDLC\T1-DOD-GATE
plan_ref: plans/execution-gate.md#7-task-split-dependencies-and-parallel-windows
allow_paths:
  - src/loop/card-runner.ts
  - src/cli/main.ts
  - tests/scenarios/dod-record.test.ts
  - tests/surface/loop-evidence-docs.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T1-DOD-GATE.md
  - specs/tasks/T1-DOD-GATE.md
dod_command: npm run typecheck && node --test tests/scenarios/dod-record.test.ts tests/surface/loop-evidence-docs.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/candidate-withdraw.test.ts tests/core/effort.test.ts tests/surface/templates.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
requirements:
  - R1. WHEN `recordAttempt` (src/loop/card-runner.ts:1196) records `--outcome success`, every refusal has passed and the `loopDod` record of the call (:1268) has `ran` true and `timedOut` true or an `exitCode` other than `expectedExit` (null included), the attempt shall be stored as the existing failed-attempt path stores `--outcome fail` (`finishAttempt` of src/core/effort.ts:200 on the episode as it was before the call finished the attempt), with `outcome` `fail` and the cause of R2.
  - R2. The cause shall be `loop DoD timed out after <timeoutMs> ms` when `timedOut` is true, else `loop DoD ended without an exit code, expected <expectedExit>` when `exitCode` is null, else `loop DoD exit <exitCode>, expected <expectedExit>`.
  - R3. The attempt stored under R1 shall keep the `loopDod` record, the `progress` the call was given (false when none) and, as `evidence`, the call's `evidence` when it has one followed by `worker receipt: <the dodReceipt text>` (joined by `; `); the one `ATTEMPT_FINISHED` event of the call carries `outcome` `fail`, that cause and `refutedBy` `loop-dod`.
  - R4. The run saved under R1 shall keep `candidate`, `pendingRepair` and `state` as they were stored before the call, hold no `dodReceipt` and no `blockedReceipt`, and hold the `redReceipt` the call was given, else the stored one - the fields a recorded `--outcome fail` writes today (:1274), by the one existing save, with no store write, journal append or owed event added, removed or moved.
  - R5. WHEN the record has `ran` false, or `ran` true with `timedOut` false and `exitCode` equal to `expectedExit`, `recordAttempt` shall store the success as it does at 35de54fe.
  - R6. `aidlc card attempt <card> --outcome success` (src/cli/main.ts:663-668) shall print, in its text output for a success stored under R1, `recorded fail: the loop-run DoD refuted the success (<cause>); attempts=<n> terminal=<t>; run` followed by the `aidlc card next <card>` hint in backticks, in place of `recorded success; ...`, and exit 0; its JSON output and every other outcome's line are unchanged.
  - R7. docs/OPERATIONS.md (the Loop-run DoD record paragraph, :108), docs/ARCHITECTURE.md (the card-run row, :191) and the new changelog.d/T1-DOD-GATE.md shall carry the texts of Acceptance detail 2.
acceptance:
  - 1. tests/scenarios/dod-record.test.ts, the test "a failing DoD is recorded and changes nothing else" (:99-112) is replaced by "T1-DOD-GATE acceptance 1 - a DoD that exits with another code than dod_exit stores the success as a failed attempt". dod_command `node dod.mjs 3`, a success recorded with the file's `SUCCESS` input - the stored attempt 1 has `outcome` `fail`, `cause` `loop DoD exit 3, expected 0`, `progress` false, `evidence` `worker receipt: dod:1` and a `loopDod` with `exitCode` 3 and `expectedExit` 0; the run has `state` `BUILD`, no `effort.terminal`, no `dodReceipt`, no `candidate` and `redReceipt` `red:1`; the journal's one `ATTEMPT_FINISHED` event has `outcome` `fail`, that cause and `refutedBy` `loop-dod`; the status line still holds `exit=3 dod_exit=0 DIFFERS` and matches `LINE_FORM`; `card next` then returns a `build` directive whose `attempt` is 2. The replaced assertion is `assert.deepEqual(projection(run), passing)` (:107), which pinned the rule this card reverses. Fails on main by assertion (`outcome` `success`). [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Same file, the test "a DoD past the timeout is ended with its process tree" (:114-154) keeps its record and process-tree assertions, and its line :130 (`effort.terminal` `succeeded`, `dodReceipt` `dod:1`) becomes - the attempt has `outcome` `fail` and `cause` `loop DoD timed out after 10000 ms`, and the run has no `effort.terminal` and no `dodReceipt`. Fails on main by assertion. [R1] [R2] [R4] [dod arm 2]
  - 3. Same file, new test "T1-DOD-GATE acceptance 3 - a DoD receipt with no exit code and no timeout is a failed attempt". A `CardRunner` built as `atBuild` builds it, with a runner that answers the dod_command with `{ exitCode: null, timedOut: false }`; the attempt has `outcome` `fail` and `cause` `loop DoD ended without an exit code, expected 0`. Fails on main. [R1] [R2] [dod arm 2]
  - 4. Same file, new test "T1-DOD-GATE acceptance 4 - two refuted successes in a row with an exit code stop the card by the same-cause rule, also when the codes differ, and not when the second reports progress". Three runs with dod_command `node dod.mjs 3`, each - a refuted success, `card next` (a `build` directive), a second refuted success. (a) Unchanged DoD - after the second, `effort.terminal` is `same-cause-stop`, and `card next` returns a `stop` directive with `run.stop.reason` `card`. (b) The test rewrites `dod.mjs` between the attempts so that it exits with its argument plus 1 (4) - the causes are `loop DoD exit 3, expected 0` and `loop DoD exit 4, expected 0` and the terminal is `same-cause-stop` (`normaliseCause` reads every number as `N`, effort.ts:231-238). (c) The second success is recorded with `progress: true` - no `effort.terminal`, and `card next` returns a `build` directive whose `attempt` is 3. Fails on main. [R1] [R3] [dod arm 2]
  - 5. Same file, new test "T1-DOD-GATE acceptance 5 - a refuted success keeps the stored candidate and the pending repair, clears the stored receipts and stores the RED receipt it carries". The run is first patched (`c.patch`) with `candidate` `{ sha: PRIOR, dirty: false, untracked: [], digest: PRIOR }`, `dodReceipt` `old`, `blockedReceipt` `{ dodReceipt: 'old', candidateDigest: PRIOR, stage: 'formal' }` and `pendingRepair` `{ kind: 'merge-conflict', detail: 'x', at: <the fixture clock> }`; after a refuted success with `redReceipt` `red:2` the stored `candidate` deep-equals the patched one (sha `PRIOR`, no `baseSync` key, not the probed HEAD), `pendingRepair` deep-equals the patched one, `dodReceipt` and `blockedReceipt` are absent and `redReceipt` is `red:2`. Fails on main. [R4] [dod arm 2]
  - 6. Same file, new test "T1-DOD-GATE acceptance 6 - card attempt prints that the loop-run DoD refuted the success and exits 0". The fixture of acceptance 1 before any attempt; `aidlc card attempt T1-DR --goal <id> --outcome success --dod-receipt dod:1 --red-receipt red:1 --no-json` started from the sources as the file's `status` helper starts `card status` (:75; the fixture directory holds no aidlc.config.json, so the CLI runs on the default `dry-run` ship path, src/config.ts:128, and runs the DoD in the fixture's worktree directory) - exit 0, and stdout holds the line of R6 with the cause `loop DoD exit 3, expected 0`, `attempts=1` and `terminal=-`; the same command with `--json` in place of `--no-json` on a second fixture prints a document whose `effort.attempts[0].outcome` is `fail` and that has no `dodReceipt`. Fails on main (`recorded success`). [R6] [dod arm 2]
  - 7. Same file - the tests "a passing DoD is recorded on the success through the DoD call of the sweep", "a dirty worktree refuses the success before any DoD", "a run with no worktree directory records the DoD as not run and starts nothing", "a record written before the card parses and shows loopDod=-" and "commit and clean are absent when no probe of this call read them" pass with no line changed. They pass on main and with this card. [R5] [dod arm 2]
  - 8. tests/surface/loop-evidence-docs.test.ts - the constants `O1` (:14-15) and `A1` (:16-17) become the paragraph and the row text of Acceptance detail 2; `E1`, `I1` and every test body stay. Its tests "OPERATIONS.md carries the loop-run DoD paragraph after the DoD receipt paragraph" and "ARCHITECTURE.md names the DoD run record in the card-run row" fail with the new documents and the old constants, and pass with both changed. [R7] [dod arm 2]
  - 9. tests/scenarios/dirty-success.test.ts, dod-receipt-required.test.ts and review-rule-ship.test.ts (whose fixtures answer the DoD with exit 0 since T1-DOD-GATE-FIXTURES), tests/scenarios/fault-points.test.ts (the writes of `card attempt`), tests/scenarios/candidate-withdraw.test.ts, tests/core/effort.test.ts, tests/surface/templates.test.ts and tests/surface/prose.test.ts pass with no line changed. [R4] [R5] [dod arm 2]
  - 10. changelog.d/T1-DOD-GATE.md holds the entry of Acceptance detail 2 followed by one line feed (reviewer-verified against the diff), and tests/surface/changelog-fragments.test.ts passes with the new file. [R7] [dod arm 2]
depends_on: [T1-DOD-GATE-FIXTURES, T1-CHANGELOG-FRAGMENTS]
budget: 190
size_exception: "approved by Claude and Codex on accepting R5 of T0-CARD-SIZE-150; preserves this pre-existing budget during the limit change"
tdd: true
sweep: "Main at 35de54fe. How a failed attempt is recorded today, read - `recordAttempt` finishes the attempt first (`finishAttempt`, card-runner.ts:1231, which refuses a terminal episode, effort.ts:204, and requires a cause on a fail, :208), queues one `ATTEMPT_FINISHED` event (:1232), then, for a success only, probes the candidate and refuses a dirty one (:1237-1249), a withdrawn one (:1254) and a missing receipt (:1265), runs `loopDod` (:1268) and puts the record on the attempt (:1269); the one save (:1274) writes `dodReceipt` (the given one on a success, undefined on a fail), `blockedReceipt` (undefined on a fail), `redReceipt` (the given one, else the stored one, for every outcome), `candidate` (probed only on a success) and `pendingRepair` (cleared only by a success, `clearsPendingRepair`, :3450-3454). `finishAttempt` sets `progress` to false when none is given (effort.ts:217) and, on a fail, the terminal of a ladder stop other than `exhausted` (:224-227); the same-cause rule compares the last two evaluated attempts by `normaliseCause` and needs both without progress (:79). BUILD follows from the missing receipt (`buildIncomplete`, card-runner.ts:849). Events - `refutedBy` is already on the `ATTEMPT_FINISHED` of a withdrawal (:1299) and of a ship failure (:3065). Measured on a scratch copy with a prototype of R1 to R4 (never committed) - the whole suite (3737 tests) fails in tests/scenarios/dod-record.test.ts (the two tests acceptance 1 and 2 change) and in the three fixture files T1-DOD-GATE-FIXTURES repairs, and nowhere else; a refuted success left state `BUILD`, attempt 1 `fail` with cause `loop DoD exit 3, expected 0`, no terminal, no receipt, no candidate; `card next` gave `build` with attempt 2; a second one gave `same-cause-stop`, and `card next` then a `stop` directive with stop reason `card`. Text pins - `git grep -n -e loopDod -e LOOP_DOD -e dodTimeoutMs -- tests` finds tests/scenarios/dod-record.test.ts and tests/surface/loop-evidence-docs.test.ts only; the latter pins the whole OPERATIONS paragraph as one line (`O1`, with its neighbours at :59), the ARCHITECTURE row text (`A1`, :64) and the CHANGELOG entry of T1-DOD-RECORD-2 (`E1`, which this card leaves as it is). `git grep -n -e 'recorded success;' -e 'attempts=' -- tests docs templates .claude README.md` finds nothing, so no test or document pins the line of main.ts:667. `loopDodLine` (main.ts:107-114) prints the last attempt that carries a record whatever its outcome, so it needs no change and its `DIFFERS` stays true. Write protocol - .claude/skills/verify-card-run-writes/SKILL.md covers `CardRunner.recordAttempt`; tests/scenarios/fault-points.test.ts drives `card attempt` as a success on a run with no worktree directory (`ran: false`, R5), R4 adds, removes and moves no write, and the skill lists failed attempts under Not covered, so the check and its coverage record stay as they are and the test is in the DoD."
forbid:
  - a change to src/core/effort.ts, src/core/types.ts, src/core/card-machine.ts or the card state precedence; the gate reuses `finishAttempt` and the `Attempt` shape as they are
  - a second store write, a journal append or an owed event for the refutation, or the DoD run moved before any refusal of `recordAttempt`
  - a gate on `ran: false`, or a success kept when the DoD ran and did not end with `dod_exit`
  - removing or relaxing the `--dod-receipt` requirement
  - a non-zero exit of `aidlc card attempt` for a refuted success, or a new CLI option, configuration key or environment variable
  - changing an assertion of tests/scenarios/dod-record.test.ts other than the two acceptance 1 and 2 name, or a line of a test file outside allow_paths
  - editing `E1` or `I1` in tests/surface/loop-evidence-docs.test.ts, the CHANGELOG entry of T1-DOD-RECORD-2, either implementer agent copy, the aidlc-loop skill files or .claude/skills/verify-card-run-writes/SKILL.md
  - a change to CHANGELOG.md; the entry is this card's own fragment, and the card changes no byte of CHANGELOG.md
  - a change to the R3 policy, REVIEW.md or the review allowances
  - in the test file `Date.now()`, a temporary directory outside the fixture's own, or a process left running
non_goals:
  - running the DoD in a clean checkout, or running more tests than `dod_command` names (specs/execution-gate.md, Non-goals)
  - dropping the worker's DoD receipt; it is still required and is kept in the refuted attempt's evidence
  - a not-counted outcome for a DoD that ended without an exit code (a spawn error, a failed tree helper, output over 64 MiB, src/probes/exec.ts); it is a counted failure, since nothing shows the DoD passed
  - telling the worker in the BUILD narration or the agent files that a success can be refuted; the `card attempt` line and `card status` say it
  - a DoD that passes only in the worker's shell (an environment variable, a path); it now fails the attempt, and the fix is the card's `dod_command`
  - the `review-fix` state; a success recorded while a review block is pending and refuted here leaves `state` as stored, and `card next` selects from the evidence as after any failed attempt
  - reading the record in the ship, the review gates or the audit
hygiene: "Line numbers are from main at 35de54fe; read them again at PREPARE. Starts after T1-DOD-GATE-FIXTURES has merged and after card T1-REVIEW-FOLLOWUP-ISSUE of plans/review-recall.md has merged (both edit card-runner.ts; plans/execution-gate.md, Order of work, item 4). Before the first edit, run the probe of T1-DOD-GATE-FIXTURES (its hygiene) again on the base; a fixture it finds outside the four files is that card's follow-up, not an edit here. Measured on 2026-11-16 - the state directory held 25 successful attempts with a `loopDod` record; all 25 ran and met `dod_exit`, none timed out, durations p50 58 s, p90 171 s, max 234 s. Revert table before the first review, each a scratch change restored afterwards - the gate dropped (1 to 6 red); the probed candidate kept on a refuted success (5 red); `pendingRepair` cleared (5 red); the receipt stored (1, 2 and 5 red); `refutedBy` dropped (1 red); the null exit code read as a pass (3 red); `progress` forced to false (4c red); the CLI line left as `recorded success` (6 red); the old O1 sentence put back (8 red)."
---

# T1-DOD-GATE

## Deliverable
`aidlc card attempt <card> --outcome success` no longer records a success that the loop's own run of the card's DoD refutes. When that run exits with another code than `dod_exit`, times out or gives no exit code, the attempt is a counted failure with the DoD result as its cause, the record stays on it, and the card stays in BUILD. A DoD that did not run, and one that met `dod_exit`, are recorded as today.

## Why
Owner decision of 2026-11-16 (`intent/execution-gate.md`): a refuted success is a counted failed attempt. Since T1-DOD-RECORD-2 the loop runs the DoD on every success and stores the result, and nothing reads it: a candidate is ready when the worker's own receipt text is present (card-runner.ts:849-850; GitHub issue 124, "The DoD receipt of a card attempt is self-attested text"). On 2026-11-16 all 25 recorded loop runs met `dod_exit`, so the gate is expected to change no outcome of a truthful worker. Spec `specs/execution-gate.md` R1 to R4.

The same-cause rule applies as it stands: two refuted successes in a row whose causes are equal after `normaliseCause`, neither with `--progress`, end the episode with `same-cause-stop`. Every number reads as `N`, so two different exit codes are one cause; an exit code and a timeout are two causes. A timed-out DoD is therefore also bounded: two in a row stop the card. The recorded maximum is 234 s against the 540 s limit.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/dod-record.test.ts tests/surface/loop-evidence-docs.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/candidate-withdraw.test.ts tests/core/effort.test.ts tests/surface/templates.test.ts tests/surface/prose.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: dod arm 1 is `npm run typecheck`, dod arm 2 is the `node --test` command; every acceptance test above passes.

## Acceptance detail

### 1. Where the gate stands
After the last refusal of a success (the DoD receipt check, :1265) and the `loopDod` call (:1268), before the save (:1274). A refused success still runs no DoD and records nothing. When the record refutes the success, the attempt is finished again as a failure from the episode as it stood before :1231, the candidate goes back to the stored one, and the save and the queued `ATTEMPT_FINISHED` event take the outcome `fail`.

### 2. The document texts
docs/OPERATIONS.md, the paragraph that starts `Loop-run DoD record (card T1-DOD-RECORD-2).` (one line, :108). Its sentence "The record changes no card state, outcome or allowance: the DoD receipt above is still what the card machine requires, and an exit that differs from `dod_exit` stops nothing." becomes:

"A DoD that ran and did not end with `dod_exit` refutes the success (card T1-DOD-GATE, issue 124): on another exit code, a timeout or no exit code, the attempt is stored as a counted failure whose cause names what the DoD gave (`loop DoD exit 1, expected 0`, `loop DoD timed out after 540000 ms` or `loop DoD ended without an exit code, expected 0`), the record stays on that attempt, the stored candidate and a pending repair stay as they were and no DoD receipt is stored, so `aidlc card next` gives the next build attempt; two such failures in a row with the same cause and no `--progress` end the episode with `same-cause-stop` and stop the card, as two recorded failures with one cause do. A DoD that did not run (`ran: false`), or that ended with `dod_exit`, leaves the success as recorded, and the DoD receipt above is still required."

Every other sentence of the paragraph stays, and the paragraph stays one line between the same two neighbours.

docs/ARCHITECTURE.md, the card-run row (:191). Its text "the loop-run DoD record `loopDod` of a successful attempt (card T1-DOD-RECORD-2: commit, clean worktree, exit code or timeout, expected exit, duration, output sha256 and tail, or not run with its reason; it changes no state)," becomes "the loop-run DoD record `loopDod` of an attempt (cards T1-DOD-RECORD-2 and T1-DOD-GATE: commit, clean worktree, exit code or timeout, expected exit, duration, output sha256 and tail, or not run with its reason; a DoD that ran and did not end with `dod_exit` makes the attempt a counted failure),", still between "receipts, " and " closure flags".

changelog.d/T1-DOD-GATE.md (new), this one line and one line feed:

"- T1-DOD-GATE (issue 124): a success whose loop-run DoD ran and did not end with `dod_exit` is no longer recorded as a success. `aidlc card attempt <card> --outcome success` stores the attempt as a counted failure when the DoD it runs (card T1-DOD-RECORD-2) exits with another code, times out or ends without an exit code: the cause names the exit code and the expected one, or the timeout, the `loopDod` record stays on the attempt, no candidate is bound and no DoD receipt is stored, so the card stays in BUILD and `aidlc card next` gives the next attempt; two such failures in a row with the same cause and no `--progress` stop the card, as any two failures with one cause do. The command then prints `recorded fail: the loop-run DoD refuted the success (<cause>)` and exits 0. A DoD that did not run, as on a run with no worktree directory, and a DoD that ends with `dod_exit` are recorded as before, and the worker's `--dod-receipt` is still required. This replaces the statement of the T1-DOD-RECORD-2 entry in CHANGELOG.md that the record changes no card state, outcome or allowance."

## PR summary

### What
`aidlc card attempt <card> --outcome success` no longer keeps a success that the loop's own DoD run refutes. Before: a DoD exit of 3 against `dod_exit` 0 printed `recorded success; attempts=1 terminal=succeeded`. After: it prints `recorded fail: the loop-run DoD refuted the success (loop DoD exit 3, expected 0); attempts=1 terminal=-` and the card stays in BUILD.

### Why / Intent
GitHub issue 124: the DoD receipt of a card attempt is text the worker writes, and the loop never checked it. Owner decision of 2026-11-16 (`intent/execution-gate.md`): a refuted success is a counted failed attempt. The option not taken is a not-counted outcome; it would let a worker retry a false success without limit.

### How / Behaviour
`CardRunner.recordAttempt` runs the DoD after every refusal, as before. When the run ended with another exit code, a timeout or no exit code, it finishes the attempt again from the episode before the call, as `fail` with a cause that names the result. The one save keeps the stored candidate and pending repair, and stores no DoD receipt. The `ATTEMPT_FINISHED` event carries `refutedBy: loop-dod`. `src/cli/main.ts` prints the refuted line. Read `src/loop/card-runner.ts`, then `src/cli/main.ts`, then `tests/scenarios/dod-record.test.ts`.

### System impact
CLI/API/state compatibility: No new option, key or exit code; a refuted success exits 0. Stored records keep their shape; the attempt holds `outcome: fail` and the `loopDod` record.
Performance and resource lifetime: Not applicable: the DoD already ran once per success; no process or file is added.
Concurrency and locking: Not applicable: the change adds no store write, journal append or lock.

### Security
Permissions and trust boundaries: Not applicable: the DoD command and its runner are unchanged.
Untrusted input: The cause holds only numbers from the DoD record; the worker receipt text goes into the attempt evidence as before.
Secrets and personal data: Not applicable: no new output reaches logs or the pull request.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/scenarios/dod-record.test.ts` replaces one test, changes one assertion and adds four tests for acceptance 1 to 6. `tests/surface/loop-evidence-docs.test.ts` pins the new document texts.
Failure cases: another exit code, a timeout, no exit code, two refutations in a row with one cause or two codes, and a refutation with `--progress`.
Evidence and verification limits: The DoD ran on Windows 11 with Node 22; the receipt is in Attempt evidence. Linux was not run locally; CI runs it.

### Risk
Medium: a truthful worker whose DoD passes only in its own shell now gets a counted failure. On 2026-11-16 all 25 recorded loop runs met `dod_exit`.
Failure and detection: A wrong refutation shows as `recorded fail: the loop-run DoD refuted the success` and a `DIFFERS` `loopDod=` line in `aidlc card status`.
Rollback and state recovery: Revert the commit. Refuted attempts stay stored as failures; a stopped card continues only by the owner's `aidlc card continue`.

### Ownership
Card T1-DOD-GATE, goal g-20261207074818-316cae, issue 124, plan `plans/execution-gate.md` section 7.

### Docs
`docs/OPERATIONS.md` (Loop-run DoD record paragraph), `docs/ARCHITECTURE.md` (card-run row) and `changelog.d/T1-DOD-GATE.md`.

## Attempt evidence

Base sync: the worktree was fast-forwarded to b22515c0 (T1-DOD-GATE-FIXTURES-SCAFFOLD, PR 866) before RED.

Hygiene probe at PREPARE (base c3cbbb93): an uncommitted log line after the `loopDod` call of `recordAttempt` logged every success whose record ran and did not meet `dod_exit`; the 93 files of `git grep -l -e 'recordAttempt(' -e "'attempt'" -- tests` each ran with it (all exit 0), then the line was restored. Logged: tests/scenarios/dirty-success.test.ts 8 (scaffold variants, the pwsh DoD call, exit 127; fixed by T1-DOD-GATE-FIXTURES-SCAFFOLD, after which the file passes with the gate: 35 pass, 0 fail, 1 skipped), tests/scenarios/dod-record.test.ts 2 (its own exit 3 and timeout), tests/scenarios/dod-virtualenv.test.ts 1 (`aidlc-venv-probe-450`, exit 1; that test reads only the record and passes with the gate; a T1-DOD-GATE-FIXTURES follow-up, not edited here).

RED receipt: commit 3619a8c0 (tests, docs and changelog; main code), `node --test tests/scenarios/dod-record.test.ts`: tests 11, pass 5, fail 6. Acceptance 1, 2 and 3 failed by deepEqual on the stored outcome, 4 and 5 on `outcome` `success` against `fail`, 6 on the printed `recorded success; attempts=1 terminal=succeeded` line. Acceptance 8 failed with the new documents and the old constants (2 of 4 tests).

| Item | Proof | Result |
|---|---|---|
| 1 | dod-record.test.ts "T1-DOD-GATE acceptance 1 - ..." | RED at 3619a8c0, passes |
| 2 | dod-record.test.ts "a DoD past the timeout is ended with its process tree" | RED at 3619a8c0, passes |
| 3 | dod-record.test.ts "T1-DOD-GATE acceptance 3 - ..." | RED at 3619a8c0, passes |
| 4 | dod-record.test.ts "T1-DOD-GATE acceptance 4 - ..." (a), (b), (c) | RED at 3619a8c0, passes |
| 5 | dod-record.test.ts "T1-DOD-GATE acceptance 5 - ..." | RED at 3619a8c0, passes |
| 6 | dod-record.test.ts "T1-DOD-GATE acceptance 6 - ..."; it also checks that `--outcome fail` and a passing success print their lines as on main (guards G11, G12) | RED at 3619a8c0, passes |
| 7 | the five named tests of dod-record.test.ts, no line changed | pass |
| 8 | loop-evidence-docs.test.ts, `O1` and `A1` changed, `E1`, `I1` and test bodies unchanged | RED with old constants, passes |
| 9 | dirty-success, dod-receipt-required, review-rule-ship, fault-points, candidate-withdraw, effort, templates, prose tests, no line changed | pass (DoD) |
| 10 | changelog.d/T1-DOD-GATE.md, one line and one line feed; changelog-fragments.test.ts | pass (DoD) |

Guard sweep (each loosened form applied alone, `node --test tests/scenarios/dod-record.test.ts` run, then restored):

| Guard | Loosened form | Failing tests |
|---|---|---|
| G1 the gate | `if (refuted)` to `if (false)` | acceptance 1 to 6 |
| G2 `!loopDod.ran ? undefined` | check removed | equivalent: a `ran: false` record has no `timedOut`, `exitCode` or `expectedExit`, so the chain gives no cause; the check narrows the type |
| G3 `exitCode !== expectedExit` | `true` | acceptance 6 (a passing success) |
| G4 null exit code | read as a pass | acceptance 3 |
| G5 stored candidate restored | probed candidate kept | acceptance 1, 5 |
| G6 pending repair by the stored outcome | by the input outcome | acceptance 5 |
| G7 receipt by the stored outcome | by the input outcome | acceptance 1, 2, 4, 5, 6 |
| G8 `refutedBy: 'loop-dod'` | dropped | acceptance 1 |
| G9 `progress: input.progress` | `false` | acceptance 4 |
| G10 empty evidence filtered | filter removed | acceptance 1 |
| G11 CLI `o.outcome === 'success'` | removed | acceptance 6 |
| G12 CLI `last?.outcome === 'fail'` | removed | acceptance 6 |
| G13 CLI refuted line | `recorded ${o.outcome}` | acceptance 6 |
| G14 the queued `ATTEMPT_FINISHED` takes the refuted payload (repair of R3 decision 2, F1) | payload update removed | acceptance 1 |

Repair of R3 decision 2, F1 (class moved-attempt-owed-event, one site in allow_paths): the `ATTEMPT_FINISHED` event is queued again directly after `finishAttempt`, as on main. A refutation replaces that queued entry in place with `cardOwedEvent` under the same key, so no owed event is added, removed or moved. Input forms the repair handles: a success the DoD refutes (acceptance 1, 2, 3: the one event has `outcome` `fail`, the cause and `refutedBy`), a success the DoD meets or that runs no DoD (acceptance 7: the payload of main), and a fail or not-counted outcome (no DoD, the payload of main; fault-points.test.ts and candidate-withdraw.test.ts). Not covered by a test: that the replaced entry keeps its key; the code reads the key from the queued entry, and no acceptance item observes the key.
