---
id: T0-CHILDENV-HOOK-REST
title: "The seven hook test files build the child environment through benchEnv, and the scan's list keeps only benchEnv"
status: todo
superseded_by: T0-CHILDENV-HOOK-REST-2
branch: T0-CHILDENV-HOOK-REST
worktree: D:\wt\AIDLC\T0-CHILDENV-HOOK-REST
allow_paths:
  - tests/surface/hook-git-prefetch.test.ts
  - tests/surface/hook-load-fail-closed.test.ts
  - tests/surface/hook-cwd-fail-closed.test.ts
  - tests/surface/hook-entry-fail-closed.test.ts
  - tests/surface/hook-exit-after-lookup.test.ts
  - tests/surface/hook-name-fail-closed.test.ts
  - tests/surface/hook-stdin-eof.test.ts
  - tests/surface/bench.test.ts
  - specs/tasks/T0-CHILDENV-HOOK-REST.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/bench.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-cwd-fail-closed.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-exit-after-lookup.test.ts tests/surface/hook-name-fail-closed.test.ts tests/surface/hook-stdin-eof.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. In each file under tests/surface/ named here, the body of `childEnv` shall be `return benchEnv(process.env, extra);`, `benchEnv` being the export of `bench/journeys.ts:55-63`: hook-git-prefetch.test.ts `:18-24`, hook-load-fail-closed.test.ts `:15-21`, hook-cwd-fail-closed.test.ts `:22-28`, hook-entry-fail-closed.test.ts `:37-43`, hook-exit-after-lookup.test.ts `:26-32`, hook-name-fail-closed.test.ts `:40-46`, hook-stdin-eof.test.ts `:19-25`. Each file gains `import { benchEnv } from '../../bench/journeys.ts';` as the line before its first relative import, as in `hook-lazy.test.ts:9`. Each signature, doc comment and call stays as on main.
  - R2. Each call shall get the environment main gives it: the same keys, values and key order (hook-git-prefetch `:184`, `:224`, `:274`, `:305`, `:316`; hook-load-fail-closed `:50`, `:104`, `:124`; hook-cwd-fail-closed `:44`, `:81`, `:174`; hook-entry-fail-closed `:50`; hook-exit-after-lookup `:66`; hook-name-fail-closed `:54`; hook-stdin-eof `:54`).
  - R3. `LOOP_COPIES` in `tests/surface/bench.test.ts:155-165` shall hold only `bench/journeys.ts#benchEnv`; its doc comment shall say that benchEnv is the only holder of the loop. The scan test (`:167-189`), its name and its assertion stay as on main.
  - R4. No other line of the eight files shall change: no test added, removed or renamed, and no line that holds `assert` added or removed.
acceptance:
  - 1. The R3 list change, committed first, fails the scan on main (`node --test --test-name-pattern T0-CHILDENV-BENCHENV tests/surface/bench.test.ts`) with exactly the seven `tests/surface/<file>#childEnv` entries of R1 as the reports not in the list; it passes after R1. RED on main. [R3] [R1] [dod arm 3]
  - 2. Equivalence, in the attempt evidence: a script outside the worktree copies main's `childEnv` of each of the seven files verbatim, sets on `process.env` mixed-case names the bodies drop (`aidlc_fix_task`, `Aidlc_Session`, `Claude_Code_Session_Id`, `release_approval`, `node_options`, `NODE_COMPILE_CACHE`) and one they keep, and compares each copy with `benchEnv(process.env, extra)` by `Object.entries` (order included) for `{}`, one that overrides `PATH` and the extra of each R2 call, with one case for each of these pairs, whose extras have the same keys in the same order: hook-git-prefetch `:184` with `:305` and `:274` with `:316`, hook-load-fail-closed `:104` with `:124`, hook-cwd-fail-closed `:44` with `:81` (25 cases in all); identical for each, output pasted. [R2]
  - 3. The DoD's last arm reports 0 fail, and its sorted test names equal those of the same arm on main; TAP summary and the name comparison pasted. On main 408b5c12 (Windows) it gives 91 tests, 86 pass, 0 fail, 5 skipped (the removed-directory tests of hook-cwd-fail-closed, skipped on win32). [R1] [R4] [dod arm 3]
  - 4. Reviewer-verified against `git diff origin/main...HEAD`: it lists only the eight test files and this card; each `childEnv` body is exactly `return benchEnv(process.env, extra);`, its signature and doc comment unchanged, and every call unchanged; the only other changes are the seven import lines and, in bench.test.ts, the list and its doc comment; no line that holds `assert` is added or removed. [R1] [R3] [R4]
  - 5. Guard sweep in the attempt evidence, each alone, then restored: one of the seven files put back to main's text fails the scan naming its `#childEnv`; one of the seven entries put back in the list fails it. [R3] [dod arm 3]
  - 6. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 90
