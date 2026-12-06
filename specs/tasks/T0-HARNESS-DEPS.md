---
id: T0-HARNESS-DEPS
title: "The scenario fixture exposes fx.deps, and t0-flow.test.ts spreads it"
status: merged
branch: T0-HARNESS-DEPS
worktree: D:\wt\AIDLC\T0-HARNESS-DEPS
allow_paths:
  - tests/scenarios/_harness.ts
  - tests/scenarios/t0-flow.test.ts
  - tests/surface/harness-deps.test.ts
  - changelog.d/T0-HARNESS-DEPS.md
  - specs/tasks/T0-HARNESS-DEPS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/harness-deps.test.ts tests/scenarios/t0-flow.test.ts tests/infra/cli-inprocess.test.ts tests/infra/dod-shell.test.ts tests/infra/github-ship.test.ts tests/scenarios/accept-table.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/amendment.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/ask-reclassify.test.ts tests/scenarios/audit.test.ts tests/scenarios/build-red-narration.test.ts tests/scenarios/card-close-cleanup.test.ts tests/scenarios/card-continue-command.test.ts tests/scenarios/card-continue-goal.test.ts tests/scenarios/card-state-owed.test.ts tests/scenarios/card-state-stored.test.ts tests/scenarios/card-terminal-goal.test.ts tests/scenarios/checkpoint-packet.test.ts tests/scenarios/ci-rerun.test.ts tests/scenarios/deadline.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/dod-receipt-required.test.ts tests/scenarios/dod-record.test.ts tests/scenarios/dod-virtualenv.test.ts tests/scenarios/extend-reason.test.ts tests/scenarios/extend-running-card.test.ts tests/scenarios/finding-repro.test.ts tests/scenarios/followup-issue.test.ts tests/scenarios/foreign-dispatch.test.ts tests/scenarios/goal-close-stages.test.ts tests/scenarios/goal-owed.test.ts tests/scenarios/goal-update.test.ts tests/scenarios/intake-target.test.ts tests/scenarios/journal-lock-refusal.test.ts tests/scenarios/journal-owed.test.ts tests/scenarios/lesson-dup.test.ts tests/scenarios/merge-unconfirmed.test.ts tests/scenarios/narration-quote.test.ts tests/scenarios/op-clock.test.ts tests/scenarios/ops-cwd.test.ts tests/scenarios/ownership-wait.test.ts tests/scenarios/pr-summary-ask.test.ts tests/scenarios/registry-per-call.test.ts tests/scenarios/release-lease.test.ts tests/scenarios/release-publication.test.ts tests/scenarios/release-reissue.test.ts tests/scenarios/release.test.ts tests/scenarios/review-block.test.ts tests/scenarios/review-resolve.test.ts tests/scenarios/review-rule-goal.test.ts tests/scenarios/run-driver.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/scenarios/ship-failing-line.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/ship-replay-decision.test.ts tests/scenarios/ship-saga-leg.test.ts tests/scenarios/ship-throw.test.ts tests/scenarios/side-write-faults.test.ts tests/scenarios/t1-arc.test.ts tests/scenarios/takeover-done-goal.test.ts tests/scenarios/takeover-done-race.test.ts tests/scenarios/takeover-foreign-line.test.ts tests/scenarios/two-windows.test.ts tests/scenarios/web-card-skills.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `Fixture` (`tests/scenarios/_harness.ts:28-49`) shall expose `deps`, typed as the `CardRunnerDeps` fields (`src/loop/card-runner.ts:54-73`) `paths`, `repo`, `config`, `store`, `leases`, `queue`, `ops` and `now`, all required, built once in `makeFixture` (`:51`) from the fixture's values of those names.
  - R2. `fx.runner` (`:90`) shall build `new CardRunner({ ...deps, shipPath: shipPath ?? new DryRunShipPath(['merged']) })`. The `GoalController` construction (`:66`) stays as on main.
  - R3. In `tests/scenarios/t0-flow.test.ts` each of the 37 `new CardRunner` literals that give all eight fields as `<k>: fx.<k>` shall become `{ ...fx.deps, <its other properties> }`, their text and order unchanged; the multi-line one (`:3770-3785`) keeps its comment. The 23 that override or replace a field (`:113` `now`, `:284` `config`, `:536` `repo`, `:2397` `store`, ...) stay as on main.
  - R4. Every other line of `t0-flow.test.ts` shall stay as on main: no assertion changes, and no test is added, removed, renamed or skipped.
  - R5. New `tests/surface/harness-deps.test.ts` shall check R1 and, from the `typescript` syntax tree (as `tests/surface/lease-ttl-once.test.ts:5`), report as `<file>:<line>` each `new CardRunner` literal giving the eight fields as `<k>: <id>.<k>` with one `<id>`, in the files of a `CONVERTED` list holding only `tests/scenarios/t0-flow.test.ts`.
  - R6. `changelog.d/T0-HARNESS-DEPS.md` shall state R1 to R3 as a `(tests)` line in the form of `changelog.d/README.md`.
