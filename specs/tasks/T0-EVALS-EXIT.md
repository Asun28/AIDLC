---
id: T0-EVALS-EXIT
title: "aidlc evals run flushes stdout and stderr after its report and ends its process with its exit code"
status: merged
branch: T0-EVALS-EXIT
worktree: D:\wt\AIDLC\T0-EVALS-EXIT
allow_paths:
  - src/cli/main.ts
  - tests/surface/evals-exit.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-EVALS-EXIT.md
  - specs/tasks/T0-EVALS-EXIT.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/evals-exit.test.ts tests/surface/evals.test.ts tests/surface/command-lines.test.ts tests/surface/providers.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In the `evals run` action (`src/cli/main.ts:1638-1677`), after `out` writes the report, the action shall await an empty write with a callback to `process.stdout` and one to `process.stderr`, then call `process.exit(<code>)` inside the awaited action, in both report branches, with main's codes: the trials and variant branch (`:1670-1672`) 1 when `report.checkoutError` is set, else 0; the suite branch (`:1675-1676`) 1 when `suite.gate` is `fail`, else 0.
  - R2. The process shall end once both callbacks have run, also while a timer it holds is pending, and the report and the stderr output written before it shall reach a pipe reader whole, also where Node writes pipes asynchronously (POSIX).
  - R3. An error passed to either callback shall make the exit code 1.
  - R4. `process.exit` shall not be called inside a write callback: the in-process harness replaces it with a thrown `ExitSignal` caught only around the awaited `main` (`tests/infra/cli-inprocess.ts:158-160`, `:175-179`). The flush helper stays inside the action; no line of `src/cli/main.ts` outside `:1638-1677` changes.
  - R5. `docs/OPERATIONS.md:746`, the sentence `The gate fails (exit 1) below the threshold.`, shall also state R1 to R3 for both branches, naming this card; no other sentence changes.
  - R6. `changelog.d/T0-EVALS-EXIT.md` shall state R1 to R3 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/surface/evals-exit.test.ts`, new. Fixture (`tmpDir` of `tests/infra/helpers.ts`): a git repository with `note.txt` committed and one case in `evals/` whose id has 200000 characters and whose `contains` check passes or fails. The child is `node --import <preload> src/cli/main.ts evals run --skip-model [--trials 1] --json` under `spawnSync` with `timeout: 10000`, which kills it; the preload, written by the test to a `tmpDir`, holds a 60 s timer and writes 200000 `e` and a line feed to stderr right after the first non-empty stdout write. Rows: suite, gate pass, exit 0; suite, gate fail, 1; `--trials 1`, the case failing, 0 (no gate); `--trials 1` with no commit, `checkoutError` set, 1. Each: no `error`, `signal` null, the status, stdout parses as JSON naming the id with its passed count (1 only for a passing case with a commit), stderr exactly the block. RED on main: each ends by `ETIMEDOUT`. [R1] [R2] [dod arm 3]
  - 2. Same file, the preload making the empty write on the stream an environment variable names, in order, and passing an `Error` to its callback once that write completes; stdout, then stderr, after a passing suite: exit 1, the JSON whole. RED on main by `ETIMEDOUT`. [R3] [dod arm 3]
  - 3. Same file, the four rows of item 1 through `runCliInProcess`, no preload: the status, the JSON naming the id, empty stderr. Passes on main too; fails when `process.exit` is called inside a write callback. [R1] [R4] [dod arm 3]
  - 4. Kept, unchanged: `tests/surface/evals.test.ts` (CLI rows: refusals `:536`, gate exit codes `:551`), `tests/surface/command-lines.test.ts` (`:141-197`), and the source scans of `main.ts` in `tests/surface/providers.test.ts:401` and `tests/surface/cli-cwd-paths.test.ts:761`; `git diff origin/main...HEAD --stat -- tests/` lists only the new file. [R4] [dod arm 3]
  - 5. Guard sweep in the attempt evidence, each change alone, then restored: no flush (exit at once) fails item 1 on Linux, the JSON cut; the stderr flush dropped fails item 1 at stderr on Linux and the stderr row of item 2 everywhere; a callback error ignored fails item 2; exit inside the write callback fails item 3; `process.exitCode` alone (main) fails items 1 and 2 by `ETIMEDOUT`. [R1] [R2] [R3] [R4] [dod arm 3]
  - 6. `docs/OPERATIONS.md` states R5 and `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md` shows only `:746`; the changelog line states R6 (reviewer-verified). [R5] [R6] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 140
tdd: true
diagnosis:
  root_cause: "The `evals run` action sets `process.exitCode` (`src/cli/main.ts:1671`, `:1676`) and returns; `bin/aidlc.js:28-29` awaits `main` and calls no exit, so the process ends only when its event loop is empty. After a `claude-api` deadline inside an SDK wait between two attempts, that wait's timer (`@anthropic-ai/sdk` 0.124.0, `client.js:771` calls `sleep` without the signal; its length comes from `retry-after-ms` or `retry-after`, `:747-763`) holds the loop until it ends."
  same_class: "`providerFor` (`src/cli/main.ts:229`) has one other caller, `doctor` (`:417`), which calls only `available()` and sends no request (`src/providers/claude-api.ts:64-73`); `aidlc run` builds a `ClaudeCodeProvider` (`:237`, `:617`). The exits at `:126`, `:1893`, `:1900` and `bin/aidlc.js:33` await no flush and stay."
sweep: "Main 7c220331 (src as at bdbdbf8b). `git grep -n -E \"exitCode = 1|process\\.exit\\(\" -- src/cli/main.ts`: the action's two at `:1671`, `:1676`; the rest belong to other commands. `git grep -n \"'evals', 'run'\" -- tests`: `command-lines.test.ts:141`, `:153`, `:177`, `:197`, `evals.test.ts:536`, `:551`, all children; no `runCliInProcess` call runs `evals run`. The harness collector calls a write callback in a microtask (`cli-inprocess.ts:31-32`). OPERATIONS states the end of `evals run` only in `:746` and the variant exit sentence (`:748`); no test pins `:746`."
forbid: [network, credentials, a call of a model]
non_goals:
  - "the second option of issue 666: the provider holding the SDK's retries (`maxRetries: 0` and its own retry loop), which would also free the timer for library callers"
  - "the refusals before the report (`fail`, `src/cli/main.ts:124-127`), a rejection of `main` (`bin/aidlc.js:30-33`) and every other command's exit"
  - "a message for a failed flush, and any change of `tests/infra/cli-inprocess.ts`"