tdd: true
sweep: "Main 408b5c12. `git grep -n NODE_COMPILE_CACHE -- tests bench src scripts bin`: `bench/journeys.ts:52` (comment) and `:59`, the scan's name list `bench.test.ts:168`, and seven copies of the loop: hook-git-prefetch `:21`, hook-load-fail-closed `:18`, hook-cwd-fail-closed `:25`, hook-entry-fail-closed `:40`, hook-exit-after-lookup `:29`, hook-name-fail-closed `:43`, hook-stdin-eof `:22`. Read on main: each body has the same statements as `benchEnv` with renamed identifiers (`k`, `v` for `key`, `value`; `extra` for `own`), so none differs and all seven are in scope. The worktrees open at 408b5c12 (T0-CARD-DRIFT-CORE, T0-CARDS-VALIDATE-WORKTREE, T0-OUTCOME-WEEKLY, T0-PR-TEMPLATE, T0-STE-WRITING-RULE) change none of the eight files."
forbid: [network, a change under src/ or bench/, a change of another test file, removing or weakening an assertion]
non_goals:
  - "`childEnv` helpers and loops with another key set or parameters: `tests/infra/cli-inprocess.ts:88`, `tests/surface/cli-cwd-paths.test.ts:42`, `tests/scenarios/release-lease.test.ts:413`, `tests/scenarios/seal-binding.test.ts:26`, `tests/surface/lease-heartbeat.test.ts:124` and `:245` (three of the four names)"
  - "a change of `benchEnv` or a move of it out of `bench/`"
  - "the wording of the seven doc comments (two name hook-entry-fail-closed.test.ts as the source of the environment)"
hygiene: "Issue 578, its last open part (the git helper part merged as T0-TEST-GIT-HELPER, PR 725). Follows T0-CHILDENV-BENCHENV (PR 716): same adapter shape, and a converted file leaves the scan's list. tdd is true: the list change is the RED. Budget: added plus deleted lines of the eight test files; the card file is registered on main before the branch and is outside the budget, its attempt evidence included (the coordinator's rule for this card; on the `github` ship path the budget is advisory, `docs/OPERATIONS.md:160`). Importing `bench/journeys.ts` loads `deadlines`, `goal-machine`, `types`, `goal-store` and `paths` in the test process; an import of it with `process.cwd` replaced by a function that throws completes with 0 calls, so hook-cwd-fail-closed's `process.cwd` mocks (`:39`, `:169`) see no new call. No changelog fragment and no changelog.d path: `changelog.d/README.md` records a behaviour change and this card has none (precedent T0-CHILDENV-BENCHENV). Prototype in the drafter's scratch folder (`git archive 408b5c12`, Windows, Node 22.23.1): +16 -60 (76 lines) over the eight files; acceptance 1 RED as stated, then GREEN; DoD exit 0 in 62 s with the same 219 test names as main; acceptance 2 script 25 of 25 identical; acceptance 5 first case fails naming hook-stdin-eof. DoD on main 408b5c12: exit 0 in 36 s, check:tree 102 pass, the eight files 91 tests, 86 pass, 5 skipped."
doc_sync: none
---

# T0-CHILDENV-HOOK-REST

## Deliverable
Issue 578, the rest of its first point: the seven remaining copies of `benchEnv`'s loop in the hook tests become adapters around `benchEnv`, and the scan of T0-CHILDENV-BENCHENV then allows only `benchEnv` itself.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/bench.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-cwd-fail-closed.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-exit-after-lookup.test.ts tests/surface/hook-name-fail-closed.test.ts tests/surface/hook-stdin-eof.test.ts
```
- Expected exit code: 0

## PR summary

### What
The `childEnv` helpers of seven hook test files now return `benchEnv(process.env, extra)`. The scan's list in `bench.test.ts` now holds only `benchEnv`.

### Why / Intent
Issue 578 asks for one source of the child environment. This card converts the last seven copies of the loop.

### How / Behaviour
Each body is one call to the `benchEnv` export of `bench/journeys.ts`. Each file gets one import line. Signatures, doc comments and calls do not change.

### System impact
Only eight test files change. No source, bench or configuration file changes.

### Security
No change. Each child process gets the same environment as before.

### Tests and review
The shorter list failed the scan on main and named the seven copies. A script showed the same entries, in the same order, for 25 cases. R3 reviews the candidate.

### Risk
Low. A new copy of the loop under `bench/` or `tests/` now fails the scan.

### Ownership
The loop maintainers own the bench and hook tests.

### Docs
No doc change. The change has no behaviour change, so it has no changelog fragment.

## Attempt evidence

Attempt 1, base e4955567. RED commit c36bf39b (list change only), GREEN commit 30250064. origin/main moved to 42677992 (T0-OUTCOME-WEEKLY) during the attempt; `git diff --stat e4955567 origin/main -- tests/surface/bench.test.ts tests/surface/hook-*.test.ts bench/journeys.ts` prints nothing, so "main" below is the same text for the eight files.

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test --test-name-pattern T0-CHILDENV-BENCHENV tests/surface/bench.test.ts` at c36bf39b | exit 1; `actual` adds exactly the seven `#childEnv` entries of R1; passes at 30250064 (bench.test.ts 8 pass) |
| 2 | equivalence script, main's seven bodies against the worktree's `benchEnv` (output below) | 25 of 25 `same`, exit 0 |
| 3 | DoD arm 3 at 30250064 and the same arm on main's eight files; sorted names compared | 91 tests, 86 pass, 0 fail, 5 skipped both; 91 names, `diff` empty, both sha256 4e0af7a8... |
| 4 | `git diff --numstat origin/main...HEAD` (below) | eight test files plus this card; 0 added or removed lines hold `assert` |
| 5 | guard sweep, each case alone, then restored with `git checkout HEAD -- <file>` | 2 of 2 fail as the card states |
| 6 | DoD arms 1 and 2 | typecheck printed no error; check:tree 102 pass, 0 fail |

