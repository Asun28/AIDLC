---
id: T0-INSTALL-SMOKE-INIT
title: "the install smoke runs each installed CLI past --version: git init, aidlc init with a JSON aidlc.config.json and the aidlc-loop skill written, and aidlc cards validate --json printing ok true (issue 1109)"
status: todo
branch: T0-INSTALL-SMOKE-INIT
worktree: D:\wt\AIDLC\T0-INSTALL-SMOKE-INIT
allow_paths:
  - scripts/install-smoke.ts
  - tests/surface/install-smoke.test.ts
  - .github/workflows/ci.yml
  - changelog.d/T0-INSTALL-SMOKE-INIT.md
  - specs/tasks/T0-INSTALL-SMOKE-INIT.md
dod_command: npm run typecheck && node --test tests/surface/install-smoke.test.ts tests/surface/ci-shard.test.ts tests/surface/ci-macos.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN an installed `aidlc --version` prints the version of package.json, `smoke` shall run in that install directory, in order, each with the time left and `killTree`, `git init -q`, `npx --no-install aidlc init` and `npx --no-install aidlc cards validate --json`.
  - R2. `smoke` shall report an install as `ok <version>` only when `aidlc init` exits 0, `aidlc.config.json` exists and parses as JSON, `.claude/skills/aidlc-loop/SKILL.md` exists and is not empty, and `aidlc cards validate --json` exits 0 and prints JSON whose `ok` is `true`.
  - R3. IF a check of R2 fails, THEN `smoke` shall give that install one line `FAILED <step> (<how>)`, start no later command of that install, still run the other install and return `ok` false.
  - R4. The R3 steps and hows shall be `repo`, `init` and `validate` with the command failure of the base (`exit <n>`, `timeout`, `no exit code`, `deadline`); `config (missing)` and `config (not JSON)`; `template (no .claude/skills/aidlc-loop/SKILL.md)`; `validate (no output)` for a blank stdout, `validate (not JSON)` and `validate (ok is not true)`.
  - R5. The deadline of 420 s from the first clock read shall cover every command of the run, as on the base.
  - R6. The `install-smoke` job of `.github/workflows/ci.yml` shall keep its trigger (pushes only), runners and steps, and its comment shall name the R1 commands.
  - R7. `changelog.d/T0-INSTALL-SMOKE-INIT.md` shall hold one line, in the form of `changelog.d/README.md`, that states the deliverable.
