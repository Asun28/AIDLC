---
id: T0-HARNESS-DEPS-3
title: "The last three CardRunner literals spread fx.deps, and harness-deps scans all of tests/"
status: merged
branch: T0-HARNESS-DEPS-3
worktree: D:\wt\AIDLC\T0-HARNESS-DEPS-3
allow_paths:
  - tests/scenarios/pr-summary-ask.test.ts
  - tests/scenarios/review-r3-wait.test.ts
  - tests/scenarios/dispute-running-attempt.test.ts
  - tests/surface/harness-deps.test.ts
  - changelog.d/T0-HARNESS-DEPS-3.md
  - specs/tasks/T0-HARNESS-DEPS-3.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/harness-deps.test.ts tests/scenarios/pr-summary-ask.test.ts tests/scenarios/review-r3-wait.test.ts tests/scenarios/dispute-running-attempt.test.ts tests/surface/test-git-helper.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Each `new CardRunner` literal at `tests/scenarios/pr-summary-ask.test.ts:87`, `tests/scenarios/review-r3-wait.test.ts:47` and `tests/scenarios/dispute-running-attempt.test.ts:64` shall spread `fx.deps` in place of its eight `<k>: fx.<k>` fields, its other properties unchanged in text and order.
  - R2. Every other line of those three files shall stay as on main, `runnerWith` at `dispute-running-attempt.test.ts:82` (it overrides `config`) included, so no test or assertion changes.
  - R3. `tests/surface/harness-deps.test.ts` shall scan every `.ts` file under `tests/`, `_harness.ts` included, listed from the tree as `tests/surface/test-git-helper.test.ts:40` does, in place of `CONVERTED` (`:11-54`), with no allowlist.
  - R4. When the scanned list lacks `tests/scenarios/_harness.ts` or `tests/surface/reviewer-env.child.ts`, or `restatements` (`:57-71`, unchanged) reports a line in it, test 3 (`:97-99`) shall fail.
  - R5. In `harness-deps.test.ts`, only `CONVERTED`, test 3, the `:1` comment and the `node:fs` import (`:4`) shall change.
  - R6. `changelog.d/T0-HARNESS-DEPS-3.md` shall state R1 and R3 in one `(tests)` line, in the form of `changelog.d/README.md`.
acceptance:
  - 1. `harness-deps.test.ts` test 3 passes. RED on main with only R3 to R5 applied: test 3 lists the three lines of R1, `dispute-running-attempt.test.ts:64` first and `review-r3-wait.test.ts:47` last; tests 1 and 2 pass. [R1] [R3] [R4] [dod arm 3]
  - 2. Each converted file passes with as many tests as on main (4, 7 and 24), per-file counts at main text and at the candidate in the attempt evidence. `test-git-helper.test.ts`, which names `review-r3-wait.test.ts#git` (`:15`), passes unchanged. [R1] [R2] [dod arm 3]
  - 3. Reviewer-verified on `git diff origin/main...HEAD -U0` of the three files: one one-line hunk each; each removed line, with its eight `<k>: fx.<k>` and their separators taken out, equals its added line with `...fx.deps, ` taken out. [R1] [R2]
  - 4. Mutants in the attempt evidence, each alone, then restored; each fails test 3: `pr-summary-ask.test.ts:87` put back to its main text (names that line); `reviewer-env.child.ts:95` given the eight fields (names it); `tests/infra/dod-shell.test.ts:96` given `config: fx.config` (names it); the file filter narrowed to `.test.ts`; `recursive` set to false; `_harness.ts` left out of the list. [R3] [R4] [dod arm 3]
  - 5. Reviewer-verified: `git diff origin/main...HEAD --stat` lists only allow_paths, `harness-deps.test.ts` hunks hold only the lines of R5, and the fragment states R6; `changelog-fragments.test.ts` passes. [R5] [R6] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [R1] [R3] [dod arm 1] [dod arm 2]
