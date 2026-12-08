---
id: T0-VERDICT-SCHEMA-ATOMIC
title: "T0-VERDICT-SCHEMA-ATOMIC: the verdict schema file is replaced through a temporary file renamed onto it, and left alone when it already holds the schema"
status: merged
branch: T0-VERDICT-SCHEMA-ATOMIC
allow_paths:
  - src/review/pre-review.ts
  - tests/surface/verdict-schema-atomic.test.ts
  - tests/scenarios/r2-fallback.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-VERDICT-SCHEMA-ATOMIC.md
  - specs/tasks/T0-VERDICT-SCHEMA-ATOMIC.md
dod_command: npm run typecheck && node --test tests/surface/verdict-schema-atomic.test.ts tests/scenarios/r2-fallback.test.ts tests/surface/pre-review.test.ts tests/surface/review-bench-order-pre.test.ts tests/surface/review-bench.test.ts tests/scenarios/r3-fallback.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the schema file is absent or holds other bytes than the schema text, `materialiseVerdictSchema` (`src/review/pre-review.ts`) shall write the text through `atomicWriteText` (`src/state/store.ts`).
  - R2. When the schema file already holds the schema text, `materialiseVerdictSchema` shall write, rename and remove no file.
  - R3. `materialiseVerdictSchema` shall open no schema file name for writing.
  - R4. The bytes, the path and the return value of each schema file shall be those of main.
  - R5. When the write fails, `materialiseVerdictSchema` shall throw the error of the failed step and leave no temporary file in the directory.
  - R6. The callers `src/loop/card-runner.ts:2639` (formal review), `:3182` (pre-review) and `src/review/bench.ts:424` and `:427` shall be unchanged.
  - R7. `T0-PRE-REVIEW-SCHEMA-ARG acceptance 4` (`tests/scenarios/r2-fallback.test.ts:635`) shall identify the thrown error by `err.dest === schema` in place of `err.path === schema`, with no other line changed.
  - R8. In `docs/OPERATIONS.md`, the `{schema}` entry of the paragraph that begins `Placeholders in argv:` (:673) shall state (a) to (c) of section Doc text.
  - R9. `changelog.d/T0-VERDICT-SCHEMA-ATOMIC.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/verdict-schema-atomic.test.ts` (new), test `T0-VERDICT-SCHEMA-ATOMIC acceptance 1`. The test wraps `fs.openSync`, `fs.writeFileSync` and `fs.renameSync` and calls `syncBuiltinESMExports`. Per order it makes three calls into one directory. The first finds no file, the second a file the test cut to 40 bytes, the third a complete file. No call opens or writes a schema name. The first two calls of each order make one rename each, from a sibling in the same directory that holds the whole text. At the first rename the name is absent; at the second it still holds the 40 bytes. The third call renames nothing. The returned paths and the bytes are those of main, and the directory then holds only the two schema files. RED on main. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. Same file, test `acceptance 2`. A reader in another Node process (`-e` script argument) reads both files whole once and then writes `ready `. Until a stop file exists it reads both files again and again. After `ready` the test calls `materialiseVerdictSchema` 100 times per order, then creates the stop file. The test fails when the reader ends before `ready` or exits with a status other than 0. It also fails when the reader reports a read of other bytes than the whole text. Cleanup kills a reader still running and awaits its `close`. On main it fails in most runs (sweep). [R1] [R2] [dod arm 2]
  - 3. Same file, test `acceptance 3`. With a directory at `verdict.schema.json` and a fake rename-retry clock (`setRenameRetryForTests`), the call throws an error whose `dest` is the schema path. The directory then holds only that entry. RED on main. [R5] [dod arm 2]
  - 4. `T0-PRE-REVIEW-SCHEMA-ARG acceptance 4` with the predicate of R7 passes after. With the src of main the new predicate fails, since the error of `writeFileSync` has no `dest`; the old predicate passes there. Every other test of `r2-fallback.test.ts` passes with no line changed. [R5] [R6] [R7] [dod arm 2]
  - 5. Every other test of the DoD files passes with no line changed. Among them are the readers of the schema bytes: `pre-review.test.ts:202`, `review-bench-order-pre.test.ts:109`, `:120` and `:127`, and `r2-fallback.test.ts:612`. The path checks `review-bench.test.ts:275` and `:1300` and the formal-review tests of `r3-fallback.test.ts` are among them too. [R4] [R6] [dod arm 2]
  - 6. RED receipt: the complete raw TAP of items 1 to 3 alone, with `src/review/pre-review.ts` of main written over the candidate, then restored. Items 1 and 3 fail. The receipt says whether item 2 failed. [R1] [R5]
  - 7. Reviewer-verified against the diff: the callers of R6 are unchanged, the doc entry states (a) to (c), and the fragment states the deliverable. `tests/surface/prose.test.ts` (in the typecheck) and `changelog-fragments.test.ts` pass. [R6] [R8] [R9] [dod arm 1] [dod arm 2]