acceptance:
  - 1. `tests/surface/install-smoke.test.ts`, new test `T0-INSTALL-SMOKE-INIT acceptance 1`, with the scripted runner of the file and no network. Twelve rows, each one failing check. Row 1 is a package without its templates: the tarball `aidlc init` writes `aidlc.config.json` and no SKILL.md, the tarball line is `FAILED template (no .claude/skills/aidlc-loop/SKILL.md)`, the git line is `ok 0.2.0`, and `tarball validate` is not started. The other rows: `git init` exit 128 (`FAILED repo (exit 128)`, no `init` or `validate` after it); `aidlc init` exit 1; no config (`config (missing)`); config text `{` (`config (not JSON)`); an empty SKILL.md; validate exit 1; validate stdout of a space and a line feed (`validate (no output)`); validate text `check-cards: PASS (0 cards)` (`validate (not JSON)`); `{"ok":false}`, `null` and `{"ok":"true"}` (each `validate (ok is not true)`). Each row gives `ok` false, the other install `ok 0.2.0`, and the exact started steps. RED on 1074f338, Windows, Node 22.23.1: exit 1, row 1 returns `{ ok: true, lines: ['tarball: ok 0.2.0', ...] }` against `tarball: FAILED template (no .claude/skills/aidlc-loop/SKILL.md)`. [R2] [R3] [R4] [dod arm 2]
  - 2. Existing tests of T1-INSTALL-GIT-DEP in the same file change in these places only. (a) The fixture: the key list adds the steps `repo`, `init` and `validate` of each install; `keyOf` reads them from the arguments; a passing `aidlc init` writes `aidlc.config.json` and SKILL.md into its directory; a passing validate prints the JSON that the real command prints on a fresh init (`ok` true, `cards` 0); the shared `ALL` and `without` drop a named step and the later steps of its install. (b) Acceptance 2 asserts the twelve calls in order, each with its time left, and its title says `the commands` for `the six commands`. (c) In acceptance 3, the three rows that fail at `start` drop the later steps of their install, and the deadline row jumps at `tarball validate`, the last tarball call, so it keeps its lines and keys. Every other row and assertion stays; reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`. RED on 1074f338: acceptance 2 (the call list) and acceptance 3 (row 1, keys) fail. [R1] [R3] [R5] [dod arm 2]
  - 3. Tests 1, 4, 5, 6 and 7 of T1-INSTALL-GIT-DEP stay as they are and pass: a deadline at `pack` starts nothing more, the temporary directory is gone after runs in which `aidlc init` wrote files, and the `install-smoke` job keeps `if`, matrix, `fetch-depth: 0` and `npm ci` before the script. tests/surface/ci-shard.test.ts and tests/surface/ci-macos.test.ts, which read ci.yml, stay as they are and pass. [R5] [R6] [dod arm 2]
  - 4. Guard sweep in the attempt evidence. Each loosened guard runs alone, and a DoD test fails. G1 no `git init`, G2 no `aidlc init`, G7 no validate and G12 validate without `--json`: acceptance 2. G3 no config existence check (an ENOENT is thrown), G4 no config parse, G5 no template check, G6 no size check, G8 no blank-output check, G9 `ok` tested as truthy, G10 `ok` not tested and G11 no trim: item 1. [R2] [R3] [R4]
  - 5. Replay in the attempt evidence, offline, with no install and no network. A scratch runner outside the worktree maps `npm pack` to a placeholder `.tgz`, `npm install` to no command and `npx --no-install aidlc <args>` to `node <package>/bin/aidlc.js <args>` in the same directory; git runs for real. With the candidate checkout as the package, both lines are `ok 0.2.0` and the replay exits 0. With a `git archive` copy of the candidate without `templates/claude/skills` (its node_modules a junction, removed after), both lines are `FAILED template (no .claude/skills/aidlc-loop/SKILL.md)` and it exits 1; the base script gives `ok 0.2.0` for both with that copy. [R1] [R2]
  - 6. The `install-smoke` comment of ci.yml meets R6; reviewer-verified against the diff. [R6]
  - 7. The changelog fragment meets R7, and `tests/surface/changelog-fragments.test.ts` passes. [R7] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 145
tdd: true
diagnosis:
  root_cause: "`smoke` (scripts/install-smoke.ts:67-74 on 1074f338) installs each package and runs only `npx --no-install aidlc --version` (:72). It reports `ok` when the version matches (:73-74). Nothing runs the installed CLI on a project. `aidlc init` skips a missing template directory with no error (src/scaffold/init.ts:180, e.g. claude/skills at :190) and writes `aidlc.config.json` only when its template exists (:226). A package without its templates therefore installs, prints its version and passes the smoke. The offline replay of item 5 shows it on 1074f338: a package copy without `templates/claude/skills` gives `ok 0.2.0` for both installs. CI runs `doctor` from the checkout only, as information (.github/workflows/ci.yml:50-52, :72-74)."
  same_class: "The tarball content is set by the `files` list of package.json (:22-28: dist, bin, templates, README.md, LICENSE); no test reads the packed content. The CLI tests run src/cli/main.ts or bin/aidlc.js from the checkout, where the templates always exist. `templatesDir` (src/scaffold/init.ts:34-39) throws only when no `claude/settings.json` is found. `initProject` reads single template files such as REVIEW.md directly, so a missing one ends init with a non-zero exit, which the `init` step reports. It skips a missing template directory (:180) and a missing config template (:226) with exit 0; the new checks report that for the claude/skills directory and the config. The other directories (agents, intent, plans, evals, workflows, docs) are not checked one by one."
sweep: "Base: origin/main 1074f338; line numbers read with git grep -n on it. origin/main 8f137513 changes no path of this card and none of the cited files. Where the check runs: `scripts/install-smoke.ts`, run by the `install-smoke` job of .github/workflows/ci.yml (:106-122) on pushes to main or master, on ubuntu-latest and windows-latest, and by hand with `node scripts/install-smoke.ts`. That run needs the npm registry; the DoD tests need neither network nor any install. On the prototype the DoD file gives 8 of 8 tests passing, and the real CLI outputs match the scripted ones (in a git-initialised temporary project, `aidlc init` exits 0 and writes both files, and `aidlc cards validate --json` exits 0 with `ok` true, `cards` 0 and no .aidlc directory). For ci.yml, `aidlc cards impact` also lists bench.test.ts, ci-macos.test.ts and ci-shard.test.ts; with them the DoD files give 27 of 27 passing on the prototype, and the typecheck exits 0. It lists T1-BASELINE-REPORT (todo, after T1-BASELINE-HARNESS) on ci.yml: that card adds a `baseline-report` job in added lines only, and this card changes 3 comment lines of `install-smoke`, so `aidlc orch` serialises the two. No open card of the brief (T0-REGISTRY-ID-INDEX, T0-EVAL-CASE-REPLAY, T0-HEALTH-SAMPLE-WINDOW, T0-QUOTA-HEADER-DELAY, T0-RELEASE-TERMINAL-REPLAY, T0-SHIP-MERGE-QUEUE, T0-PLAN-BOOKKEEPING-STALL, T0-AMBITION-TARGET-DROPPED) holds a path of this card."
forbid:
  - network
  - "a global install, or an npm install in a test"
  - "a change to the trigger, runners or steps of a ci.yml job"
  - "a change to an existing line of a test file other than those of item 2"
non_goals:
  - "issue item 2, running the tarball half before publishing or on pull requests: plans/install-portability.md:114 records the decision of 2026-11-17 to run the smoke job on pushes only, and this repository publishes no npm package"
  - "a check of each template file, or a byte comparison of the copied SKILL.md with the checkout's file"
  - "`aidlc doctor` in the install directory: it reads gh, the provider and the session, and CI runs it as information"
  - "a schema check of the config in the script: the installed `aidlc cards validate` loads it through `ProjectConfig`"
hygiene: "Issue 1109, its proposed change 1 and the missing-template demonstration of change 2. Prototype on 1074f338: 116 changed lines outside the card file (scripts 35, install-smoke.test.ts 77, ci.yml 3, the fragment 1). Budget 145 is 125% of 116, rounded up. RED, Windows, Node 22.23.1: `node --test tests/surface/install-smoke.test.ts` exits 1, 3 of 8 tests fail as items 1 and 2 state. Each guard of item 4 failed its named tests on the prototype, and the replay of item 5 ran as stated. Lessons checked (docs/LESSONS.md, ten newest): T0-BASE-SYNC-CLEAN-MERGE (`git init` needs no identity, and the smoke makes no commit); T0-CARD-SIZE-PATHS (line numbers read with git grep -n on the base); T1-RUNNER-SPLIT-ATTEMPT (run the tests `aidlc cards impact` lists before R3); T0-EVALS-EXIT-LOAD (the replay copy gets a node_modules junction, removed after). Older: T0-FAMILY-CHECK-FORMS (a repro of these row tables names the whole test file); T0-ORCH-AGREE-NO-LANE (keep rows beside the changed branch: the deadline row and the start rows)."
doc_sync: "No docs/ file describes the install smoke. The header comment of scripts/install-smoke.ts and the `install-smoke` comment of .github/workflows/ci.yml (:103-105) name the new commands. changelog.d/T0-INSTALL-SMOKE-INIT.md."
---

# T0-INSTALL-SMOKE-INIT

Issue: 1109

## Deliverable
The install smoke fails a package that installs and prints its version but cannot initialise a project. In each install directory it runs `git init`, the installed `aidlc init` and `aidlc cards validate --json`, and checks the config, the aidlc-loop skill and the JSON.

## Context
`node scripts/install-smoke.ts` packs the checkout, installs the tarball and a git URL into temporary directories, and runs each installed `aidlc --version`. A package without its templates passes that check, because `aidlc init` skips a missing template directory. The new checks run in the same directories, after the version check. They run where the smoke runs today: the `install-smoke` job of ci.yml on pushes, and by hand. The tests use the scripted runner of the test file, so they need no network and no install.

Checks, in order, per install:
- `git init -q`: exit 0.
- `npx --no-install aidlc init`: exit 0.
- `aidlc.config.json` in the directory: present, and parses as JSON.
- `.claude/skills/aidlc-loop/SKILL.md` in the directory: present and not empty.
- `npx --no-install aidlc cards validate --json`: exit 0, a stdout that is not blank, parses as JSON, with `ok` exactly `true`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/install-smoke.test.ts tests/surface/ci-shard.test.ts tests/surface/ci-macos.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: item 1 and the item 2 tests pass; on 1074f338 they fail as each states. Item 3 holds the other tests of the file.

## PR summary

### What
`node scripts/install-smoke.ts` now runs the installed CLI on a project in each install directory. A package that installs and prints its version but has no templates now fails. Before, it gave `tarball: ok 0.2.0`; now it gives `tarball: FAILED template (no .claude/skills/aidlc-loop/SKILL.md)`.

### Why / Intent
Issue 1109: `aidlc init` skips a missing template directory with exit 0, so a package without its templates passed the smoke. Running the smoke before a publish or on pull requests was not taken: the decision of 2026-11-17 keeps the job on pushes only.

### How / Behaviour
After the version check, `smoke` runs `git init -q`, `npx --no-install aidlc init` and `npx --no-install aidlc cards validate --json` in the install directory. Each command gets the time left and `killTree`. Between init and validate it checks that `aidlc.config.json` is a regular file that parses as JSON, and checks that the aidlc-loop SKILL.md is a regular file and not empty. Validate must print JSON whose `ok` is `true`. The first failing check gives one `FAILED <step> (<how>)` line and starts nothing more of that install.

### System impact
Only the smoke script and its CI job change.
CLI/API/state compatibility: the script output keeps its two lines and its exit codes. New `FAILED` steps are `repo`, `init`, `config`, `template` and `validate`.
Performance and resource lifetime: three more commands per install, inside the same 420 s deadline. The files that init writes are in the temporary directory, which is removed on every path.
Concurrency and locking: Not applicable: the script takes no lock and runs once per CI job.

### Security
The new commands run the package under test in a temporary directory.
Permissions and trust boundaries: the commands run the installed package of this checkout, as `--version` did before.
Untrusted input: the config and the validate output are parsed with `JSON.parse` in a try block; a parse failure is a `FAILED` line.
Secrets and personal data: Not applicable: the lines hold only the step, the failure and the version.
Dependency changes: Not applicable: no package change.

### Tests and review
`tests/surface/install-smoke.test.ts` adds acceptance 1 of the card: twelve failing checks, and a SKILL.md directory and a config directory from R3 decision 2, each with its line and the exact started steps. The fixture of T1-INSTALL-GIT-DEP adds the three new calls; its call list and three start rows change as the card states.
Failure cases: a package with no templates, each command failure, a missing, broken or directory config, an empty SKILL.md, a SKILL.md directory, a skill folder that is a file and four bad validate outputs have a test. Fourteen of sixteen loosened guards fail a named test on Windows; swallowing every stat error (not only ENOTDIR) fails none; the `isFile` guard fails only on Linux, where a directory has a size.
Evidence and verification limits: the DoD passed on Windows, Node 22.23.1. An offline replay with real `aidlc init` and `validate` passed for the candidate and failed for a copy without skills. The real CI job with the npm registry was not run: it runs on the push to main.

### Risk
Low: the change adds checks to a push-only CI job that is not a required check.
Failure and detection: a broken package now gives a `FAILED` line and exit 1 in the `install-smoke` job.
Rollback and state recovery: revert the commit. The change leaves no state behind.

### Ownership
Card T0-INSTALL-SMOKE-INIT, goal g-20261218105951-d8a47d, issue 1109.

### Docs
No document under docs/ describes the install smoke. The script header, the ci.yml comment and the changelog fragment name the new commands.

## Attempt evidence

Base origin/main bb7a404a. The card cites 1074f338; origin/main changes no path of this card since then. Windows, Node 22.23.1. Changed lines outside the card file: 145 (script 41, test 98, ci.yml 5, fragment 1), budget 145.

| Item | Proof | Result |
|---|---|---|
| 1 | `node --test tests/surface/install-smoke.test.ts`, T0-INSTALL-SMOKE-INIT acceptance 1 | RED on bb7a404a code with the new test: exit 1, row 1 gives `tarball: ok 0.2.0` against `tarball: FAILED template (no .claude/skills/aidlc-loop/SKILL.md)`. Passes on the candidate. Two rows from R3 decision 2. Init writes SKILL.md as a directory: passes on the repair; not RED on Windows, where a directory has size 0. Init writes aidlc.config.json as a directory: RED on 57919b46 (EISDIR thrown, no line), passes on the repair. R3 decision 4 (F2): a new test, init writes `.claude/skills/aidlc-loop` as a file. Windows stats a path through a file as missing, so the test replaces `fs.statSync` (with `syncBuiltinESMExports`) by a stat that throws ENOTDIR when the parent is a file, as Linux does. RED on 9dfd5dc5: ENOTDIR thrown at scripts/install-smoke.ts:91, no line. Passes on the repair. |
| 2 | Same file, T1-INSTALL-GIT-DEP acceptance 2 and 3 | RED on bb7a404a code: both fail (call list; row 1 keys). Pass on the candidate. `git diff origin/main...HEAD -U0 -- tests/` changes the fixture (with its `mkdirSync` import and the shared `ALL` and `without`), the title of acceptance 2, its call list, the three start rows and the deadline row only. |
| 3 | Same file, acceptance 1, 4, 5, 6, 7; ci-shard.test.ts; ci-macos.test.ts | Pass unchanged, in the DoD. |
| 4 | Guard sweep (below), each mutant run alone against the test file | Each of G1 to G12 fails a named test. |
| 5 | Offline replay: scratch runner maps `npm pack` to a placeholder `.tgz`, `npm install` to no command, `npx --no-install aidlc <args>` to `node <package>/bin/aidlc.js <args>`; git real | Candidate as package: `ok 0.2.0` twice, exit 0. `git archive` copy of e319c9e3 without `templates/claude/skills` (node_modules junction, removed after): both lines `FAILED template (no .claude/skills/aidlc-loop/SKILL.md)`, exit 1. Base script with that copy: `ok 0.2.0` twice, exit 0. |
| 6 | ci.yml diff | Comment names `git init -q`, `npx --no-install aidlc init` and `npx --no-install aidlc cards validate --json`; `if`, runners and steps unchanged. |
| 7 | `tests/surface/changelog-fragments.test.ts` | Passes, in the DoD. |
| 8 | `npm run typecheck` | Exit 0, in the DoD. |

Guard sweep, each guard loosened in turn and restored:
- G1 no `git init`: acceptance 2, 3 and card acceptance 1 fail.
- G2 no `aidlc init`: acceptance 2, 3, 5 and card acceptance 1 fail.
- G3 no config file check (ENOENT thrown): card acceptance 1 fails.
- G14 (repair) config checked for existence, not `isFile`: card acceptance 1 fails with EISDIR (config directory row).
- G4 no config parse: card acceptance 1 fails.
- G5 no template existence check (`statSync` throws ENOENT): card acceptance 1 fails.
- G6 no size check: card acceptance 1 fails (an empty SKILL.md).
- G7 no validate call: acceptance 2, 3 and card acceptance 1 fail.
- G8 no blank-output check: card acceptance 1 fails.
- G9 `ok` tested as truthy: card acceptance 1 fails.
- G10 `ok` not tested: card acceptance 1 fails.
- G11 no trim before the blank check: card acceptance 1 fails.
- G12 validate without `--json`: acceptance 2 fails.
- G13 (R3 decision 2 repair) no `isFile` check: equivalent on Windows, where `statSync` gives a directory size 0, so the kept size check fails it. On Linux a directory has size 4096 (WSL `stat -c %s`), so the SKILL.md directory row fails there. Not run on Linux: WSL has no Node, and installing one needs the network. CI runs the file on ubuntu-latest.
- G15 (R3 decision 4 repair) ENOTDIR rethrown (`throw err` for every code): the skill-folder-file test fails.
- G16 (R3 decision 4 repair) every stat error swallowed, not only ENOTDIR: no test fails. An EACCES or EIO stat would tell them apart; no test supplies one, and the budget leaves no line for it.
- Repair input forms. SKILL.md stat: no entry (`undefined`, G5 row), empty file (G6 row), directory (G13 row), non-empty file (acceptance 2). Config stat: no entry (G3 row), directory (G14 row), file that is not JSON (G4 row), JSON file (acceptance 2). ENOTDIR (a path component that is a file) is reported like a missing file. The config sits directly in the install directory, so only the template path can meet it; both checks use the same `statOf`. A stat error other than ENOENT or ENOTDIR (EACCES, EIO) still throws and ends the run; no test covers it.
- Repros: `aidlc review repro` records F1 and F2 with the test file.
