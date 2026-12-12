---
id: T0-CLEANUP-LONG-PATHS
title: "card close --cleanup runs git worktree remove with -c core.longpaths=true, so a worktree whose paths pass 260 characters is removed on Windows (issue 1044)"
status: merged
branch: T0-CLEANUP-LONG-PATHS
allow_paths:
  - src/probes/git.ts
  - tests/scenarios/card-close-cleanup.test.ts
  - tests/scenarios/worktree-reclaim.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-CLEANUP-LONG-PATHS.md
  - specs/tasks/T0-CLEANUP-LONG-PATHS.md
dod_command: npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When `GitProbe.removeWorktree` runs `git worktree remove <path>`, it shall pass `-c core.longpaths=true` before `worktree` on every platform. Its error text shall keep main's form `git worktree remove <path> failed (<exit>): <output>`.
  - R2. `docs/OPERATIONS.md` (paragraph `Closure steps (card T0-CLOSE-CLEANUP-2)`) and `docs/ARCHITECTURE.md` (CLOSE item 5) shall each state R1 in one sentence. `changelog.d/T0-CLEANUP-LONG-PATHS.md` shall hold one line in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/scenarios/card-close-cleanup.test.ts`, new test, any host. The repository sets `core.longpaths false`. The card worktree holds a file under ignored `app/build/` at a path longer than 260 characters. `markClosure` with `cleanup` records true and the path is gone. The one recorded `remove` call is `git -c core.longpaths=true worktree remove <path>`. RED on main on every host by the call; on Windows also by "Filename too long", exit 255. [R1] [dod arm 2]
  - 2. Existing tests. The runner matchers at `tests/scenarios/card-close-cleanup.test.ts:944` (`puttingBack`) and `tests/scenarios/worktree-reclaim.test.ts:796` (`afterRemoval`) find `worktree` and `remove` anywhere in the argv. No other existing line and no assertion changes. Every existing test of both files passes, among them the error text at `tests/scenarios/worktree-reclaim.test.ts:908`. Reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R1] [dod arm 2]
  - 3. Mutant sweep in the attempt evidence. Each mutant of the hygiene field is applied alone, the DoD test files run, the named test fails, and the file is restored before the full DoD. [R1]
  - 4. `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md` and the changelog fragment meet R2 (reviewer-verified against the diff). The pins of that paragraph at `tests/scenarios/card-close-cleanup.test.ts:703-749` pass unchanged. [R2] [dod arm 2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 59
tdd: true
diagnosis:
  root_cause: "`GitProbe.removeWorktree` (`src/probes/git.ts:136-140`) runs `git worktree remove <path>` with argv `['worktree', 'remove', worktree]` and no `-c` option. Nothing in the repository sets `core.longpaths`, and MyInspection leaves it unset. Git for Windows fails on a Gradle path past 260 characters: `Filename too long`, exit 255. The step fails at `src/loop/worktree-reclaim.ts:74` through `src/loop/card-closure.ts:447`. Git still deletes `.git/worktrees/<id>`, so the folder stays unregistered; the refusal of every retry is cards T0-CLEANUP-LEFTOVER-CHECK and T0-CLEANUP-LEFTOVER-REMOVE."
  same_class: "`sweepWorktrees` calls the same `retireWorktree` (`src/loop/worktree-reclaim.ts:194`), so R1 covers `aidlc worktree reclaim` too. `removeTemporaryCheckout` (`src/probes/git.ts:71-81`) removes with `--force` and then deletes its holder through Node; out of scope."
sweep: "Main 72c0efd5 (src, tests and docs as at b73574fb). `git grep -n longpaths` finds nothing outside node_modules. The two runner matchers R1 moves are `tests/scenarios/card-close-cleanup.test.ts:944` and `tests/scenarios/worktree-reclaim.test.ts:796`; each tests `args[0] === 'worktree'`, which the new leading `-c` pair breaks. `tests/scenarios/worktree-reclaim.test.ts:908` pins the GitProbeError text, which R1 keeps by passing the unprefixed args to `GitProbeError`. `tests/infra/temp-checkout.test.ts` and `tests/surface/review-bench.test.ts` match the `--force` removal of temporary checkouts, which stays."
forbid:
  - network
  - "`git worktree remove --force`"
  - "a change to `removeLeftover`, `reclaimWorktree` or any other leftover handling: that is cards T0-CLEANUP-LEFTOVER-CHECK and T0-CLEANUP-LEFTOVER-REMOVE"
  - "a change to an assertion of an existing test; the only existing test lines that change are the two runner matchers of acceptance 2"
  - "a new file under src/ or a new project import on the CLI start path"
non_goals:
  - "a folder that git already unregistered after a failed removal: cards T0-CLEANUP-LEFTOVER-CHECK and T0-CLEANUP-LEFTOVER-REMOVE"
  - "setting `core.longpaths` in a repository config, in `aidlc init` or in `aidlc doctor`"
  - "temporary checkouts (`removeTemporaryCheckout`)"
hygiene: "Issue 1044, issue 615 end state; owner chose the run on 2026-12-12; split from one draft on the orchestrator's instruction so no card needs a size exception. Reproduced in a scratch repository with git 2.56.1.windows.1 and Node 22.23.1: a 340-character path under ignored `build/`, `core.longpaths false`, `git worktree remove` exits 255 with `Filename too long`, the worktree is no longer listed, and the folder keeps `android/` and `zz.txt`; with `-c core.longpaths=true` it exits 0 and no folder stays. A local `core.longpaths false` is overridden by `-c`. Sketch: main 72c0efd5 plus 42 added and 5 deleted lines in 6 files outside the card file (diff SHA-256 cd94be26...74a7); budget 59 = 125% of 47, rounded up. Codex round 1 (DISAGREE) asked for the `docs/ARCHITECTURE.md` sentence; it is in R2 and in the sketch. Open cards T0-CLOSE-RUN-RECORDS and T1-REVIEW-POLICY-PIN also list `src/probes/git.ts` and `docs/OPERATIONS.md`, and open card T0-LESSON-DEFAULT-NONE lists `docs/OPERATIONS.md` and `docs/ARCHITECTURE.md`; the base sync is a merge. The new test fails on main with `Filename too long`, exit 255. Mutants, each alone, and the test that fails: M1 `removeWorktree` without `-c core.longpaths=true` (acceptance 1); M2 the matcher at `card-close-cleanup.test.ts:944` back to `args[0] === 'worktree'` (T0-CLOSE-LEFTOVER-DIR acceptance 3(b)); M3 the matcher at `worktree-reclaim.test.ts:796` back to `args[0] !== 'worktree'` (all 11 T0-RECLAIM-LEFTOVER-DIR rows). On Windows the sketch passes `npm run typecheck` and both DoD test files (169 tests, 163 pass, 6 skipped); `cards validate --card` reports only the [CARD-TIER] warning. Lessons checked (docs/LESSONS.md): T0-DIRTY-SUCCESS-2 (run the test file on Linux before the first R3; the 260-character path is legal on Linux, so acceptance 1 runs on every host), T0-CLOSE-LEFTOVER-DIR (read `git diff origin/main...HEAD -U0` of each protected test file). The file is already loaded by `goal list`, so no CLI-start module is added. `src/probes/git.ts` is outside the coverage pathspec of verify-card-run-writes."
doc_sync: docs/OPERATIONS.md (Closure steps paragraph), docs/ARCHITECTURE.md (CLOSE item 5, CLAUDE.md Conventions: a loop change goes in both), changelog.d/T0-CLEANUP-LONG-PATHS.md
---

# T0-CLEANUP-LONG-PATHS

Issue: 1044

## Deliverable
`card close --cleanup` removes a card worktree whose ignored build output passes 260 characters, in one call, on Windows. `aidlc worktree reclaim` gets the same removal.

## Context
On 2026-12-11 and 2026-12-12, 7 MyInspection closures failed on "Filename too long" under Gradle `build/` output. Each left an unregistered folder that every retry refused. This card stops new failures of that kind with a git option. Cards T0-CLEANUP-LEFTOVER-CHECK and T0-CLEANUP-LEFTOVER-REMOVE handle a folder a failed removal already left.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/card-close-cleanup.test.ts tests/scenarios/worktree-reclaim.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 passes and fails on unchanged main; item 2 holds every existing test of both files.

## PR summary

### What
`card close --cleanup` and `aidlc worktree reclaim` run `git -c core.longpaths=true worktree remove <path>`. On Windows a worktree with a path past 260 characters is now removed in one call.

### Why / Intent
Issue 1044. Git for Windows failed on Gradle `build/` paths past 260 characters with "Filename too long", exit 255, and still unregistered the worktree. Every retry was then refused. A repository-level `core.longpaths` setting was not taken, because it changes the user's configuration.

### How / Behaviour
`GitProbe.removeWorktree` in `src/probes/git.ts` puts `-c core.longpaths=true` before `worktree`. The `-c` value overrides a local `core.longpaths false`. The error text keeps the form `git worktree remove <path> failed (<exit>): <output>`.

### System impact
CLI/API/state compatibility: no command, option, exit code or stored record changes. Other git builds ignore the key.
Performance and resource lifetime: Not applicable: one git option on an existing call.
Concurrency and locking: Not applicable: no lock changes.

### Security
Permissions and trust boundaries: Not applicable: the call removes the same worktree as before.
Untrusted input: Not applicable: no new input; the argv is a fixed array.
Secrets and personal data: Not applicable.
Dependency changes: none.

### Tests and review
A new test in `tests/scenarios/card-close-cleanup.test.ts` closes a real worktree with a path past 260 characters under ignored `app/build/` while the repository sets `core.longpaths false`. It failed on main with "Filename too long", exit 255. Two test runner matchers now find `worktree` and `remove` anywhere in the argv; no assertion changes.
Failure cases: the existing removal failure tests, among them the error text at `tests/scenarios/worktree-reclaim.test.ts:908`, pass unchanged.
Evidence and verification limits: the DoD ran on Windows; CI runs the full suite on Linux too.

### Risk
Low. The change adds one git option to one call.
Failure and detection: a failed removal still exits nonzero and journals `closureFailures` with git's text.
Rollback and state recovery: revert the commit. A folder left by an earlier failure is cards T0-CLEANUP-LEFTOVER-CHECK and T0-CLEANUP-LEFTOVER-REMOVE.

### Ownership
Card T0-CLEANUP-LONG-PATHS, goal g-20261212065927-f596a7, issue 1044.

### Docs
`docs/OPERATIONS.md` (Closure steps paragraph), `docs/ARCHITECTURE.md` (CLOSE item 5) and `changelog.d/T0-CLEANUP-LONG-PATHS.md`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/card-close-cleanup.test.ts`, `T0-CLEANUP-LONG-PATHS acceptance 1`. RED on 062df65f (main src): `git worktree remove ... failed (exit 255): error: failed to delete ...: Filename too long` | pass |
| 2 | Matchers at `card-close-cleanup.test.ts:944` and `worktree-reclaim.test.ts:796` use `args.includes`; `git diff origin/main...HEAD -U0 -- tests/` shows those two lines and the appended test only. Both files: the 168 existing tests pass or skip as on main (6 skipped), `worktree-reclaim.test.ts:908` included | pass; reviewer reads the diff |
| 3 | Mutant sweep, each alone over the three DoD test files, then restored: M1 drop `...LONG_PATHS` fails acceptance 1 (166 pass, 1 fail); M2 matcher 944 back to `args[0]` fails `T0-CLOSE-LEFTOVER-DIR acceptance 3(b)` (166 pass, 1 fail); M3 matcher 796 back to `args[0]` fails all 11 `T0-RECLAIM-LEFTOVER-DIR` rows (156 pass, 11 fail) | pass |
| 4 | `docs/OPERATIONS.md` Closure steps paragraph and `docs/ARCHITECTURE.md` CLOSE item 5 each gain one sentence; `changelog.d/T0-CLEANUP-LONG-PATHS.md` holds one line; pins at `card-close-cleanup.test.ts:703-749` and `changelog-fragments.test.ts` pass | pass; reviewer reads the diff |
| 5 | `npm run typecheck`, `check:tree` included: 466 pass, 0 fail | pass |

DoD on Windows (git for Windows, Node 22): exit 0; typecheck clean; `check:tree` 466 pass; DoD test files 173 tests, 167 pass, 0 fail, 6 skipped.

Guard sweep: the change adds no guard in `src/`. The two matchers are test runner guards; M2 and M3 above loosen each back to the position check, and named tests fail.

R3 decision 1 (codex) blocked on one finding: the `docs/ARCHITECTURE.md` sentence omitted the kept error text of R1. Repair: the sentence in `docs/ARCHITECTURE.md` and, by the same class, the one in `docs/OPERATIONS.md` now name `GitProbe.removeWorktree`, the option before `worktree` on every platform, and the error text `git worktree remove <path> failed (<exit>): <output>`.
Class sweep of incomplete-r1-documentation inside allow_paths: the two R2 sentences above, both fixed; the changelog line already names the option and the unchanged error text. The repair hunks are prose only: they handle no input form or failure path. `doc-claims`, `prose-pins`, `prose`, `text-inventory` and `module-map` tests pass on the repair (55 pass).
