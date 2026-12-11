---
id: T0-R3-FILES-PUBLISH
title: "`publishCanonical`, `publishEnvelope` and the `readDoc` reader move from the card runner to `src/review/formal-artifacts.ts` unchanged"
status: merged
branch: T0-R3-FILES-PUBLISH
worktree: D:\wt\AIDLC\T0-R3-FILES-PUBLISH
allow_paths:
  - src/review/formal-artifacts.ts
  - src/loop/card-runner.ts
  - tests/scenarios/r3-fallback.test.ts
  - tests/surface/review-ids-once.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-R3-FILES-PUBLISH.md
  - specs/tasks/T0-R3-FILES-PUBLISH.md
dod_command: npm run typecheck && node --test tests/scenarios/r3-fallback.test.ts tests/surface/review-ids-once.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/review-r3-areas.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance [79]:" tests/surface/review-bench.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/review/formal-artifacts.ts` shall export `publishCanonical` and `publishEnvelope`, each with the parameters and body of the card-runner method of that name at the base.
  - R2. Where the base method takes a `FormalResult`, `publishEnvelope` shall take a type that names the 17 fields the method reads, `reviewDir` and `fileStem` among them.
  - R3. `src/review/formal-artifacts.ts` shall export `readJsonDoc`, which returns the parsed value of an existing file unchanged and `undefined` when the file is missing or its read or parse throws, as both base `readDoc` closures do.
  - R4. Each site of section Sites shall call the module function the table names.
  - R5. For the same state, clock, configuration and reviewer answers, the card runner shall write the result envelope and the canonical verdict, and append the journal events, that it writes and appends on the base.
  - R6. `src/loop/card-runner.ts` shall hold no method `publishCanonical` or `publishEnvelope` and no `readDoc` closure.
  - R7. The Module map sentence on `src/review/formal-artifacts.ts` in `docs/ARCHITECTURE.md` shall also state (a) that the module writes the canonical verdict and the result envelope, and (b) that it reads the R3 JSON files.
  - R8. `changelog.d/T0-R3-FILES-PUBLISH.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/review-ids-once.test.ts`, new test `T0-R3-FILES-PUBLISH acceptance 1`: in `src/loop/card-runner.ts` the matched texts of `/private (?:publishCanonical|publishEnvelope)\(/g` and of `/const readDoc = /g` are `[]`. RED on the base. [R6] [dod arm 1] [dod arm 2]
  - 2. `tests/scenarios/r3-fallback.test.ts`, new test `T0-R3-FILES-PUBLISH acceptance 2`, on the result the `retainedHigh` fixture retains, no log, past the timeout and the grace, in three cases: `<stem>.result.json` holds `not json` (the parse throws); it is a directory (the read throws); it holds the retained envelope with only `invocationId` set to `r3:someone-else`. In each case `formalReview` runs no reviewer and records a `no-verdict` with effort `high`. Passes on the base. [R3] [R5] [dod arm 2]
  - 3. The base tests of the DoD files pass with no line changed, among them `r3-fallback.test.ts` T0-R3-FILES-NAMES acceptance 1 (the envelope and canonical forms), `t0-flow.test.ts` "formal review guards" (the advisory block published as a pass) and T1-REVIEW-FINDINGS-4 R3 decision 1 (the repair from the envelope), the ruled pass of `review-rule-ship.test.ts`, and `fault-points.test.ts`. [R1] [R2] [R4] [R5] [dod arm 2]
  - 4. RED receipt: the complete raw TAP on the base with the candidate's test files. Item 1 fails; item 2 passes. [R5] [R6]
  - 5. Guard sweep in the attempt evidence, each row alone in a scratch copy, the named test file run alone: the rows of section Guard sweep. [R1] [R3] [R5]
  - 6. Reviewer-verified against the diff: each moved body equals its base text apart from indentation, `this.` and the path functions of T0-R3-FILES-NAMES, and each changed line of `card-runner.ts` is a site of section Sites, a removed body or an import. [R1] [R2] [R4]
  - 7. `npm run typecheck` passes `layers.test.ts`, `export-importers.test.ts` and `module-map.test.ts` through `check:tree`, and the third DoD arm passes. [R1] [R3] [R7] [dod arm 1] [dod arm 3]
  - 8. The Module map text states R7 (a) and (b) (reviewer-verified against the diff). [R7]
  - 9. The changelog line states R8 (reviewer-verified against the diff), and `changelog-fragments.test.ts` passes. [R8] [dod arm 2]
