---
id: T0-ORCH-LANE-CAP
title: "`aidlc orch --lane-cap N` sets the lane target of that one call to the smaller of the CPU target and N, an integer from 1 to 16, and writes nothing (issue 1141)"
status: todo
branch: T0-ORCH-LANE-CAP
worktree: D:\wt\AIDLC\T0-ORCH-LANE-CAP
allow_paths:
  - src/cli/main.ts
  - tests/surface/orch-cli.test.ts
  - changelog.d/T0-ORCH-LANE-CAP.md
  - specs/tasks/T0-ORCH-LANE-CAP.md
dod_command: npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHERE `aidlc orch` is given `--lane-cap N`, the command shall pass the smaller of the `laneTarget` result and N to `selectOrch` as the lane target, so `lanes.target` holds that value.
  - R2. The command `aidlc orch` shall accept as the value of `--lane-cap` only the decimal digits of an integer from 1 to 16, with no sign, space or leading zero.
  - R3. IF the value of `--lane-cap` fails R2, THEN `aidlc orch` shall exit 1 with the standard error line `aidlc: --lane-cap must be an integer from 1 to 16, not <the value as a JSON string>` and print nothing on standard output.
  - R4. IF `--lane-cap` is given with no value, THEN `aidlc orch` shall exit 1 with the standard error line `error: option '--lane-cap <n>' argument missing` and print nothing on standard output.
  - R5. WHEN `aidlc orch` runs without `--lane-cap`, the command shall print the directive as before.
  - R6. `aidlc orch --lane-cap N` shall write no file and create no `session-default`, as `aidlc orch` does.
  - R7. WHERE `--brief` and `--lane-cap N` are both given, the brief view shall hold the capped target of R1 in `lanes.target`.
  - R8. `changelog.d/T0-ORCH-LANE-CAP.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. New test `lane cap: cap 1 dispatches one of two ready items at a CPU target of 5, and waits beside two running lanes` of `tests/surface/orch-cli.test.ts`. At CPU busy 0, `--lane-cap 1` with the ready cards T1-A and T1-B gives `dispatch`, lanes `{1, 0, 1}` and the item T1-A. With two unbound live claims it gives `wait`, lanes `{1, 2, 0}` and no item. The helper `orchOut` checks that each call leaves the fixture byte-equal and makes no `session-default`. RED on bb7a404a, exit 1: stderr `error: unknown option '--lane-cap'`, and `orchOut` gets status 1 where it asserts 0. [R1] [R6] [dod arm 2]
  - 2. New test `lane cap: a cap at or above the CPU target changes no byte, a lower cap equals lane bounds of the cap, and the brief view shows the capped target` of the same file. The fixture holds a live claim of T1-B, T1-E on the path of T1-B, the small bugs T1-G1 and T1-G2 under `src/grp/`, T1-A and a hold on T1-H. At busy 80 (CPU target 3), caps 3, 4 and 16 print the bytes of no cap. At busy 0, `--lane-cap 3` prints the bytes `aidlc orch` prints with `orch.minLanes` and `orch.maxLanes` 3: lanes `{3, 1, 2}`, the items T1-A and `group:T1-G1+T1-G2`, the reason of T1-E and the hold. `--brief --lane-cap 1` gives `wait`, lanes `{1, 1, 0}`, no item and `holdCount` 1. RED on bb7a404a: as item 1. [R1] [R5] [R6] [R7] [dod arm 2]
  - 3. New test `lane cap: a missing, fractional, zero, negative, out-of-range or non-decimal value exits 1, prints nothing on standard output and writes nothing` of the same file. The values `1.5`, `0`, `-1`, `17`, the empty string, ` 2`, `+2`, `02`, `1e1` and `0x2` each give the R3 line. A missing value gives the R4 line. The fixture stays byte-equal. RED on bb7a404a, exit 1: deepStrictEqual gets stderr `error: unknown option '--lane-cap'` where the R3 line for `1.5` is expected. [R2] [R3] [R4] [R6] [dod arm 2]
  - 4. Every other test of the DoD files passes, the directive rows and the brief tests among them. Existing lines of `tests/surface/orch-cli.test.ts` change only in the `Setup` type and the `fixture` card render, which gain an optional `diagnosis`, and in the `orch` helper, which gains an `argv` rest parameter. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R5] [dod arm 2]
  - 5. Mutant sweep in the attempt evidence. Each mutant runs alone, and its named tests fail. L1 the cap ignored: items 1 and 2. L2 the cap replaces the CPU target: item 2. L3 `Math.max` in place of `Math.min`: items 1 and 2 and the directive rows. L4 a cap of 1 when the option is absent: item 2 and the directive rows. V1 the check `/^\d+$/`: item 3. V2 the check `/^([1-9]|1[0-7])$/`: item 3. V3 no check: item 3. [R1] [R2] [R3] [R5]
  - 6. The changelog fragment meets R8, and `tests/surface/changelog-fragments.test.ts` passes. Its text is reviewer-verified against the diff. [R8] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 54
tdd: true
sweep: "Base: origin/main bb7a404a. Lines read with `git grep -n` on the base. `laneTarget` (src/core/orch.ts:9-13) has one caller, the `aidlc orch` action (src/cli/main.ts:1570); `selectOrch` reads `input.target` only for the free lanes (src/core/orch.ts:106). `claim`, `bind`, `release` and `agree` pass target 0 (src/cli/main.ts:1579, 1616, 1636), and `admitClaim` reads no target, so the cap reaches no claim. The `orch` skill (.claude/skills/orch/SKILL.md:16, 23, 24 and the template copy) runs `aidlc orch` and `aidlc orch --brief` with no cap and stays. templates/CLAUDE.aidlc.md:19, CLAUDE.md:133 and README.md:82 stay true. Docs that state the lane target: docs/OPERATIONS.md:1066, 1078, 1080, docs/ARCHITECTURE.md:12, specs/orchestrator.md:16 (R1), :40 (R19) and :104-109; doc_sync updates them. Open cards T0-QUOTA-HEADER-DELAY, T0-RELEASE-TERMINAL-REPLAY, T0-SHIP-MERGE-QUEUE, T0-AMBITION-TARGET-DROPPED, T0-PLAN-BOOKKEEPING-STALL, T0-PACKAGE-CONFIG-STOP and T0-INSTALL-SMOKE-INIT hold no path of this card. T0-PACKAGE-CONFIG-STOP holds docs/OPERATIONS.md, which this card leaves to doc_sync. T0-ORCH-AGREE-METRICS (issue 1145) also changes src/cli/main.ts and tests/surface/orch-cli.test.ts, so it depends on this card; their hunks touch different lines."
forbid:
  - network
  - "a change to src/core/orch.ts, src/core/types.ts, src/config.ts or the orch ledger"
non_goals:
  - "a limit in `aidlc orch claim`: the cap shapes the suggestion of one call, and a claim is admitted as before"
  - "a stored cap: no configuration key, environment variable, ledger field or session file"
  - "a field for the cap or the CPU target in `OrchDirective` or the brief view; `lanes.target` holds the capped target, and src/core/types.ts is held by T0-RELEASE-TERMINAL-REPLAY and T0-SHIP-MERGE-QUEUE"
  - "a change of the `orch` skill: an owner who wants the cap passes it to the orchestrator session"
  - "a quota detection, a token count or a cancel of a running lane; a lower target stops no lane that runs"
  - "docs/OPERATIONS.md, docs/ARCHITECTURE.md and specs/orchestrator.md: doc_sync changes them after merge, so this card stays disjoint with T0-PACKAGE-CONFIG-STOP, which holds docs/OPERATIONS.md"
hygiene: "Issue 1141, proposed change as written: the flag `--lane-cap N`, `min(cpuTarget, N)` passed to the selector, a value of 1 below `orch.minLanes`, decimal integers 1 to 16. A ceiling above the CPU target cannot raise it. Prototype on bb7a404a: 43 changed lines outside the card file (src/cli/main.ts 7, tests/surface/orch-cli.test.ts 35, the fragment 1). Budget 54 is 125% of 43, rounded up; the issue cap is 105. RED, Windows, Node 22: `node --test --test-name-pattern \"^lane cap:\" tests/surface/orch-cli.test.ts` exits 1, tests 3, pass 0, fail 3; items 1 and 2 fail in `orchOut` with `1 !== 0` after `error: unknown option '--lane-cap'`; item 3 fails its deepStrictEqual on that stderr. On the prototype the DoD exits 0, and each mutant of item 5 failed its named tests. The 60 other test files `aidlc cards impact` lists for the card's paths give 1,299 pass, 0 fail, 27 skipped. Lessons checked (docs/LESSONS.md, ten newest): T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T0-EVALS-EXIT-LOAD (run the mutants in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (the skill copies do not change, so no size-capped file moves). Older: T0-SHIP-SKIPRED-DECLARED (a RED receipt pasted into a card holds no temporary path under the user profile). The fixtures keep their state under a temporary directory outside every git checkout."
doc_sync: "docs/OPERATIONS.md, Orchestrator: (a) the command list shows `aidlc orch [--brief] [--lane-cap <n>]`; (b) Lane target states that `--lane-cap N`, an integer from 1 to 16, sets the target of that call to the smaller of the CPU target and N, may go below `orch.minLanes`, never raises the target, writes nothing and limits no `claim`; (c) a repeat-poll example, `aidlc orch --brief --lane-cap 2`. docs/ARCHITECTURE.md, Module map, after the `orch.ts` sentences: the selection rule of (b) in one sentence. specs/orchestrator.md: R19 and the Interfaces section name the cap. changelog.d/T0-ORCH-LANE-CAP.md."
---