depends_on: [T0-PRE-REVIEW-SCHEMA-ARG]
budget: 148
tdd: true
sweep: "Reviewed at main 6661af15, which holds PR 930 of T0-PRE-REVIEW-SCHEMA-ARG; the cited code and documentation passages are unchanged at aba5f175. `materialiseVerdictSchema` src/review/pre-review.ts:357-365: `mkdirSync` :358, `writeFileSync(file, ...)` in place :363, import :22. Callers: card-runner.ts:2639 (formal review, after `formalAdmission` :2633, before the locked reservation); :3182 (pre-review, before the round reservation); bench.ts:424 (`--stage pre`) and :427 (formal). `atomicWriteText` src/state/store.ts:104-131. `tempName` :54 names `<file>.tmp-<pid>-<hex>` in the same directory. `renameRetrying` :88 repeats EPERM, EACCES and EBUSY for 2 s (:81). The temporary file is unlinked on failure (:125); `setRenameRetryForTests` :60. Layers: review may import state, as formal-artifacts.ts:10 and mutants.ts:19 do. r2-fallback.test.ts:635 asserts `err.path === schema`. After R1 the failing step is the rename: its error names the temporary file as `path` and the schema as `dest`. On Windows that rename onto a directory is refused with EPERM and retried for 2 s, so that test takes about 2.4 s. Probe on 2026-12-09, a scratch copy of 6661af15 with the change: Windows Node 22.23.1, WSL Linux Node 24.22.3 and 22.23.5. Items 1 to 4 passed after in every run: 2 on Windows, 3 per Node version on Linux. On main, items 1 and 3 failed in every run. With the reader of this card, item 2 failed on main in 3 of 3 runs on Windows. It failed in 6 of 6 runs on Linux, 3 per Node version. Why R2: on Windows a rename onto a file another process holds open is refused. With a reader process in a tight loop, 200 temporary-file writes met 978 to 1311 EPERM refusals. Of those writes, 3 to 16 failed after the 2 s retry. With R2 the steady state writes nothing. Bench with the change: `modules` 114, 114, 115, 118, 118 and 264 and `startFsCalls` 143, as with the src of main; `npm run bench -- --check` passed. fault-points.test.ts faults only renames onto the card-run record and appends onto the journal (verify-card-run-writes SKILL.md), so the schema rename adds no fault point. Estimate (added plus deleted): pre-review.ts 17, verdict-schema-atomic.test.ts 119, r2-fallback.test.ts 2, OPERATIONS.md 2, changelog 1; total 141."
forbid: [network, credentials, a lock or a new file under src/, a change of a caller]
non_goals:
  - "writing the schema once after the locked admission reserves the slot (issue 929, second option): with R2 a second invocation no longer writes a complete file"
  - "a schema file name per invocation"
  - "two aidlc versions that write different schema texts to one directory: the last rename wins, with no partial file"
  - "the other writes of pre-review.ts (`logRef` :1072, `verdictRef` :1081 and :1372): each invocation writes files of its own stem"
  - "on Windows, a rename refused for more than 2 s because another process holds the schema file open. Only a first or a stale write renames. That review then throws before its reservation."