hygiene: "Issue 666; the Codex consultation of 2026-12-01 (D2) chose the first option. Budget: the diff against a base that already holds this card; evidence edits of the card count. Prototype outside the repository: 124 lines (12 in `main.ts`, 109 in the test file, 2 in OPERATIONS, 1 in the changelog). Windows, Node 22.23.1: the new file passed 10 of 10 in 6 s; on main the six child rows failed by `ETIMEDOUT` (63 s). Windows pipes are synchronous, so the cut-output guards show only on Linux: on WSL Ubuntu, Node 24.3.0, from the Linux file system (from `/mnt/<drive>` the start alone can pass 10 s), the fix passed 10 of 10 (4.1 s), main failed the six child rows by `ETIMEDOUT`, no flush failed the six child rows (JSON cut at 146176 bytes), stdout-only flush failed the four rows of item 1 at stderr and the stderr row of item 2, each stable over 3 runs of an earlier version of the file. Run the file on Linux at RED and at the candidate and record both. DoD on main without the new file: 162 s on a shared machine (arm 3: 123 tests, 120 pass, 3 skipped); on the prototype with it: 57 s, exit 0. T0-MANIFEST-READ edits `main.ts` near `:56` and `:1693`: merge main and rerun the DoD before SHIP."
doc_sync: docs/OPERATIONS.md
---

# T0-EVALS-EXIT

## Deliverable
Issue 666, its first option. After its report `aidlc evals run` flushes stdout and stderr and exits with main's code, so a timer left in the process, such as the SDK wait after a `claude-api` deadline (card T0-CLAUDE-API-DEADLINE, third non-goal), no longer holds it.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary
### What
`aidlc evals run` flushes stdout and stderr after its report. Then it ends its process with its exit code.