depends_on: [T0-R3-FILES-NAMES]
budget: 125
tdd: true
sweep: "Main a230896a, before T0-R3-FILES-NAMES; line numbers move with it. `src/loop/card-runner.ts`: `publishCanonical` `:2765-2774` (callers `:2421` `publishRuled`, `:2826` `repairCanonical`, `:3095` `commitFormalResult`); `publishEnvelope` `:2833-2837` (caller `:2760`); `readDoc` closures `:2800-2806` (used `:2809`, `:2816`) and `:2889-2895` (used `:2897`). `FormalResult` (`:143-185`) is a `loop` type that `src/review` cannot import (`layers.test.ts`), so R2 names the 17 fields `publishEnvelope` reads. `atomicWriteJson` has no other caller in card-runner.ts, so its import goes. Pins: the advisory canonical at `t0-flow.test.ts:522`, the repair at `:2875`, the forms by T0-R3-FILES-NAMES acceptance 1; no test writes an unparsable envelope, so item 2 adds it next to the no-envelope test at `r3-fallback.test.ts:512-525`. Other tests that publish or recover an envelope: `second-pass.test.ts:254-270`, `base-sync-review.test.ts:293`, `journal-owed.test.ts:240-255`. Estimate (added plus deleted): formal-artifacts.ts 37 (imports 7, publishCanonical 11, publishEnvelope with its 17-field type 10, readJsonDoc 9); card-runner.ts 49 (bodies 31, seven sites 14, imports 4); r3-fallback.test.ts 21; review-ids-once.test.ts 5; ARCHITECTURE.md 2; changelog 1; total 115. The third case of item 2 is the guard T0-R3-FILES-READ needs for the invocation check of `completeEnvelope` (`:2933`): the T1-ENV2 foreign fixture (`t0-flow.test.ts:2746`) has no verdict, so the outcome check rejects it as well."
forbid: [network, credentials]
non_goals:
  - "moving `completeEnvelope`: card T0-R3-FILES-READ"
  - "a change of an envelope key, the canonical document, a write method or a journal event"
  - "the sidecar read at `card-runner.ts:2816` beyond its reader: the sidecar file is named by `runReviewPanel`"
  - "a check that the parsed value is an object: `readJsonDoc` returns an array, a scalar or `null` as parsed, as the closures do, and `completeEnvelope` and `parseVerdict` refuse it"
hygiene: "Issue 565 (audit index 532), card 2 of 3. Lessons checked 2026-12-08: grep tests for a comment's text before moving it (T0-GATE-LINE-CORE); read back regex literals (T0-REVIEW-EVIDENCE-IDS); assert on matched lists (T0-TEMP-CHECKOUT-BENCH); no git checkout of a probe (T1-DOD-GATE-FIXTURES-SCAFFOLD); own TEMP and TMP (T0-BUDGET-COUNT-RULE); check `loopDod.timedOut` (T0-JOURNAL-PAYLOAD-GOAL). verify-card-run-writes covers `CardRunner.formalReview` and `commitFormalResult`: no store write or journal append changes, in sync. Unloaded, each file alone: t0-flow 85 s, review-rule-ship 40 s, fault-points 34 s. Depends on T0-R3-FILES-NAMES, which creates the module and changes the lines this card moves."
doc_sync: "docs/ARCHITECTURE.md (Module map)"
---

# T0-R3-FILES-PUBLISH

From issue 565 (audit index 532), card 2 of 3, after T0-R3-FILES-NAMES.

## Deliverable
The canonical verdict and result envelope writers and the JSON reader of the R3 files move from the card runner into `src/review/formal-artifacts.ts`, with the same files and journal events.

## Sites
`src/loop/card-runner.ts` at main a230896a.

| Site | Method | Becomes |
|---|---|---|
| `:2421` | `publishRuled` | `publishCanonical(card, ...)` |
| `:2760` | `formalReview` | `publishEnvelope(result, ...)` |
| `:2809`, `:2816` | `repairCanonical`, the envelope and the sidecar | `readJsonDoc(...)` |
| `:2826` | `repairCanonical` | `publishCanonical(card, ...)` |
| `:2897` | `retainedFormalResult` | `readJsonDoc(...)` |
| `:3095` | `commitFormalResult` | `publishCanonical(card, ...)` |

## Guard sweep
- G1. `readJsonDoc` throws on a file that does not parse: item 2 fails.
- G2. `publishCanonical` writes an advisory block as it is: `t0-flow.test.ts` "formal review guards" fails.
- G3. `publishEnvelope` leaves out `seq`: T0-R3-FILES-NAMES acceptance 1 fails.
- G4. `readJsonDoc` returns `undefined` for every file: `r3-fallback.test.ts` "a result retained from its envelope is committed with the effort its reservation recorded" fails.
- G5. `completeEnvelope` skips its `invocationId` check: item 2, third case, fails (it records `pass`).

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/r3-fallback.test.ts tests/surface/review-ids-once.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/review-r3-areas.test.ts tests/scenarios/second-pass.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/surface/effort-ladder-once.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance [79]:" tests/surface/review-bench.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on the base and passes after; item 2 and every base test pass on both.
