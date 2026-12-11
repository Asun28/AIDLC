---
id: T0-LOCK-DUMMY-READ-DROP
title: "`Journal.append` and the review queue no longer read their never-written lock record, so a file at that path no longer refuses an append or a queue mutation"
status: merged
branch: T0-LOCK-DUMMY-READ-DROP
worktree: D:\wt\AIDLC\T0-LOCK-DUMMY-READ-DROP
allow_paths:
  - src/state/journal.ts
  - src/coordination/review-queue.ts
  - tests/infra/update-json.test.ts
  - tests/infra/journal-lock.test.ts
  - tests/infra/review-queue-lock-wait.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-LOCK-DUMMY-READ-DROP.md
  - specs/tasks/T0-LOCK-DUMMY-READ-DROP.md
dod_command: npm run typecheck && node --test tests/infra/update-json.test.ts tests/infra/journal-lock.test.ts tests/infra/review-queue-lock-wait.test.ts tests/infra/journal.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/infra/review-queue.test.ts tests/infra/review-queue-key.test.ts tests/scenarios/review-limit.test.ts tests/scenarios/fault-points.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `<file>.append` holds text that is not JSON or is a directory, `Journal.append` shall append its event with the next `seq`, leave that path as it was and leave no lock file.
  - R2. WHEN `_queue.json` in the queue directory holds text that is not JSON, a `ReviewQueue` mutation shall write its pool record, leave `_queue.json` as it was and leave no lock file.
  - R3. `Journal.append` and `ReviewQueue.section` shall each take their lock through one `withLock` call, with the lock names and options of the base.
  - R4. WHEN the calls inside `Journal.append` or `ReviewQueue.section` include a `readJson` callee, `tests/infra/update-json.test.ts` shall fail and name the file.
  - R5. The `Journal.append` sentences of `docs/OPERATIONS.md` line 821 shall state that a file at the record path `<goalId>.jsonl.append` is never read and refuses no append.
  - R6. The doc comment of `ReviewQueue.section` (`src/coordination/review-queue.ts:89-91`) shall state that the section reads no lock record and that a file at `_queue.json` refuses no mutation.
  - R7. `changelog.d/T0-LOCK-DUMMY-READ-DROP.md` shall state in one line that a file at the journal or queue lock record path no longer refuses an append or a queue mutation.
acceptance:
  - 1. `tests/infra/journal-lock.test.ts`, the test at `:270` replaced. For each row, `<file>.append` holding `{` and `<file>.append` as a directory, `Journal.append` returns `seq` 1, `verify().ok` is true, the record path keeps its bytes or stays a directory, and `<file>.append.lock` does not exist. Fails on the base with `MALFORMED_JSON` and `READ_FAILED`. [R1] [dod arm 2]
  - 2. `tests/infra/review-queue-lock-wait.test.ts`, the test at `:51` replaced. With `_queue.json` holding `{`, `updatePool` returns `maxConcurrent` 2, `_queue.json` keeps its bytes, and the directory holds `_queue.json` and the pool record only. Fails on the base with `MALFORMED_JSON`. [R2] [dod arm 2]
  - 3. `tests/infra/update-json.test.ts`, new test in the describe `lock-only sections take withLock (T0-STORE-LOCK-CALLERS)`. Through `callsOf`, the calls inside `append` of `src/state/journal.ts` and `section` of `src/coordination/review-queue.ts` hold no `readJson` callee; a failure names the file. Fails on the base. [R4] [dod arm 1] [dod arm 2]
  - 4. The test at `tests/infra/update-json.test.ts:623` (one `withLock`, no `updateJson`) passes with no line changed. [R3] [dod arm 1]
  - 5. RED receipt: on the base, items 1, 2 and 3 fail, and every other test of the three changed test files passes. [R1] [R2] [R4]
  - 6. Reviewer-verified against the diff. The assertions of the two replaced tests are the only test assertions that change. The replaced tests pinned the refusal this card removes on the owner's decision of 2026-12-05. [R1] [R2]
  - 7. Reviewer-verified against the diff. `docs/OPERATIONS.md` line 821 drops the three sentences on the record read and states R5. The comment of `ReviewQueue.section` states R6. The changelog line states R7, and `tests/surface/changelog-fragments.test.ts` passes. [R5] [R6] [R7] [dod arm 2]
  - 8. `npm run typecheck`, which also runs `npm run check:tree`, exits 0. The `z` import of both files and the `readJson` import of `src/state/journal.ts` go with the reads. [R3] [dod arm 1]