acceptance:
  - 1. `harness-deps.test.ts`: the sorted keys of `fx.deps` are the eight of R1 and each `fx.deps[k]` is `fx[k]` (`assert.equal`). RED on main: `fx.deps` is undefined. [R1] [dod arm 3]
  - 2. Same file. The scan of a fixed text finds a one-line and a multi-line eight-field literal (lines 1 and 2), not `{ ...f.deps, runner }` or a literal with `config: { ...f.config }`; passes on main. The scan of `CONVERTED` gives `[]`; RED on main it lists the 37 lines of R3, `:409` first and `:4319` last. [R3] [R5] [dod arm 3]
  - 3. `t0-flow.test.ts` passes with as many tests as on main (both counts in the attempt evidence); the other DoD files, callers of `fx.runner` or `driveCardToDone`, pass unchanged. [R2] [R3] [R4] [dod arm 3]
  - 4. Reviewer-verified on `git diff origin/main...HEAD -U0 -- tests/scenarios/t0-flow.test.ts`, check script and output in the attempt evidence: only the 37 literals change. Each of the 36 one-line ones, with `...fx.deps, ` taken from the new line and the eight `<k>: fx.<k>` with their separators from the old, is the same. In `:3770-3785` the eight field lines go, one `...fx.deps,` line takes the place of the first, and every other line (`shipPath` at `:3778`, the comment at `:3780`) is unchanged. [R3] [R4]
  - 5. Mutants in the attempt evidence, each alone, then restored: one converted site put back to its main text fails item 2 naming that line; `deps` built with `now: () => T0` fails item 1. [R1] [R5] [dod arm 3]
  - 6. Reviewer-verified: `git diff origin/main...HEAD --stat` lists only allow_paths, `_harness.ts:90` spreads `deps` and `:66` is unchanged, the fragment states R6; `changelog-fragments.test.ts` passes. [R2] [R6] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
sweep: "Main 372512c3, syntax-tree scan of `new CardRunner(` in tests/: 153 in 69 files; 84 give all eight as `<k>: fx.<k>`, in 44 files, 37 in t0-flow (of 60). DoD: `git grep -l -E '\\bfx\\.runner\\(|driveCardToDone\\(' -- tests` (65 test files). No test assigns a fixture field or builds a `Fixture`. No open branch changes an edited file."
forbid: [network, "a change under src/", "a change to an assertion line"]
non_goals:
  - "the 47 eight-field literals in 43 other files: the later cards of issue 579, each adding its files to `CONVERTED`"
  - "the issue's guard (all of tests/, an allowlist of deliberate variants): the last card, which replaces `CONVERTED`. Here its allowlist would hold those 47 sites, three in held files (`pr-summary-ask`, `review-r3-wait`, `dispute-running-attempt`), and it would fail a held branch that adds one"
  - "the 23 t0-flow literals of R3 that override or replace a field, and the `GoalController` construction"
hygiene: "Issue 579 (audit 532), card 1. Budget: added plus deleted lines; the card file is registered on main before the branch and is outside it, attempt evidence included (coordinator's rule, precedent T0-CHILDENV-HOOK-REST; advisory on `github`, `docs/OPERATIONS.md:160`). Prototype (`git archive 372512c3`, Windows, Node 22.23.1): `_harness.ts` +8 -2, t0-flow +37 -44, new test 47, fragment 1; 139. Items 1, 2 and 5 as stated; t0-flow 111 tests before and after; DoD exit 0 in 180 s. DoD on main without the new file: exit 0 in 192 s (check:tree 102 pass; last arm 1540 tests, 1528 pass, 12 skipped). The other 67 importers of `makeFixture` run only the `deps` literal, which the typecheck covers."
doc_sync: none
---

# T0-HARNESS-DEPS

## Deliverable
Issue 579, card 1 of 2 or 3: `Fixture.deps` and the 37 eight-field `CardRunner` literals of `t0-flow.test.ts`.

## Acceptance
The `dod_command` above; expected exit code 0.

## PR summary

### What
The scenario fixture exposes `fx.deps`, the eight dependencies its runners share. `fx.runner` and 37 runners in `t0-flow.test.ts` spread it.

