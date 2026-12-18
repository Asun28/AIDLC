---
id: T0-PREPARE-MODULES-LINK
title: "PREPARE keeps a card in PREPARE while git lists an untracked node_modules entry in its worktree, or git status fails there, and names the line /node_modules to add (issue 1120)"
status: todo
branch: T0-PREPARE-MODULES-LINK
worktree: D:\wt\AIDLC\T0-PREPARE-MODULES-LINK
allow_paths:
  - src/loop/card-act.ts
  - tests/scenarios/prepare-modules-link.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-PREPARE-MODULES-LINK.md
  - specs/tasks/T0-PREPARE-MODULES-LINK.md
dod_command: npm run typecheck && node --test tests/scenarios/prepare-modules-link.test.ts tests/scenarios/prepare-worktree.test.ts tests/scenarios/prepare-start-command.test.ts tests/surface/card-phase-doc.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `card next` reaches the attach of a card worktree on a ship path other than `dry-run`, and `git status --porcelain=v1 --untracked-files=all` in that worktree lists an untracked entry that is `node_modules` or lies under `node_modules/`, quoted or not, the card runner shall keep the run in PREPARE with no worktree path recorded and return a `prepare` directive with action `attach`.
  - R2. The card runner shall take the R1 entries from that git status (`GitProbe.status`) and read no ignore file itself, so an untracked entry outside `node_modules`, a tracked path and a link that a rule ignores do not keep the run in PREPARE.
  - R3. The R1 narration shall name the number of those entries, the first three of them, the line `/node_modules`, the file `info/exclude` under the git common directory of the worktree, and `aidlc card next <id>` to run again.
  - R4. IF git status or the read of the git common directory fails at that attach, THEN the card runner shall keep the run in PREPARE with no worktree path recorded and no stop, and the narration shall name the git error and `aidlc card next <id>`.
  - R5. WHEN neither R1 nor R4 applies, or the ship path is `dry-run`, the attach shall record the worktree path and select BUILD as on the base, with no git status on `dry-run`; the success attempt shall refuse untracked entries as on the base (src/loop/card-attempt.ts:91).
  - R6. docs/OPERATIONS.md, in the paragraph that begins `PREPARE and the card worktree` (line 181), shall state R1 to R4, and that the rule `node_modules/` ignores a Windows junction but not a POSIX symbolic link, where `/node_modules` ignores both.
  - R7. `changelog.d/T0-PREPARE-MODULES-LINK.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/scenarios/prepare-modules-link.test.ts`, new, the test `T0-PREPARE-MODULES-LINK acceptance 1`. A git repository with no node_modules rule; after the first `card next` (a start) the test runs `git worktree add` at its path and makes the link it names (a junction on win32, a symbolic link elsewhere). `card next` through a probe whose `status` throws gives `prepare` with action `attach`, PREPARE and no worktree path, and the narration names the error and `aidlc card next T1-HELLO`. Two `card next` calls with git give the same, and the narration names `/node_modules`, the `.git/info/exclude` path, the first entry (`node_modules/pkg/index.js` on win32, `node_modules` elsewhere) and the command. After `/node_modules` is appended to `.git/info/exclude`, `card next` gives the attach in BUILD with the path recorded, then `build`. RED on 834d400f, Windows, Node 22.23.1: exit 1, `deepEqual` gives `['prepare','attach','BUILD',true]` for `['prepare','attach','PREPARE',false]`. [R1] [R3] [R4] [dod arm 2]
  - 2. Same file, `acceptance 2`, six repositories. The attach selects BUILD with `/node_modules` or `node_modules` in the committed .gitignore, with a tracked node_modules directory and no link, and with `node_modules/` on win32. It stays in PREPARE, the narration naming `node_modules` and `/node_modules`, with `node_modules/` off win32 (the symbolic link git lists as `node_modules`), with an untracked `node_modules/caf\u00e9.js` under a tracked node_modules directory (quoted by git status with `core.quotePath` true), and with an untracked file named `node_modules` and no link (the entry form of a symbolic link, on every platform). RED on 834d400f, Windows: the quoted case attaches in BUILD, the same `deepEqual` failure. [R1] [R2] [dod arm 2]
  - 3. Same file, `acceptance 3`. With `/node_modules` committed and an untracked `notes.txt` in the worktree, the attach selects BUILD and the next call `build`. `recordAttempt` with outcome success then throws a message that names `?? notes.txt` and `nothing was recorded` and no node_modules entry. Passes on 834d400f; fails under M4 of item 6. [R2] [R5] [dod arm 2]
  - 4. Same file, `acceptance 4`. On the `dry-run` ship path the first `card next` records BUILD; after the card lease is released, `card next` through a probe whose `status` throws gives `prepare` with action `attach` in BUILD. Passes on 834d400f; fails under M2. [R5] [dod arm 2]
  - 5. Existing tests, unchanged: tests/scenarios/prepare-worktree.test.ts (T0-PREPARE-WORKTREE acceptance 2 attaches a worktree with no node_modules and gets `build`), tests/scenarios/prepare-start-command.test.ts and tests/surface/card-phase-doc.test.ts (the paragraph after the PREPARE one stays two lines down) pass. No existing line of a test file changes; reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. [R5] [R6] [dod arm 2]
  - 6. Mutant sweep in the attempt evidence. Each mutant runs alone, and the named items fail on Windows. M1 no hold: items 1 and 2. M2 no `dry-run` guard: item 4. M3 a git error falls through to BUILD: item 1. M4 any untracked entry holds: item 3. M5 quoted names missed: item 2. M6 the bare `node_modules` entry missed: item 2. M7 `existsSync` of the worktree's node_modules in place of git status: items 1, 2 and 3. M8 the exclude path not named: item 1. M9 a hold that still records BUILD: items 1 and 2. [R1] [R2] [R3] [R4] [R5]
  - 7. Replay in the attempt evidence, on the candidate, Windows: the issue's fixture (a local `file:` install with no .gitignore rule, `aidlc init --profile claude-github`, a T0-DOC card, the PREPARE worktree and junction commands). The `card next` after the junction gives `prepare` in PREPARE naming `/node_modules`; after the line is added to `info/exclude`, `card next` gives the attach in BUILD, then `build`, and after a README commit the success attempt exits 0. [R1] [R3] [R5]
  - 8. docs/OPERATIONS.md meets R6 (reviewer-verified against the diff). [R6]
  - 9. The changelog fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 10. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 138
