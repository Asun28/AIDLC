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

## PR summary

### What
The `allow_paths` glob matcher `pathAllowed` moves unchanged from `src/review/pre-review.ts` to `src/core/path-match.ts`. The two effort selectors use it as the default matcher, so the R2, R3 and bench effort calls pass no matcher. The `startFsCalls` ceiling of the six bench journeys goes from 113 to 114.

### Why / Intent
Issue 573: core could not import the matcher, so each caller passed it to the selectors. We did not remove the `matches` parameter, because the issue keeps it and tests still pass other matchers.

### How / Behaviour
Read in this order: `src/core/path-match.ts`, `src/core/review-effort.ts`, `src/loop/card-runner.ts`, `src/review/bench.ts`, `src/review/pre-review.ts`, `bench/baseline.json`. The selectors give `matches` the default `pathAllowed`. A matcher that a caller passes still decides. The scope gate imports the matcher from core.

### System impact
No scope result and no effort level changes, because the matcher text is the same byte for byte.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record changes.
Performance and resource lifetime: the new source file adds one file call at start, because the entry resolver stats each file under `src/`. Main already used the full bench allowance (138 of 113 plus 25), so the bench failed at 139. The owner ruled on 2026-12-02 to raise the six `startFsCalls` ceilings in `bench/baseline.json` from 113 to 114 by hand (docs/OPERATIONS.md:794 allows this with the reason in the pull request).
Concurrency and locking: Not applicable: the change takes no lock and adds no state.

### Security
The scope gate keeps the same matcher, so the same paths pass and fail.
Permissions and trust boundaries: Not applicable: no new path runs, reads, writes or starts anything.
Untrusted input: Not applicable: the change adds no input.
Secrets and personal data: Not applicable: the change writes no log, error or record.
Dependency changes: Not applicable: no package changes.

### Tests and review
The new `tests/surface/path-match-core.test.ts` proves the default matcher, a matcher passed in, the single definition and the calls without a matcher. The old matcher tests pass with only their import line changed.
Failure cases: a backslash path, a `./` prefix and a `*` that stops at a slash each have a test.
Evidence and verification limits: the DoD result, its commit and the guard sweep are in the card's Attempt evidence; it ran on Windows. CI runs the full suite and the build.

### Risk
Low: the matcher text does not change, and the old matcher tests pass. The bench ceiling rises by one file call only.
Failure and detection: a different default matcher fails `path-match-core.test.ts` and gives a different `{effort}` level.
Rollback and state recovery: revert the merge commit; the change leaves no stored state.

### Ownership
Card T0-PATH-MATCH-CORE, goal g-20261201205421-a47c59, issue 573.

### Docs
`docs/ARCHITECTURE.md`, core paragraph, names `path-match.ts` and the two gates that share it. `changelog.d/T0-PATH-MATCH-CORE.md` records the change.

## Attempt evidence

Attempt 2 (amendment revision 1, owner ruling 1 of 2026-12-02: R6, acceptance 9, budget 150). Cause of the CI stop of attempt 1: the `bench` job failed with `startFsCalls 139 > 113` on all six journeys. Main 9f750a3d measured 138, the limit (113 plus the allowance 25), and the new `src/core/path-match.ts` adds one file call. Repair: `git merge origin/main` (f9110898, merge commit eba788f2), the six ceilings set to 114 (f7baeeca). The source and test text of attempt 1 does not change, so the RED, the byte check and the guard sweep of attempt 1 below still hold. Windows 11, Node 22.

