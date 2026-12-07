---
id: T1-INIT-HOOK-LOCAL-DOCS
title: README.md and docs/OPERATIONS.md describe the local settings file that aidlc init writes on a repository with no aidlc package, and the four test literals that pin the old sentences pin the new ones
status: merged
branch: T1-INIT-HOOK-LOCAL-DOCS
worktree: D:\wt\AIDLC\T1-INIT-HOOK-LOCAL-DOCS
plan_ref: plans/install-portability.md#7-task-split-dependencies-and-parallel-windows
allow_paths:
  - README.md
  - docs/OPERATIONS.md
  - tests/surface/readme.test.ts
  - tests/surface/init-no-package.test.ts
  - specs/tasks/T1-INIT-HOOK-LOCAL-DOCS.md
dod_command: npm run typecheck && node --test tests/surface/readme.test.ts tests/surface/init-no-package.test.ts tests/infra/init.test.ts tests/surface/prose.test.ts tests/surface/templates.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/hook-lazy.test.ts tests/surface/init-base-ci.test.ts
dod_exit: 0
requirements:
  - R1. The paragraph of docs/OPERATIONS.md that begins `--no-hooks` writes (:15) shall read the text of acceptance detail 1, and `SETUP_SENTENCE` of tests/surface/readme.test.ts (:144) pins that text.
  - R2. The paragraph of docs/OPERATIONS.md that begins `On a repository with no Node package` (:458; it begins `On a repository with no aidlc package` after this card) shall read the text of acceptance detail 2 on one line, still after the paragraph that begins `A PowerShell tool call is under the same rule`, and `paragraph` of tests/surface/init-no-package.test.ts (:541) pins that text.
  - R3. The paragraph of README.md that begins `aidlc init` adds the configuration (:75) shall read the text of acceptance detail 3, and `README_INIT[0]` of tests/surface/readme.test.ts (:132) pins that text.
  - R4. The paragraph of docs/OPERATIONS.md that begins `aidlc init` writes these paths (:17) shall read the text of acceptance detail 4, and the `Setup` row `OPERATIONS_SENTENCES[0]` of tests/surface/readme.test.ts (:137) pins that text.
  - R5. Every other line of the two documents and of the two test files shall stay as it is.
acceptance:
  - 1. `tests/surface/readme.test.ts`, test "T1-INIT-SURFACE acceptance 6: the README section, OPERATIONS Setup and Hooks, and Unreleased carry the exact text" (:166; its name ends with requirement tags of other cards, left out here): the literal `SETUP_SENTENCE` (:144) is the text of acceptance detail 1, the literal `README_INIT[0]` (:132) the text of acceptance detail 3 and the literal `OPERATIONS_SENTENCES[0]` (:137, its `Setup` heading unchanged) the text of acceptance detail 4; the test's own lines and its other literals are unchanged. Fails on main for each of the three new texts. [R1] [R3] [R4] [dod arm 2]
  - 2. `tests/surface/init-no-package.test.ts`, test "T1-INIT-HOOK-PATH acceptance 7: OPERATIONS and the CHANGELOG hold the exact texts" (:540; its name ends with two requirement tags of its own card, left out here): the literal `paragraph` (:541) is the text of acceptance detail 2; the `entry` literal (:546), which is the CHANGELOG entry of T1-INIT-HOOK-PATH, and every other line are unchanged. Fails on main for the new paragraph. [R2] [dod arm 2]
  - 3. tests/infra/init.test.ts (its :166-190 pin the two Setup sentences of the paragraph that begins `init` copies, as adjacent, and the upgrade paragraph), tests/surface/readme.test.ts "T1-INIT-SURFACE acceptance 2" (:147, the Setup path list against `initProject({ target })`), its check that neither document holds `so no guard runs` (:173), "T0-README-PLAIN acceptance 1" (:63) and "T0-README-PLAIN acceptance 2" (:93), tests/surface/ps-guard-wire.test.ts, tests/surface/hook-lazy.test.ts, tests/surface/init-base-ci.test.ts, tests/surface/prose.test.ts and tests/surface/templates.test.ts pass with no line changed. They pass on main and with this card. [R5] [dod arm 2]
  - 4. Each sentence of the four texts holds against src/scaffold/init.ts and src/probes/hook-wiring.ts as T1-INIT-HOOK-LOCAL and T1-HOOK-WIRING-LOCAL left them, and the diff changes only the four paragraphs and the four literals (reviewer-verified against the diff). [R5]