tdd: true
diagnosis:
  root_cause: "Off the scaffold ship path a PREPARE start names `git worktree add` and a link of the main checkout's node_modules (src/loop/card-act.ts:196, src/delivery/worktree.ts:135-136): a PowerShell junction on win32, `ln -s` elsewhere. The next `card next` attaches, and `prepare` saves BUILD with the worktree path for every attach (src/loop/card-act.ts:170, :173) without asking git about the worktree. In a target with no rule that ignores the link, git status lists it as untracked: every file under a junction, which Git for Windows walks as a directory, or the one entry `node_modules` for a POSIX symbolic link, which the rule `node_modules/` does not match. The first success attempt then refuses the worktree after the work (src/loop/card-attempt.ts:82, :91). `aidlc init` adds state exclusions only (src/scaffold/init.ts:198), so a new target has no such rule."
  same_class: "Each later step that asks git whether the card worktree is clean meets the same link: the success attempt (src/loop/card-attempt.ts:91), the worktree reclaim, which skips a dirty worktree (src/loop/worktree-reclaim.ts:200), and `git worktree remove` at closure, which refuses untracked files (src/probes/git.ts:167-170). The fix acts once, at the attach, before any of them runs. src/evals/runner.ts:326-331 and src/review/repro.ts:175-178 link node_modules into temporary detached checkouts that no success attempt probes, so they are not in this class."