### Why / Intent
Issue 579: a shared dependency needed an edit at each of 84 literals; this card converts 37.

### How / Behaviour
`makeFixture` builds `deps` once. A converted literal is `{ ...fx.deps, <its other properties> }`; one that overrides a field keeps its form.

### System impact
Tests only; each runner gets the same values.

### Security
No new input, file access, command or network use.

### Tests and review
New `tests/surface/harness-deps.test.ts` checks `fx.deps` and scans the converted files. No assertion changes.

### Risk
Low. No test assigns a fixture field after `makeFixture`.

### Ownership
Card T0-HARNESS-DEPS.

### Docs
The changelog fragment; no doc names a fixture field.

## Attempt evidence

Attempt 1. Base origin/main d344b633. RED commit 0ee7aa29 (new test only), GREEN commit bf5f580f.

| Item | Proof | Result |
|---|---|---|
| 1 | `harness-deps.test.ts` test 1 | RED on 0ee7aa29 (TypeError, `fx.deps` undefined); pass on candidate |
| 2 | `harness-deps.test.ts` tests 2 and 3 | test 2 passes on 0ee7aa29; test 3 RED there with 37 lines, `:409` first, `:4319` last; both pass on candidate |
| 3 | `node --test tests/scenarios/t0-flow.test.ts` at main text and at candidate; DoD | 111 tests both; DoD exit 0 |
| 4 | `linecheck.mjs` on main and candidate t0-flow; `-U0` hunk of `:3771` | rest equal: true, 37 spreads, each field 37 times |
| 5 | `sweep.mjs` mutants A5a, A5b | A5a fails test 3 naming `:409`; A5b fails test 1 |
| 6 | `git diff origin/main...HEAD --stat`; `changelog-fragments.test.ts` | four allow_paths files; 4/4 pass |
| 7 | DoD arms 1 and 2 | typecheck clean; check:tree 102/102 |

### RED: `node --test tests/surface/harness-deps.test.ts` on 0ee7aa29
```
not ok 1 - fx.deps holds the eight shared fields, each the fixture's own value [R1]
  error: 'Cannot convert undefined or null to object'
ok 2 - the scan finds the eight fields on one line or several, not a spread or an override [R5]
not ok 3 - no converted file restates the eight fields [R3] [R5]
    0: 'tests/scenarios/t0-flow.test.ts:409'   ... 36: 'tests/scenarios/t0-flow.test.ts:4319' (37 unique lines)
# tests 3
# pass 1
# fail 2
# skipped 0
# duration_ms 906.0323
```

### Per-file runs on the candidate (bf5f580f)
```
-- tests/scenarios/t0-flow.test.ts, _harness.ts and t0-flow.test.ts at d344b633 text
# tests 111
# pass 111
# fail 0
# skipped 0
# duration_ms 40991.3065
-- tests/scenarios/t0-flow.test.ts, candidate
# tests 111
# pass 111
# fail 0
# skipped 0
# duration_ms 41085.1678
-- tests/surface/harness-deps.test.ts
# tests 3
# pass 3
# fail 0
# skipped 0
# duration_ms 893.3396
-- tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1144.6248
```

### DoD (`dod_command` above, run in the worktree): exit 0, wall 164 s
```
> tsc -p tsconfig.test.json --noEmit
(no output)
-- check:tree
# tests 102
# suites 26
# pass 102
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2838.543
-- node --test (67 files)
# tests 1543
# suites 35
# pass 1531
# fail 0
# cancelled 0
# skipped 12
# todo 0
# duration_ms 156799.7568
exit=0 wall=164s
```

### Diff
```
$ git diff origin/main...HEAD --stat
 changelog.d/T0-HARNESS-DEPS.md     |  1 +
 tests/scenarios/_harness.ts        | 10 ++++-
 tests/scenarios/t0-flow.test.ts    | 81 +++++++++++++++++---------------------
 tests/surface/harness-deps.test.ts | 57 +++++++++++++++++++++++++++
 4 files changed, 103 insertions(+), 46 deletions(-)
$ git diff origin/main...HEAD --numstat
1	0	changelog.d/T0-HARNESS-DEPS.md
8	2	tests/scenarios/_harness.ts
37	44	tests/scenarios/t0-flow.test.ts
57	0	tests/surface/harness-deps.test.ts
```
Budget: 149 added plus deleted lines of 150 (card file excluded).

