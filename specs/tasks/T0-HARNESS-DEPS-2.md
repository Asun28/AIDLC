---
id: T0-HARNESS-DEPS-2
title: "40 more test files spread fx.deps in place of the eight CardRunner fields"
status: merged
branch: T0-HARNESS-DEPS-2
worktree: D:\wt\AIDLC\T0-HARNESS-DEPS-2
allow_paths:
  - tests/scenarios/accept-table.test.ts
  - tests/scenarios/adopt-merge.test.ts
  - tests/scenarios/amend-delta.test.ts
  - tests/scenarios/base-sync-committed.test.ts
  - tests/scenarios/candidate-withdraw.test.ts
  - tests/scenarios/card-amend-command.test.ts
  - tests/scenarios/card-amend-continue.test.ts
  - tests/scenarios/card-amend.test.ts
  - tests/scenarios/card-continue-auth.test.ts
  - tests/scenarios/card-continue-ci.test.ts
  - tests/scenarios/card-continue-command.test.ts
  - tests/scenarios/card-continue-goal.test.ts
  - tests/scenarios/card-continue.test.ts
  - tests/scenarios/card-contract-gate.test.ts
  - tests/scenarios/dispute-kind.test.ts
  - tests/scenarios/fault-points.test.ts
  - tests/scenarios/finding-identity.test.ts
  - tests/scenarios/finding-repro.test.ts
  - tests/scenarios/goal-owed.test.ts
  - tests/scenarios/goal-update.test.ts
  - tests/scenarios/journal-owed.test.ts
  - tests/scenarios/mutants-review.test.ts
  - tests/scenarios/narration-quote.test.ts
  - tests/scenarios/op-intent-dup.test.ts
  - tests/scenarios/pre-existing.test.ts
  - tests/scenarios/r2-billing-hold.test.ts
  - tests/scenarios/r2-fallback.test.ts
  - tests/scenarios/repair-check.test.ts
  - tests/scenarios/review-admit-foreign.test.ts
  - tests/scenarios/review-admit-strand.test.ts
  - tests/scenarios/review-block.test.ts
  - tests/scenarios/review-limit.test.ts
  - tests/scenarios/review-rule-goal.test.ts
  - tests/scenarios/review-rule-ship.test.ts
  - tests/scenarios/review-rule.test.ts
  - tests/scenarios/run-driver.test.ts
  - tests/scenarios/two-windows.test.ts
  - tests/scenarios/web-card-skills.test.ts
  - tests/surface/pre-review.test.ts
  - tests/surface/reviewer-env.child.ts
  - tests/surface/harness-deps.test.ts
  - changelog.d/T0-HARNESS-DEPS-2.md
  - specs/tasks/T0-HARNESS-DEPS-2.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/harness-deps.test.ts tests/scenarios/accept-table.test.ts tests/scenarios/adopt-merge.test.ts tests/scenarios/amend-delta.test.ts tests/scenarios/base-sync-committed.test.ts tests/scenarios/candidate-withdraw.test.ts tests/scenarios/card-amend-command.test.ts tests/scenarios/card-amend-continue.test.ts tests/scenarios/card-amend.test.ts tests/scenarios/card-continue-auth.test.ts tests/scenarios/card-continue-ci.test.ts tests/scenarios/card-continue-command.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-continue.test.ts tests/scenarios/card-contract-gate.test.ts tests/scenarios/dispute-kind.test.ts tests/scenarios/fault-points.test.ts tests/scenarios/finding-identity.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/mutants-review.test.ts tests/scenarios/narration-quote.test.ts tests/scenarios/op-intent-dup.test.ts tests/scenarios/pre-existing.test.ts tests/scenarios/r2-billing-hold.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/repair-check.test.ts tests/scenarios/review-admit-foreign.test.ts tests/scenarios/review-admit-strand.test.ts tests/scenarios/review-block.test.ts tests/scenarios/review-limit.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/review-rule-ship.test.ts tests/scenarios/review-rule.test.ts tests/scenarios/run-driver.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/web-card-skills.test.ts tests/surface/pre-review.test.ts tests/surface/reviewer-env.test.ts tests/surface/test-temp-cleanup.test.ts tests/surface/templates.test.ts tests/surface/test-git-helper.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In the 40 files that allow_paths lists first, each `new CardRunner` literal giving all eight `FixtureDeps` fields (`tests/scenarios/_harness.ts:29`, built at `:70`) as `<k>: fx.<k>` shall become `{ ...fx.deps, <its other properties> }`, their text and order unchanged. These are 44 one-line literals, `accept-table.test.ts:66` first and `reviewer-env.child.ts:95` last.
  - R2. Every other line of those files shall stay as on main. The 16 literals there that override a field (`adopt-merge.test.ts:66`, `review-block.test.ts:27`, `fault-points.test.ts:97`, six in `two-windows`, ...) keep their form; no assertion changes, and no test is added, removed, renamed or skipped.
  - R3. `CONVERTED` (`tests/surface/harness-deps.test.ts:12`) shall list `tests/scenarios/t0-flow.test.ts` and the 40 files of R1, one per line in path order. No other line of that file changes.
  - R4. `changelog.d/T0-HARNESS-DEPS-2.md` shall state R1 as a `(tests)` line in the form of `changelog.d/README.md`.