# T0-ORCH-LANE-CAP

Issue: 1141

## Deliverable
`aidlc orch --lane-cap N` sets the lane target of that one call to the smaller of the CPU target and N. N is an integer from 1 to 16. The flag never raises the target, and it writes nothing.

## Context
`laneTarget` picks the lane target from a CPU sample, between `orch.minLanes` and `orch.maxLanes`, three to five by default. The owner can lower the bounds in the configuration, which changes every later session. Nothing lowers the target for one poll, for example to save a weekly allowance or to leave room for other work. The flag passes the smaller value to `selectOrch`, so grouping, holds, conflict reasons, model and effort follow the same rules. The running lanes stay counted as before, so a cap below them gives `wait`. The brief view shows the capped target in `lanes.target`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/orch-cli.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 pass; on main bb7a404a they fail as each states. Item 4 holds every other test of the DoD files.

## PR summary

### What
`aidlc orch --lane-cap N` sets the lane target of that one call to the smaller of the CPU target and N. Example at CPU busy 0 with two ready cards: `aidlc orch` gives lanes `{5, 0, 5}` and two items; `aidlc orch --lane-cap 1` gives lanes `{1, 0, 1}` and one item.

### Why / Intent
Issue 1141: the owner needs to lower the lane count for one poll, for example to save a weekly allowance. Lower `orch.minLanes` and `orch.maxLanes` change every later session, so the card does not use them.