depends_on: [T0-HARNESS-DEPS-2]
budget: 80
tdd: true
sweep: "Main b12ba2fe; no cited file changes to 61eed4d9, so the cited lines stand. Syntax-tree scan of the 365 `.ts` files under tests/ at 61eed4d9: 153 `new CardRunner(` in 69 files, each with an object literal. 3 give all eight shared fields as `<k>: <id>.<k>`, the three of R1; 63 give five to seven (they override or leave out a field) and do not match, so the issue's allowlist would be empty. `_harness.ts:90` spreads `deps` and does not match. Each converted `fx` is a `makeFixture` result (`pr-summary-ask:80`, `review-r3-wait:34`, `dispute-running-attempt:49`), with no field assigned before the literal. The worktrees of the open lanes T0-PATH-MATCH-CORE and T0-TYPES-ENUM-ONCE-2 give the same 3 and change no allow_paths file. No doc names `CONVERTED` or `harness-deps`."
forbid: [network, "a change under src/", "a change to an assertion line outside tests/surface/harness-deps.test.ts"]
non_goals:
  - "the 63 literals that override or leave out a shared field (`dispute-running-attempt.test.ts:82`, `t0-flow.test.ts:113`, ...), and the `GoalController` construction"
  - "a change to `restatements` or to what it matches"
hygiene: "Issue 579, card 3 of 3. Budget: added plus deleted lines; the card file is registered on main before the branch and is outside it, attempt evidence included (as T0-HARNESS-DEPS-2). Prototype (`git archive b12ba2fe`, Windows, Node 22.23.1): three files +3 -3, `harness-deps.test.ts` +7 -48, fragment 1; 62. Items 1, 2 and 4 as stated (test 3 takes about 2.4 s). DoD exit 0: main b12ba2fe 28 s, prototype with this card 88 s (check:tree 102 pass; last arm 45 pass)."
doc_sync: none
---

# T0-HARNESS-DEPS-3

## Deliverable
No file under tests/ restates the eight `CardRunner` fields that `fx.deps` holds, and `harness-deps.test.ts` checks that over all of tests/. Issue 579, card 3 of 3: the last three literals, and the issue's guard in place of `CONVERTED`.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary

### What
The last three `CardRunner` literals in tests/ spread `fx.deps` in place of the eight fields they restated. `harness-deps.test.ts` now scans every `.ts` file under tests/ in place of its `CONVERTED` list.

### Why / Intent
Issue 579, card 3 of 3. A fixed list misses a new file that restates the eight fields; a scan of the whole tree does not. An allowlist was not needed, because no other literal gives all eight fields.

### How / Behaviour
Each literal becomes `{ ...fx.deps, <its other properties> }`. `SCANNED` lists the `.ts` files under tests/ with `readdirSync` (recursive). Test 3 checks that the list holds `_harness.ts` and `reviewer-env.child.ts`, then runs the unchanged `restatements` scan over it.

### System impact
Tests only. Each runner gets the same values as before.
CLI/API/state compatibility: Not applicable: no command, option, record or configuration key changes.
Performance and resource lifetime: test 3 reads 365 files, about 2.5 s; it starts no process and writes no file.
Concurrency and locking: Not applicable: the test reads files only and takes no lock.

### Security
No new input, file access outside tests/, command or network use.
Permissions and trust boundaries: Not applicable: test code only.
Untrusted input: Not applicable: the scan reads repository test files only.
Secrets and personal data: Not applicable: no output carries data.
Dependency changes: Not applicable: none.

### Tests and review
Test 3 of `harness-deps.test.ts` now covers all of tests/. The three converted files keep their test counts (4, 7 and 24).
Failure cases: seven mutants each fail test 3, among them a restated literal in three files, a narrowed filter, a non-recursive listing and a missing `_harness.ts`.
Evidence and verification limits: the DoD exits 0 on Windows, Node 22; CI runs the full suite and the build.

### Risk
Low. Test code only, with no change to an assertion in the converted files.
Failure and detection: a later literal that restates the eight fields fails test 3, which names its file and line.
Rollback and state recovery: revert the commits; the change leaves no state.

### Ownership
Card T0-HARNESS-DEPS-3, goal g-20261201224416-b95ec9, issue 579.

### Docs
Not applicable: no doc names `CONVERTED` or `harness-deps`. The changelog fragment states the change.

## Attempt evidence