acceptance:
  - 1. `harness-deps.test.ts` test 3 (`:55`) passes. RED on main with only R3 applied: it lists the 44 lines of R1, `accept-table.test.ts:66` first and `reviewer-env.child.ts:95` last. Tests 1 and 2 pass unchanged. [R1] [R3] [dod arm 3]
  - 2. Each of the 39 converted test files passes with as many tests as on main (per-file counts in the attempt evidence). `reviewer-env.test.ts`, which runs `reviewer-env.child.ts` and asserts its counts (`:84-91`), passes; `test-temp-cleanup.test.ts` (runs `pre-review` and `op-intent-dup` tests), `templates.test.ts` (reads `fault-points.test.ts`) and `test-git-helper.test.ts` pass unchanged. [R1] [R2] [dod arm 3]
  - 3. Reviewer-verified on `git diff origin/main...HEAD -U0` of the 40 files, check script and output in the attempt evidence: each removed line, with its eight `<k>: fx.<k>` and their separators taken out, equals its added line with `...fx.deps, ` taken out; 44 spreads, each field taken out 44 times, no other changed line. [R1] [R2]
  - 4. Mutants in the attempt evidence, each alone, then restored: `two-windows.test.ts:1036` put back to its main text fails test 3 naming that line; the same for `reviewer-env.child.ts:95`. [R1] [R3] [dod arm 3]
  - 5. Reviewer-verified: `git diff origin/main...HEAD --stat` lists only allow_paths, `harness-deps.test.ts` changes only `CONVERTED`, the fragment states R4 and `changelog-fragments.test.ts` passes. Before SHIP the `verify-card-run-writes` Keeping in sync check gives `in sync` (its record names `fault-points.test.ts`). [R3] [R4] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-HARNESS-DEPS]
budget: 150
tdd: true
sweep: "Main c3592040, syntax-tree scan of tests/: 153 `new CardRunner(` in 69 files; 47 give all eight as `<k>: fx.<k>`, in 43 files, 3 of them in held files (`pr-summary-ask.test.ts:87`, `review-r3-wait.test.ts:47`, `dispute-running-attempt.test.ts:64`); none as `<expr>.fx.<k>`. Each converted `fx` is a `makeFixture` result: the fixture copies in these files (`review-rule-goal.test.ts:28`, own `store`; `goal-update.test.ts:322`, `:404`, `:475`, own controller) reach no converted literal. DoD adds `reviewer-env.test.ts` and the tests that name a converted file (`git grep`). No open PR or worktree branch changes a file of allow_paths."
forbid: [network, "a change under src/", "a change to an assertion line"]
non_goals:
  - "the 3 eight-field literals in held files, and the issue's guard over all of tests/ in place of `CONVERTED`: one last card of issue 579, after the cards that hold those files merge"
  - "the 16 literals of R2, which override a field"
hygiene: "Issue 579, card 2. Budget: added plus deleted lines; the card file is registered on main before the branch and is outside it, attempt evidence included (as T0-HARNESS-DEPS). Prototype (`git archive c3592040`, Windows, Node 22.23.1): 40 files +44 -44, `harness-deps.test.ts` +43 -1, fragment 1; 133. Items 1, 3, 4 as stated; per-file test counts equal (613 in 39 files). DoD exit 0: prototype 89 s, main 101 s (last arm 727 tests, 726 pass, 1 skipped)."
doc_sync: "verify-card-run-writes check before SHIP, sync commit at CLOSE"
---