sweep: "Base: origin/main cbb9c190; line numbers read with `git grep -n` on it. src/loop/card-act.ts and every test file of the DoD equal 834d400f, where the prototype ran; docs/OPERATIONS.md gained two Setup lines (T0-INIT-CI-DEPENDENCY), so the PREPARE paragraph moved from line 179 to 181, and the doc anchor is still found once. The full suite on the final prototype at 834d400f passed on Windows (8662 tests, 0 fail), so no other test attaches a worktree that git lists with an untracked node_modules entry. `aidlc cards impact` lists tests/surface/card-runner-family.test.ts for card-act.ts (in `check:tree`) and 86 test files that mention docs/OPERATIONS.md. Overlap: T1-R3-PANEL, T1-R3-PANEL-FOLD and T1-R3-PANEL-ON (todo) hold docs/OPERATIONS.md in other sections; `aidlc orch` serialises them. No open card holds src/loop/card-act.ts or the new test file; T0-EVAL-SUITE-QUOTA, T0-CI-RERUN-ATTEMPT, T0-USAGE-MODEL-STAGE, T0-HEALTH-SAMPLE-WINDOW, T0-RELEASE-TERMINAL-REPLAY and T0-SHIP-MERGE-QUEUE share no path, and T0-INIT-CI-DEPENDENCY and T0-COHORT-USAGE-COVERAGE have merged."
forbid:
  - network
  - "a new file under src/"
  - "reading .gitignore, info/exclude or core.excludesFile in src/ (lesson T0-CLEANUP-LEFTOVER-FINDINGS)"
  - "a change to an existing line of a test file"
  - "a change under .claude/ or templates/"
non_goals:
  - "option A of the issue: an ignore-rule check at `aidlc init` or before the link is made, and `aidlc init` writing `/node_modules` (owner ruling 2026-12-18; init starts no process, tests/surface/init-base-ci.test.ts:260)"
  - "writing the rule: `card next` names it, and the operator or the agent adds it"
  - "untracked entries outside node_modules, and tracked node_modules paths git lists as modified: the success attempt refuses them as before"
  - "the start narration and the link command of src/delivery/worktree.ts"
  - "the temporary checkouts of src/evals/runner.ts and src/review/repro.ts"
hygiene: "Issue 1120, option B, the owner's ruling of 2026-12-18. Reproduced on 834d400f (Windows, Git 2.56.1, npm 11.14.1) with the earlier drafter's repro-1120.sh: after the PREPARE junction the worktree lists 8 untracked node_modules entries, and `card attempt --outcome success` exits 1 with `nothing was recorded`. Prototype on 834d400f: 110 changed lines outside the card file (src 21, the new test file 86, docs 2, the fragment 1). Budget 138 is 125% of 110, rounded up. RED, Windows, Node 22.23.1: `node --test tests/scenarios/prepare-modules-link.test.ts` exits 1, items 1 and 2 fail as each states, items 3 and 4 pass. The DoD passed on the prototype (check:tree 470, the DoD files 28). Each mutant of item 6 failed its named items. The item 7 replay on the prototype: the `card next` after the junction gave `prepare` in PREPARE naming 8 entries and `/node_modules`; after the line was added to `info/exclude`, `card next` gave the attach, then `build`, and the success attempt exited 0. WSL Ubuntu, git 2.43.0 (no node there, so the new test ran on Windows only; the ubuntu CI job runs it on POSIX): with a node_modules symbolic link, `node_modules/` and `/node_modules/` leave `?? node_modules`, and `/node_modules` and `node_modules` ignore it. On Windows each of the four rules ignores a junction. Lessons checked (docs/LESSONS.md, ten newest): T0-CLEANUP-LEFTOVER-FINDINGS (ask git: the check reads `git status`, never an ignore file); T0-BASE-SYNC-CLEAN-MERGE (the test runs git through the shared `git` of tests/infra/helpers.ts, which passes an identity; T0-TEST-GIT-HELPER refuses a local helper); T0-CARD-SIZE-PATHS (line numbers read with `git grep -n` on cbb9c190); T0-EVALS-EXIT-LOAD (mutants one at a time with the file restored, or in copies with a node_modules junction); T1-RUNNER-SPLIT-ATTEMPT (run the tests `cards impact` lists for card-act.ts and docs/OPERATIONS.md before R3); T1-RUNNER-SPLIT-FINDINGS (card-loop.md is 6496 of its 6500-byte cap, so this card changes no skill file)."
doc_sync: "docs/OPERATIONS.md, the paragraph `PREPARE and the card worktree` (line 181): the R6 sentences, placed before `The check before BUILD reads the directory only`, in the same line, so tests/surface/card-phase-doc.test.ts still finds the next paragraph two lines down. changelog.d/T0-PREPARE-MODULES-LINK.md. The aidlc-loop skill file card-loop.md (.claude/ and templates/claude/) stays: its PREPARE section names no link or ignore rule, the directive narration carries the step, and the file is 6496 of its 6500-byte cap. docs/ARCHITECTURE.md, README.md and docs/QUICKSTART.md describe no PREPARE attach or link and stay."
---