hygiene: "From issue 929: R3 finding F1 (P1, `concurrent-schema-truncation`) of T0-PRE-REVIEW-SCHEMA-ARG, deferred by the owner on 2026-12-09. Departure from the brief: R2 (leave a complete file alone) joins the brief's temporary file and rename, because of the Windows refusals in the sweep. Lessons of 2026-12-08: prove a write order at the filesystem calls (T1-REVIEW-INVARIANTS); patch the fs module object and call syncBuiltinESMExports, as tests/infra/build-atomic.test.ts does. Record the complete raw TAP of the RED items alone (T0-INTAKE-ROUTE-FACTS). Every added and deleted line counts (T0-FOLLOWUP-SECRET-CHECK). startFsCalls is at its limit, so add no src/ file (T0-R3-FILES-NAMES, issue 889). The reader test reads no clock; it stops on a stop file (convention-checks R3). TEMP and TMP in a lane directory outside the user profile. verify-card-run-writes: card-runner.ts is unchanged. Overlap: todo card T1-R3-PANEL names pre-review.ts for `runReviewPanel`, not this function. Many todo cards name docs/OPERATIONS.md; this card changes one entry of one line."
doc_sync: docs/OPERATIONS.md
---

# T0-VERDICT-SCHEMA-ATOMIC

## Deliverable
`materialiseVerdictSchema` never truncates a schema file in place. It leaves a file that already holds the schema alone. It replaces any other through a temporary file renamed onto it. A reader of the schema file never sees bytes that a call wrote only in part.

From issue 929.

## Context
Two overlapping review invocations of one card both pass the first admission check. The second writes the schema in place before the locked admission refuses it. The reviewer of the first then reads an empty or partial file and returns no verdict. The R3 path, the R2 path of T0-PRE-REVIEW-SCHEMA-ARG and the review bench all call `materialiseVerdictSchema`. The fix is in that function alone.

Guarantee after the change: before the first write the file can be absent. A stale file stays readable whole until the rename replaces it. A complete file is not touched.

## Doc text
The `{schema}` entry of the paragraph `Placeholders in argv:` in `docs/OPERATIONS.md` states:
- (a) a file that already holds the schema is left as it is;
- (b) any other is replaced by a temporary file in `.review/` renamed onto it;
- (c) so a review never reads a schema that an overlapping call wrote only in part.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/verdict-schema-atomic.test.ts tests/scenarios/r2-fallback.test.ts tests/surface/pre-review.test.ts tests/surface/review-bench-order-pre.test.ts tests/surface/review-bench.test.ts tests/scenarios/r3-fallback.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 3 fail on main and pass after, and item 2 passes after. Every other test of the DoD files passes on main and after. `r2-fallback.test.ts:635` passes on main with its old predicate and after with the predicate of R7.

## Budget
| Part | Lines |
|---|---|
| `src/review/pre-review.ts` | 17 |
| `tests/surface/verdict-schema-atomic.test.ts` | 119 |
| `tests/scenarios/r2-fallback.test.ts` | 2 |
| `docs/OPERATIONS.md` | 2 |
| Changelog fragment | 1 |
| Margin | 7 |

## PR summary

### What
`materialiseVerdictSchema` no longer writes the verdict schema file in place. It leaves a file that already holds the schema alone. It replaces any other file through a temporary file renamed onto it.

### Why / Intent
Issue 929. Two overlapping reviews of one card both wrote the schema before the locked admission. The first reviewer could read an empty or partial file and return no verdict. Writing the schema once after admission was not taken: leaving a complete file alone removes the second write.