# T0-HARNESS-DEPS-2

## Deliverable
Issue 579, card 2 of 3: the 44 eight-field `CardRunner` literals outside `t0-flow.test.ts` and the held files.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary

### What
44 `CardRunner` literals in 40 test files spread `fx.deps` in place of the eight fields they restated.

### Why / Intent
Issue 579: 47 literals still restated the eight fields; this card converts the 44 outside held files.

### How / Behaviour
Each literal becomes `{ ...fx.deps, <its other properties> }`; `CONVERTED` in `harness-deps.test.ts` lists the 40 files.

### System impact
Tests only; each runner gets the same values.

### Security
No new input, file access, command or network use.

### Tests and review
`harness-deps.test.ts` also scans the 40 files; no assertion changes.

### Risk
Low. Each converted `fx` is a `makeFixture` result, whose `deps` holds its own eight fields.

### Ownership
Card T0-HARNESS-DEPS-2.

### Docs
The changelog fragment; no doc names these literals.

## Attempt evidence

Attempt 1. Base origin/main 2cae3d3d. RED commit d0dd5766 (`CONVERTED` only), GREEN commit a0f8c340. Scripts and raw outputs: the implementer's scratch folder `T0-HARNESS-DEPS-2`; each script is quoted or named below.

| Item | Proof | Result |
|---|---|---|
| 1 | `harness-deps.test.ts` on d0dd5766 and on the candidate | RED on d0dd5766: test 3 lists 44 lines, `accept-table.test.ts:66` first, `reviewer-env.child.ts:95` last; tests 1, 2 pass. Candidate: 3/3 pass |
| 2 | `node --test <file>` for each of the 39 files at main text and at a0f8c340; DoD | per-file lines equal, 613 tests both, 0 fail; DoD (`reviewer-env`, `test-temp-cleanup`, `templates`, `test-git-helper`) exit 0 |
| 3 | `linecheck2.mjs` on `git archive` of origin/main and a0f8c340 | 40 files rest equal: true, spreads 44, each field 44 times, exit 0 |
| 4 | `mutants.sh` | each mutant fails test 3 naming its line; restored, 0 changed |
| 5 | `git diff origin/main...HEAD --stat`; `-U0` of `harness-deps.test.ts`; `changelog-fragments.test.ts`; Keeping in sync check | allow_paths only; one hunk `@@ -12 +12,43 @@` (`CONVERTED`); fragment passes in DoD; in sync (below) |
| 6 | DoD arms 1 and 2 | typecheck clean; check:tree 102/102 |

Guard sweep: the change adds no guard (no bound, comparison, regex, early return, filter, sort or dedupe). The added data is the 40 `CONVERTED` entries: a conversion put back is caught (item 4 mutants), and RED on d0dd5766 names a line in each of the 40 files, so each entry is read. An entry dropped from the list is not caught by a test on the candidate; R3 fixes the list and item 5 checks it by review, as in T0-HARNESS-DEPS.