# T0-PREPARE-MODULES-LINK

Issue: 1120

Owner ruling, 2026-12-18: option B of the issue. PREPARE does not move to BUILD while `git status` in the card worktree shows untracked entries under node_modules, and the stop names the ignore rule to add. The check runs after the link exists, so it holds for Windows junctions, POSIX symbolic links and tracked paths. Option A and `aidlc init` writing `/node_modules` are non-goals.

## Deliverable
A card whose worktree git lists with an untracked node_modules entry stays in PREPARE. The `prepare` directive names the line `/node_modules`, the `info/exclude` file to add it to and `card next` to run again. The first success attempt is then not refused for the link that PREPARE asked for.

## Context
On the github and dry-run ship paths a PREPARE start names `git worktree add` and a node_modules link. The next `card next` attaches and opens BUILD. In a target that does not ignore the link, git lists it as untracked. The first success attempt refuses that worktree after the work is done. The stop is the `prepare` directive itself: the run stays in PREPARE with no worktree path, so the next `card next` checks again and no stop record needs lifting. Git decides what is ignored. A Windows junction lists as the files under it; a POSIX symbolic link lists as the one entry `node_modules`, which the rule `node_modules/` does not match. `info/exclude` under the git common directory applies to every worktree and is not committed.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/prepare-modules-link.test.ts tests/scenarios/prepare-worktree.test.ts tests/scenarios/prepare-start-command.test.ts tests/surface/card-phase-doc.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4 pass; on 834d400f items 1 and 2 fail as each states. Item 5 holds every other test of the DoD files.

## PR summary

### What
`card next` keeps a card in PREPARE while git lists an untracked `node_modules` entry in its worktree. The `prepare` directive names the line `/node_modules` and the `info/exclude` file to add it to. Before: the attach opened BUILD, and the first success attempt refused the worktree for the link. After: the attach waits until git ignores the link.

### Why / Intent
A target with no ignore rule for the PREPARE link failed its first success attempt after the work was done (issue 1120). The owner chose option B on 2026-12-18. Option A, an ignore check or rule written at `aidlc init`, was not taken.

### How / Behaviour
At an attach off the `dry-run` ship path, `modulesHeld` in `src/loop/card-act.ts` reads `git status` of the worktree. An untracked entry that is `node_modules` or lies under it, quoted or not, keeps the run in PREPARE with no worktree path. A git failure does the same and names the git error.
Read in this order: `src/loop/card-act.ts`, `tests/scenarios/prepare-modules-link.test.ts`, `docs/OPERATIONS.md`.

### System impact
An attach now runs `git status` and `git rev-parse --git-common-dir` in the worktree once.
CLI/API/state compatibility: no command, option, exit code or record changes. A held attach is a `prepare` directive with action `attach`, and no stop is recorded.
Performance and resource lifetime: two git processes per attach; each ends before `card next` returns.
Concurrency and locking: Not applicable: the reads take no lock and write nothing; the run record is written as before.

### Security
The new path reads git output only.
Permissions and trust boundaries: Not applicable: no new reader, writer or process beyond two git reads in the card worktree.
Untrusted input: git status names are matched by one anchored pattern and printed in the narration as git gives them.
Secrets and personal data: Not applicable: the narration names paths under `node_modules` and the exclude path.
Dependency changes: Not applicable: no package changes.

### Tests and review
A new test file covers four acceptance items: a held attach and its release by `/node_modules`, seven ignore and tracking cases, an untracked file outside `node_modules`, and the `dry-run` path.
Failure cases: a failing git status, a failing common-directory read in the check, a quoted name, a bare `node_modules` entry, `node_modules.txt`, and four entries named as three and `...`.
Evidence and verification limits: the DoD passed on Windows with Node 22. The new test ran on Windows only; the CI ubuntu job runs it on POSIX.