Attempt 1. Base origin/main 8aa01194. RED commit fbd67b53 (`harness-deps.test.ts` only), GREEN commit 581b0d23. Scripts and raw outputs: the implementer's scratch folder `T0-HARNESS-DEPS-3` (`edit-harness.mjs`, `edit-three.mjs`, `sweep.mjs`, `scan.ts`; each edit throws when its anchor is not found exactly once).

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/harness-deps.test.ts` on fbd67b53 and on the candidate | RED on fbd67b53: test 3 lists the three lines, `dispute-running-attempt.test.ts:64` first, `review-r3-wait.test.ts:47` last; tests 1, 2 pass. Candidate: 3/3 pass |
| 2 | `node --test <file>` for the three files at main text (fbd67b53) and at 581b0d23; DoD last arm | 4/4, 7/7, 24/24 both; DoD last arm 45/45 incl. `test-git-helper.test.ts` |
| 3 | `git diff origin/main...HEAD -U0` of the three files (below) | one one-line hunk each; removed line less the eight fields equals added line less `...fx.deps, ` |
| 4 | `sweep.mjs` (below) | each mutant fails test 3 naming its line or files; restored, 3/3 pass |
| 5 | `git diff origin/main...HEAD --stat` and `-U0` hunks of `harness-deps.test.ts` (below); `changelog-fragments.test.ts` in DoD | allow_paths only; hunks `:1`, `:4`, `CONVERTED`, test 3; fragment passes |
| 6 | DoD arms 1 and 2 | typecheck clean; check:tree 102/102 |

Guard sweep (each guard the change adds, its loosened form, the test that failed):
- `.filter((f) => f.endsWith('.ts'))` loosened to `.test.ts`: test 3 fails (M4).
- `{ recursive: true }` loosened to `false`: test 3 fails (M5).
- the presence check of `_harness.ts` and `reviewer-env.child.ts`: `_harness.ts` dropped from the list (M6) and the list emptied (M7) fail test 3.
- `.sort()`: equivalent: on a pass the scan result is `[]` whatever the order, and a failing run lists the same lines; the sort only fixes the order of the failure message.
- `f.split(path.sep).join('/')` loosened to `f` (M8, run by hand on Windows, then the file restored from a copy): test 3 fails and lists `tests/scenarios/_harness.ts` and `tests/surface/reviewer-env.child.ts`, because the listing gives `\` separators. On POSIX the two forms are equivalent: `path.sep` is `/`.

Open lane check: `scan.ts` over D:\wt\AIDLC\T0-TYPES-ENUM-ONCE-2 (HEAD 8577bd3e, 3 dirty files): 365 files, 153 `new CardRunner` in 69 files, eight-field restatements 3, the same three lines as main (`dispute-running-attempt.test.ts:64`, `pr-summary-ask.test.ts:87`, `review-r3-wait.test.ts:47`); it adds none. This worktree at 581b0d23: 0.

### RED: `node --test tests/surface/harness-deps.test.ts` on fbd67b53, exit 1
```
ok 1 - fx.deps holds the eight shared fields, each the fixture's own value [R1]
ok 2 - the scan finds the eight fields on one line or several, not a spread or an override [R5]
not ok 3 - no file under tests/ restates the eight fields [R3] [R5]
    0: 'tests/scenarios/dispute-running-attempt.test.ts:64'
    1: 'tests/scenarios/pr-summary-ask.test.ts:87'
    2: 'tests/scenarios/review-r3-wait.test.ts:47'
