---
id: T0-RELEASE-RESULT-RAW-REFUSE
title: "T0-RELEASE-RESULT-RAW-REFUSE: A release-result report refuses a patch that sets state, disposition, steps or operations, and aidlc release next reports with no patch"
status: merged
branch: T0-RELEASE-RESULT-RAW-REFUSE
allow_paths:
  - src/loop/controller.ts
  - src/cli/main.ts
  - tests/scenarios/release.test.ts
  - tests/scenarios/goal-owed.test.ts
  - tests/scenarios/goal-update.test.ts
  - tests/scenarios/checkpoint-packet.test.ts
  - tests/scenarios/release-lease.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-RELEASE-RESULT-RAW-REFUSE.md
  - specs/tasks/T0-RELEASE-RESULT-RAW-REFUSE.md
dod_command: npm run typecheck && node --test tests/scenarios/release.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release-report-step.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the patch of a `release-result` report holds the key `state`, `disposition`, `steps` or `operations`, `GoalController.report` shall refuse the report with an error that names the key.
  - R2. The patch shall be `data.attempt` when that is an object, else `data`, as on the base.
  - R3. A refused report shall leave the stored attempt, the goal record and the goal journal unchanged.
  - R4. A patch with none of the R1 keys shall be merged into the stored attempt as on the base.
  - R5. `aidlc release next` shall report a finished attempt with `data: {}`, so the report reads the attempt the release runner saved.
  - R6. For the stored attempt, the goal effects of a `release-result` report shall be as on the base: the `RELEASE_STATE` event, the stage `fail` and the goal stop.
  - R7. `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md` shall state the rule of section Doc text.
  - R8. `changelog.d/T0-RELEASE-RESULT-RAW-REFUSE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/release.test.ts`, new test `T0-RELEASE-RESULT-RAW-REFUSE acceptance 1`. Each R1 key is sent as `data.attempt.<key>` and as `data.<key>`. Each `report` call throws an error whose message holds the key. RED on the base. [R1] [R2]
  - 2. Same test, after each refused call: `getRelease` deep-equals the stored attempt before the call. `fx.goal(goalId)` deep-equals the goal before the call. The goal journal holds the same events. [R3]
  - 3. `tests/scenarios/release.test.ts`, new test `T0-RELEASE-RESULT-RAW-REFUSE acceptance 3`: a patch `{ environment: 'staging' }` is merged. `getRelease(...).environment` is then `staging`. Passes on the base. [R4]
  - 4. `tests/scenarios/release-lease.test.ts`, test `aidlc release next run twice on a stopped attempt exits 0 both times`, passes with no line changed. It runs `src/cli/main.ts` on a STOP attempt. [R5] [R6]
  - 5. `tests/scenarios/release-lease.test.ts`, new test `T0-RELEASE-RESULT-RAW-REFUSE acceptance 5`: `src/cli/main.ts release next` on a stored attempt at `DONE`, disposition `delivered`, exits 0. The goal journal then holds one new `RELEASE_STATE` event with state `DONE`. Passes on the base. [R5] [R6]
  - 6. The tests of section Pinned tests change only as that section states, and pass. [R6]
  - 7. Every other base test of the DoD files passes with no line changed. [R4] [R6]
  - 8. RED receipt: the complete raw TAP of items 1, 3 and 5 on the base. Item 1 fails. Items 3 and 5 pass. [R1]
  - 9. Guard sweep in the attempt evidence, the row alone in a scratch copy: R1 applied while `main.ts` still sends `{ attempt: r.attempt }`. Items 4 and 5 fail. [R5]
  - 10. `changelog-fragments.test.ts` passes. The doc text and the changelog line state R7 and R8 (reviewer-verified against the diff). [R7] [R8]
