---
id: T0-CI-DUCKDB
title: "T0-CI-DUCKDB: The Linux check job runs the outcome view tests with a pinned DuckDB"
status: merged
branch: T0-CI-DUCKDB
worktree: D:\wt\AIDLC\T0-CI-DUCKDB
allow_paths:
  - .github/workflows/ci.yml
  - tests/surface/ci-shard.test.ts
  - tests/surface/outcome-usage.test.ts
  - bench/outcome/README.md
  - changelog.d/T0-CI-DUCKDB.md
  - specs/tasks/T0-CI-DUCKDB.md
dod_command: npm run typecheck && node --test tests/surface/ci-shard.test.ts tests/surface/ci-facts.test.ts tests/surface/ci-macos.test.ts tests/surface/install-smoke.test.ts tests/surface/workflow-permissions.test.ts tests/surface/outcome-usage.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7|T1-INIT-BASE-CI acceptance 4" tests/surface/review-bench.test.ts tests/surface/init-base-ci.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `check` job of `.github/workflows/ci.yml` shall run the step of section Step, with `shell: bash`, directly before its `npm test` step.
  - R2. When the download, the SHA-256 check, the unpack or the version start of the DuckDB binary fails, the step of R1 shall fail the `check` job.
  - R3. The step of R1 shall be the only step this card adds to `.github/workflows/ci.yml`.
  - R4. `bench/outcome/README.md`, the sentence at :235 that names CI, shall state that (a) the Linux `check` job sets `DUCKDB_BIN` to a pinned DuckDB 1.5.6 and runs these tests, and (b) the Windows and macOS CI jobs still skip them.
  - R5. `changelog.d/T0-CI-DUCKDB.md` shall hold one line that states the deliverable.
  - R6. `T1-OUTCOME-USAGE acceptance 8, 10 and 11` (`tests/surface/outcome-usage.test.ts`) shall write the `cwd` of its Codex sessions under `path.resolve(root, <worktree root>)`, the root that `bench/outcome/run.ts:44` resolves when the test starts it in `root`.
acceptance:
  - 1. `tests/surface/ci-shard.test.ts`, new test `T0-CI-DUCKDB acceptance 1`. The parsed `check` job holds exactly one step whose `run` holds `duckdb`, third of its `run` steps; that step deep-equals `{ name, shell: 'bash', run }` of section Step. RED on main. [R1] [R3] [dod arm 2]
  - 2. Same file, `T1-CI-SHARD acceptance 2`: its run list of `check` (:58) gains the `run` text of section Step between `npm run typecheck` and `npm test`. This is the only changed line of an existing test in `ci-shard.test.ts`. RED on main. [R1] [dod arm 2]
  - 3. `tests/surface/outcome-usage.test.ts` :258, the one changed line of that file, wraps the worktree root in `path.resolve(root, ...)`. On Windows the test passes before and after. On Linux it fails on main, the two Codex rows `unattributed` (sweep probe), and passes after (item 6). [R6] [dod arm 2]
  - 4. Every other test of the DoD passes with no line changed: `ci-shard.test.ts` acceptance 1 pins the shard steps, and `ci-macos.test.ts` acceptance 1 pins the macOS steps, so neither job gains a step. [R3] [dod arm 2] [dod arm 3]
  - 5. Reviewer-verified against the diff. Under `shell: bash` GitHub runs the step with `-eo pipefail`, so `curl -f`, `sha256sum -c`, `unzip` and the `--version` start each end the step non-zero on failure. [R2]
  - 6. CI evidence, after the ship. The `check (ubuntu-latest, 22)` job of the pull request's CI run concludes success, and its log holds no `no duckdb binary` line; main holds it for 25 tests. The session that runs the card's CLOSE records the run id and that count in Attempt evidence, and opens a follow-up issue when the count is not 0. [R1] [R6]
  - 7. Doc text (reviewer-verified against the diff). The README sentence makes statements (a) and (b) of R4. [R4]
  - 8. The fragment of R5 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R5] [dod arm 2]