# tests 3
# pass 2
# fail 1
# skipped 0
# duration_ms 2099.1611
```

### Per-file runs, main text (fbd67b53) then candidate (581b0d23), each exit 0
```
== pr-summary-ask (main text)
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1110.7795
== review-r3-wait (main text)
# tests 7
# pass 7
# fail 0
# skipped 0
# duration_ms 15714.9239
== dispute-running-attempt (main text)
# tests 24
# pass 24
# fail 0
# skipped 0
# duration_ms 10557.3833
== pr-summary-ask (candidate)
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1084.8718
== review-r3-wait (candidate)
# tests 7
# pass 7
# fail 0
# skipped 0
# duration_ms 15938.5535
== dispute-running-attempt (candidate)
# tests 24
# pass 24
# fail 0
# skipped 0
# duration_ms 12584.0437
== harness-deps (candidate), exit 0
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 2670.6457
```

### Mutants: `node sweep.mjs <worktree>` at 581b0d23, exit 0
```
== M1 pr-summary-ask:87 back to main text  exit=1 ok 1 | ok 2 | not ok 3 names 'tests/scenarios/pr-summary-ask.test.ts:87'
== M2 reviewer-env.child.ts:95 restates  exit=1 ok 1 | ok 2 | not ok 3 names 'tests/surface/reviewer-env.child.ts:95'
== M3 infra/dod-shell:96 config restated  exit=1 ok 1 | ok 2 | not ok 3 names 'tests/infra/dod-shell.test.ts:96'
== M4 filter .test.ts  exit=1 ok 1 | ok 2 | not ok 3 names 'tests/scenarios/_harness.ts', 'tests/surface/reviewer-env.child.ts'
== M5 not recursive  exit=1 ok 1 | ok 2 | not ok 3 names 'tests/scenarios/_harness.ts', 'tests/surface/reviewer-env.child.ts'
== M6 _harness.ts left out  exit=1 ok 1 | ok 2 | not ok 3 names 'tests/scenarios/_harness.ts'
== M7 scanned list empty  exit=1 ok 1 | ok 2 | not ok 3 names 'tests/scenarios/_harness.ts', 'tests/surface/reviewer-env.child.ts'
== restored  exit=0 ok 1 | ok 2 | ok 3
```

### Diff: `git diff origin/main...HEAD --numstat` and `--stat` (last line), 581b0d23
```
1	0	changelog.d/T0-HARNESS-DEPS-3.md
1	1	tests/scenarios/dispute-running-attempt.test.ts
1	1	tests/scenarios/pr-summary-ask.test.ts
1	1	tests/scenarios/review-r3-wait.test.ts
7	48	tests/surface/harness-deps.test.ts
 5 files changed, 11 insertions(+), 51 deletions(-)
```
Budget: 62 of 80 (card file excluded). Hunks of `harness-deps.test.ts` (`-U0`):
```
@@ -1 +1 @@
@@ -4 +4 @@ import assert from 'node:assert/strict';
@@ -11,44 +11,2 @@ const SHARED = ['paths', 'repo', 'config', 'store', 'leases', 'queue', 'ops', 'n
@@ -97,2 +55,3 @@ test('the scan finds the eight fields on one line or several, not a spread or an
```
`git diff origin/main...HEAD -U0` of the three files:
```
@@ -64 +64 @@ function setup(steps: ShipStep[] = []) {
-  const runner = new CardRunner({ paths: fx.paths, repo: fx.repo, config: fx.config, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: ship, now: fx.now, runner: recording });
+  const runner = new CardRunner({ ...fx.deps, shipPath: ship, runner: recording });
@@ -87 +87 @@ test('T0-PR-SUMMARY-ASK acceptance 1: the build directive of an R3 repair asks f
-    const runner = new CardRunner({ paths: fx.paths, repo: fx.repo, config: fx.config, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: new DryRunShipPath(['merged']), now: fx.now, runner: script });
+    const runner = new CardRunner({ ...fx.deps, shipPath: new DryRunShipPath(['merged']), runner: script });
@@ -47 +47 @@ function atReview(): { fx: Fixture; runner: InstanceType<typeof CardRunner>; goa
-  const runner = new CardRunner({ paths: fx.paths, repo: fx.repo, config: fx.config, store: fx.store, leases: fx.leases, queue: fx.queue, ops: fx.ops, shipPath: new DryRunShipPath(['merged']), now: fx.now, runner: exec });
+  const runner = new CardRunner({ ...fx.deps, shipPath: new DryRunShipPath(['merged']), runner: exec });
```

### DoD at 581b0d23 (Windows, Node 22), exit 0, 40 s
```
> aidlc@0.2.0 typecheck
> tsc -p tsconfig.test.json --noEmit
> aidlc@0.2.0 check:tree
# tests 102
# pass 102
# fail 0
# skipped 0
# duration_ms 2917.1907
(last arm: harness-deps, pr-summary-ask, review-r3-wait, dispute-running-attempt, test-git-helper, changelog-fragments)
# tests 45
# pass 45
# fail 0
# skipped 0
# duration_ms 18117.4033
```