### RED: `node --test tests/surface/harness-deps.test.ts` on d0dd5766
```
ok 1 - fx.deps holds the eight shared fields, each the fixture's own value [R1]
ok 2 - the scan finds the eight fields on one line or several, not a spread or an override [R5]
not ok 3 - no converted file restates the eight fields [R3] [R5]
# tests 3
# pass 2
# fail 1
# skipped 0
# duration_ms 1114.2919
```
Lines test 3 lists (44):
```
0: 'tests/scenarios/accept-table.test.ts:66'
1: 'tests/scenarios/adopt-merge.test.ts:337'
2: 'tests/scenarios/amend-delta.test.ts:37'
3: 'tests/scenarios/base-sync-committed.test.ts:41'
4: 'tests/scenarios/candidate-withdraw.test.ts:71'
5: 'tests/scenarios/card-amend-command.test.ts:43'
6: 'tests/scenarios/card-amend-continue.test.ts:32'
7: 'tests/scenarios/card-amend.test.ts:43'
8: 'tests/scenarios/card-continue-auth.test.ts:56'
9: 'tests/scenarios/card-continue-ci.test.ts:53'
10: 'tests/scenarios/card-continue-command.test.ts:32'
11: 'tests/scenarios/card-continue-goal.test.ts:47'
12: 'tests/scenarios/card-continue.test.ts:45'
13: 'tests/scenarios/card-contract-gate.test.ts:43'
14: 'tests/scenarios/dispute-kind.test.ts:23'
15: 'tests/scenarios/fault-points.test.ts:74'
16: 'tests/scenarios/finding-identity.test.ts:87'
17: 'tests/scenarios/finding-repro.test.ts:349'
18: 'tests/scenarios/goal-owed.test.ts:334'
19: 'tests/scenarios/goal-update.test.ts:89'
20: 'tests/scenarios/journal-owed.test.ts:66'
21: 'tests/scenarios/mutants-review.test.ts:62'
22: 'tests/scenarios/narration-quote.test.ts:137'
23: 'tests/scenarios/narration-quote.test.ts:423'
24: 'tests/scenarios/op-intent-dup.test.ts:57'
25: 'tests/scenarios/pre-existing.test.ts:34'
26: 'tests/scenarios/pre-existing.test.ts:144'
27: 'tests/scenarios/r2-billing-hold.test.ts:20'
28: 'tests/scenarios/r2-fallback.test.ts:84'
29: 'tests/scenarios/repair-check.test.ts:30'
30: 'tests/scenarios/review-admit-foreign.test.ts:56'
31: 'tests/scenarios/review-admit-strand.test.ts:61'
32: 'tests/scenarios/review-block.test.ts:865'
33: 'tests/scenarios/review-limit.test.ts:257'
34: 'tests/scenarios/review-rule-goal.test.ts:81'
35: 'tests/scenarios/review-rule-ship.test.ts:96'
36: 'tests/scenarios/review-rule.test.ts:58'
37: 'tests/scenarios/run-driver.test.ts:185'
38: 'tests/scenarios/run-driver.test.ts:414'
39: 'tests/scenarios/two-windows.test.ts:1036'
40: 'tests/scenarios/web-card-skills.test.ts:58'
41: 'tests/scenarios/web-card-skills.test.ts:90'
42: 'tests/surface/pre-review.test.ts:418'
43: 'tests/surface/reviewer-env.child.ts:95'
```

### DoD (`dod_command` above, run in the worktree on a0f8c340): exit 0, wall 98 s
```
> tsc -p tsconfig.test.json --noEmit
(no output)
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2664.1733
# tests 727
# suites 30
# pass 726
# fail 0
# cancelled 0
# skipped 1
# todo 0
# duration_ms 78208.4594
exit=0 wall=98s
```
The first block is check:tree, the second the `node --test` arm (45 files).

