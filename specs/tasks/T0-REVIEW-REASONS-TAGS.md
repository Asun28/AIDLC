---
id: T0-REVIEW-REASONS-TAGS
title: "`src/core/review-policy.ts` exports the class-tag pattern and the spec-axis predicate, and the bench, the citation rule, the stats and the R3 repeat filter read them"
status: merged
branch: T0-REVIEW-REASONS-TAGS
worktree: D:\wt\AIDLC\T0-REVIEW-REASONS-TAGS
allow_paths:
  - src/core/review-policy.ts
  - src/review/bench.ts
  - src/review/pre-review.ts
  - src/review/stats.ts
  - src/loop/card-runner.ts
  - tests/core/review-reasons.test.ts
  - tests/surface/review-reasons-once.test.ts
  - tests/surface/public-surface.txt
  - changelog.d/T0-REVIEW-REASONS-TAGS.md
  - specs/tasks/T0-REVIEW-REASONS-TAGS.md
dod_command: npm run typecheck && node --test tests/core/review-reasons.test.ts tests/surface/review-reasons-once.test.ts tests/core/review-policy.test.ts tests/surface/pre-review.test.ts tests/surface/config.test.ts tests/surface/stats.test.ts tests/surface/review-bench-export.test.ts tests/scenarios/t0-flow.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/core/review-policy.ts` shall export `FINDING_CLASS_TAG`, the regular expression `/\(class: ?([^)]*)\)/i`.
  - R2. `src/core/review-policy.ts` shall export `specAxisReason(reason)`, true exactly when `/^\s*\[spec\]/i` matches `reason`.
  - R3. For the same input, `findingClass`, `draftClass`, `enforceCitations`, `summarizeReviews` and `commitFormalResult` shall return what they return on the base.
  - R4. The `.ts` files under `src/` and `bench/` shall hold each of the texts `\(class: ?` and `^\s*\[spec\]` exactly once, in `src/core/review-policy.ts`.
  - R5. `changelog.d/T0-REVIEW-REASONS-TAGS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/core/review-reasons.test.ts`, new test `T0-REVIEW-REASONS-TAGS acceptance 1`, namespace import. The Tag rows hold. [R1] [R2] [dod arm 2]
  - 2. `tests/surface/review-reasons-once.test.ts`, new test `T0-REVIEW-REASONS-TAGS acceptance 2`. For each R4 text, the files that hold it, with counts, equal `[['src/core/review-policy.ts', 1]]`. [R4] [dod arm 2]
  - 3. The base tests of the DoD files pass with no line changed; they hold the drafted classes (`review-bench-export.test.ts:125-127`, `:169-171`), the axis rows of `enforceCitations`, `r3SpecFindingsAfterIncomplete` and the second-opinion row `t0-flow.test.ts:2056`. [R3] [dod arm 2]
  - 4. `npm run typecheck` exits 0; `public-surface.txt` gains the two names. [R1] [R2] [dod arm 1]
  - 5. Item 1's file reads `fragmentEntry(root, 'T0-REVIEW-REASONS-TAGS')`, which starts with `- T0-REVIEW-REASONS-TAGS: `; the line's text is reviewer-verified against the diff. [R5] [dod arm 2]
  - 6. RED receipt. The complete raw TAP of items 1, 2 and 5 on the base; all fail. [R1] [R2] [R4] [R5]
  - 7. Reviewer-verified against the diff. `draftClass` keeps its lower case, slug check and dimension pattern; `SPEC_TAG` is removed. [R3]
depends_on: [T0-REVIEW-REASONS-CITATION]
budget: 70
tdd: true
sweep: "Main 429b550a. Class tag: `review-policy.ts:347`, `bench.ts:609` (`draftClass`). Spec axis: `pre-review.ts:915`, `stats.ts:210` (read `:284`), `card-runner.ts:3037` (`commitFormalResult`). Left: `pre-review.ts:885`, `:916` and `bench.ts:611` test other tags."
forbid: [network, credentials]
non_goals:
  - "Owner decision of issue 559: whether `draftClass` reads the core dimension reader. It keeps its own pattern"
  - "a new module under `src/`"
hygiene: "Checked 2026-12-07 against the fifteen newest lessons, T0-GATE-LINE-SHIP to T0-SHIP-CI-WAIT-FAULTS. Build test backslashes with String.fromCharCode(92) and read the bytes back (T0-GATE-LINE-SHIP). Item 2 asserts on matched lists (T0-TEMP-CHECKOUT-BENCH). Guard-sweep the checks each caller keeps (T0-JOURNAL-PAYLOAD-AUDIT). card-runner.ts is in the verify-card-run-writes coverage record: fault-points.test.ts is in the DoD and exceeds the 540 s loop-run limit; run it in the background and keep the loopDod duration (T0-SHIP-CI-WAIT-FAULTS). The DoD holds every text reader of the touched files (T0-GATE-LINE-CORE). Overlap: card-runner.ts with T0-LEASE-RULES-LOOP (running) and the queued card-runner cards; review-policy.ts, bench.ts, public-surface.txt with T0-VERDICT-BINDING-BENCH; pre-review.ts, bench.ts with T0-PROMPT-TRANSPORT-PANEL. Base DoD on main 429b550a without typecheck, new tests, config.test.ts and fault-points: 765 s, 394 pass, on a host loaded by parallel Codex runs; the loop-run DoD will time out at 540 s. Issue 559, card 2 of 2."
---

# T0-REVIEW-REASONS-TAGS

## Deliverable
The class-tag pattern and the spec-axis test are written once, in `src/core/review-policy.ts`.

## Tag rows

| Call | Result |
|---|---|
| `FINDING_CLASS_TAG.exec('[spec] 6 x (class: a-b) @ src/a.ts:1: y')?.[1]` | `'a-b'` |
| `FINDING_CLASS_TAG.exec('x (Class:a) y')?.[1]` | `'a'` |
| `FINDING_CLASS_TAG.exec('x class: a y')` | `null` |
| `specAxisReason` of `[spec] 6 x`, `  [SPEC] 6 x`, `[Spec]6 x` | `true` |
| `specAxisReason` of `[standards] 6 x`, `[P1] [spec] 6 x`, `x [spec] 6` | `false` |

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/core/review-reasons.test.ts tests/surface/review-reasons-once.test.ts tests/core/review-policy.test.ts tests/surface/pre-review.test.ts tests/surface/config.test.ts tests/surface/stats.test.ts tests/surface/review-bench-export.test.ts tests/scenarios/t0-flow.test.ts tests/surface/base-sync-jsdoc.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/op-clock.test.ts tests/surface/enum-once.test.ts tests/surface/bench.test.ts tests/surface/review-bench.test.ts tests/scenarios/fault-points.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2 and 5 fail on the base and pass after; every base test passes on both.

## Budget
| Part | Lines |
|---|---|
| `src/` (five files) | 16 |
| Tests | 36 |
| `public-surface.txt`, changelog | 3 |
| Margin | 15 |
