---
id: T0-WEB-LISTING-REASON
title: "`aidlc web devtools` names why a process listing gave no rows (issue 1804, second part)"
status: todo
branch: T0-WEB-LISTING-REASON
worktree: D:\wt\AIDLC\T0-WEB-LISTING-REASON
allow_paths:
  - src/delivery/web-devtools.ts
  - src/delivery/web.ts
  - tests/surface/web-devtools-cli.test.ts
  - changelog.d/T0-WEB-LISTING-REASON.md
  - specs/tasks/T0-WEB-LISTING-REASON.md
dod_command: npm run typecheck && node --test tests/surface/web-devtools-cli.test.ts tests/infra/web-devtools-run.test.ts tests/infra/web-devtools-start.test.ts tests/infra/web-devtools-stop.test.ts tests/infra/web-devtools-guard.test.ts tests/infra/web-devtools-allow-url.test.ts tests/surface/changelog-fragments.test.ts
requirements:
  - R1. When a process listing without rows ends `start`, `run`, `stop` or `status` of `aidlc web devtools`, the error shall name the reason that `listProcesses` gave - the limit that passed, the exit code, no exit code, or output that could not be read.
  - R2. When a listing of the stop after a failed `start` or `run` gives no rows, the error shall name that reason too.
  - R3. Any other text of a listing, and a listing that throws, shall keep the words `failed or could not be read`, and no part of that text shall be printed.
  - R4. `PROCESS_LIST_TIMEOUT_MS`, the failure classes and each existing assertion shall stay unchanged.
acceptance:
  - 1. tests/surface/web-devtools-cli.test.ts :: `start, run, stop and status name why the process listing gave no rows`, one test for each of five ends, read by the real `listProcesses` from a scripted receipt. RED with the tests alone - all five fail. [R1] [R2] [dod arm 2]
  - 2. The texts that tests/infra/web-devtools-run.test.ts and tests/infra/web-devtools-allow-url.test.ts pin pass without a change. [R3] [R4] [dod arm 2]
  - 3. Attempt evidence - nine wrong versions of src/, each alone, fail at least one test of 1. [R1] [R2] [R4]
  - 4. Reviewer-verified against the diff - no assertion is removed or changed, and src/probes/ is unchanged. [R4]
  - 5. Typecheck and tree checks pass, and the changelog fragment has its form. [R1] [dod arm 1] [dod arm 2]
depends_on: [T0-TEST-WEB-LISTING-SLOW]
budget: 90
tdd: true
diagnosis:
  root_cause: "`listing()` of src/delivery/web-devtools.ts returns undefined for each listing without rows, so the text that `listProcesses` gives is lost. The probe of `start` turns that into a daemon without a start time, and its error speaks of another process."
  same_class: "The probe of the session lock in `webDeps` of src/delivery/web.ts also drops the text. Without rows it gives no start time and the command goes on, so there is no error to name it in."
sweep: "`listing()` has five callers, all in src/delivery/web-devtools.ts: the listing after a probe call, the one after the tool call, the watch of the stop, the probe of the daemon and `status`."
forbid:
  - a change below src/probes/, .github/ or bench/
  - a change or removal of an existing assertion
  - a retry of the listing or a longer limit in src/
non_goals:
  - The text that PowerShell writes when the listing exits 1, for example access denied. The code does not read it.
  - The probe of the session lock in src/delivery/web.ts.
  - The order of the facts in an error. A tool call that failed itself is still named first.
---

# T0-WEB-LISTING-REASON

## Deliverable
A user whose process listing fails reads, for example, `the process listing after the tool call timed out after 10000 ms` in place of `failed or could not be read`.

## Decisions
Decision D40 of 2027-01-01, under the owner's delegation of 2027-01-01T08:57Z. Second part of issue 1804. PR text: `Closes #1804`.

- `start` said `pid belongs to a process whose start is unknown` when its listing gave no rows. It now names the listing.
- The reason is matched as a closed form and not copied, so that no output of a tool can reach the error.
- No document names these texts, so only the changelog fragment changes.