### Item 2: per-file runs at main text (origin/main 2cae3d3d)
```
-- tests/scenarios/accept-table.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 938.0452
-- tests/scenarios/adopt-merge.test.ts
# tests 8
# pass 8
# fail 0
# skipped 0
# duration_ms 7337.6961
-- tests/scenarios/amend-delta.test.ts
# tests 5
# pass 5
# fail 0
# skipped 0
# duration_ms 2398.136
-- tests/scenarios/base-sync-committed.test.ts
# tests 2
# pass 2
# fail 0
# skipped 0
# duration_ms 1424.0889
-- tests/scenarios/candidate-withdraw.test.ts
# tests 29
# pass 29
# fail 0
# skipped 0
# duration_ms 9612.795
-- tests/scenarios/card-amend-command.test.ts
# tests 5
# pass 5
# fail 0
# skipped 0
# duration_ms 11988.8606
-- tests/scenarios/card-amend-continue.test.ts
# tests 2
# pass 2
# fail 0
# skipped 0
# duration_ms 6032.7084
-- tests/scenarios/card-amend.test.ts
# tests 11
# pass 11
# fail 0
# skipped 0
# duration_ms 10869.0508
-- tests/scenarios/card-continue-auth.test.ts
# tests 20
# pass 20
# fail 0
# skipped 0
# duration_ms 13835.6447
-- tests/scenarios/card-continue-ci.test.ts
# tests 7
# pass 7
# fail 0
# skipped 0
# duration_ms 17124.8833
-- tests/scenarios/card-continue-command.test.ts
# tests 5
# pass 5
# fail 0
# skipped 0
# duration_ms 13999.0843
-- tests/scenarios/card-continue-goal.test.ts
# tests 6
# pass 6
# fail 0
# skipped 0
# duration_ms 17153.8202
-- tests/scenarios/card-continue.test.ts
# tests 5
# pass 5
# fail 0
# skipped 0
# duration_ms 6861.5305
-- tests/scenarios/card-contract-gate.test.ts
# tests 10
# pass 10
# fail 0
# skipped 0
# duration_ms 11570.4122
-- tests/scenarios/dispute-kind.test.ts
# tests 2
# pass 2
# fail 0
# skipped 0
# duration_ms 2718.4718
-- tests/scenarios/fault-points.test.ts
# tests 34
# pass 34
# fail 0
# skipped 0
# duration_ms 17481.049
-- tests/scenarios/finding-identity.test.ts
# tests 7
# pass 7
# fail 0
# skipped 0
# duration_ms 8706.4517
-- tests/scenarios/finding-repro.test.ts
# tests 10
# pass 10
# fail 0
# skipped 0
# duration_ms 22052.2585
-- tests/scenarios/goal-owed.test.ts
# tests 13
# pass 13
# fail 0
# skipped 0
# duration_ms 20331.7019
-- tests/scenarios/goal-update.test.ts
# tests 14
# pass 14
# fail 0
# skipped 0
# duration_ms 19575.8259
-- tests/scenarios/journal-owed.test.ts
# tests 41
# pass 41
# fail 0
# skipped 0
# duration_ms 4975.0453
-- tests/scenarios/mutants-review.test.ts
# tests 22
# pass 22
# fail 0
# skipped 0
# duration_ms 6981.8037
-- tests/scenarios/narration-quote.test.ts
# tests 21
# pass 21
# fail 0
# skipped 0
# duration_ms 5510.4318
-- tests/scenarios/op-intent-dup.test.ts
# tests 27
# pass 27
# fail 0
# skipped 0
# duration_ms 8600.9304
-- tests/scenarios/pre-existing.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 2066.8088
-- tests/scenarios/r2-billing-hold.test.ts
# tests 1
# pass 1
# fail 0
# skipped 0
# duration_ms 808.6494
-- tests/scenarios/r2-fallback.test.ts
# tests 31
# pass 31
# fail 0
# skipped 0
# duration_ms 6983.8862
-- tests/scenarios/repair-check.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1148.8185
-- tests/scenarios/review-admit-foreign.test.ts
# tests 8
# pass 8
# fail 0
# skipped 0
# duration_ms 3615.9162
-- tests/scenarios/review-admit-strand.test.ts
# tests 8
# pass 8
# fail 0
# skipped 0
# duration_ms 1967.8906
-- tests/scenarios/review-block.test.ts
# tests 23
# pass 23
# fail 0
# skipped 0
# duration_ms 8381.7411
-- tests/scenarios/review-limit.test.ts
# tests 8
# pass 8
# fail 0
# skipped 0
# duration_ms 2452.4365
-- tests/scenarios/review-rule-goal.test.ts
# tests 10
# pass 10
# fail 0
# skipped 0
# duration_ms 16857.1283
-- tests/scenarios/review-rule-ship.test.ts
# tests 9
# pass 9
# fail 0
# skipped 0
# duration_ms 14943.7319
-- tests/scenarios/review-rule.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 11960.9235
-- tests/scenarios/run-driver.test.ts
# tests 38
# pass 38
# fail 0
# skipped 0
# duration_ms 9628.4981
-- tests/scenarios/two-windows.test.ts
# tests 39
# pass 39
# fail 0
# skipped 0
# duration_ms 21664.0265
-- tests/scenarios/web-card-skills.test.ts
# tests 42
# pass 42
# fail 0
# skipped 0
# duration_ms 1985.0106
-- tests/surface/pre-review.test.ts
# tests 76
# pass 76
# fail 0
# skipped 0
# duration_ms 1704.5219
```