| Item | Proof | Result |
|---|---|---|
| 1 to 4 | DoD arm 3 and `path-match-core.test.ts` alone at f7baeeca | 4/4 pass |
| 5 | per-file runs at f7baeeca (below); the test diff is that of attempt 1 | review-effort 26/26, pre-review 76/76, t0-flow 111/111, r3-fallback 38/38, r2-fallback 31/31, base-sync-review 11/11, bench files 37/37 and 3/3 |
| 6 | byte check of attempt 1 (`path-match.ts` unchanged since); layers and module-map at f7baeeca | layers 12/12, module-map 3/3 |
| 7 | `docs/ARCHITECTURE.md:12` and the changelog line | reviewer-verified |
| 8 | DoD arms 1 and 2 at f7baeeca | typecheck exit 0, no error; check:tree 102/102 |
| 9 | `npm run build && npm run bench -- --check` (below); `bench/baseline.json` diff | exit 0, every count within its ceiling; six `startFsCalls` ceilings read 114 |

Guard sweep, attempt 2: the change adds no guard. The six ceilings are data; the bench run below shows 139 within 114 plus 25, and attempt 1 showed 139 above 113 plus 25.

`npm run build && npm run bench -- --check` at the tree of f7baeeca, exit 0:
```
> aidlc@0.2.0 build
> node scripts/build.ts

> aidlc@0.2.0 bench
> node bench/run.ts --check

ok   hook.pre-bash        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 139/114  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.pre-edit        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 139/114  fsCalls 9/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.prompt          [dist] modules 115/110  depBytes 854k/853k  startFsCalls 139/114  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 258/258  | deps zod 854k
ok   hook.stop            [dist] modules 118/113  depBytes 854k/853k  startFsCalls 139/114  fsCalls 8/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.stop.200-goals  [dist] modules 118/113  depBytes 854k/853k  startFsCalls 139/114  fsCalls 208/409  fsBytesRead 310k/307k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   cli.start            [dist] modules 263/254  depBytes 1.27M/1.27M  startFsCalls 139/114  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet
```

Attempt 1, CI bench job on c47c0f64 (job 143004333807), raw:
```
FAIL hook.pre-bash        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 139/113 ABOVE  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
bench: above the ceiling plus slack: hook.pre-bash startFsCalls 139 > 113; hook.pre-edit startFsCalls 139 > 113; hook.prompt startFsCalls 139 > 113; hook.stop startFsCalls 139 > 113; hook.stop.200-goals startFsCalls 139 > 113; cli.start startFsCalls 139 > 113
```
Main 9f750a3d (a `git archive` copy), same command: `startFsCalls 138/113` on each journey, `bench: every count within its ceiling (6 journeys)`.

`git diff --numstat origin/main -- . ':!specs/tasks/T0-PATH-MATCH-CORE.md'` at f7baeeca (141 lines; budget 150):
```
6	6	bench/baseline.json
1	0	changelog.d/T0-PATH-MATCH-CORE.md
1	1	docs/ARCHITECTURE.md
25	0	src/core/path-match.ts
4	3	src/core/review-effort.ts
5	4	src/loop/card-runner.ts
2	2	src/review/bench.ts
0	26	src/review/pre-review.ts
1	1	tests/core/review-effort.test.ts
1	1	tests/scenarios/web-card-skills.test.ts
48	0	tests/surface/path-match-core.test.ts
2	1	tests/surface/pre-review.test.ts
 12 files changed, 96 insertions(+), 45 deletions(-)
```

DoD at f7baeeca, exit 0, 222 s. Typecheck printed only `> tsc -p tsconfig.test.json --noEmit`. Raw summaries:
```
check:tree
1..30
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3555.7934

arm 3 (twelve files)
1..371
# tests 435
# suites 21
# pass 435
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 203795.0239
```

