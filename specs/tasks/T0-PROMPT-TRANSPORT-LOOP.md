---
id: T0-PROMPT-TRANSPORT-LOOP
title: "The card runner builds its R2 and R3 prompts from the `includeDiff` value the review panel passes, and only `src/review/pre-review.ts` tests a command for `{instructions}`"
status: merged
branch: T0-PROMPT-TRANSPORT-LOOP
worktree: D:\wt\AIDLC\T0-PROMPT-TRANSPORT-LOOP
allow_paths:
  - src/loop/card-runner.ts
  - tests/scenarios/r2-fallback.test.ts
  - tests/scenarios/r3-fallback.test.ts
  - tests/surface/prompt-transport.test.ts
  - changelog.d/T0-PROMPT-TRANSPORT-LOOP.md
  - package.json
  - tests/surface/check-tree.test.ts
  - specs/tasks/T0-PROMPT-TRANSPORT-LOOP.md
dod_command: npm run typecheck && node --test tests/surface/prompt-transport.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/delta-no-merge.test.ts tests/surface/pre-review.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. For the same configuration, candidate and reviewer outputs, each R2 and R3 reviewer of the card runner, an R2 fallback rerun included, shall receive the argv and stdin it receives on the base.
  - R2. The `.ts` files under `src/` shall hold exactly one string literal whose value is `{instructions}`, in `src/review/pre-review.ts`.
  - R3. `changelog.d/T0-PROMPT-TRANSPORT-LOOP.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/r2-fallback.test.ts`, new test `T0-PROMPT-TRANSPORT-LOOP acceptance 1`. Each R2 row holds; the setup also records stdin. Passes on the base. [R1] [dod arm 2]
  - 2. `tests/scenarios/r3-fallback.test.ts`, new test `T0-PROMPT-TRANSPORT-LOOP acceptance 2`. The default primary's last argv element holds `## Candidate` and no fenced `diff` block. Passes on the base. [R1] [dod arm 2]
  - 3. `tests/surface/prompt-transport.test.ts`, new test `T0-PROMPT-TRANSPORT-LOOP acceptance 3`. The files under `src/` with matches of `/['"]\{instructions\}['"]/g`, with counts, equal `[['src/review/pre-review.ts', 1]]`; `fragmentEntry(root, 'T0-PROMPT-TRANSPORT-LOOP')` starts with `- T0-PROMPT-TRANSPORT-LOOP: `. [R2] [R3] [dod arm 2]
  - 4. The base tests of the DoD files pass with no line changed, `fault-points.test.ts` and the stdin diff of `delta-no-merge.test.ts:98` among them. [R1] [dod arm 2]
  - 5. RED receipt. The complete raw TAP of items 1 to 3 on the base. Item 3 fails; items 1 and 2 pass. [R2]
  - 6. Reviewer-verified against the diff. The R2 and R3 builders take `includeDiff` from their second parameter; `preReview` passes one builder to the panel and to the fallback. [R1]
  - 7. `tests/surface/prompt-transport.test.ts` is added to the `check:tree` script of `package.json` and to `FILES` of `tests/surface/check-tree.test.ts`, at its sorted place in both. `npm run typecheck` exits 0, with acceptance 1 and 4 of `check-tree.test.ts`. [R2] [dod arm 1]
depends_on: [T0-PROMPT-TRANSPORT-PANEL]
budget: 60
tdd: true
sweep: "Main 429b550a. `card-runner.ts:2708` (R3, read `:2709`) and `:3324` (R2 `promptsFor`, built for the fallback `:3326` and the primary `:3328`). `src/config.ts:68-69` names the placeholder in a comment only."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 561: what an R2 command holding `{schema}` receives. It stays as written"
  - "the `{effort}` tests (deferred by the issue)"
hygiene: "Checked 2026-12-07 against the fifteen newest lessons, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Read back the bytes of the regex test (T0-GATE-LINE-SHIP). Item 3 asserts on a matched list (T0-TEMP-CHECKOUT-BENCH). Guard-sweep each builder by inverting its value (T0-JOURNAL-PAYLOAD-AUDIT). card-runner.ts is in the verify-card-run-writes coverage record: fault-points.test.ts is in the DoD and exceeds the 540 s loop-run limit; run it in the background and keep the loopDod duration (T0-SHIP-CI-WAIT-FAULTS). The DoD holds every text reader of card-runner.ts (T0-GATE-LINE-CORE). Overlap: card-runner.ts with T0-LEASE-RULES-LOOP (running), the queued card-runner cards, T0-REVIEW-REASONS-TAGS and T0-VERDICT-BINDING-LOOP. Base DoD on main 429b550a without typecheck, new tests and fault-points: 452 s, 231 pass, on a host loaded by parallel Codex runs. Issue 561, card 2 of 2."
---

# T0-PROMPT-TRANSPORT-LOOP

## Deliverable
The card runner no longer tests a command for `{instructions}`; every reviewer receives the same argv and stdin as before.

## R2 rows
One R2 round of the file's `setup`. The primary answers `not json`; the fallback passes. `F` is a fenced `diff` block of the setup's diff.

| Options | Primary | Fallback |
|---|---|---|
| `primaryArgs: ['{instructions}']` | stdin empty; last argv element holds `## Candidate`, no `F` | stdin holds `F` |
| `fallbackArgs: ['--effort', '{effort}', '{instructions}']` | stdin holds `F` | stdin empty; last argv element holds `## Candidate`, no `F` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/prompt-transport.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/delta-no-merge.test.ts tests/surface/pre-review.test.ts tests/surface/enum-once.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 3 fails on the base and passes after; items 1 and 2 and every base test pass on both.

## Budget
| Part | Lines |
|---|---|
| `src/loop/card-runner.ts` | 8 |
| Tests | 40 |
| Changelog | 1 |
| Margin | 11 |