### Item 2: per-file runs on the candidate (a0f8c340)
```
-- tests/scenarios/accept-table.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 983.5002
-- tests/scenarios/adopt-merge.test.ts
# tests 8
# pass 8
# fail 0
# skipped 0
# duration_ms 7548.3205
-- tests/scenarios/amend-delta.test.ts
# tests 5
# pass 5
# fail 0
# skipped 0
# duration_ms 2631.5599
-- tests/scenarios/base-sync-committed.test.ts
# tests 2
# pass 2
# fail 0
# skipped 0
# duration_ms 1597.2503
-- tests/scenarios/candidate-withdraw.test.ts
# tests 29
# pass 29
# fail 0
# skipped 0
# duration_ms 9995.3311
-- tests/scenarios/card-amend-command.test.ts
# tests 5
# pass 5
# fail 0
# skipped 0
# duration_ms 12257.7428
-- tests/scenarios/card-amend-continue.test.ts
# tests 2
# pass 2
# fail 0
# skipped 0
# duration_ms 6251.1363
-- tests/scenarios/card-amend.test.ts
# tests 11
# pass 11
# fail 0
# skipped 0
# duration_ms 9921.9425
-- tests/scenarios/card-continue-auth.test.ts
# tests 20
# pass 20
# fail 0
# skipped 0
# duration_ms 13595.5131
-- tests/scenarios/card-continue-ci.test.ts
# tests 7
# pass 7
# fail 0
# skipped 0
# duration_ms 17393.8333
-- tests/scenarios/card-continue-command.test.ts
# tests 5
# pass 5
# fail 0
# skipped 0
# duration_ms 14282.7651
-- tests/scenarios/card-continue-goal.test.ts
# tests 6
# pass 6
# fail 0
# skipped 0
# duration_ms 17029.2558
-- tests/scenarios/card-continue.test.ts
# tests 5
# pass 5
# fail 0
# skipped 0
# duration_ms 6854.1507
-- tests/scenarios/card-contract-gate.test.ts
# tests 10
# pass 10
# fail 0
# skipped 0
# duration_ms 11531.7199
-- tests/scenarios/dispute-kind.test.ts
# tests 2
# pass 2
# fail 0
# skipped 0
# duration_ms 2779.1672
-- tests/scenarios/fault-points.test.ts
# tests 34
# pass 34
# fail 0
# skipped 0
# duration_ms 17460.0257
-- tests/scenarios/finding-identity.test.ts
# tests 7
# pass 7
# fail 0
# skipped 0
# duration_ms 8574.419
-- tests/scenarios/finding-repro.test.ts
# tests 10
# pass 10
# fail 0
# skipped 0
# duration_ms 22341.6484
-- tests/scenarios/goal-owed.test.ts
# tests 13
# pass 13
# fail 0
# skipped 0
# duration_ms 20418.5575
-- tests/scenarios/goal-update.test.ts
# tests 14
# pass 14
# fail 0
# skipped 0
# duration_ms 19315.1348
-- tests/scenarios/journal-owed.test.ts
# tests 41
# pass 41
# fail 0
# skipped 0
# duration_ms 4799.0463
-- tests/scenarios/mutants-review.test.ts
# tests 22
# pass 22
# fail 0
# skipped 0
# duration_ms 6779.1984
-- tests/scenarios/narration-quote.test.ts
# tests 21
# pass 21
# fail 0
# skipped 0
# duration_ms 5004.6565
-- tests/scenarios/op-intent-dup.test.ts
# tests 27
# pass 27
# fail 0
# skipped 0
# duration_ms 8458.1342
-- tests/scenarios/pre-existing.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 2036.7745
-- tests/scenarios/r2-billing-hold.test.ts
# tests 1
# pass 1
# fail 0
# skipped 0
# duration_ms 799.8923
-- tests/scenarios/r2-fallback.test.ts
# tests 31
# pass 31
# fail 0
# skipped 0
# duration_ms 6883.5651
-- tests/scenarios/repair-check.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1143.3368
-- tests/scenarios/review-admit-foreign.test.ts
# tests 8
# pass 8
# fail 0
# skipped 0
# duration_ms 3567.7781
-- tests/scenarios/review-admit-strand.test.ts
# tests 8
# pass 8
# fail 0
# skipped 0
# duration_ms 1898.2705
-- tests/scenarios/review-block.test.ts
# tests 23
# pass 23
# fail 0
# skipped 0
# duration_ms 8421.213
-- tests/scenarios/review-limit.test.ts
# tests 8
# pass 8
# fail 0
# skipped 0
# duration_ms 2465.4033
-- tests/scenarios/review-rule-goal.test.ts
# tests 10
# pass 10
# fail 0
# skipped 0
# duration_ms 17535.2933
-- tests/scenarios/review-rule-ship.test.ts
# tests 9
# pass 9
# fail 0
# skipped 0
# duration_ms 15580.8089
-- tests/scenarios/review-rule.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 11965.3592
-- tests/scenarios/run-driver.test.ts
# tests 38
# pass 38
# fail 0
# skipped 0
# duration_ms 9585.2671
-- tests/scenarios/two-windows.test.ts
# tests 39
# pass 39
# fail 0
# skipped 0
# duration_ms 21792.0536
-- tests/scenarios/web-card-skills.test.ts
# tests 42
# pass 42
# fail 0
# skipped 0
# duration_ms 1955.2163
-- tests/surface/pre-review.test.ts
# tests 76
# pass 76
# fail 0
# skipped 0
# duration_ms 1680.9346
```

