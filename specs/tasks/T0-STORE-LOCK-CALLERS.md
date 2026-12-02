---
id: T0-STORE-LOCK-CALLERS
title: "`Journal.append` and the review queue take their lock through `withLock` and keep the read of their never-written lock record, and a test refuses a lock-only `updateJson` call under `src/`"
status: merged
branch: T0-STORE-LOCK-CALLERS
worktree: D:\wt\AIDLC\T0-STORE-LOCK-CALLERS
allow_paths:
  - src/state/journal.ts
  - src/coordination/review-queue.ts
  - tests/infra/update-json.test.ts
  - tests/infra/journal-lock.test.ts
  - tests/infra/review-queue-lock-wait.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-STORE-LOCK-CALLERS.md
  - specs/tasks/T0-STORE-LOCK-CALLERS.md
dod_command: npm run typecheck && node --test tests/infra/update-json.test.ts tests/infra/journal-lock.test.ts tests/infra/review-queue-lock-wait.test.ts tests/infra/journal.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/infra/review-queue.test.ts tests/infra/review-queue-key.test.ts tests/scenarios/review-limit.test.ts tests/scenarios/fault-points.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `Journal.append` (`src/state/journal.ts:146`) shall take and release `<file>.append.lock` only through one `withLock` call on the record path `<file>.append`.
  - R2. `ReviewQueue.section` (`src/coordination/review-queue.ts:93`) shall take and release `_queue.json.lock` only through one `withLock` call, with the lock options the constructor received.
  - R3. WHEN `<file>.append` holds text that is not JSON, `Journal.append` shall refuse with `StoreError` `MALFORMED_JSON` naming `<file>.append` and append nothing.
  - R4. WHEN `_queue.json` in the queue directory holds text that is not JSON, a `ReviewQueue` mutation shall refuse with `StoreError` `MALFORMED_JSON` naming that path and write no file.
  - R5. WHEN `Journal.append` or a `ReviewQueue` mutation refuses under R3 or R4, it shall remove the lock file it created for that section.
  - R6. WHEN a file under `src/` holds an `updateJson` call whose second argument, without whitespace, is `z.unknown()`, `tests/infra/update-json.test.ts` shall fail and name that file.
  - R7. `docs/OPERATIONS.md` line 819 shall state that `Journal.append` takes the journal lock through `withLock` on the record path `<goalId>.jsonl.append`, which is never written.
  - R8. `docs/OPERATIONS.md` line 819 shall state that the section reads that record before the head read.
  - R9. `docs/OPERATIONS.md` line 819 shall state that a file at that path that is not JSON refuses every append with `MALFORMED_JSON`.
  - R10. `docs/OPERATIONS.md` line 819 shall state that a file at that path that cannot be read refuses every append with `READ_FAILED`.
  - R11. `docs/OPERATIONS.md` line 819 shall state that an error of the head read or of the append is rethrown once `withLock` has ended the section.
  - R12. `docs/ARCHITECTURE.md` line 14 shall state that `Journal.append` reads the head and appends in one `withLock` section of the journal lock.
  - R13. `changelog.d/T0-STORE-LOCK-CALLERS.md` shall state in one line that the journal append and the review queue take their lock through `withLock` and still read their lock record.