depends_on: [T1-INIT-HOOK-LOCAL, T1-CHANGELOG-FRAGMENTS]
budget: 40
tdd: true
amended: "2026-12-07, by the owner: the paragraph of the first contract (README.md:95, `README_SENTENCES[1]`) no longer exists; PR 522 (T0-README-PLAIN) removed it. The README requirement now targets README.md:75, and R4 adds the Setup sentence on merged files (Codex review of the amendment)."
sweep: "On main at 5d437424. `grep -rnE 'no Node package|per machine|writes the same files|not wired|settings\\.json' tests docs README.md`. The four paragraphs and their pins: docs/OPERATIONS.md:15, pinned by readme.test.ts:144 (`SETUP_SENTENCE`, checked with `includes` inside the section Setup at :172); docs/OPERATIONS.md:458, pinned as one whole line after the PowerShell paragraph by tests/surface/init-no-package.test.ts:541-544; README.md:75, pinned by readme.test.ts:132 (`README_INIT[0]`, checked with `includes` inside the README init section at :167); docs/OPERATIONS.md:17, pinned by readme.test.ts:137 (`OPERATIONS_SENTENCES[0]`, checked with `includes` inside the section Setup at :169). Pins that stay: readme.test.ts:133 (`README_INIT[1]`), :138-142 (the other `OPERATIONS_SENTENCES` rows), :143 (`SETUP_USAGE`), :145 (`CHANGELOG_ENTRY`, the CHANGELOG entry of T1-INIT-SURFACE, a record of that card), :147-156 (the Setup path list against `initProject({ target })`, which passes no `hookEntry`, so it holds no `.claude/settings.local.json`), :173 (neither document may hold `so no guard runs`), :73-91 and :99-102 (the T0-README-PLAIN Removed list, read against README.md only); tests/infra/init.test.ts:166-190 (the Setup sentences of the paragraph at docs/OPERATIONS.md:13, adjacent, and the upgrade paragraph); init-no-package.test.ts:546 (the CHANGELOG entry of T1-INIT-HOOK-PATH, a record of that card). The four old texts are false after T1-INIT-HOOK-LOCAL: `--no-hooks` no longer writes the same files as a plain init on a repository with no aidlc package, the hook entries are no longer in `.claude/settings.json` there, on another machine doctor prints `not wired`, not `FAILED`, and init merges an existing `.claude/settings.local.json` without `--force` (src/scaffold/init.ts:447-455), which the two merge sentences leave out."
forbid:
  - weakening, skipping or deleting a test to go green
  - a change to a test line other than the four literals of acceptance 1 and 2
  - a change to the Setup path list, to `README_INIT[1]`, to the other `OPERATIONS_SENTENCES` rows, to `SETUP_USAGE`, to the Setup sentences of the paragraph that begins `init` copies, or to a CHANGELOG entry; the card changes no byte of CHANGELOG.md
  - the text `so no guard runs` in either document (tests/surface/readme.test.ts:173)
  - a line break inside the paragraph of acceptance detail 2 (the test finds it as one line)
  - a change under src
non_goals:
  - a changelog entry; the fragment changelog.d/T1-INIT-HOOK-LOCAL.md of T1-INIT-HOOK-LOCAL records the behaviour
  - listing `.claude/settings.local.json` in the Setup path list; the test builds that list from an init with no `hookEntry`, which writes no local file, so detail 4 states the file outside the list
  - the `--no-hooks` option description in src/cli/main.ts:446, which still says "write the same files"; a follow-up issue records it, since the card changes nothing under src
  - docs/QUICKSTART.md and the `--profile` text, which T1-INIT-PROFILE writes
  - docs/ARCHITECTURE.md, whose sentence on `hook-wiring.ts` T1-HOOK-WIRING-LOCAL updates; it has no sentence on where init writes hook entries
hygiene: "Line numbers are from main at 5d437424; read them again at PREPARE. Before writing, read src/scaffold/init.ts and src/probes/hook-wiring.ts as merged and check each sentence of the four texts against them; if a sentence does not hold, stop and report, since the texts are fixed in this card. Tests first, in two commits: the first changes the four literals and records the two tests failing on the old document text; the second changes the documents. Revert table, each row a scratch change restored afterwards: each of the four paragraphs put back to its text on main, one at a time (acceptance 1 red three times, once per paragraph of details 1, 3 and 4; acceptance 2 red once). Run `npm test` once before the first review, since other test files read both documents (lesson 2026-11-11 T0-RELEASE-OP-REISSUE)."
---

# T1-INIT-HOOK-LOCAL-DOCS

