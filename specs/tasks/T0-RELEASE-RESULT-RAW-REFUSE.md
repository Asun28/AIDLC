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