### Item 3: line check
`linecheck2.mjs` (`node linecheck2.mjs <origin/main tests> <a0f8c340 tests> <40-file list>`):
```js
// For each file of a list, compare <old root>/<file> with <new root>/<file> (git diff --no-index -U0): every removed line,
// with its eight `<k>: fx.<k>` and their separators taken out, equals the added line with `...fx.deps, ` taken out.
// Usage: node linecheck2.mjs <old root> <new root> <file list>
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
const [oldRoot, newRoot, list] = process.argv.slice(2);
const EIGHT = ['paths', 'repo', 'config', 'store', 'leases', 'queue', 'ops', 'now'];
let ok = true, spreads = 0;
const count = Object.fromEntries(EIGHT.map((k) => [k, 0]));
for (const f of readFileSync(list, 'utf8').split(/\r?\n/).filter(Boolean)) {
  let diff = '';
  try { diff = execFileSync('git', ['-c', 'core.autocrlf=false', 'diff', '--no-index', '-U0', '--no-color', path.join(oldRoot, f), path.join(newRoot, f)], { encoding: 'utf8', maxBuffer: 1 << 26 }); }
  catch (e) { diff = e.stdout; }
  const removed = [], added = [];
  for (const line of diff.split('\n')) {
    if (line.startsWith('-') && !line.startsWith('---')) removed.push(line.slice(1).replace(/\r$/, ''));
    else if (line.startsWith('+') && !line.startsWith('+++')) added.push(line.slice(1).replace(/\r$/, ''));
  }
  const oldOut = removed.map((l) => { let s = l; for (const k of EIGHT) { const b = s; s = s.replace(`${k}: fx.${k}, `, '').replace(`, ${k}: fx.${k} }`, ' }'); if (s !== b) count[k] += 1; } return s; });
  const newOut = added.map((l) => { if (l.includes('{ ...fx.deps, ')) spreads += 1; return l.replace('{ ...fx.deps, ', '{ '); });
  const same = JSON.stringify(oldOut) === JSON.stringify(newOut);
  if (!same || removed.length === 0) ok = false;
  console.log(`${f}: removed ${removed.length}, added ${added.length}, rest equal: ${same}`);
}
console.log(`spreads ${spreads}, fields ${JSON.stringify(count)}`);
process.exitCode = ok && EIGHT.every((k) => count[k] === spreads) ? 0 : 1;
```
Output, exit 0:
```
tests/scenarios/accept-table.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/adopt-merge.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/amend-delta.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/base-sync-committed.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/candidate-withdraw.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/card-amend-command.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/card-amend-continue.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/card-amend.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/card-continue-auth.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/card-continue-ci.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/card-continue-command.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/card-continue-goal.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/card-continue.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/card-contract-gate.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/dispute-kind.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/fault-points.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/finding-identity.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/finding-repro.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/goal-owed.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/goal-update.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/journal-owed.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/mutants-review.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/narration-quote.test.ts: removed 2, added 2, rest equal: true
tests/scenarios/op-intent-dup.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/pre-existing.test.ts: removed 2, added 2, rest equal: true
tests/scenarios/r2-billing-hold.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/r2-fallback.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/repair-check.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/review-admit-foreign.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/review-admit-strand.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/review-block.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/review-limit.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/review-rule-goal.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/review-rule-ship.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/review-rule.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/run-driver.test.ts: removed 2, added 2, rest equal: true
tests/scenarios/two-windows.test.ts: removed 1, added 1, rest equal: true
tests/scenarios/web-card-skills.test.ts: removed 2, added 2, rest equal: true
tests/surface/pre-review.test.ts: removed 1, added 1, rest equal: true
tests/surface/reviewer-env.child.ts: removed 1, added 1, rest equal: true
spreads 44, fields {"paths":44,"repo":44,"config":44,"store":44,"leases":44,"queue":44,"ops":44,"now":44}
```