## Deliverable
The README and the operating guide say where `aidlc init` writes its hook entries on a repository with no aidlc package, which settings files it merges, what `--no-hooks` leaves out, and what `aidlc doctor` prints on a machine where init has not run.

## Why
T1-INIT-HOOK-LOCAL moves the absolute hook command to `.claude/settings.local.json` (owner decision of 2026-11-16). Four paragraphs describe the old placement or leave the local file out, and each is pinned by a test, so the code card would have needed two documents and two test files more than its paths and budget allow. This card changes the four paragraphs and their four pins together. Lesson 2026-11-15 T1-REPLAY-CLEAN: a test that pins a document a card changes is in `allow_paths` with the literal the card may update.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/readme.test.ts tests/surface/init-no-package.test.ts tests/infra/init.test.ts tests/surface/prose.test.ts tests/surface/templates.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/hook-lazy.test.ts tests/surface/init-base-ci.test.ts
```
- Expected exit code: 0
- Assertion: every acceptance test above passes. Arm 1 is the typecheck, arm 2 the test files.

## Acceptance detail

### 1. docs/OPERATIONS.md, in place of the paragraph at :15
`` `--no-hooks` writes the same `permissions.deny` list, merges no hook entry into `.claude/settings.json` and writes no `.claude/settings.local.json`; a hook already in either file stays as it is and keeps running, so a repository with no hooks wired runs no guard, and `aidlc doctor` prints `not wired` on its `hookCommand` line when neither file wires a dispatcher. ``

### 2. docs/OPERATIONS.md, in place of the paragraph at :458
`` On a repository with no aidlc package, neither installed under `node_modules/aidlc` nor named in `package.json` (cards T1-INIT-HOOK-PATH and T1-INIT-HOOK-LOCAL), `aidlc init` without `--no-hooks` writes the hook command as `node "<path>/bin/aidlc-hook.js"`, the absolute path of the CLI that ran it, when that CLI holds `bin/aidlc-hook.js` and its path holds no character the command cannot carry, because `npx --no-install aidlc hook auto` exits 1 there and a hook that exits 1 does not stop a tool call. The path holds on one machine only, so init writes these hook entries to `.claude/settings.local.json`, adds that file to the target's `.gitignore` when no line names it, and removes every aidlc dispatcher entry from `.claude/settings.json`, an absolute one written by an earlier init included; Claude Code reads the hook entries of both files. Each person who works in the repository runs `aidlc init` once: until then no dispatcher is wired on that machine and `aidlc doctor` prints `not wired` on the `hookCommand` line, and after the CLI's checkout moves it prints `FAILED` until `aidlc init` runs again. When init writes any other hook command, it removes an aidlc dispatcher entry left in `.claude/settings.local.json`. ``

### 3. README.md, in place of the paragraph at :75
`` `aidlc init` adds the configuration (`aidlc.config.json`), Claude Code skills, agents and hook settings, the review policy (`REVIEW.md`), CI workflows and planning templates; [Setup](docs/OPERATIONS.md#setup) lists every path. It skips a file that exists unless `--force` is set, and merges `.claude/settings.json`, `.gitignore` and its `CLAUDE.md` section into files that exist. Without `--no-hooks` it also writes or updates `.claude/settings.local.json` in the cases that [Hooks](docs/OPERATIONS.md#hooks) gives. ``

### 4. docs/OPERATIONS.md, in place of the paragraph at :17
`` `aidlc init` writes these paths into the repository, with the default `--cards-dir`. It skips a file that exists unless `--force` is set, and it merges `.claude/settings.json`, `.gitignore` and the `CLAUDE.md` section into a file that exists. In a repository with content and no `package.json` it skips `.github/workflows/aidlc-ci.yml` and `.github/workflows/agent-evals.yml`. Without `--no-hooks` it also writes or updates `.claude/settings.local.json` in the cases that [Hooks](#hooks) gives; the list leaves that file out. ``

Each text is given between double backticks with one space inside them; the document text starts at the first character after that space and ends before the last space.

## PR summary

### What
Four paragraphs now say where `aidlc init` writes its hook entries on a repository with no aidlc package. They name `.claude/settings.local.json`, its `.gitignore` line, and what `aidlc doctor` prints before and after init runs on a machine.

### Why / Intent
T1-INIT-HOOK-LOCAL moved the absolute hook command to `.claude/settings.local.json`. The README and `docs/OPERATIONS.md` still said `.claude/settings.json`, and four test literals pinned the old text. This card changes the four paragraphs and the four literals together; the `--no-hooks` option text in `src/cli/main.ts` is a follow-up issue.

### How / Behaviour
The four texts come word for word from the card. Each sentence was checked against `src/scaffold/init.ts` and `src/probes/hook-wiring.ts` on main before the edit.
Read `tests/surface/readme.test.ts` and `tests/surface/init-no-package.test.ts` first, then `docs/OPERATIONS.md` and `README.md`.

### System impact
Documentation and test literals only. No command, option, exit code, configuration key or stored record changes.
CLI/API/state compatibility: Not applicable: no code changes.
Performance and resource lifetime: Not applicable: no code changes.
Concurrency and locking: Not applicable: no code changes.

### Security
The text tells each person to run `aidlc init` once per machine, because no guard runs before that. It names the `not wired` and `FAILED` doctor lines that show this state.
Permissions and trust boundaries: Not applicable: no code changes.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: the text holds no secret or personal data.
Dependency changes: Not applicable: no package changes.

### Tests and review
Two existing tests pin the new texts: T1-INIT-SURFACE acceptance 6 and T1-INIT-HOOK-PATH acceptance 7. Each failed on the old text and passes on the new text.
Failure cases: Each paragraph put back to its main text alone makes its test fail (revert table in Attempt evidence).
Evidence and verification limits: The DoD result and the full `npm test` run are in Attempt evidence. The build was not run locally; CI runs it.

### Risk
Low: the change touches two documents and four test literals.
Failure and detection: A wrong sentence misleads a reader; the two pinned tests fail when a paragraph drifts.
Rollback and state recovery: Revert the commit. No stored state changes.

### Ownership
Card T1-INIT-HOOK-LOCAL-DOCS, goal g-20261207101507-008978, plan `plans/install-portability.md` section 7.

### Docs
`README.md` (init paragraph) and `docs/OPERATIONS.md` (Setup and Hooks). No changelog fragment: `changelog.d/T1-INIT-HOOK-LOCAL.md` records the behaviour.

## Attempt evidence

RED receipt: commit ee2cfea6 (test literals only), `node --test tests/surface/readme.test.ts tests/surface/init-no-package.test.ts`: tests 72, pass 66, fail 2: T1-INIT-SURFACE acceptance 6 and T1-INIT-HOOK-PATH acceptance 7, each on the new literal.

Budget: 16 added plus deleted lines outside the card file (budget 40).

Source check before writing (main at 8ec31a09): every sentence of details 1 to 4 holds against `src/scaffold/init.ts` (`resolveHookCommand`, `mergeSettings`, `ignore`, `NODE_WORKFLOWS`), `src/probes/hook-wiring.ts` (`hookWiringReport`) and `src/cli/main.ts` (`hookEntry` passed only when `bin/aidlc-hook.js` exists). The card sweep grep was run again on 8ec31a09: no other test pins the four old texts.

| Acceptance | Proof | Result |
|---|---|---|
| 1 | readme.test.ts T1-INIT-SURFACE acceptance 6 | pass (DoD exit 0: typecheck arm tests 237, pass 237; test arm tests 284, pass 280, fail 0, skipped 4) |
| 2 | init-no-package.test.ts T1-INIT-HOOK-PATH acceptance 7 | pass (DoD exit 0: typecheck arm tests 237, pass 237; test arm tests 284, pass 280, fail 0, skipped 4) |
| 3 | the other DoD test files and tests, no line changed | pass (DoD exit 0: typecheck arm tests 237, pass 237; test arm tests 284, pass 280, fail 0, skipped 4) |
| 4 | source check above; `git diff origin/main` changes four document lines and four test lines | reviewer-verified |

Revert table (each paragraph put back to its main text alone, `node --test tests/surface/readme.test.ts tests/surface/init-no-package.test.ts`, restored):

| Paragraph | Result |
|---|---|
| Detail 1, OPERATIONS `--no-hooks` | red: T1-INIT-SURFACE acceptance 6 |
| Detail 2, OPERATIONS no aidlc package | red: T1-INIT-HOOK-PATH acceptance 7 |
| Detail 3, README init | red: T1-INIT-SURFACE acceptance 6 |
| Detail 4, OPERATIONS Setup | red: T1-INIT-SURFACE acceptance 6 |

Guard sweep: equivalent: the card adds no guard; it changes text and string literals only.

Full suite (`npm test` on 0c2435fd, once before review): tests 7657, pass 7610, fail 1, skipped 46. The one failure is the file `tests/surface/review-bench.test.ts` as a whole after 208 s, with every subtest listed as passed; the file reads neither changed document. Run alone on the same commit it passed: tests 38, pass 38, fail 0.