### How / Behaviour
The `orch` action in `src/cli/main.ts` checks the value against `^([1-9]|1[0-6])$` before it reads any state. It then passes `Math.min(laneTarget(...), N)` to `selectOrch`. Grouping, holds, conflict reasons, model and effort follow the rules of `selectOrch` unchanged.

### System impact
CLI/API/state compatibility: one new option on `aidlc orch`; without it, the output is unchanged. A bad value exits 1 with `aidlc: --lane-cap must be an integer from 1 to 16, not "<value>"`. No configuration key, ledger field or directive field changes.
Performance and resource lifetime: no new process, file read or file write.
Concurrency and locking: Not applicable: the command takes no lock and writes nothing.

### Security
Permissions and trust boundaries: Not applicable: the option runs with the rights of `aidlc orch`, which reads state only.
Untrusted input: the option value is checked by a fixed pattern before use and is echoed as a JSON string in the error.
Secrets and personal data: Not applicable: no secret or personal data reaches the output.
Dependency changes: Not applicable: no package changes.

### Tests and review
Three new tests in `tests/surface/orch-cli.test.ts` cover a cap of 1, caps at and above the CPU target, a cap equal to lane bounds of 3, the brief view, and ten refused values plus a missing value. Each run checks that the fixture stays byte-equal and that no `session-default` file appears.
Failure cases: the values `1.5`, `0`, `-1`, `17`, empty, ` 2`, `+2`, `02`, `1e1`, `0x2` and a missing value each have an assertion.
Evidence and verification limits: the DoD ran on Windows with Node 22. The full suite runs in CI only.