depends_on: []
budget: 40
tdd: true
sweep: "Main 572bd022 (no cited file changed since 24693eb5). ci.yml: the `check` job :25-44, `npm run typecheck` :39, `npm test` :40; a Linux `run` step without `shell:` runs with no pipefail. Readers of ci.yml: ci-shard.test.ts (:38-43, :58), ci-facts.test.ts, ci-macos.test.ts (:24-31), install-smoke.test.ts (:148), workflow-permissions.test.ts (:152-160), init-base-ci.test.ts acceptance 4 (:386, every workflow), bench.test.ts acceptance 5 (:233) and review-bench.test.ts acceptance 7 (:419). Readers of the two test files: bench.test.ts T0-CHILDENV-BENCHENV (:158, every .ts file under bench/ and tests/) and the check:tree tests. No test reads bench/outcome/README.md. Skips: 25 tests carry `no duckdb binary`; each reads `DUCKDB_BIN` first (outcome-weekly.test.ts:15). Digest, read 2026-12-08 with `gh release view v1.5.6 --repo duckdb/duckdb --json assets`: `duckdb_cli-linux-amd64.zip`, sha256 6e89deac1ebbc36eed0291caf8b567b030c7b86ac35998f71854e22b3c5d5e2f, equal to the brief. Linux probe (WSL Ubuntu, node 22.23.5, the five lines of section Step): `sha256sum -c` printed OK and `--version` v1.5.6; the seven outcome files ran 79 tests, 0 skipped, and `T1-OUTCOME-USAGE acceptance 8, 10 and 11` failed at outcome-usage.test.ts:297, its two Codex rows `unattributed`. Cause: `worktreeRoot` `D:\wt\AIDLC` (aidlc.config.json:8) is relative on Linux; the test writes the session `cwd` under it unresolved (:258, :277-278); `attribute` (bench/outcome/usage.ts:197-201) leaves a relative `cwd` unattributed; run.ts:44 resolves the root against its cwd, `root` (:285). With :258 resolved the probe passed 79 of 79. DoD on main, Windows, TEMP in a scratch directory: 83 s, with DuckDB on PATH, so outcome-usage.test.ts ran its DuckDB test. Estimate (added plus deleted): ci.yml 8, ci-shard.test.ts 12, outcome-usage.test.ts 2, README 2, changelog 1; 25."
non_goals:
  - "DuckDB in the Windows shards and the macOS job: they keep skipping the 25 tests with `no duckdb binary`; the `bench` and `install-smoke` jobs run none of them"
  - "a test that fails instead of skipping when no DuckDB binary is found: the tests keep their skip, so a run that loses `DUCKDB_BIN` shows only in the log (acceptance 6)"
  - "a cache of the download: each `check` run downloads about 21 MB, about 3 seconds"
  - "the outcome code and its other tests: the probe of sweep shows them passing on Linux; `worktreeRoot` of aidlc.config.json stays a Windows path, so run.ts on Linux attributes no real Codex session to a card, as on main"
forbid: [credentials]
hygiene: "Decided under the owner's delegation of 2026-12-08 (fresh Codex proposal in _local/owner-decisions-2026-12-08/codex-answer.md, Fable 5.2 max ruling). From issue 734, option A. The brief listed no outcome test; the Linux probe of sweep found that one fails once DuckDB runs, so this card carries its one-line fix (R6) to keep the required check green. Lessons (twenty newest, 2026-12-08): rerun the sweep greps at PREPARE (T1-SHIP-PUBLISH); T0-OUTCOME-VIEW-LIST (run every outcome test with DuckDB and require skipped 0) is the rule this card moves into CI for Linux. The `check` job's test step is the required check `check (ubuntu-latest, 22)`; a DuckDB download outage fails that check until GitHub serves the asset again. Overlap: no todo card names `.github/workflows/ci.yml` at main 572bd022."
doc_sync: bench/outcome/README.md
---

# T0-CI-DUCKDB

From issue 734.

## Deliverable
The Linux `check` job downloads a pinned DuckDB 1.5.6 CLI, checks its SHA-256 and runs the 25 outcome view tests that CI skipped before.

## Step
The step sits between `- run: npm run typecheck` and `- run: npm test` of the `check` job. Its `name` is `duckdb for the outcome view tests`, its `shell` is `bash`, and its `run` is a block scalar (`run: |`) of these five lines, each ended by a line feed:

```bash
curl -fsSL --retry 3 -o "$RUNNER_TEMP/duckdb.zip" https://github.com/duckdb/duckdb/releases/download/v1.5.6/duckdb_cli-linux-amd64.zip
echo "6e89deac1ebbc36eed0291caf8b567b030c7b86ac35998f71854e22b3c5d5e2f  $RUNNER_TEMP/duckdb.zip" | sha256sum -c -
unzip -q "$RUNNER_TEMP/duckdb.zip" -d "$RUNNER_TEMP/duckdb"
"$RUNNER_TEMP/duckdb/duckdb" --version
echo "DUCKDB_BIN=$RUNNER_TEMP/duckdb/duckdb" >> "$GITHUB_ENV"
```

`$RUNNER_TEMP` is an absolute path on a GitHub-hosted runner, so `DUCKDB_BIN` names the binary by an absolute path in the later steps of the job.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ci-shard.test.ts tests/surface/ci-facts.test.ts tests/surface/ci-macos.test.ts tests/surface/install-smoke.test.ts tests/surface/workflow-permissions.test.ts tests/surface/outcome-usage.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7|T1-INIT-BASE-CI acceptance 4" tests/surface/review-bench.test.ts tests/surface/init-base-ci.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on main and pass after; item 3 changes one line; every other DoD test passes with no line changed.

