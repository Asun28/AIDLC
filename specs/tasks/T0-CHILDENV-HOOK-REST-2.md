---
id: T0-CHILDENV-HOOK-REST-2
title: "The seven hook test files build the child environment through benchEnv, and the scan's list keeps only benchEnv"
status: merged
branch: T0-CHILDENV-HOOK-REST-2
worktree: D:\wt\AIDLC\T0-CHILDENV-HOOK-REST-2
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
  - specs/tasks/T0-CHILDENV-HOOK-REST-2.md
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
hygiene: "Replacement card (owner ruling 4 of 2026-12-02). Continues the branch line of T0-CHILDENV-HOOK-REST at 6481f9c8: DoD exit 0, R3 decision 1 and the second pass passed; the ship stopped (STOP/tool, final) when gh pr create returned a GitHub GraphQL server error (request 05E3:C780:10530:190F9:6B0EDB9C), so no pull request exists. No code caused it. Carry the attempt evidence of T0-CHILDENV-HOOK-REST under a History line; the new run records its own DoD receipt and R3 decisions. Issue 578, its last open part (the git helper part merged as T0-TEST-GIT-HELPER, PR 725). Follows T0-CHILDENV-BENCHENV (PR 716): same adapter shape, and a converted file leaves the scan's list. tdd is true: the list change is the RED. Budget: added plus deleted lines of the eight test files; the card file is registered on main before the branch and is outside the budget, its attempt evidence included (the coordinator's rule for this card; on the `github` ship path the budget is advisory, `docs/OPERATIONS.md:160`). Importing `bench/journeys.ts` loads `deadlines`, `goal-machine`, `types`, `goal-store` and `paths` in the test process; an import of it with `process.cwd` replaced by a function that throws completes with 0 calls, so hook-cwd-fail-closed's `process.cwd` mocks (`:39`, `:169`) see no new call. No changelog fragment and no changelog.d path: `changelog.d/README.md` records a behaviour change and this card has none (precedent T0-CHILDENV-BENCHENV). Prototype in the drafter's scratch folder (`git archive 408b5c12`, Windows, Node 22.23.1): +16 -60 (76 lines) over the eight files; acceptance 1 RED as stated, then GREEN; DoD exit 0 in 62 s with the same 219 test names as main; acceptance 2 script 25 of 25 identical; acceptance 5 first case fails naming hook-stdin-eof. DoD on main 408b5c12: exit 0 in 36 s, check:tree 102 pass, the eight files 91 tests, 86 pass, 5 skipped."
doc_sync: none
---

# T0-CHILDENV-HOOK-REST-2

## Deliverable
Issue 578, the rest of its first point: the seven remaining copies of `benchEnv`'s loop in the hook tests become adapters around `benchEnv`, and the scan of T0-CHILDENV-BENCHENV then allows only `benchEnv` itself.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/bench.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-cwd-fail-closed.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-exit-after-lookup.test.ts tests/surface/hook-name-fail-closed.test.ts tests/surface/hook-stdin-eof.test.ts
```
- Expected exit code: 0

## History
- 2026-12-02: this card carries the candidate of T0-CHILDENV-HOOK-REST (owner ruling 4 of 2026-12-02). Its attempt evidence was committed in that card at 6481f9c8; this branch restores that card to origin/main (R3 decision 1 of this card, F1) and carries the raw evidence below, under "Inherited evidence": RED commit c36bf39b (the list change; the scan failed with exactly the seven `#childEnv` entries), GREEN commit 30250064, evidence commit 6481f9c8; DoD exit 0 (check:tree 102 pass; the eight files 91 tests, 86 pass, 0 fail, 5 skipped); equivalence 25 of 25 `same`; guard sweep 2 of 2 fail as stated; R3 decision 1 and the second pass passed. Its ship stopped when `gh pr create` returned a GitHub GraphQL server error (request 05E3:C780:10530:190F9:6B0EDB9C). This branch merges origin/main into 6481f9c8 (merges 71dde76d and 0362e126); the new run records its own DoD receipt and R3 decisions below.