RED at c36bf39b (item 1), raw, exit 1:
```
  expected:
    0: 'bench/journeys.ts#benchEnv'
  actual:
    0: 'bench/journeys.ts#benchEnv'
    1: 'tests/surface/hook-cwd-fail-closed.test.ts#childEnv'
    2: 'tests/surface/hook-entry-fail-closed.test.ts#childEnv'
    3: 'tests/surface/hook-exit-after-lookup.test.ts#childEnv'
    4: 'tests/surface/hook-git-prefetch.test.ts#childEnv'
    5: 'tests/surface/hook-load-fail-closed.test.ts#childEnv'
    6: 'tests/surface/hook-name-fail-closed.test.ts#childEnv'
    7: 'tests/surface/hook-stdin-eof.test.ts#childEnv'
# tests 1
# pass 0
# fail 1
# skipped 0
# duration_ms 853.2921
```

Equivalence (item 2), `node equiv.mjs <main e4955567 copies of the seven files> D:/wt/AIDLC/T0-CHILDENV-HOOK-REST`, exit 0. Before each comparison `process.env` holds `aidlc_fix_task`, `Aidlc_Session`, `Claude_Code_Session_Id`, `release_approval`, `node_options`, `NODE_COMPILE_CACHE` and `KEEP_ME`; each line compares `JSON.stringify(Object.entries(...))`; `keys` is the entry count:
```
same hook-git-prefetch keys=83 extra={}
same hook-git-prefetch keys=87 extra={"AIDLC_STATE_DIR":"state","AIDLC_SESSION":"prefetch","PROBE_OUT":"o","PROBE_MODE":"m"}
same hook-git-prefetch keys=85 extra={"PROBE_OUT":"o","PROBE_MODE":"timeout"}
same hook-git-prefetch keys=85 extra={"PROBE_OUT":"o","PROBE_MODE":"m"}
same hook-git-prefetch keys=83 extra={"PATH":"override","KEEP_ME":"changed"}
same hook-load-fail-closed keys=83 extra={}
same hook-load-fail-closed keys=85 extra={"AIDLC_STATE_DIR":"state","AIDLC_SESSION":"hook-load"}
same hook-load-fail-closed keys=84 extra={"AIDLC_STATE_DIR":"state"}
same hook-load-fail-closed keys=83 extra={"PATH":"override","KEEP_ME":"changed"}
same hook-cwd-fail-closed keys=83 extra={}
same hook-cwd-fail-closed keys=85 extra={"AIDLC_STATE_DIR":"state","AIDLC_SESSION":"hook-cwd"}
same hook-cwd-fail-closed keys=85 extra={"AIDLC_STATE_DIR":"state","AIDLC_SESSION":"hook-cwd","PWD":"no-such-pwd"}
same hook-cwd-fail-closed keys=83 extra={"PATH":"override","KEEP_ME":"changed"}
same hook-entry-fail-closed keys=83 extra={}
same hook-entry-fail-closed keys=85 extra={"AIDLC_STATE_DIR":"state","AIDLC_SESSION":"hook-entry"}
same hook-entry-fail-closed keys=83 extra={"PATH":"override","KEEP_ME":"changed"}
same hook-exit-after-lookup keys=83 extra={}
same hook-exit-after-lookup keys=86 extra={"AIDLC_STATE_DIR":"state","AIDLC_SESSION":"hook-exit","EXIT_MARKER":"marker"}
same hook-exit-after-lookup keys=83 extra={"PATH":"override","KEEP_ME":"changed"}
same hook-name-fail-closed keys=83 extra={}
same hook-name-fail-closed keys=85 extra={"AIDLC_STATE_DIR":"state","AIDLC_SESSION":"hook-name"}
same hook-name-fail-closed keys=83 extra={"PATH":"override","KEEP_ME":"changed"}
same hook-stdin-eof keys=83 extra={}
same hook-stdin-eof keys=85 extra={"AIDLC_STATE_DIR":"state","AIDLC_SESSION":"hook-stdin"}
same hook-stdin-eof keys=83 extra={"PATH":"override","KEEP_ME":"changed"}
dropped-variables-present=0 KEEP_ME=k diffs=0
```
Pairs with the same keys in the same order share one case: hook-git-prefetch `:184` with `:305` and `:274` with `:316`, hook-load-fail-closed `:104` with `:124`, hook-cwd-fail-closed `:44` with `:81`. Import of `bench/journeys.ts` with `process.cwd` replaced by a function that throws: `import ok, process.cwd calls=0`.