depends_on: []
budget: 90
tdd: true
sweep: "Main d8b68057. The `card-result` refusal: `src/loop/controller.ts:780-783`. The `release-result` handler: `:812-828`, the merge at `:817`, the save at `:818`. The delivery read: `:506`. `aidlc release next` reports at `src/cli/main.ts:1703-1705` with `data: { attempt: r.attempt }`. The runner returns a STOP or DONE attempt only as saved: `ReleaseRunner.save` `src/loop/release-runner.ts:135-136`, `saveStop` `:140-141`, and `:281-282` return the stored attempt. `aidlc report` takes `--attempt` and `--data` (`main.ts:656-662`). `git grep -n release-result -- tests` gives the raw patches of section Pinned tests. No skill, agent or template under `.claude/` or `templates/` names `release-result`. Estimate (added plus deleted): controller.ts 4; main.ts 2; release.test.ts 30; release-lease.test.ts 14; goal-owed.test.ts 10; goal-update.test.ts 3; checkpoint-packet.test.ts 3; OPERATIONS.md 1; ARCHITECTURE.md 1; changelog 1; total 69."
forbid: [network, credentials]
non_goals:
  - "the second save of the attempt by the report handler (`controller.ts:818`), which writes `updatedAt`"
  - "a refusal of other attempt keys, such as `stop`, `evidence` or `healthResult`"
  - "a change to `card-result`"
  - "a new file under `src/`: the bench `startFsCalls` count is at its ceiling (issue 889)"
hygiene: "Issue 582 (audit index 532). The issue names the four keys and recommends no option. Owner decision in session, 2026-12-08: refuse them, as `card-result` refuses its loop-owned keys. The refusal is by key presence, as in `card-result`. Lessons: assert on matched lists (T0-TEMP-CHECKOUT-BENCH); own TEMP and TMP (T0-BUDGET-COUNT-RULE)."
doc_sync: docs/OPERATIONS.md, docs/ARCHITECTURE.md
---

# T0-RELEASE-RESULT-RAW-REFUSE

## Deliverable
`aidlc report --result release-result` refuses a patch that holds `state`, `disposition`, `steps` or `operations`. `aidlc release next` reports with no patch, so its report still works.

## Context
Issue 582 (audit index 532). A `card-result` patch that holds a loop-owned key is refused. A `release-result` patch is merged with no key check. A raw patch can therefore store `state: DONE` with `disposition: delivered`. The controller then reads the attempt as a verified delivery (`controller.ts:506`).

`aidlc release next` sends the whole attempt today. The runner has already saved that attempt. With `data: {}`, the handler reads the same values from the store.

## Pinned tests
Each of these sends an R1 key in a raw patch on the base. Each now stores the attempt with that key in its setup and reports `data: {}`. The expected results do not change.
- `release.test.ts:57` and `:94`: `data: { attempt: r.attempt }` becomes `data: {}`.
- `goal-owed.test.ts:228-230`: the three `release-result` rows. The setup stores the attempt at the row's `state` and `disposition`.
- `goal-update.test.ts:306`: the setup `released` stores state `STAGE`.
- `checkpoint-packet.test.ts:202`: the attempt is stored at `CHECKPOINT` with its other three fields.

## Doc text
A new bullet in `docs/OPERATIONS.md`, after the bullet that begins `` - `release next` reports `release-result` ``. It states:
- (a) a `release-result` patch that holds `state`, `disposition`, `steps` or `operations` is refused, and nothing is written;
- (b) the release runner changes these keys through `aidlc release next` and `aidlc release report`;
- (c) `aidlc release next` reports with no patch.

`docs/ARCHITECTURE.md`, at the `ReportResult` paragraph (`:190`), gains one sentence: a `release-result` patch that holds one of the four keys is refused.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/release.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release-report-step.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 fail on the base and pass after. Items 3 and 5 and every base test pass on both.

## PR summary

### What
`aidlc report --result release-result` refuses a patch that holds `state`, `disposition`, `steps` or `operations`. The error names the key, and nothing is written. `aidlc release next` now reports a finished attempt with `data: {}`.

### Why / Intent
Issue 582 (audit index 532). A raw patch could store `state: DONE` with `disposition: delivered`, and the controller then read the attempt as a verified delivery. The owner chose on 2026-12-08 to refuse these keys, as `card-result` refuses its loop-owned keys.

### How / Behaviour
The `release-result` handler in `src/loop/controller.ts` checks the patch for each of the four keys before it parses or saves. The patch is `data.attempt` when that is an object, else `data`, as before. `src/cli/main.ts` sends no patch, so the handler reads the attempt that the release runner saved.