### Item 4: mutants (`mutants.sh`, each line put back to its origin/main text, then `git checkout HEAD -- <file>`)
```
== mutant tests/scenarios/two-windows.test.ts:1036
 tests/scenarios/two-windows.test.ts | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
not ok 3 - no converted file restates the eight fields [R3] [R5]
    +   'tests/scenarios/two-windows.test.ts:1036'
    0: 'tests/scenarios/two-windows.test.ts:1036'
# tests 3
# pass 2
# fail 1
restored: 0 changed
== mutant tests/surface/reviewer-env.child.ts:95
 tests/surface/reviewer-env.child.ts | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
not ok 3 - no converted file restates the eight fields [R3] [R5]
    +   'tests/surface/reviewer-env.child.ts:95'
    0: 'tests/surface/reviewer-env.child.ts:95'
# tests 3
# pass 2
# fail 1
restored: 0 changed
```

### Item 5: diff and sync
```
$ git diff origin/main...HEAD --numstat
1	0	changelog.d/T0-HARNESS-DEPS-2.md
1	1	tests/scenarios/accept-table.test.ts
1	1	tests/scenarios/adopt-merge.test.ts
1	1	tests/scenarios/amend-delta.test.ts
1	1	tests/scenarios/base-sync-committed.test.ts
1	1	tests/scenarios/candidate-withdraw.test.ts
1	1	tests/scenarios/card-amend-command.test.ts
1	1	tests/scenarios/card-amend-continue.test.ts
1	1	tests/scenarios/card-amend.test.ts
1	1	tests/scenarios/card-continue-auth.test.ts
1	1	tests/scenarios/card-continue-ci.test.ts
1	1	tests/scenarios/card-continue-command.test.ts
1	1	tests/scenarios/card-continue-goal.test.ts
1	1	tests/scenarios/card-continue.test.ts
1	1	tests/scenarios/card-contract-gate.test.ts
1	1	tests/scenarios/dispute-kind.test.ts
1	1	tests/scenarios/fault-points.test.ts
1	1	tests/scenarios/finding-identity.test.ts
1	1	tests/scenarios/finding-repro.test.ts
1	1	tests/scenarios/goal-owed.test.ts
1	1	tests/scenarios/goal-update.test.ts
1	1	tests/scenarios/journal-owed.test.ts
1	1	tests/scenarios/mutants-review.test.ts
2	2	tests/scenarios/narration-quote.test.ts
1	1	tests/scenarios/op-intent-dup.test.ts
2	2	tests/scenarios/pre-existing.test.ts
1	1	tests/scenarios/r2-billing-hold.test.ts
1	1	tests/scenarios/r2-fallback.test.ts
1	1	tests/scenarios/repair-check.test.ts
1	1	tests/scenarios/review-admit-foreign.test.ts
1	1	tests/scenarios/review-admit-strand.test.ts
1	1	tests/scenarios/review-block.test.ts
1	1	tests/scenarios/review-limit.test.ts
1	1	tests/scenarios/review-rule-goal.test.ts
1	1	tests/scenarios/review-rule-ship.test.ts
1	1	tests/scenarios/review-rule.test.ts
2	2	tests/scenarios/run-driver.test.ts
1	1	tests/scenarios/two-windows.test.ts
2	2	tests/scenarios/web-card-skills.test.ts
43	1	tests/surface/harness-deps.test.ts
1	1	tests/surface/pre-review.test.ts
1	1	tests/surface/reviewer-env.child.ts
```
Budget: 133 added plus deleted lines of 150 (card file excluded).

`verify-card-run-writes` Keeping in sync: of the record's files the card changes only `tests/scenarios/fault-points.test.ts`, one line (`:74`, the `CardRunner` literal of `open()`; no write or order changes; the override at `:97` keeps its form); `fault-points.test.ts` passes (34/34, item 2). Outcome: in sync. The record's `git diff --name-only SYNC` also lists `src/loop/card-runner.ts` and `src/state/store.ts`, changed on main before this branch.