Each file alone at f7baeeca, raw (every file: exit 0):
```
node --test tests/surface/path-match-core.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 318.7439
node --test tests/core/review-effort.test.ts
# tests 26
# pass 26
# fail 0
# skipped 0
# duration_ms 502.0999
node --test tests/surface/pre-review.test.ts
# tests 76
# pass 76
# fail 0
# skipped 0
# duration_ms 2105.8401
node --test tests/scenarios/web-card-skills.test.ts
# tests 42
# pass 42
# fail 0
# skipped 0
# duration_ms 2431.5804
node --test tests/scenarios/r3-fallback.test.ts
# tests 38
# pass 38
# fail 0
# skipped 0
# duration_ms 18637.2918
node --test tests/scenarios/r2-fallback.test.ts
# tests 31
# pass 31
# fail 0
# skipped 0
# duration_ms 9208.6792
node --test tests/scenarios/base-sync-review.test.ts
# tests 11
# pass 11
# fail 0
# skipped 0
# duration_ms 17879.9433
node --test tests/scenarios/t0-flow.test.ts
# tests 111
# pass 111
# fail 0
# skipped 0
# duration_ms 60639.1611
node --test tests/surface/review-bench.test.ts
# tests 37
# pass 37
# fail 0
# skipped 0
# duration_ms 170256.5924
node --test tests/surface/review-bench-formal-command.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 10191.5504
node --test tests/surface/config.test.ts
# tests 52
# pass 52
# fail 0
# skipped 0
# duration_ms 4172.8092
node --test tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1801.6232
node --test tests/surface/layers.test.ts
# tests 12
# pass 12
# fail 0
# skipped 0
# duration_ms 2760.7224
node --test tests/surface/module-map.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 287.5379
```