### Why / Intent
Issue 666. A timer left in the process, such as the SDK wait between two `claude-api` attempts, kept the process running after the report.

### How / Behaviour
The action awaits an empty write with a callback on each stream, then calls `process.exit`. The codes stay as before. An error in either callback makes the code 1.

### System impact
Only the `evals run` action changes. Other commands and the refusals before the report keep their exits.

### Security
No new input, network call or credential.

### Tests and review
`tests/surface/evals-exit.test.ts` runs child processes that hold a 60 s timer, and the same rows in process. The existing eval CLI tests pass unchanged. R3 reviews the candidate.

### Risk
Low. A library caller of `runSuite` or `runTrials` does not change.

### Ownership
The aidlc loop maintainers.

### Docs
`docs/OPERATIONS.md` and `changelog.d/T0-EVALS-EXIT.md` state the change.

## Attempt evidence
RED at d5f754a0 (the new test file on main's `main.ts`): Windows, Node 22.23.1, rows 1-6 (acceptance 1 and 2) `spawnSync ... ETIMEDOUT`, rows 7-10 (acceptance 3) ok, `# pass 4`; WSL Ubuntu, Node 24.3.0, Linux file system, the same six `ETIMEDOUT`, `# fail 6`, wall 60.99 s.
Candidate 2cb7bdd8: Windows `# pass 10`, 6 s; Linux `# pass 10`, wall 3.74 s.
DoD on Windows, exit 0, raw summaries:
```
> tsc -p tsconfig.test.json --noEmit
check:tree: # tests 102  # pass 102  # fail 0  # skipped 0
arm 3:      # tests 133  # pass 130  # fail 0  # cancelled 0  # skipped 3  # duration_ms 32150.9608
```

| Item | Proof | Result |
|---|---|---|
| 1 | `evals-exit.test.ts`, the four `acceptance 1` rows (child, 60 s timer, 200000-character id and stderr block) | RED `ETIMEDOUT` on Windows and Linux; pass on both after the fix |
| 2 | Same file, the two `acceptance 2` rows (error in the stdout, then the stderr, flush callback) | RED `ETIMEDOUT`; pass on both after the fix |
| 3 | Same file, the four `acceptance 3` rows through `runCliInProcess` | pass on main and after the fix; fail with exit in a write callback (sweep) |
| 4 | DoD arm 3: `evals`, `command-lines`, `providers`, `cli-cwd-paths` unchanged; `git diff origin/main...HEAD --stat -- tests/` lists only `tests/surface/evals-exit.test.ts` | pass |
| 5 | Guard sweep below | each loosened form caught |
| 6 | `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md`: one hunk `@@ -746 +746 @@`; changelog line, `changelog-fragments` | pass; reviewer-verified |
| 7 | DoD arms 1 and 2 (`typecheck`, `check:tree`) | pass |

Guard sweep, each change alone in `src/cli/main.ts`, then restored (`git checkout`); variants made by a script from the candidate:
- No flush (`const ok = true`, exit at once): Linux rows 1-4 `Unterminated string in JSON at position 146176`, rows 5-6 fail; Windows rows 5-6 fail (pipes synchronous, so no cut).
- Stderr flush dropped: Linux run 1 rows 1-4 and 6 fail; run 2 rows 2, 4 at `evals-exit.test.ts:85` (the stderr block) and row 6 at `:94` (status); Windows row 6 fails.
- Callback error ignored (`resolve(true)`): rows 5-6 fail on Windows.
- Exit inside the write callbacks: rows 7-10 fail on Windows, `Promise resolution is still pending but the event loop has already resolved` (rows 5-6 also fail, as this variant ignores the error).
- `process.exitCode` alone (main): rows 1-6 `ETIMEDOUT` (the RED above).
- The two code choices (`checkoutError !== undefined ? 1 : 0`, `gate === 'fail' ? 1 : 0`): each row asserts its status, 0 and 1 for each branch.
