---
id: T1-CI-SHARD-SIX
title: "The Windows suite of the `ci` workflow runs in six test shards in place of four, and the card merges only when its own CI run ends at least 1 minute sooner than the four-shard runs (issue 1489)"
status: todo
branch: T1-CI-SHARD-SIX
worktree: D:\wt\AIDLC\T1-CI-SHARD-SIX
allow_paths:
  - .github/workflows/ci.yml
  - tests/surface/ci-shard.test.ts
  - changelog.d/T1-CI-SHARD-SIX.md
  - specs/tasks/T1-CI-SHARD-SIX.md
dod_command: npm run typecheck && node --test tests/surface/ci-shard.test.ts tests/surface/ci-node24.test.ts tests/surface/ci-macos.test.ts tests/surface/ci-facts.test.ts tests/surface/ci-host-contracts.test.ts tests/surface/workflow-permissions.test.ts tests/surface/install-smoke.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T0-LOOP-BENCH acceptance 5|T1-REVIEW-BENCH acceptance 7|T1-INIT-BASE-CI acceptance 4" tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/surface/init-base-ci.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `check-windows-shard` job of `.github/workflows/ci.yml` shall have `matrix.shard` `[1, 2, 3, 4, 5, 6]` and `--test-shard=${{ matrix.shard }}/6` before the test pattern.
  - R2. The six shard commands shall together run each test file exactly once.
  - R3. The card shall leave every other key and step of `ci.yml` as on its base, the four shards of `check-windows-node24-shard` and the aggregate `check (windows-latest, 22)` included.
  - R4. The comments of `ci.yml` shall state (a) six shards for the Windows suite on Node 22 and (b) four shards for the one on Node 24.
  - R5. `changelog.d/T1-CI-SHARD-SIX.md` shall hold one line that states the deliverable.
  - R6. WHEN the first `ci` run of the reviewed candidate has ended, the lane shall record the figures of the section Ship condition in one comment on the pull request, before the ship.
  - R7. IF a condition of the section Ship condition does not hold, THEN the lane shall stop before the ship, leave the pull request a draft and report the figures.
acceptance:
  - 1. tests/surface/ci-shard.test.ts :: T1-CI-SHARD acceptance 1 [R1] [R3] [dod arm 2]
  - 2. tests/surface/ci-shard.test.ts :: T1-CI-SHARD acceptance 4 [R2] [dod arm 2]
  - 3. tests/surface/ci-shard.test.ts :: T1-CI-SHARD acceptance 2, with no line changed [R3] [dod arm 2]
  - 4. tests/surface/ci-node24.test.ts :: T0-CI-NODE-24-WINDOWS acceptance 1, with no line changed [R3] [dod arm 2]
  - 5. tests/surface/changelog-fragments.test.ts :: T1-CHANGELOG-FRAGMENTS acceptance 1 [R5] [dod arm 2]
  - 6. Reviewer-verified against the diff: R4, R5, and that `ci.yml` changes only the matrix, the shard total and the two comments. [R3] [R4] [R5]
  - 7. Attempt evidence: with the test change alone, items 1 and 2 fail by assertion, and each mutant of the section Mutants fails the test it names. [R1] [R2] [R3]
  - 8. After the R3 pass and before the ship: the pull request comment of R6. The run starts after the pass, so R3 judges only that this card defines the measurement and the stop, and a missing figure is no finding. [R6] [R7]
depends_on: []
budget: 25
tdd: true
sweep: "Main 3c2cc45b. `git grep -n -i shard -- docs README.md .claude templates`: no text states a shard count except records (docs/LESSONS.md:190, docs/reliability/). docs/OPERATIONS.md:985 describes the Node 24 job without a count. ci.yml: comment :64, matrix :73, command :82, comment :153. The DoD tests are the readers of ci.yml."
forbid:
  - "a change to a test other than the shard count and the two titles in tests/surface/ci-shard.test.ts"
  - "a longer timeout, a rerun of the CI run or a second measurement to meet the ship condition"
  - "a push or a pull request before the R3 pass: this repository sets no `github.secretScan` (docs/OPERATIONS.md, Publish at the R3 request)"