Attempt 1, base origin/main 9f750a3d (src, tests and docs of the card's files equal to ba31095f there: `git diff --stat ba31095f 9f750a3d` names none of them). RED commit bfd90673 (the new test only); GREEN commit a358f603. Windows 11, Node 22.

| Item | Proof | Result |
|---|---|---|
| 1 | RED at bfd90673 and the DoD, `path-match-core.test.ts` test 1 | RED `'matches is not a function'`; now pass |
| 2 | `path-match-core.test.ts` test 2; guard sweep d | passes on main and now; the wrapper that drops the matcher fails it |
| 3 | `path-match-core.test.ts` test 3 | RED (`'pathAllowed' in review` was true); now pass |
| 4 | `path-match-core.test.ts` test 4 | RED (card-runner.ts calls had 4 arguments); now pass |
| 5 | `git diff 9f750a3d a358f603 -- tests/core/review-effort.test.ts tests/surface/pre-review.test.ts`: only import lines change; per-file runs below | review-effort 26/26, pre-review 76/76, t0-flow 111/111, r3-fallback 38/38, r2-fallback 31/31, base-sync-review 11/11, both bench files 37/37 and 3/3 |
| 6 | `git diff --no-index` of main ba31095f `pre-review.ts:383-407` and `src/core/path-match.ts`; layers and module-map runs | no output, exit 0; layers 12/12, module-map 3/3 |
| 7 | `docs/ARCHITECTURE.md:12` and the changelog line (diff) | reviewer-verified |
| 8 | DoD arms 1 and 2 | typecheck exit 0, no error; check:tree 102/102 |

Guard sweep. The change adds one guard: the default `matches = pathAllowed` of each selector. Each loosened form was put in `src/core/review-effort.ts`, `path-match-core.test.ts` run, the file restored (`git diff --stat` after: the GREEN text).
- a. `selectReviewEffort` default `() => false`: test 1 fails. `() => true`: test 1 fails.
- b. `selectReviewEffortFromDiff` default `() => false`: test 1 fails.
- c. Either default a prefix matcher `(p, g) => g.some((x) => p.startsWith(x.replace('**', '')))`: test 1 fails (the backslash path; the FromDiff backslash assertion was added for this mutant, before GREEN was committed).
- d. `selectReviewEffortFromDiff` forwards no matcher to `selectReviewEffort`: test 2 fails.
- equivalent: `selectReviewEffortFromDiff` with `matches?: PathMatcher` (no default). It forwards `undefined`, and `selectReviewEffort` then applies the same default `pathAllowed`, so no input tells the two apart.

RED, `node --test tests/surface/path-match-core.test.ts` at bfd90673, exit 1:
```
not ok 1 - without a matcher the selectors match paths as the scope gate does [R2]
  error: 'matches is not a function'
ok 2 - a matcher passed in still decides, through both selectors [R2]
not ok 3 - the matcher is defined only in src/core/path-match.ts and exported by neither module [R1]
not ok 4 - the production calls pass no matcher and the core test imports no review module [R3]
# tests 4
# pass 1
# fail 3
# skipped 0
# duration_ms 471.0259
```

Item 6, byte check, exit 0 and no output:
```
git show ba31095f:src/review/pre-review.ts | sed -n 383,407p > main-383-407.ts
git diff --no-index main-383-407.ts src/core/path-match.ts
```

`git diff --numstat 9f750a3d a358f603` (129 lines, card file not in it; budget 140):
```
1	0	changelog.d/T0-PATH-MATCH-CORE.md
1	1	docs/ARCHITECTURE.md
25	0	src/core/path-match.ts
4	3	src/core/review-effort.ts
5	4	src/loop/card-runner.ts
2	2	src/review/bench.ts
0	26	src/review/pre-review.ts
1	1	tests/core/review-effort.test.ts
1	1	tests/scenarios/web-card-skills.test.ts
48	0	tests/surface/path-match-core.test.ts
2	1	tests/surface/pre-review.test.ts
 11 files changed, 90 insertions(+), 39 deletions(-)
```

DoD at a358f603, exit 0, 186 s. Typecheck printed only `> tsc -p tsconfig.test.json --noEmit`. Raw summaries:
```
check:tree
1..30
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3738.448

arm 3 (twelve files)
1..371
# tests 435
# suites 21
# pass 435
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 173714.6805
```

Each file alone at a358f603, raw:
```
node --test tests/surface/path-match-core.test.ts
exit 0
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 365.8096
node --test tests/core/review-effort.test.ts
exit 0
# tests 26
# pass 26
# fail 0
# skipped 0
# duration_ms 275.0521
node --test tests/surface/pre-review.test.ts
exit 0
# tests 76
# pass 76
# fail 0
# skipped 0
# duration_ms 2168.7747
node --test tests/scenarios/web-card-skills.test.ts
exit 0
# tests 42
# pass 42
# fail 0
# skipped 0
# duration_ms 2523.857
node --test tests/scenarios/r3-fallback.test.ts
exit 0
# tests 38
# pass 38
# fail 0
# skipped 0
# duration_ms 16791.7246
node --test tests/scenarios/r2-fallback.test.ts
exit 0
# tests 31
# pass 31
# fail 0
# skipped 0
# duration_ms 9039.028
node --test tests/scenarios/base-sync-review.test.ts
exit 0
# tests 11
# pass 11
# fail 0
# skipped 0
# duration_ms 15384.3109
node --test tests/scenarios/t0-flow.test.ts
exit 0
# tests 111
# pass 111
# fail 0
# skipped 0
# duration_ms 49159.8992
node --test tests/surface/review-bench.test.ts
exit 0
# tests 37
# pass 37
# fail 0
# skipped 0
# duration_ms 151992.6302
node --test tests/surface/review-bench-formal-command.test.ts
exit 0
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 6722.4567
node --test tests/surface/config.test.ts
exit 0
# tests 52
# pass 52
# fail 0
# skipped 0
# duration_ms 3461.4389
node --test tests/surface/changelog-fragments.test.ts
exit 0
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1272.1758
node --test tests/surface/layers.test.ts
exit 0
# tests 12
# pass 12
# fail 0
# skipped 0
# duration_ms 2089.8506
node --test tests/surface/module-map.test.ts
exit 0
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 217.5804
```

The 38 test files that read `docs/ARCHITECTURE.md` (`git grep -l ARCHITECTURE.md -- tests`), one run at a358f603, exit 0:
```
1..538
# tests 1094
# suites 105
# pass 1085
# fail 0
# cancelled 0
# skipped 9
# todo 0
# duration_ms 230413.082
```