depends_on: []
budget: 80
tdd: true
sweep: "Main 3cee0ac8. The two reads: `src/state/journal.ts:152` (`readJson(record, z.unknown())`, comment: read so that a non-JSON file refuses the append) and `src/coordination/review-queue.ts:97`. Each is the only use of `z` in its file (`journal.ts:12`, `review-queue.ts:16`); `readJson` (`journal.ts:14`) has no other use in `journal.ts`, while `review-queue.ts:108`, `:149`, `:155` keep theirs. The locks stay: `withLock` (`src/state/store.ts:215`), `LOCK_RECORD` (`review-queue.ts:68`). Tests that pin the refusal: `tests/infra/journal-lock.test.ts:270-277` and `tests/infra/review-queue-lock-wait.test.ts:51-60`, both added by T0-STORE-LOCK-CALLERS (PR 760). Guard to keep: `tests/infra/update-json.test.ts:622-628`. Text on the read: `docs/OPERATIONS.md:821` (three sentences: reads that record before the head read; not JSON refuses with `MALFORMED_JSON`; cannot be read refuses with `READ_FAILED`) and the comment at `review-queue.ts:89-91`. `docs/ARCHITECTURE.md:14` and `:211` name the record path and the lock file only; no change. `git grep -n -E 'refuses every append|before the head read|refuses every mutation' -- src tests docs README.md templates .claude` finds only those two. No test pins the doc sentences. Bench: on scratch copies of 3cee0ac8, both run from `src/`, `node bench/run.ts --check` printed the same counts with and without the two reads; no journey reaches either section, so issue 548's `fsCalls` claim does not hold. A prototype on that copy failed `tsc` on the three unused imports and failed exactly the two refusal tests of the three test files (45 tests, 43 pass). The eleven `todo` cards that list `journal.ts`, `review-queue.ts` or `update-json.test.ts` each carry `superseded_by` (for example `T0-REVIEW-QUEUE-KEY.md:5`, `T1-STORE-CAS.md:61`), so none is a prerequisite or an overlap. Real overlap, main 54304c2d: `docs/OPERATIONS.md` is in the allow_paths of 14 active cards (status `todo`, no `superseded_by`): T0-GRACE-STORED-GE, T0-RELEASE-DEADLINE-EXTEND, T1-DOD-GATE, T1-INIT-HOOK-LOCAL-DOCS, T1-INIT-PROFILE, T1-ORCH-LANES, T1-ORCH-SKILL, T1-R3-PANEL, T1-R3-PANEL-FOLD, T1-R3-PANEL-ON, T1-REVIEW-POLICY-PIN, T1-SHIP-PUBLISH, T1-SHIP-PUBLISH-WIRE and T1-SHIP-SCAN; this card integrates serially with each of them and runs in no parallel lane beside them."
forbid: [network, credentials]
non_goals:
  - "a change to `withLock`, `updateJson`, `readJson`, a lock file name, an owner text, a deadline, a refusal text or the lock order"
  - "the reads that supply state inside the sections: the journal head (`journal.ts:153`) and the pool and request records of the queue"
  - "a bench ceiling change: the counts do not move"
  - "`docs/ARCHITECTURE.md`: its sentences name the record path and the lock file, not the read"
hygiene: "The two replaced tests reverse a refusal the base pins. The owner chose to drop the read on 2026-12-05 (issue 548, Codex recommendation), so the replacement is a behaviour change, not a weakened test; the PR summary says so. Keep `let event` and `let result` of the base. Restore a probe by copy from a backup: the PreToolUse hook refuses `git checkout --`. `verify-card-run-writes` covers `Journal.append`; `tests/scenarios/fault-points.test.ts` is in the DoD for that reason, and the card changes no write."
doc_sync: "docs/OPERATIONS.md line 821"
---

# T0-LOCK-DUMMY-READ-DROP

## Deliverable
`Journal.append` and `ReviewQueue.section` keep their locks and stop reading their lock record. A file at `<file>.append` or `_queue.json` no longer refuses an append or a queue mutation.

## Why
Issue 548, owner decision. T0-STORE-LOCK-SECTION (PR 757) and T0-STORE-LOCK-CALLERS (PR 760) moved both sections to `withLock`. Each section still calls `readJson(record, z.unknown())` and drops the result. Nothing ever writes either record. The read only turns a stray file at that path into a refusal of every append or mutation. Mutual exclusion comes from the exclusive create of the `.lock` file (`src/state/store.ts:215`), which this card does not change. On 2026-12-05 Codex recommended dropping both reads, and the owner chose that.

## Budget
Added plus deleted lines of the lane outside this card file. By the owner's ruling of 2026-12-05, the `## PR summary` and `## Attempt evidence` sections the lane adds to this file do not count.

| Part | Lines |
|---|---|
| `src/state/journal.ts`: the read, the `z` import, `readJson` from the store import | 4 |
| `src/coordination/review-queue.ts`: the read, the `z` import, the comment of `section` | 8 |
| `tests/infra/update-json.test.ts`: one test | 6 |
| `tests/infra/journal-lock.test.ts`: the test at `:270` replaced, two rows | 18 |
| `tests/infra/review-queue-lock-wait.test.ts`: the test at `:51` replaced | 20 |
| `docs/OPERATIONS.md` line 821 | 2 |
| Changelog fragment | 1 |
| Total | 59 |

The budget of 80 leaves 21 lines for a second row in the queue test or a longer comment.

## Acceptance
```powershell
npm run typecheck && node --test tests/infra/update-json.test.ts tests/infra/journal-lock.test.ts tests/infra/review-queue-lock-wait.test.ts tests/infra/journal.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/infra/review-queue.test.ts tests/infra/review-queue-key.test.ts tests/scenarios/review-limit.test.ts tests/scenarios/fault-points.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 fail on the base and pass after; every other test that exists on the base passes with no assertion changed.