acceptance:
  - 1. `tests/infra/update-json.test.ts`, new describe `lock-only sections take withLock (T0-STORE-LOCK-CALLERS)`, test 1. It reads `src/state/journal.ts` into a syntax tree of the `typescript` package (a devDependency). The calls inside the method `append` hold one `withLock` callee and no `updateJson` callee. [R1] [dod arm 2]
  - 2. In test 1, the calls inside the method `section` of `src/coordination/review-queue.ts`, read the same way, hold one `withLock` callee and no `updateJson` callee. [R2] [dod arm 2]
  - 3. In test 2, no file under `src/`, read the same way, holds an `updateJson` call whose second argument, without whitespace, is `z.unknown()`. A failure of test 2 names each file that holds one. [R6] [dod arm 2]
  - 4. One test per form of section Guard forms: the function of test 2 finds exactly one lock-only call in the fixture text of that form. [R6] [dod arm 2]
  - 5. One more test: the function of test 2 finds no lock-only call in the fixture `updateJson(file, Rec, fn)`. [R6] [dod arm 2]
  - 6. One more test: the function of test 1, given the fixture `class A { a() { withLock(f, g); } b() { updateJson(f, R, g); } }` and the method `a`, returns the callee `withLock` only. [R1] [R2] [dod arm 2]
  - 7. `tests/infra/journal-lock.test.ts`, new test in the `T0-JOURNAL-APPEND-LOCK` describe. With `<file>.append` holding `{`, `Journal.append` throws `StoreError` `MALFORMED_JSON` whose `file` is `<file>.append`, and the journal file keeps its bytes. [R3] [dod arm 2]
  - 8. In the test of item 7, `<file>.append.lock` does not exist after the refusal. [R5] [dod arm 2]
  - 9. `tests/infra/review-queue-lock-wait.test.ts`, new test. With `_queue.json` holding `{`, `updatePool` throws `StoreError` `MALFORMED_JSON` whose `file` is that path, and the directory then holds only `_queue.json`. [R4] [R5] [dod arm 2]
  - 10. RED. On the base, tests 1 and 2 of the new describe fail, and every other test of the three changed test files passes. The tests of items 4 to 6 check the guard function itself; the tests of items 7 to 9 pin a refusal the base already has. [dod arm 2]
  - 11. Every test that exists on the base passes with no assertion changed (reviewer-verified against the diff). [R1] [R2] [dod arm 2]
  - 12. The doc comments of `Journal.append` (`src/state/journal.ts:136`, `:143`) and of the queue lock (`src/coordination/review-queue.ts:74`, `:90`) name `withLock` where they named `updateJson` (reviewer-verified against the diff). [R1] [R2]
  - 13. Reviewer-verified against the diff. `docs/OPERATIONS.md` line 819 states (a) `Journal.append` takes the journal lock through `withLock` on the record path `<goalId>.jsonl.append`, which is never written [R7]; (b) the section reads that record before the head read [R8]; (c) a file at that path that is not JSON refuses every append with `MALFORMED_JSON` [R9]; (d) a file at that path that cannot be read refuses every append with `READ_FAILED` [R10]; (e) an error of the head read or of the append is rethrown once `withLock` has ended the section [R11]. `docs/ARCHITECTURE.md` line 14 states (f) `Journal.append` reads the head and appends in one `withLock` section of the journal lock [R12].
  - 14. The changelog line states R13 (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes. [R13] [dod arm 2]
  - 15. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. [dod arm 1]
depends_on: []
budget: 150
tdd: true
sweep: "Main 89c4d2bb; the cited files are unchanged since 205c4f53. `git grep -n -w -E 'updateJson|withLock' -- src tests docs README.md templates`. Lock-only calls (schema `z.unknown()`, the change returns its input): `src/state/journal.ts:150` and `src/coordination/review-queue.ts:95`, and no other. The other `updateJson` calls write their record: `src/audit/manifest.ts:115`, `:161`; `src/coordination/lease.ts:49`; `src/delivery/web.ts:143`, `:164`, `:414`; `src/delivery/web-devtools.ts:254`, `:290`, `:335`, `:474`, `:589`; `src/state/goal-store.ts:74`, `:120`. Comments that name `updateJson` for the two locks: `src/state/journal.ts:136`, `:143`; `src/coordination/review-queue.ts:74`, `:90`; `tests/infra/journal-lock.test.ts:3`, `:49`; `tests/infra/review-queue-lock-wait.test.ts:3`. Docs: `docs/OPERATIONS.md:819` (two sentences) and the `journal.ts` sentence of `docs/ARCHITECTURE.md:14` name `updateJson` for the journal lock; no doc names the call behind the queue lock (`docs/OPERATIONS.md:334` says one section of the queue lock). `tests/surface/prose.test.ts:339`, `:377`, `:384` and `:392` pin `docs/OPERATIONS.md:323`, `:610` and the `store.ts` sentence of `docs/ARCHITECTURE.md:14`, which this card does not change; `git grep -n -E 'appends in one|rethrown once|record path' -- tests` finds no pin of the journal sentences. Lock file names: `tests/surface/doctor-interrupted-writes.test.ts:60-95`, `tests/infra/review-queue-lock-wait.test.ts:19`. 16 test files import `typescript`, among them `tests/core/parse-guard.test.ts:5` and `tests/surface/harness-deps.test.ts:6`. Bench: no journey of `bench/journeys.ts` reaches `Journal.append` or a queue section."
forbid: [network, credentials]
non_goals:
  - "the owner decision of issue 548: whether a lock record that is never written is read at all; both callers keep the read"
  - "a bench proof of the read: no journey of `bench/journeys.ts` reaches `Journal.append` or a queue section, and a prototype build with both reads removed gave the same `fsCalls` on 205c4f53; the tests of items 7 to 9 prove the read instead"
  - "a change to `withLock`, `updateJson`, a lock file name, an owner text, a deadline, a refusal text or the lock order"
  - "the other `updateJson` callers of the sweep: each writes its record"
  - "a doc sentence on the queue's lock record: no doc names the call behind the queue lock"
  - "the `store.ts` sentence of `docs/ARCHITECTURE.md:14`, pinned by `tests/surface/prose.test.ts:384`, which stays true"
hygiene: "The guard reads source text through a syntax tree, so on the base tests 1 and 2 fail on assertions and the rest of the file runs. Its function collects each call as its callee and its second argument with whitespace removed, inside the named method or in the whole file. Guard sweep of a prototype on 89c4d2bb, each mutant run with its test file alone, then restored: no read of `<file>.append` fails item 7; no read of `_queue.json` fails item 9; an `updateJson` call inside the journal section fails item 1; a lock-only call with a nested path added to `review-queue.ts` fails item 3; a schema compared with its whitespace fails the whitespace form of item 4; a walk that visits no nested node fails items 1 and 4; a walk that ignores the method fails item 6. The prototype kept the `let event` and `let result` of the base and replaced only the `updateJson` call. Returning the value of the `withLock` callback instead adds about 9 lines and takes the total over 150. It left `tests/infra/journal-lock.test.ts:49`, which names `updateJson` for the 10 ms lock wait, for the same reason. `README.md` does not name `updateJson`."
doc_sync: "docs/OPERATIONS.md line 819; docs/ARCHITECTURE.md line 14"
---

# T0-STORE-LOCK-CALLERS

## Deliverable
The journal append and the review queue hold their lock through `withLock`, not through `updateJson`. Each section still reads its lock record first, so lock names, refusals and file-system calls stay the same.

## Why
Issue 548, second card. The first card, T0-STORE-LOCK-SECTION (PR 757), exported `withLock` (`src/state/store.ts:215`) and built `updateJson` (`:249`) on it. `Journal.append` (`src/state/journal.ts:150`) and `ReviewQueue.section` (`src/coordination/review-queue.ts:95`) still call `updateJson` with `z.unknown()` and a change that returns its input. They do so only to hold the lock: neither record is ever written.

The section keeps `readJson(record, z.unknown())` before its work (`readJson`, `src/state/store.ts:124`). So a lock record that is not JSON still refuses, as on the base. Whether to drop that read is the owner decision of the issue. The issue says that dropping the read lowers the `fsCalls` of `bench/baseline.json`. At 205c4f53 it lowers none, since no bench journey reaches either section.

## Guard forms
Each fixture text is one form of a lock-only call that test 2 must find (item 4). `\n` is a line feed.
- A template literal path: ``updateJson(`${file}.append`, z.unknown(), fn)``
- A call path: `updateJson(path.join(this.dir, LOCK_RECORD), z.unknown(), fn)`
- A nested call path: `updateJson(path.join(resolveDir(), name), z.unknown(), fn)`
- Whitespace and a line break: `updateJson( file ,\n  z . unknown ( ) , fn)`
- Type arguments: `updateJson<unknown>(file, z.unknown(), fn)`

## Budget
Added plus deleted lines of the lane, with the sections the lane adds to this file.

| Part | Lines |
|---|---|
| `src/state/journal.ts` | 11 |
| `src/coordination/review-queue.ts` | 13 |
| `tests/infra/update-json.test.ts` | 38 |
| `tests/infra/journal-lock.test.ts` | 11 |
| `tests/infra/review-queue-lock-wait.test.ts` | 13 |
| `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md` | 4 |
| Changelog fragment | 1 |
| `## PR summary` | 31 |
| `## Attempt evidence` | 24 |
| Total | 146 |

The first seven rows are the counts of a prototype on 89c4d2bb. It passed the typecheck with `check:tree` and the DoD files. On the base, its tests 1 and 2 failed and the 43 other tests of the three files passed.

The PR summary has no blank line inside: `## PR summary`, then each heading, each sentence and each `PR-TEMPLATE.md` label on its own line, 30 lines, and one blank line after. The Attempt evidence holds: its heading and a blank line (2), the attempt line (1), one fence with a label line (3), the raw TAP summaries of the RED run, DoD arm 1 and DoD arm 2 with all five lines each (15), a blank line (1), the items each run proves in one line (1) and the guard sweep in one line (1).

## Acceptance
```powershell
npm run typecheck && node --test tests/infra/update-json.test.ts tests/infra/journal-lock.test.ts tests/infra/review-queue-lock-wait.test.ts tests/infra/journal.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/infra/review-queue.test.ts tests/infra/review-queue-key.test.ts tests/scenarios/review-limit.test.ts tests/scenarios/fault-points.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: the new guard and refusal tests pass, and every test that exists on the base passes with no assertion changed.

## PR summary
### What
`Journal.append` and the review queue take their lock through `withLock`, not `updateJson`. Lock names, refusals and file reads stay the same.
### Why / Intent
Issue 548, second card after PR 757. Both callers used `updateJson` with `z.unknown()` only to hold a lock, and never wrote the record. Dropping the read of that record is an open owner decision, so both callers keep it.
### How / Behaviour
Each section calls `withLock` on the old record path, then `readJson(record, z.unknown())`, then its work. Read `src/state/journal.ts`, `src/coordination/review-queue.ts`, then `tests/infra/update-json.test.ts`.
### System impact
Callers see no change: a lock record that is not JSON still refuses with `MALFORMED_JSON`.
CLI/API/state compatibility: Not applicable: no command, option, export, lock file name or record changes.
Performance and resource lifetime: Not applicable: the same lock file is created and removed, and the same record is read.
Concurrency and locking: the same lock is taken and released on every path; the lock order does not change.
### Security
The change adds no path, input or permission.
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: the lock record is read as before.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: the test imports `typescript`, already a devDependency.
### Tests and review
A syntax-tree guard in `tests/infra/update-json.test.ts` refuses a lock-only `updateJson` call under `src/`. Two tests pin the refusal of a malformed lock record.
Failure cases: each of eight loosened forms in the Attempt evidence fails a test.
Evidence and verification limits: the DoD exits 0 on Windows, Node 22; CI runs the full suite and the build. The diff is 151 added+deleted lines against budget 150 (the 8-line raw numstat in the evidence was not in the Budget table).
### Risk
Low: the sections run the same reads and the same lock in the same order.
Failure and detection: a lost record read fails the refusal tests; a lock-only `updateJson` call fails the guard.
Rollback and state recovery: revert the commit; no stored state changes.
### Ownership
Card T0-STORE-LOCK-CALLERS, goal g-20261202095923-b76a7e, issue 548.
### Docs
`docs/OPERATIONS.md` line 819 and `docs/ARCHITECTURE.md` line 14 name `withLock`; line 819 states the record read and its refusals.

## Attempt evidence

Attempt 1, effort medium. RED on 247f3984 (tests only, base 9ca7c70e); DoD on 6d524c4e (GREEN). 151 added+deleted lines against budget 150 (the 8-line raw numstat in the evidence was not in the Budget table); the coordinator accepted it.
```text
RED (3 changed test files), DoD arm 1 (npm run typecheck), DoD arm 2 (11 DoD files), then git diff --numstat 9ca7c70e 6d524c4e:
# tests 45
# pass 43
# fail 2
# skipped 0
# duration_ms 12261.0633
# tests 190
# pass 190
# fail 0
# skipped 0
# duration_ms 7554.5708
# tests 190
# pass 189
# fail 0
# skipped 1
# duration_ms 31027.8391
1	0	changelog.d/T0-STORE-LOCK-CALLERS.md
1	1	docs/ARCHITECTURE.md
1	1	docs/OPERATIONS.md
7	6	src/coordination/review-queue.ts
6	5	src/state/journal.ts
9	0	tests/infra/journal-lock.test.ts
11	0	tests/infra/review-queue-lock-wait.test.ts
38	0	tests/infra/update-json.test.ts
```

Items: RED fails only new tests 1 and 2 (item 10); arm 1 exit 0 (15); arm 2 exit 0 (1-9, 11, 14; the skip is the Windows EACCES test of `journal.test.ts`); 12, 13 in the diff.
Guard sweep, each mutant run with its file alone, then restored: no `<file>.append` read fails item 7; no `_queue.json` read fails item 9; `updateJson` in the journal section fails 1; a nested-path lock-only call in `review-queue.ts` fails 3; whitespace kept fails the whitespace form; no nested walk fails 1, 4, 6; method ignored fails 6; schema filter dropped fails 5.
