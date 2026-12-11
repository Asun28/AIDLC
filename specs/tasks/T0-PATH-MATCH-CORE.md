---
id: T0-PATH-MATCH-CORE
title: "The allow_paths matcher moves to core and is the effort selector's default matcher"
status: merged
branch: T0-PATH-MATCH-CORE
worktree: D:\wt\AIDLC\T0-PATH-MATCH-CORE
allow_paths:
  - src/core/path-match.ts
  - src/core/review-effort.ts
  - src/review/pre-review.ts
  - src/loop/card-runner.ts
  - src/review/bench.ts
  - bench/baseline.json
  - tests/surface/path-match-core.test.ts
  - tests/core/review-effort.test.ts
  - tests/surface/pre-review.test.ts
  - tests/scenarios/web-card-skills.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-PATH-MATCH-CORE.md
  - specs/tasks/T0-PATH-MATCH-CORE.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/path-match-core.test.ts tests/core/review-effort.test.ts tests/surface/pre-review.test.ts tests/scenarios/web-card-skills.test.ts tests/scenarios/r3-fallback.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/base-sync-review.test.ts tests/scenarios/t0-flow.test.ts tests/surface/review-bench.test.ts tests/surface/review-bench-formal-command.test.ts tests/surface/config.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `pathAllowed` (`src/review/pre-review.ts:383-407`, doc comment included) shall move byte for byte to a new `src/core/path-match.ts`, its only definition under `src/`; `pre-review.ts` shall neither define nor export it, and `src/index.ts` exports neither module.
  - R2. `selectReviewEffort` (`src/core/review-effort.ts:20`) and `selectReviewEffortFromDiff` (`:51`) shall keep their `matches` parameter with `pathAllowed` from `path-match.ts` as its default, a matcher passed in still deciding; the comment at `:3` shall name the default instead of the layer reason.
  - R3. The four production effort calls (`src/loop/card-runner.ts:2592`, `:3240`, `:3249`, `src/review/bench.ts:419`) shall pass no matcher; the scope gate calls (`card-runner.ts:2616`, `:3288`) import `pathAllowed` from `path-match.ts`; test files that import the matcher change only that import, so no test call expression changes.
  - R4. `docs/ARCHITECTURE.md`, core paragraph (`:12`), shall state (a) that `path-match.ts` holds `pathAllowed`, (b) that the scope gate and the effort path rule share it, naming this card.
  - R5. `changelog.d/T0-PATH-MATCH-CORE.md` shall state R1 to R3 in one line, in the form of `changelog.d/README.md`.
  - R6. `bench/baseline.json` shall raise the `startFsCalls` ceiling of each of its six journeys from 113 to 114, and the PR summary shall give the reason: the new source file adds one file call at start (docs/OPERATIONS.md:794).
acceptance:
  - 1. `tests/surface/path-match-core.test.ts`, new. Without a matcher, under paths `src/core/**`, `docs/`, `tests/*.ts`: `src/core/x.ts`, `src\core\x.ts` and `./docs/adr/1.md` select `high`; `tests/a/b.ts` and `src/loop/x.ts` select `medium`; `selectReviewEffortFromDiff` on a one-line diff gives `high` for `src/core/x.ts`, `medium` for `src/loop/x.ts`. RED on main with `matches is not a function`. [R2] [dod arm 3]
  - 2. Same file: a matcher passed in decides through both selectors, each on a one-line diff below the line threshold: `() => false` gives `medium` on `src/core/x.ts`, `() => true` gives `high` on `src/loop/x.ts`, for `selectReviewEffort` and for `selectReviewEffortFromDiff`. Passes on main; fails a wrapper that drops the matcher. [R2] [dod arm 3]
  - 3. Same file: `'pathAllowed' in` the `pre-review.ts` module namespace is false; of the `.ts` files under `src/`, only `src/core/path-match.ts` holds `function pathAllowed` or `<<DIRS>>`; `src/index.ts` names neither `path-match` nor `pre-review`. RED on main. [R1] [dod arm 3]
  - 4. Same file: every `selectReviewEffortFromDiff(` call of `card-runner.ts` (3) and `bench.ts` (1) has three arguments, and `tests/core/review-effort.test.ts` holds no `src/review/`. RED on main. [R3] [dod arm 3]
  - 5. Kept: `tests/surface/pre-review.test.ts:352-376` and every case of `tests/core/review-effort.test.ts` pass with only their import line changed; the scope gate in `t0-flow.test.ts:685`, the `{effort}` scenarios of `r3-fallback`, `r2-fallback`, `base-sync-review` and both bench files pass unchanged (reviewer-verified against the diff). [R1] [R3] [dod arm 3]
  - 6. `path-match.ts` equals `pre-review.ts:383-407` of main ba31095f byte for byte, shown by `git diff --no-index` of the two texts in the attempt evidence; `layers.test.ts` and `module-map.test.ts` pass. [R1] [dod arm 2]
  - 7. ARCHITECTURE states R4 and the changelog line states R5 (reviewer-verified against the diff). [R4] [R5] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
  - 9. `npm run build && npm run bench -- --check` exits 0, its output pasted in the Attempt evidence, and the six `startFsCalls` ceilings read 114 (reviewer-verified against the diff). [R6]
depends_on: []
budget: 150
tdd: true
sweep: "Main ba31095f, `git grep -n`. `pathAllowed` in src: `pre-review.ts:387` (definition), `card-runner.ts:40`, `:2592`, `:2616`, `:3240`, `:3249`, `:3288`, `:4230` (comment), `bench.ts:31`, `:419`. In tests: `core/review-effort.test.ts:5` and its calls, `surface/pre-review.test.ts:7`, `:352-376`, `scenarios/web-card-skills.test.ts:215` (comment naming pre-review.ts). docs: none. `<<DIRS>>`: only `pre-review.ts:397`, `:401`. `src/index.ts`: neither module."
forbid: [network]
non_goals:
  - "removing the `matches` parameter or `PathMatcher` (the issue keeps both)"
  - "a second copy of the matcher kept in `pre-review.ts` or re-exported from it during a split"
  - "exporting the matcher from `src/index.ts`"
hygiene: "Budget: a prototype of the whole change on main ba31095f measured 128 added plus deleted lines (`--numstat`, card file not counted): path-match.ts 25, pre-review.ts 26, card-runner.ts 9, review-effort.ts 7, bench.ts 4, the new test 47, test imports and comment 7, ARCHITECTURE 2, changelog 1. A diff under `src/core` runs R3 at the xhigh level of this repository's effort policy. DoD on main ba31095f without the new file: exit 0, 182 s wall (Windows). The 38 test files that read docs/ARCHITECTURE.md (`git grep -l ARCHITECTURE.md -- tests`) passed on the prototype; run them once before the first R3."
doc_sync: docs/ARCHITECTURE.md
---

# T0-PATH-MATCH-CORE

## Deliverable
Issue 573, its proposed form: the pure glob matcher moves unchanged into core, the effort selectors default to it, and the R2, R3 and bench effort calls stop forwarding it.

## Acceptance
The `dod_command` above; expected exit code 0.
