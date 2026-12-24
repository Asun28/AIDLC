---
id: T0-COMMAND-TIME-LIMITS
title: "`run` and `runSync` have a default time limit, and the git calls of four scripts and eight CI jobs get their own (issue 1547)"
status: todo
branch: T0-COMMAND-TIME-LIMITS
worktree: D:\wt\AIDLC\T0-COMMAND-TIME-LIMITS
allow_paths:
  - .github/workflows/ci.yml
  - scripts/card-id-comment-ci.ts
  - scripts/move-check.ts
  - scripts/prose-pins.ts
  - scripts/strip-run-records.ts
  - src/probes/exec.ts
  - tests/infra/exec-sync-tree.test.ts
  - tests/infra/exec.test.ts
  - tests/surface/ci-node24.test.ts
  - tests/surface/public-surface.txt
  - tests/surface/time-limits.test.ts
  - changelog.d/T0-COMMAND-TIME-LIMITS.md
  - specs/tasks/T0-COMMAND-TIME-LIMITS.md
dod_command: npm run typecheck && node --test tests/surface/time-limits.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/exec.test.ts tests/surface/ci-node24.test.ts tests/surface/ci-shard.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a caller gives no `timeoutMs`, `run` and `runSync` shall apply `DEFAULT_TIMEOUT_MS`, 60 minutes, in the way they apply a given `timeoutMs`.
  - R2. WHERE a caller gives `timeoutMs`, both shall use it as on 339c3c3e. The value 0 sets no limit there, except for `runSync` with `killTree`, which refuses it.
  - R3. Each call of the function `git` in scripts/card-id-comment-ci.ts, scripts/move-check.ts, scripts/prose-pins.ts and scripts/strip-run-records.ts shall have a limit of 300 seconds.
  - R4. Each job of `.github/workflows/ci.yml` shall have the `timeout-minutes` of the table in Limits.
  - R5. `changelog.d/T0-COMMAND-TIME-LIMITS.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/surface/time-limits.test.ts :: `T0-COMMAND-TIME-LIMITS acceptance 1`, with the timers of Node mocked. `run` without `timeoutMs` ends the command at 3,600,000 ms and not one millisecond before, and the receipt says that it timed out. With `timeoutMs: 0` it does not end the command. [R1] [R2] [dod arm 2]"
  - "2. The two existing rows for `killTree` without `timeoutMs`, in tests/infra/exec.test.ts and tests/infra/exec-sync-tree.test.ts, expect 3,600,000 in place of `undefined`. A new row in tests/infra/exec.test.ts expects the same with no option at all. No other line of the two files changes. [R1] [R2] [dod arm 2]"
  - "3. tests/surface/time-limits.test.ts :: `T0-COMMAND-TIME-LIMITS acceptance 2`: in the syntax trees of src/ and scripts/, each direct call of `spawnSync`, `execFileSync` and `execSync` has the property `timeout` in its options, except the `pwsh` call of src/cli/main.ts. [R3] [dod arm 2]"
  - "4. Same file :: `T0-COMMAND-TIME-LIMITS acceptance 3`: each job of the workflows here and in templates/ has a whole number of minutes, and a job of ci.yml that runs the suite has at least 60. The two jobs that tests/surface/ci-node24.test.ts states in full have 60 there. [R4] [dod arm 2]"
  - "5. Attempt evidence: each mutant alone fails a test of 1 to 4: no default in `runSync`; a default in `runSync` only with `killTree`; no default in `run`; a default of 59 minutes; `timeoutMs: 0` that ends the command at once; each of the four scripts without its limit; a limit that only a comment names; `check-windows-shard` with 30 minutes; `bench` without a limit; the Node 24 job on Ubuntu without a limit. [R1] [R2] [R3] [R4]"
  - "6. Reviewer-verified against the diff: the eight values of R4, the 300 seconds of R3 and the line of R5. tests/surface/public-surface.txt gains `DEFAULT_TIMEOUT_MS` only. [R1] [R3] [R4] [R5]"
depends_on: []
budget: 105
tdd: true
sweep: "On 339c3c3e acceptance 2 of the new test lists five direct starts without a limit: the four of R3 and the `pwsh` call. With `timeoutMs` made a required property for one compile, `tsc` lists the callers of `run` and `runSync` that name none: git and `gh` calls in src/evals/runner.ts, src/probes/git.ts, src/review/bench.ts, src/review/repro.ts and bench/outcome/. R1 covers them."
forbid:
  - network
non_goals:
  - "a limit on the `pwsh` call of `aidlc card start|red|ship|cleanup` (Decisions)"
  - "a tree kill for a command that reaches the default limit in `runSync`: `killTree` still needs a `timeoutMs`"
  - "the DuckDB start in bench/outcome/duckdb.ts, a report tool that a person starts; in CI the job limit ends it"
  - "another signal for `runSync`: Node sends SIGTERM at each limit, and waits when a command on macOS or Ubuntu handles it. This is so for every `timeoutMs` today"
  - "the limits that the other workflows have already"
doc_sync: "none: no sentence in docs/ says that a command without `timeoutMs` has no limit"
---

# T0-COMMAND-TIME-LIMITS

Issue: 1547

## Deliverable
`run` and `runSync` apply a limit of 60 minutes to a command whose caller names none, and each job of the `ci` workflow ends at a stated time.

## Limits
Times in minutes of the jobs that passed, from 293 runs of the `ci` workflow between 2026-12-07 and 2026-12-24: the 200 longest and the 150 newest of the last 1,000 runs.

| Job | Median | Longest | Limit |
|---|---|---|---|
| `check` | 10.3 | 14.9 | 60 |
| `check-windows-shard` | 10.4 | 36.0 | 60 |
| `check-windows` | 0.1 | 0.1 | 5 |
| `bench` | 0.5 | 0.9 | 15 |
| `install-smoke` | 0.9 on Ubuntu, 3.0 on Windows | 4.5 | 30 |
| `check-macos` | 17.1 | 25.5 | 60 |
| `check-windows-node24-shard` | 11.2 | 17.3 | 60 |
| `check-node24` | 9.2 | 12.0 | 60 |

- The trial in the issue gives `check-windows-shard` 30 minutes. That would have ended a good run: shard 1 of run 50808479480 passed after 36.0 minutes on 2026-12-21.
- `scripts/install-smoke.ts` stops its commands after 7 minutes, so 30 minutes leave time for the setup and the cleanup.
- A shard that reaches its limit does not have the result `success`, so `check (windows-latest, 22)` fails.

## Decisions
- 60 minutes is the limit that `ScaffoldShipPath.phase` already gives a ship. The longest good ship of this repository took 30.0 minutes (938 ships) and the longest review 29.7 minutes. Neither uses the default: each names its own limit.
- The four scripts only read with git: `rev-parse`, `ls-files`, `ls-tree`, `merge-base`, `diff`, `cat-file` and `show`. 300 seconds is the longest limit that src/probes/git.ts gives a git command.
- The checkouts of src/evals/runner.ts and src/review/repro.ts (`git worktree add`) get the default and no shorter limit: a large repository or a slow checkout hook can need more than 5 minutes.
- The `pwsh` call has no limit after this card. A person or an agent starts it, and its output is inherited. A limit ends `pwsh` alone: in a probe on Windows the process that `pwsh` had started was still running after the limit. A ship would then go on after the command had returned.
- `timeoutMs: 0` keeps its meaning. The trial made `run` end such a command at once.

## Contract change
A library caller of `run` or `runSync` that gives no `timeoutMs` had no limit. It now has 60 minutes, and a caller that needs more passes `timeoutMs`.

## RED
On the base the three new tests fail, and so do the two rows of acceptance 2 and the two job tests of tests/surface/ci-node24.test.ts.

## Order
Run it before T0-CI-ACTION-COMMITS and not beside it: both change ci.yml and tests/surface/ci-node24.test.ts. It shares no file with T0-INIT-MERGE-INPUTS, T0-HOOK-NESTED-COMMANDS, T0-REVIEWER-ENV-NAMES or T0-AUDIT-LOST-RECORDS.

## Attempt evidence
RED at a0243750: acceptance 1 to 3 of the new file, the two job tests of `ci-node24.test.ts`, the two `killTree` rows and the new row failed, each on its assertion.

| Item | Proof | Result |
|---|---|---|
| 1 | tests/surface/time-limits.test.ts, acceptance 1 | pass |
| 2 | tests/infra/exec.test.ts, acceptance 2 rows; tests/infra/exec-sync-tree.test.ts, acceptance 7 | pass |
| 3 | tests/surface/time-limits.test.ts, acceptance 2 | pass |
| 4 | tests/surface/time-limits.test.ts, acceptance 3; tests/surface/ci-node24.test.ts | pass |
| 5 | the 15 mutants below, each alone on a copy; the control run is green | each fails a test |
| 6 | for the reviewer: the diff of ci.yml, the four scripts, the changelog line and public-surface.txt | in the diff |

| Mutant | Failing test |
|---|---|
| no default in `runSync` | item 2, both files |
| a default in `runSync` only with `killTree` | item 2, the row `no option` |
| no default in `run`; a default of 59 minutes | item 1 |
| `timeoutMs: 0` ends the command at once | item 1 |
| guard sweep: `\|\|` for `??` in `run` | item 1 |
| guard sweep: `\|\|` for `??` in `runSync` | exec-sync-tree.test.ts, acceptance 7, the rows with `timeoutMs 0` |
| each of the four scripts without its limit; a limit that only a comment names | item 3 |
| `check-windows-shard` with 30 minutes; `bench` and `check-node24` without a limit | item 4 |

R3 decision 1: the walk of item 3 was recursive and overflowed on an expression of 9,000 terms. It now uses a work list. A temporary script with such an expression and a start without a limit after it is reported as that start; the recursive walk threw `RangeError` on it. The five mutants of item 3 fail again on the new walk.
