---
id: T0-PRE-REVIEW-SCHEMA-ARG
title: "T0-PRE-REVIEW-SCHEMA-ARG: An R2 reviewer argument that holds {schema} receives the path of the verdict schema written for the round"
status: merged
branch: T0-PRE-REVIEW-SCHEMA-ARG
allow_paths:
  - src/loop/card-runner.ts
  - src/review/bench.ts
  - src/config.ts
  - tests/scenarios/r2-fallback.test.ts
  - tests/surface/review-bench.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-PRE-REVIEW-SCHEMA-ARG.md
  - specs/tasks/T0-PRE-REVIEW-SCHEMA-ARG.md
dod_command: npm run typecheck && node --test tests/scenarios/r2-fallback.test.ts tests/scenarios/r2-billing-hold.test.ts tests/surface/review-bench.test.ts tests/surface/pre-review.test.ts tests/surface/prompt-transport.test.ts tests/core/config.test.ts tests/infra/exec.test.ts tests/infra/exec-sync-tree.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the argv of a reviewer an R2 round may dispatch (the round's reviewer or its in-round fallback) holds `{schema}`, `CardRunner.preReview` shall write `materialiseVerdictSchema(reviewDir)` before it reserves the round.
  - R2. In that round, each argument that holds `{schema}` shall receive the path that `materialiseVerdictSchema` returned, for the round's reviewer and for its in-round fallback.
  - R3. When no such argv holds `{schema}`, the R2 round shall write no schema file, and each argv, prompt and stdin input shall be as on the base.
  - R4. When the schema write throws, `CardRunner.preReview` shall throw that error, with no round reserved and no reviewer run.
  - R5. With `--stage pre`, when the bench's R2 argv holds `{schema}`, each such argument shall receive the path of `materialiseVerdictSchema(reviewDir, order)`, `order` being the run's `--order`.
  - R6. The shadow-coverage refusal of `src/config.ts:186-192` and the R3 schema write shall be unchanged.
  - R7. The doc comment of `PreReviewConfig.command` in `src/config.ts` shall state that `{schema}` receives the path of the verdict schema.
  - R8. `docs/OPERATIONS.md` shall state the rule of section Doc text.
  - R9. `changelog.d/T0-PRE-REVIEW-SCHEMA-ARG.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/r2-fallback.test.ts`, new test `T0-PRE-REVIEW-SCHEMA-ARG acceptance 1`: with `primaryArgs: ['--output-schema', '{schema}']`, one `preReview` call gives a primary argv whose argument after `--output-schema` is `<reviewDir>/verdict.schema.json`. That file parses to `VERDICT_SCHEMA`. RED on the base. [R1] [R2]
  - 2. Same file, new test `T0-PRE-REVIEW-SCHEMA-ARG acceptance 2`: with `fallbackArgs: ['--schema', '{schema}', '--effort', '{effort}']` and an empty primary answer, the fallback argv after `--schema` is the same path. RED on the base. [R1] [R2]
  - 3. Same file, new test `T0-PRE-REVIEW-SCHEMA-ARG acceptance 3`: with no `{schema}` in either argv, no `verdict.schema.json` exists in the review directory after a round. Passes on the base. [R3]
  - 4. Same file, new test `T0-PRE-REVIEW-SCHEMA-ARG acceptance 4`: with `primaryArgs: ['--output-schema', '{schema}']` and a directory at `<reviewDir>/verdict.schema.json`, `preReview` rejects. The error's `path` is that schema path. The stored `preReview.rounds` are unchanged. No reviewer call is logged. RED on the base. [R4]
  - 5. `tests/surface/review-bench.test.ts`, new test `T0-PRE-REVIEW-SCHEMA-ARG acceptance 5`. The R2 argv of a `--stage pre` run is `['reviewer', '--schema', '{schema}']`. With the default order, the argument after `--schema` is `path.join(<checkout root>, '.review', 'bench', 'verdict.schema.json')`. With `analysis-first`, it is the same directory joined with `verdict.schema.analysis-first.json`. RED on the base. [R5]
  - 6. Every other base test of the DoD files passes with no line changed, `tests/core/config.test.ts:57` (the shadow refusal) and `prompt-transport.test.ts` among them. [R3] [R6]
  - 7. RED receipt: the complete raw TAP of items 1 to 5 on the base. Items 1, 2, 4 and 5 fail; item 3 passes. [R1] [R4] [R5]
  - 8. `changelog-fragments.test.ts` passes. The doc comment, the doc text and the changelog line state R7, R8 and R9 (reviewer-verified against the diff). [R7] [R8] [R9]
depends_on: []
budget: 110
tdd: true
sweep: "Main 8613d202. `expandCommand` `src/review/pre-review.ts:375-379` leaves an unknown placeholder as written. `materialiseVerdictSchema` `:357-365` is called only for R3: `src/loop/card-runner.ts:2638` and `src/review/bench.ts:426`. R2 vars: loop `card-runner.ts:3313` (primary `:3316`, fallback `:3314`), `reviewDir` `:3263`, `angleFallback` `:3261`, reservation `:3274-3294`; bench `bench.ts:418` and `:424`. `src/config.ts:76-80` documents `{schema}` for `formalReview` only; `PreReviewConfig.command` `:42` says the prompt arrives on stdin. The shadow refusal `config.ts:186-192` reads `preReview.command` only. `aidlc review pre` runs `CardRunner.preReview`. The `### Reviewer bench` section of OPERATIONS.md is pinned paragraph by paragraph (`review-bench.test.ts:441-500`), so the doc text goes into the Pre-review (R2) section. Estimate (added plus deleted): card-runner.ts 5; bench.ts 3; config.ts 2; r2-fallback.test.ts 50; review-bench.test.ts 22; OPERATIONS.md 2; changelog 1; total 85."
forbid: [network, credentials]
non_goals:
  - "a change to the shadow-coverage refusal, also for a fallback argv that holds `{schema}`"
  - "a schema file for an R2 round whose argv holds no `{schema}`"
  - "other R2 placeholders, and the `{effort}` tests the issue defers"
  - "a new file under `src/`: the bench `startFsCalls` count is at its ceiling (issue 889)"
hygiene: "Issue 561 (audit index 532); PRs 855 and 895 left `{schema}` as written. Owner decision in session, 2026-12-08: an R2 argument holding `{schema}` receives the schema path, as R3 does. Lessons: assert on matched lists (T0-TEMP-CHECKOUT-BENCH); read back regex literals (T0-REVIEW-EVIDENCE-IDS); own TEMP and TMP (T0-BUDGET-COUNT-RULE)."
doc_sync: docs/OPERATIONS.md
---

# T0-PRE-REVIEW-SCHEMA-ARG

## Deliverable
An R2 reviewer argument that holds `{schema}` receives the path of the verdict schema, as an R3 argument does. On the base it receives the literal text `{schema}`.

## Context
Issue 561 (audit index 532). No R2 call site passes `schema` to `runReviewPanel`. `expandCommand` leaves an unknown placeholder as written. A reviewer such as `codex exec --output-schema {schema}` then reads a file named `{schema}`.

The R2 and R3 prompts carry the same verdict contract (`VERDICT_CONTRACT`), so R2 uses the same schema file.

## Doc text
A new paragraph in `docs/OPERATIONS.md`, section `## Pre-review (R2)`, after the paragraph that begins `` `command` is argv (the prompt arrives on stdin; ``. It states:
- (a) an argument of `preReview.command` or `preReview.fallback.command` that holds `{schema}` receives the path of `.review/verdict.schema.json`, written before the round is reserved;
- (b) a round whose argv holds no `{schema}` writes no schema file;
- (c) the reviewer bench with `--stage pre` writes the schema of its `--order`;
- (d) `preReview.coverage: shadow` with `{schema}` in `preReview.command` is still refused.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/r2-fallback.test.ts tests/scenarios/r2-billing-hold.test.ts tests/surface/review-bench.test.ts tests/surface/pre-review.test.ts tests/surface/prompt-transport.test.ts tests/core/config.test.ts tests/infra/exec.test.ts tests/infra/exec-sync-tree.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1, 2, 4 and 5 fail on the base and pass after; item 3 and every base test pass on both.