### Risk
Low: one option on a read-only command; without the option the code path gives the same target.
Failure and detection: a wrong target shows in `lanes.target` of the printed directive.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
Card T0-ORCH-LANE-CAP, goal g-20261218200319-8fd7b6, issue 1141.

### Docs
`changelog.d/T0-ORCH-LANE-CAP.md` is in this pull request. The doc_sync step updates `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md` and `specs/orchestrator.md` after merge.

## Attempt evidence

RED: a833d8c1 (tests only, on origin/main efe80d79). `node --test --test-name-pattern "^lane cap:" tests/surface/orch-cli.test.ts` exits 1, tests 3, pass 0, fail 3. Items 1 and 2 fail in `orchOut` with `1 !== 0` after `error: unknown option '--lane-cap'`. Item 3 fails its deepStrictEqual on that stderr. The card's sweep cites base bb7a404a; the base of this run is efe80d79, and the cited lines of `src/cli/main.ts` and `src/core/orch.ts` hold the same code.

| Item | Proof | Result |
|---|---|---|
| 1 | test `lane cap: cap 1 dispatches one of two ready items ...` | pass |
| 2 | test `lane cap: a cap at or above the CPU target changes no byte ...` | pass |
| 3 | test `lane cap: a missing, fractional, zero, negative, out-of-range or non-decimal value ...` | pass |
| 4 | DoD: the other tests of `orch-cli.test.ts` and `changelog-fragments.test.ts`; existing test lines change only in `Setup`, the `fixture` render and the `orch` helper | pass |
| 5 | Mutant sweep, each mutant alone on `src/cli/main.ts`, then `node --test tests/surface/orch-cli.test.ts` | see rows below |
| 5 L1 | cap ignored: `laneTarget(...)` only | fail: items 1, 2 |
| 5 L2 | cap replaces the CPU target: `Number(o.laneCap ?? laneTarget(...))` | fail: item 2 |
| 5 L3 | `Math.max` for `Math.min` | fail: items 1, 2, the directive rows, brief rows and one more orch test |
| 5 L4 | cap of 1 when absent: `?? 1` for `?? Infinity` | fail: item 2, the directive rows and brief rows |
| 5 V1 | check `/^\d+$/` | fail: item 3 |
| 5 V2 | check `/^([1-9]\|1[0-7])$/` | fail: item 3 |
| 5 V3 | no check | fail: item 3 |
| 6 | `changelog.d/T0-ORCH-LANE-CAP.md`, `tests/surface/changelog-fragments.test.ts` | pass |
| 7 | `npm run typecheck` (includes `check:tree`) | pass |

Guard sweep: the change adds two guards, the value pattern (V1, V2, V3 above) and the `Math.min` with its `Infinity` default (L1 to L4 above). Each loosened form fails a named test. No guard is `equivalent:`.