## PR summary

### What
The Linux `check` job of CI now downloads a pinned DuckDB 1.5.6 CLI and checks its SHA-256. It sets `DUCKDB_BIN`, so `npm test` runs the 25 outcome view tests that CI skipped with `no duckdb binary`.

### Why / Intent
Issue 734, option A. CI skipped every outcome view test, so a broken view passed CI. The Windows shards and the macOS job keep the skip, to hold their run time.

### How / Behaviour
One new step in `.github/workflows/ci.yml`, between `npm run typecheck` and `npm test`, with `shell: bash`. It downloads the release zip, checks the digest with `sha256sum -c`, unpacks it, starts `--version` and writes `DUCKDB_BIN` to `$GITHUB_ENV`. One test line in `tests/surface/outcome-usage.test.ts` resolves the worktree root against the repository root, because `D:\wt\AIDLC` is a relative path on Linux.

### System impact
Each `check` run downloads about 21 MB and runs 25 more tests.
CLI/API/state compatibility: Not applicable: no command, option, configuration key or stored record changes.
Performance and resource lifetime: the download takes a few seconds; the files stay in `$RUNNER_TEMP`, which the runner removes.
Concurrency and locking: Not applicable: each job has its own runner.

### Security
Permissions and trust boundaries: the step runs with the job's `contents: read` token and uses no secret.
Untrusted input: the downloaded zip. The step refuses it unless its SHA-256 equals the pinned digest.
Secrets and personal data: Not applicable: the step logs only the DuckDB version.
Dependency changes: DuckDB CLI 1.5.6 (MIT) in CI only; no npm package changes.

### Tests and review
`tests/surface/ci-shard.test.ts` gains `T0-CI-DUCKDB acceptance 1`, which pins the step and its place. `T1-CI-SHARD acceptance 2` pins the run list of `check` with the step.
Failure cases: a missing step, a step without `shell: bash`, a changed command or a step after `npm test` fails these tests.
Evidence and verification limits: the DoD passed on Windows. The Linux run of the outcome tests is checked in this pull request's CI log.

### Risk
Low. Only the Linux CI job changes.
Failure and detection: a DuckDB download outage or a digest mismatch fails the step and the required check `check (ubuntu-latest, 22)`.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T0-CI-DUCKDB, goal g-20261207212844-a85356, issue 734.

### Docs
`bench/outcome/README.md` Tests states that the Linux `check` job runs these tests and the Windows and macOS jobs skip them.

## Attempt evidence

RED: commit 6fe58387 holds the two test changes of `ci-shard.test.ts` alone; on base 3758ca21 both failed by assertion, the `check` run list held no DuckDB step.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/ci-shard.test.ts` `T0-CI-DUCKDB acceptance 1` | RED on base, pass on candidate |
| 2 | `tests/surface/ci-shard.test.ts` `T1-CI-SHARD acceptance 2`, one changed line | RED on base, pass on candidate |
| 3 | `tests/surface/outcome-usage.test.ts` acceptance 8, 10 and 11, one changed line | pass on Windows with DuckDB 1.5.6 on PATH (DoD); WSL Ubuntu probe of 99343b9d with the five lines of section Step (`python3 -m zipfile` for `unzip`): every `tests/surface/outcome-*.test.ts` file, 132 pass, 0 skipped; CI log, item 6 |
| 4 | every other DoD test, no line changed (`ci-shard` acceptance 1, `ci-macos` acceptance 1) | pass (DoD) |
| 5 | diff: `shell: bash` gives `-eo pipefail`; `curl -f`, `sha256sum -c`, `unzip`, `--version` | reviewer-verified |
| 6 | CI log of `check (ubuntu-latest, 22)` on PR 892, run 47927745537, job 147007546095 | success; `sha256sum -c` OK, DuckDB v1.5.6; 0 `no duckdb binary` lines (main: 25); 7739 tests, 7709 pass, 0 fail, 30 skipped for other reasons; no follow-up issue needed |
| 7 | `bench/outcome/README.md` :235, statements (a) and (b) | reviewer-verified |
| 8 | `changelog.d/T0-CI-DUCKDB.md`; `tests/surface/changelog-fragments.test.ts` | pass (DoD) |

Guard sweep: ci.yml and the README add no code guard. The test of item 1 filters run steps by `duckdb` and pins index 2. Mutants, each run against `ci-shard.test.ts`: step without `shell: bash` failed item 1; `sha256sum -` without `-c` failed items 1 and 2; step after `npm test` failed items 1 and 2; a second `duckdb` step before `npm run build` failed items 1 and 2. `equivalent:` on Windows for item 3: `path.resolve(root, D:\wt\AIDLC)` returns the path as given, so only the Linux run shows the change.
