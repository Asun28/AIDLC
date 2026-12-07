---
id: T0-INIT-NO-HOOKS-HELP
title: "aidlc init --help describes --no-hooks as docs/OPERATIONS.md Setup does (issue 864)"
status: merged
branch: T0-INIT-NO-HOOKS-HELP
worktree: D:\wt\AIDLC\T0-INIT-NO-HOOKS-HELP
allow_paths:
  - src/cli/main.ts
  - tests/surface/readme.test.ts
  - changelog.d/T0-INIT-NO-HOOKS-HELP.md
  - specs/tasks/T0-INIT-NO-HOOKS-HELP.md
dod_command: npm run typecheck && node --test tests/surface/readme.test.ts tests/surface/doc-claims.test.ts tests/surface/release-version.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/enum-once.test.ts tests/surface/bench.test.ts tests/infra/init.test.ts tests/surface/init-no-package.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7" tests/surface/review-bench.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `aidlc init --help` shall describe `--no-hooks` as `write the same permissions.deny list, merge no hook entry into .claude/settings.json and write no .claude/settings.local.json`.
  - R2. The `--no-hooks` option shall keep its name and its effect on `aidlc init`, as on main.
  - R3. `changelog.d/T0-INIT-NO-HOOKS-HELP.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/readme.test.ts`, new test `T0-INIT-NO-HOOKS-HELP acceptance 1`. `initCli('init', '--help')` exits 0, and its stdout, each whitespace run made one space, holds `--no-hooks`, then exactly the R1 text, then `-h, --help`. RED on main. [R1] [dod arm 2]
  - 2. Every other test that the DoD selects passes with no line changed, among them the `--no-hooks` tests of `tests/infra/init.test.ts` (:238-275) and `tests/surface/init-no-package.test.ts` (:346), and `SETUP_SENTENCE` (`readme.test.ts:149`). [R2] [dod arm 2] [dod arm 3]
  - 3. The fragment of R3 states the deliverable (reviewer-verified against the diff); `tests/surface/changelog-fragments.test.ts` passes. [R3] [dod arm 2]
depends_on: []
budget: 20
tdd: true
diagnosis:
  root_cause: "Since T1-INIT-HOOK-LOCAL, a plain init on a repository with no aidlc package writes `.claude/settings.local.json` and `--no-hooks` does not (src/scaffold/init.ts:454-461, :485-490), but the option text at src/cli/main.ts:448 (issue 864 cites :446) still says `--no-hooks` writes the same files."
  same_class: "T1-INIT-HOOK-LOCAL-DOCS (PR 874) corrected README.md:75 and docs/OPERATIONS.md:9, :15, :19. `git grep -n settings src/cli/main.ts` finds only :448."
sweep: "Main a230896a. Target text: OPERATIONS.md:15, pinned whole as `SETUP_SENTENCE` (readme.test.ts:149). Help readers: readme.test.ts:275-289 runs `init --help` from QUICKSTART and checks the usage line and option names, not descriptions; no test reads the `--no-hooks` description. Commander wraps the description at 80 columns, so the pin compares with whitespace runs made one space. Readers of main.ts text outside check:tree: doc-claims.test.ts:24, release-version.test.ts:44, cli-cwd-paths.test.ts:772, enum-once.test.ts:78; whole-tree readers outside check:tree: bench.test.ts (tests) and review-bench.test.ts acceptance 7 (src); all in the DoD. Estimate: main.ts 2, readme.test.ts 8, changelog 1; 11."
non_goals:
  - "the rest of the Setup sentence (a hook already in either file keeps running): not in the help text, as on main"
  - "README.md and docs/OPERATIONS.md: already correct since PR 874"
hygiene: "Lessons (twenty newest, 2026-12-08): rerun the sweep greps at PREPARE (T1-SHIP-PUBLISH); pin the whole option text up to the next option, as T0-DONE-GOAL-TERMINAL (older) pins a complete result. T0-CLI-PROTOCOLS-REVIEW and T0-CLI-PROTOCOLS-TAKEOVER also change src/cli/main.ts, so orch runs this card apart from them. DoD tests on main, without typecheck: 57 s for the readme, doc and init files, 48 s for bench.test.ts."
---

# T0-INIT-NO-HOOKS-HELP

From issue 864.

## Deliverable
`aidlc init --help` describes `--no-hooks` with the words of docs/OPERATIONS.md Setup, and a test pins that text.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/readme.test.ts tests/surface/doc-claims.test.ts tests/surface/release-version.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/enum-once.test.ts tests/surface/bench.test.ts tests/infra/init.test.ts tests/surface/init-no-package.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T1-REVIEW-BENCH acceptance 7" tests/surface/review-bench.test.ts
```
- Expected exit code: 0
- Assertion: item 1 fails on main and passes after; every other DoD test passes.

## PR summary

### What
`aidlc init --help` now describes `--no-hooks` with the words of docs/OPERATIONS.md Setup. Before: `write the same files and deny list and merge no hook entry into .claude/settings.json`. After: `write the same permissions.deny list, merge no hook entry into .claude/settings.json and write no .claude/settings.local.json`.

### Why / Intent
Issue 864. Since T1-INIT-HOOK-LOCAL, a plain init can write `.claude/settings.local.json` and `--no-hooks` does not. The old help text said `--no-hooks` writes the same files, which is not true.

### How / Behaviour
Only the option description string in `src/cli/main.ts` changes. The option name and its effect stay as on main.
CLI/API/state compatibility: no option, exit code, configuration key or stored record changes.

### System impact
Users of `aidlc init --help` see the corrected text. Nothing else changes.
Performance and resource lifetime: Not applicable: a string change.
Concurrency and locking: Not applicable: a string change.

### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output beyond the help text.
Dependency changes: Not applicable: none.

### Tests and review
A new test in `tests/surface/readme.test.ts` runs `bin/aidlc.js init --help` and pins the whole `--no-hooks` description up to `-h, --help`. It compares with whitespace runs made one space, because Commander wraps the help at 80 columns.
Failure cases: the old text fails the test (RED commit ea6ec00a).
Evidence and verification limits: the DoD command passed in the card worktree on Windows. The full suite runs in CI.

### Risk
Low. Only help text changes.
Failure and detection: a wrong text fails the new test.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T0-INIT-NO-HOOKS-HELP, goal g-20261207204609-48334c, issue 864.

### Docs
Not applicable: README.md and docs/OPERATIONS.md are already correct since PR 874.

## Attempt evidence

RED: commit ea6ec00a holds the new test alone; on base 24693eb5 it failed by assertion, the help held `--no-hooks write the same files and deny list ...`.

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/readme.test.ts` `T0-INIT-NO-HOOKS-HELP acceptance 1` | RED on base, pass on candidate |
| 2 | every other test of the DoD, no line changed (init.test.ts :238-275, init-no-package.test.ts :346, `SETUP_SENTENCE`) | pass (DoD) |
| 3 | `changelog.d/T0-INIT-NO-HOOKS-HELP.md`; `tests/surface/changelog-fragments.test.ts` | pass (DoD) |

Guard sweep: the change adds no guard (one description string). The test adds no guard to sweep.