non_goals:
  - "the Node 24 job on main: no merge waits for it"
  - "shards for the ubuntu check or `build-test`, shards balanced by duration, and more than six shards"
  - "records of the four-shard split: plans/loop-throughput.md, CHANGELOG.md, changelog.d/T0-WINDOWS-TYPECHECK-ONCE.md, docs/LESSONS.md and merged cards"
hygiene: "Prototype on 3c2cc45b: 21 lines, RED 2 of 6 tests, six mutants killed."
doc_sync: "None: no file in docs/ or README.md states the number of shards."
---

# T1-CI-SHARD-SIX

Issue: 1489

## Deliverable
The Windows suite of the `ci` workflow runs in six test shards in place of four.

Since 2026-12-19, 163 pull request runs succeeded. In 160 of them a Windows shard was the last job to end, not counting the aggregate. A model of three runs shortens the slowest test step by 3.9, 2.7 and 2.3 minutes. No CI run with six shards exists yet.

## Ship condition
The pull request run of this card is the first run with six shards. A plain `aidlc card next` opens the pull request, waits for CI and merges in one command, so the lane measures first.

After an R3 pass, run `AIDLC_RUN_NO_SHIP=1 aidlc card next T1-CI-SHARD-SIX` in Git Bash. Follow any further review directive. Start the measurement only when that command returns `wait` on `driver-ship-boundary` for the reviewed candidate. Run `aidlc card next` without the guard only after conditions a to d hold and the comment is posted. Repeat the measurement for a new reviewed commit.

1. Push the reviewed commit with `git push origin HEAD:refs/heads/T1-CI-SHARD-SIX`. Reuse the open draft from this branch to `main`. If none exists, open it with `gh pr create --draft --base main --head T1-CI-SHARD-SIX`, the title `feat: [T1-CI-SHARD-SIX] <title of this card>` and the body `Closed loop: worktree + TDD + independent review. DoD in specs/tasks/T1-CI-SHARD-SIX.md.` The ship reuses the draft and can replace that body with the attempt summary.
2. Wait for the first attempt of the first `ci` pull request run of that commit to end.
3. Baseline: take the ten newest runs that `gh run list --workflow ci.yml --event pull_request --status success --limit 30 --json databaseId,attempt` lists with `attempt` 1 and four `check-windows-shard` jobs. Use the median of the ten for each figure.
4. Read each run with this command (Git Bash). It prints the elapsed seconds, the sum of job seconds and the number of Windows shards.

```bash
gh api 'repos/{owner}/{repo}/actions/runs/<run id>/attempts/1/jobs?per_page=100' --jq '[.jobs[]|select(.conclusion!="skipped")]|[(map(.completed_at|fromdate)|max)-(map(.started_at|fromdate)|min), (map((.completed_at|fromdate)-(.started_at|fromdate))|add), ([.[]|select(.name|startswith("check-windows-shard"))]|length)]|@tsv'
```

Each condition must hold:
- a. The first attempt of that run concluded `success`. Every job succeeded except the jobs restricted to pushes, which were skipped. All six `check-windows-shard` jobs ran and succeeded.
- b. The elapsed time is at least 60 s below the baseline median.
- c. The `tests` totals (the line `ℹ tests <n>` in the log of each job) of the six shards add up to the total of `check (ubuntu-latest, 22)` plus the difference that the newest baseline run shows. In three four-shard runs that difference was 1.
- d. No timing-sensitive test in the table below took longer than its value in the column "Stop above". Read the duration of the whole test in the log of its Windows job.

The comment gives the run ids, both elapsed times, both sums of job minutes, the totals of c and the durations of d. The sum of job minutes rises with two more jobs. It is reported and is no condition.