### How / Behaviour
The function reads the schema file first. When the bytes equal the schema text, it returns the path with no write. Otherwise `atomicWriteText` (`src/state/store.ts`) writes a sibling temporary file and renames it onto the schema name.

### System impact
The callers in `card-runner.ts` and `bench.ts` are unchanged and receive the same path.
CLI/API/state compatibility: no command, option, path or byte of the schema file changes. A failed write now throws the rename error, whose `dest` is the schema path.
Performance and resource lifetime: each call reads one small file. A first or stale call writes one temporary file and renames it; a failure removes the temporary file.
Concurrency and locking: no lock is added. Two calls at once each rename a complete file, so a reader sees the old or the new whole file.

### Security
Permissions and trust boundaries: Not applicable: the file and directory are those of main.
Untrusted input: Not applicable: no new input; the schema text is a constant.
Secrets and personal data: Not applicable: the schema holds no secret or personal data.
Dependency changes: Not applicable: no package change.

### Tests and review
`tests/surface/verdict-schema-atomic.test.ts` adds three tests. They prove the write order at the fs calls, whole reads by a reader in another process, and the error and cleanup of a failed write. `r2-fallback.test.ts` acceptance 4 now identifies the error by `dest`.
Failure cases: a schema path that is a directory throws the rename error and leaves no temporary file.
Evidence and verification limits: the DoD passes in the card worktree on Windows, Node 22.23.1; see Attempt evidence. CI runs the full suite and the build on Linux.

### Risk
Low. The change is one function, and a complete file is not touched.
Failure and detection: on Windows, a rename refused for more than 2 s throws before the review reservation, and the review command reports the error.
Rollback and state recovery: revert the commit. The schema file stays valid for both versions.

### Ownership
Card T0-VERDICT-SCHEMA-ATOMIC, goal g-20261208212446-404d7f, issue 929.

### Docs
`docs/OPERATIONS.md`: the `{schema}` entry of `Placeholders in argv:` states the new write. `changelog.d/T0-VERDICT-SCHEMA-ATOMIC.md` holds the changelog line.

## Attempt evidence

RED: commit d623f5e2 (test only, on base 1432a781). Raw TAP of items 1 to 3 with `src/review/pre-review.ts` of main written over the candidate, then restored: `C:\Users\Admin\AppData\Local\Temp\claude\s\788118187628\scratchpad\T0-VERDICT-SCHEMA-ATOMIC\red-receipt.tap`. Items 1, 2 and 3 fail, exit 1. Item 1 fails on a write of the schema name; item 2 fails on a read of 0 bytes; item 3 fails on an error with no `dest`.

| Item | Proof | Result |
|---|---|---|
| 1 | `verdict-schema-atomic.test.ts` `acceptance 1` | RED on main, pass on candidate |
| 2 | `verdict-schema-atomic.test.ts` `acceptance 2` | RED on main (1 of 1 run), pass on candidate |
| 3 | `verdict-schema-atomic.test.ts` `acceptance 3` | RED on main, pass on candidate |
| 4 | `r2-fallback.test.ts` `T0-PRE-REVIEW-SCHEMA-ARG acceptance 4` | fails with the src of main (`red-item4.tap` in the same directory), pass on candidate |
| 5 | DoD: every other test of the DoD files, no line changed | pass |
| 6 | RED receipt above | items 1 to 3 fail |
| 7 | the diff: callers unchanged, doc entry (a) to (c), fragment; `prose.test.ts`, `changelog-fragments.test.ts` | pass, reviewer-verified |

Guard sweep (each form written over the candidate, `verdict-schema-atomic.test.ts` run, the file restored):

| Loosened form | Failing tests |
|---|---|
| always write (`if (true)`) | acceptance 1 (third call renames) |
| write only when absent (`current === undefined`) | acceptance 1 (cut file not replaced) |
| a read error is thrown, not caught | acceptance 1, 2 and 3 |

verify-card-run-writes: `card-runner.ts` is unchanged; the schema rename adds no fault point.