### Risk
Low: the change acts at the attach only, and only on untracked `node_modules` entries.
Failure and detection: a hold the operator does not expect shows as `prepare` with a narration that names the entries or the git error.
Rollback and state recovery: revert the commit; the change stores no new state.

### Ownership
Card T0-PREPARE-MODULES-LINK, goal g-20261218093016-7bac11, issue 1120.

### Docs
`docs/OPERATIONS.md`, the paragraph `PREPARE and the card worktree`, and `changelog.d/T0-PREPARE-MODULES-LINK.md`.

## Attempt evidence

RED: commit 44c5d614, `node --test tests/scenarios/prepare-modules-link.test.ts` exit 1 on Windows, Node 22: items 1 and 2 fail with `deepEqual` `['prepare','attach','BUILD',true]` for `['prepare','attach','PREPARE',false]`; items 3 and 4 pass.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-PREPARE-MODULES-LINK acceptance 1` | pass; RED before the fix |
| 2 | `T0-PREPARE-MODULES-LINK acceptance 2` | pass; RED before the fix |
| 3 | `T0-PREPARE-MODULES-LINK acceptance 3` | pass; fails under M4 |
| 4 | `T0-PREPARE-MODULES-LINK acceptance 4` | pass; fails under M2 |
| 5 | DoD files; `git diff origin/main...HEAD -U0 -- tests/` lists only the new file | pass |
| 6 | mutant sweep below, each mutant alone on Windows | each fails its named items |
| 7 | replay of the issue fixture on the candidate, Windows | PREPARE naming 8 entries and `/node_modules`; after `info/exclude`: attach, `build`, success attempt exit 0 |
| 8 | docs/OPERATIONS.md, paragraph `PREPARE and the card worktree` | R1 to R4 and the junction and symbolic link rules stated |
| 9 | `tests/surface/changelog-fragments.test.ts` | pass |
| 10 | `npm run typecheck` (check:tree 470 pass) | pass |

Mutants (items 6): M1 fails 1, 2. M2 fails 4. M3 fails 1. M4 fails 3. M5 fails 2. M6 fails 2. M7 fails 1, 2, 3. M8 fails 1. M9 fails 1, 2.

Guard sweep:
- `decision.action === 'attach'`: loosened to any decision. equivalent: a start off `dry-run` already stays in PREPARE, and its narration is the start sentence, so `held` changes nothing visible.
- `shipPath !== 'dry-run'`: M2, item 4 fails.
- the pattern `^"?node_modules(\/|"?$)`: M5 (no quote) and M6 (no bare entry) fail item 2; the end anchor dropped fails item 2 on `node_modules.txt`.
- `!entries.length` early return: M4 form, item 3 fails.
- `slice(0, 3)` dropped, `> 3` as `>= 3`, and `...` dropped: each fails item 2 (three and four entries).
- the catch: M3, item 1 fails.

Repair after R3 decision 1 (F1, F2):
- F2: item 1 now also reads the common directory through a probe that fails on the check's read, after the two reads of the worktree decision. It asserts PREPARE, no worktree path, the git error and `aidlc card next T1-HELLO`; the later calls of item 1 show the recovery. The common-directory read moved out of the `try` (G6) fails item 1, and M3 still fails item 1.
- F1 disputed: a common-directory read that fails inside `decideWorktree`, before the check, is the final tool stop that T0-PREPARE-WORKTREE acceptance 3 (`tests/scenarios/prepare-worktree.test.ts`, a DoD file that item 5 keeps unchanged) and T0-PROBE-STOP-TEXT (issue 111, `tests/scenarios/t0-flow.test.ts`) assert. R4 covers the reads of the new check; `src/delivery/worktree.ts` is outside allow_paths.
- Failure paths the repair hunks handle: git status throws (item 1, `failing`); the check's common-directory read throws (item 1, `commonFails(2)`); the decision's read throws (tool stop, T0-PREPARE-WORKTREE acceptance 3).