Run times vary. In a replay of the 163 runs, one run against the median of the ten before it passed condition b in 26 of 100 cases with no saving, and missed it in 20 with a real saving of 3 minutes. So a stop can be wrong, and the report must hold every figure.

If any condition fails or cannot be verified, report every available figure and name the missing evidence. Leave the draft open and the run at the shipping boundary. Do not ship, rerun CI or record a CLI stop. The coordinator refers any amendment or cancellation to the owner. A result below the required saving does not authorise a merge.

## Timing-sensitive tests
Node gives shard k the files at index k-1 modulo the shard count in the sorted list. The first two files failed before when a split moved them (`docs/LESSONS.md:190` and `:195`, issues 359, 365 and 973). The other two start `aidlc doctor` as a child:

| Test file | Test | Shard of 4 | Shard of 6 | Limit in the test | In three four-shard runs | Stop above |
|---|---|---|---|---|---|---|
| `tests/infra/stray-processes.test.ts` | the real listing shows this process | 1 | 5 | 240 s | 13.8 to 14.6 s | 120 s |
| `tests/surface/init-no-package.test.ts` | each test named acceptance 6 | 4 | 2 | 120 s for each child, in the foreign-hook test only; the other doctor calls run in process | at most 4.2 s | 60 s |
| `tests/surface/cli-cwd-paths.test.ts` | every child starts without the GIT_ variables | 3 | 5 | 120 s for each `aidlc doctor` | 21.3 to 56.5 s | 120 s |
| `tests/surface/hook-wiring-local.test.ts` | T1-HOOK-WIRING-LOCAL acceptance 4 | 3 | 3 | 120 s | 0.8 to 1.8 s | 60 s |

The first `aidlc doctor` of a Windows job is slow (17 to 32 s in issue 365), and the split decides which test runs it. `cli-cwd-paths.test.ts` leaves shard 3, so `hook-wiring-local.test.ts` can become the first there. Main may gain test files before this card starts, so compute the shards again on the card's base.

## Mutants
Each is applied alone to `ci.yml` and restored. M1: the matrix back to four values (item 1). M2: the total back to `/4` (items 1 and 2). M3: the shard option after the pattern (items 1 and 2). M4: six shards in the Node 24 job (item 4). M5: the aggregate runs `true` (item 3). M6: `continue-on-error: true` on the shard job (item 1).

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
- Expected exit code: 0
- Assertion: items 1 to 5 pass; with the test change alone items 1 and 2 fail.

## Attempt evidence
RED at 03224b42 (test change alone): 2 of 6 tests of `tests/surface/ci-shard.test.ts` fail, each by assertion.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/ci-shard.test.ts`, T1-CI-SHARD acceptance 1 | RED, then pass |
| 2 | `tests/surface/ci-shard.test.ts`, T1-CI-SHARD acceptance 4 | RED, then pass |
| 3 | `tests/surface/ci-shard.test.ts`, T1-CI-SHARD acceptance 2, no line changed | pass |
| 4 | `tests/surface/ci-node24.test.ts`, T0-CI-NODE-24-WINDOWS acceptance 1, no line changed | pass |
| 5 | `tests/surface/changelog-fragments.test.ts`, T1-CHANGELOG-FRAGMENTS acceptance 1 | pass |
| 6 | `git diff origin/main -- .github/workflows/ci.yml`: four lines, the matrix, the shard total and the two comments | for the reviewer |
| 7 | M1 to M6, each alone in `ci.yml` and restored | M1 and M6 fail item 1; M2 and M3 fail items 1 and 2; M4 fails item 4; M5 fails item 3 |
| 8 | The pull request comment of R6 | not yet: it follows the R3 pass |

Shards computed again on 72f6f7d5 (477 test files): the four files of the section Timing-sensitive tests are in shards 5, 2, 5 and 3, as its table states. Guard sweep: the change adds no guard.