Guard sweep (item 5), each case alone, `node --test --test-name-pattern T0-CHILDENV-BENCHENV tests/surface/bench.test.ts`, then restored; `git status --short` empty after:
- a. `git show origin/main:tests/surface/hook-stdin-eof.test.ts > tests/surface/hook-stdin-eof.test.ts`: exit 1, `+   'tests/surface/hook-stdin-eof.test.ts#childEnv'` (actual only); `# tests 1`, `# pass 0`, `# fail 1`.
- b. list set to `['bench/journeys.ts#benchEnv', 'tests/surface/hook-stdin-eof.test.ts#childEnv']`: exit 1, `-   'tests/surface/hook-stdin-eof.test.ts#childEnv'` (expected only); `# tests 1`, `# pass 0`, `# fail 1`.
- The change adds no other guard: the seven bodies are calls, and the list change removes entries.

Diff (item 4), `git diff --numstat origin/main...HEAD` at 30250064 (76 lines, budget 90; the evidence edit of this card is outside the budget):
```
2	11	tests/surface/bench.test.ts
2	7	tests/surface/hook-cwd-fail-closed.test.ts
2	7	tests/surface/hook-entry-fail-closed.test.ts
2	7	tests/surface/hook-exit-after-lookup.test.ts
2	7	tests/surface/hook-git-prefetch.test.ts
2	7	tests/surface/hook-load-fail-closed.test.ts
2	7	tests/surface/hook-name-fail-closed.test.ts
2	7	tests/surface/hook-stdin-eof.test.ts
```

DoD at 30250064, exit 0 in 156 s; typecheck printed only its header (`> tsc -p tsconfig.test.json --noEmit`). Raw summaries (items 3 and 6):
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
# duration_ms 7330.9408

arm 3 (the eight files)
1..91
# tests 91
# suites 0
# pass 86
# fail 0
# cancelled 0
# skipped 5
# todo 0
# duration_ms 95660.8414
```
The five skips are hook-cwd-fail-closed's removed-directory tests (`# SKIP Windows does not remove the directory of a running process`). Arm 3 on main's eight files: `# tests 91`, `# pass 86`, `# fail 0`, `# skipped 5`, `# duration_ms 43916.4046`.

Each file run alone at 30250064, exit 0 each (item 3):
```
node --test tests/surface/bench.test.ts
# tests 8
# pass 8
# fail 0
# skipped 0
# duration_ms 25397.6288
node --test tests/surface/hook-git-prefetch.test.ts
# tests 10
# pass 10
# fail 0
# skipped 0
# duration_ms 22817.9572
node --test tests/surface/hook-load-fail-closed.test.ts
# tests 5
# pass 5
# fail 0
# skipped 0
# duration_ms 9304.1557
node --test tests/surface/hook-cwd-fail-closed.test.ts
# tests 27
# pass 22
# fail 0
# skipped 5
# duration_ms 907.0039
node --test tests/surface/hook-entry-fail-closed.test.ts
# tests 5
# pass 5
# fail 0
# skipped 0
# duration_ms 1872.573
node --test tests/surface/hook-exit-after-lookup.test.ts
# tests 6
# pass 6
# fail 0
# skipped 0
# duration_ms 10680.5257
node --test tests/surface/hook-name-fail-closed.test.ts
# tests 17
# pass 17
# fail 0
# skipped 0
# duration_ms 1999.923
node --test tests/surface/hook-stdin-eof.test.ts
# tests 13
# pass 13
# fail 0
# skipped 0
# duration_ms 26917.2758
```
Name comparison: test names of arm 3 (`ok N - <name>` lines, `# SKIP` suffix removed), sorted, 91 on each side, `diff` exit 0, sha256 `4e0af7a82d24a069960ae4a03b1f641f22a3b9e093baab93b73bd2ec58a24fb8` for both.