### System impact
CLI/API/state compatibility: a script that sends one of the four keys in a `release-result` patch now gets an error. Other keys merge as before. Stored records do not change.
Performance and resource lifetime: no change. The check is four key lookups.
Concurrency and locking: no change. The refusal happens before any write.

### Security
Permissions and trust boundaries: the change closes a path where a raw report could mark a release as delivered.
Untrusted input: the patch keys are checked by presence, as in `card-result`.
Secrets and personal data: not applicable: the error names only the key.
Dependency changes: not applicable: no package changes.

### Tests and review
`release.test.ts` adds acceptance 1 (each key, both patch shapes, is refused and writes nothing) and acceptance 3 (another key still merges). `release-lease.test.ts` adds acceptance 5 (`release next` on a DONE attempt reports it). Four pinned tests now store the attempt in setup and report `data: {}`.
Failure cases: sixteen refused patches (each key set and set to undefined, in both shapes), each checked for an unchanged attempt, goal and journal.
Evidence and verification limits: the DoD ran green on Windows, Node 22. CI runs the full suite and the build.

### Risk
Low. Only raw reports with the four keys change. The release runner already saves these keys itself.
Failure and detection: a caller that still sends a key gets a non-zero exit and an error that names the key.
Rollback and state recovery: revert the commit. The change leaves no new state.

### Ownership
Card T0-RELEASE-RESULT-RAW-REFUSE, goal g-20261208203119-a3b6bc, issue 582.

### Docs
`docs/OPERATIONS.md` gains a bullet in the standalone release section. `docs/ARCHITECTURE.md` gains one sentence at `ReportResult`. `changelog.d/T0-RELEASE-RESULT-RAW-REFUSE.md` holds the changelog line.

## Attempt evidence

RED: base c7b7276d, with `controller.ts` and `main.ts` of the base written over the candidate and then restored. Raw TAP `C:\Users\Admin\AppData\Local\Temp\claude\s\788118187628\scratchpad\T0-RELEASE-RESULT-RAW-REFUSE\red.tap`. Item 1 fails: 14 of its 16 rows are `accepted`. The two rows with `state` set to undefined already fail the schema parse on the base. Items 3 and 5 pass.

| Item | Proof | Result |
|---|---|---|
| 1 | `release.test.ts` `T0-RELEASE-RESULT-RAW-REFUSE acceptance 1` | RED on base, pass on candidate |
| 2 | same test: attempt, goal and journal compared after each refused call | pass on candidate |
| 3 | `release.test.ts` `T0-RELEASE-RESULT-RAW-REFUSE acceptance 3` | pass on base and candidate |
| 4 | `release-lease.test.ts` `aidlc release next run twice on a stopped attempt exits 0 both times`, no line changed | pass |
| 5 | `release-lease.test.ts` `T0-RELEASE-RESULT-RAW-REFUSE acceptance 5` | pass on base and candidate |
| 6 | DoD: the pinned tests of `release.test.ts`, `goal-owed.test.ts`, `goal-update.test.ts`, `checkpoint-packet.test.ts` | pass |
| 7 | DoD: every other test of the DoD files, no line changed | pass |
| 8 | RED TAP above | done |
| 9 | guard sweep row 1 below | done |
| 10 | DoD: `changelog-fragments.test.ts`; the doc text and the changelog line | pass, reviewer-verified |

Guard sweep (a scratch copy of the worktree from `git ls-files -co --exclude-standard`, one line changed, the named test file run, the copy removed):

| Loosened form | Failing tests |
|---|---|
| `main.ts` sends `data: { attempt: r.attempt }` with R1 applied | item 4, item 5 |
| key list without `state` | item 1 |
| key list without `disposition` | item 1 |
| key list without `steps` | item 1 |
| key list without `operations` | item 1 |
| the check reads `d` in place of `patch` | item 1 (the `data.attempt` rows) |
| a value check (`patch[owned] !== undefined`) in place of key presence | item 1 (the `= undefined` rows) |