### Item 4: line check of t0-flow
Script (`linecheck.mjs`, run as `node linecheck.mjs <t0-flow at d344b633> tests/scenarios/t0-flow.test.ts`; it reads `git diff --no-index -U0` of the two):
```js
import { execFileSync } from 'node:child_process';
const EIGHT = ['paths', 'repo', 'config', 'store', 'leases', 'queue', 'ops', 'now'];
let diff = '';
try { diff = execFileSync('git', ['diff', '--no-index', '-U0', '--no-color', process.argv[2], process.argv[3]], { encoding: 'utf8', maxBuffer: 1 << 26 }); }
catch (e) { diff = e.stdout; }
const removed = [], added = [];
for (const line of diff.split('\n')) {
  if (line.startsWith('-') && !line.startsWith('---')) removed.push(line.slice(1).replace(/\r$/, ''));
  else if (line.startsWith('+') && !line.startsWith('+++')) added.push(line.slice(1).replace(/\r$/, ''));
}
const count = Object.fromEntries(EIGHT.map((k) => [k, 0]));
const oldOut = [];
for (const l of removed) {
  const solo = EIGHT.find((k) => new RegExp(`^\\s*${k}: fx\\.${k},\\s*$`).test(l));
  if (solo) { count[solo] += 1; continue; }
  let s = l;
  for (const k of EIGHT) {
    const before = s;
    s = s.replace(`${k}: fx.${k}, `, '').replace(`, ${k}: fx.${k} }`, ' }');
    if (s !== before) count[k] += 1;
  }
  oldOut.push(s);
}
let spreads = 0;
const newOut = [];
for (const l of added) {
  if (/^\s*\.\.\.fx\.deps,\s*$/.test(l)) { spreads += 1; continue; }
  if (l.includes('{ ...fx.deps, ')) spreads += 1;
  newOut.push(l.replace('{ ...fx.deps, ', '{ '));
}
const same = JSON.stringify(oldOut) === JSON.stringify(newOut);
console.log(`removed ${removed.length}, added ${added.length}, spreads ${spreads}, fields ${JSON.stringify(count)}, rest equal: ${same}`);
process.exitCode = same && spreads === 37 && EIGHT.every((k) => count[k] === 37) ? 0 : 1;
```
Output:
```
removed 44, added 37, spreads 37, fields {"paths":37,"repo":37,"config":37,"store":37,"leases":37,"queue":37,"ops":37,"now":37}, rest equal: true
exit=0
```
The multi-line site, `git diff origin/main...HEAD -U0 -- tests/scenarios/t0-flow.test.ts`:
```
@@ -3771,7 +3771 @@
-      paths: fx.paths,
-      repo: fx.repo,
-      config: fx.config,
-      store: fx.store,
-      leases: fx.leases,
-      queue: fx.queue,
-      ops: fx.ops,
+      ...fx.deps,
@@ -3779 +3772,0 @@
-      now: fx.now,
```
`shipPath` (main `:3778`) and the comment (main `:3780`) are outside both hunks.

### Item 5 mutants and the guard sweep
`sweep.mjs` applies each mutant alone (its pattern must occur once), runs `node --test tests/surface/harness-deps.test.ts`, and restores the file. On the first sweep, guards G1, G2, G4, G5, G7, G8 and G10 had no failing test; test 2 then got six more literals that must not match (a `shipPath: f.shipPath` on the override literal, a `GoalController`, `new CardRunner(f.deps)`, a quoted key, `f.x.<k>`, `now: f.clock`, `now: g.now`). Second sweep:
```
== A5a t0-flow:409 back to main text   exit=1 ok 1 | ok 2 | not ok 3 ('tests/scenarios/t0-flow.test.ts:409')
== A5b deps now: () => T0              exit=1 not ok 1 | ok 2 | ok 3
== G1 callee CardRunner -> any         exit=1 ok 1 | not ok 2 | ok 3
== G2 object literal check dropped     exit=1 ok 1 | not ok 2 | ok 3
== G3 property assignment check dropped exit=1 ok 1 | not ok 2 | not ok 3
== G4 identifier key check dropped     exit=1 ok 1 | not ok 2 | ok 3
== G5 SHARED key filter dropped        exit=1 ok 1 | not ok 2 | ok 3
== G6 property access check dropped    exit=1 ok 1 | not ok 2 | not ok 3
== G7 identifier owner check dropped   exit=1 ok 1 | not ok 2 | ok 3
== G8 field name equals key dropped    exit=1 ok 1 | not ok 2 | ok 3
== G9 eight owners -> seven or more    exit=1 ok 1 | not ok 2 | not ok 3
== G10 one owner -> any                exit=1 ok 1 | not ok 2 | ok 3
== restored                            exit=0 # pass 3 | # fail 0
```
No guard is recorded as equivalent.
