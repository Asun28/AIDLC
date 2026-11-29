---
id: T0-GIT-PROBE-NO-LOCKS
title: "GitProbe runs git with GIT_OPTIONAL_LOCKS=0, so a status probe takes no optional index lock beside a ship"
status: merged
branch: T0-GIT-PROBE-NO-LOCKS
worktree: D:\wt\AIDLC\T0-GIT-PROBE-NO-LOCKS
allow_paths:
  - src/probes/git.ts
  - tests/infra/git-optional-locks.test.ts
  - changelog.d/T0-GIT-PROBE-NO-LOCKS.md
  - specs/tasks/T0-GIT-PROBE-NO-LOCKS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/git-optional-locks.test.ts tests/infra/git.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/dod-record.test.ts tests/surface/mutants.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `git` method of `GitProbe` (`src/probes/git.ts`), through which `status`, `ignored` and the other read probes run, shall give its runner the inherited environment with `GIT_OPTIONAL_LOCKS` set to `0`, with the argv, `cwd` and `timeoutMs` of main.
  - R2. `changelog.d/T0-GIT-PROBE-NO-LOCKS.md` shall state that a probe no longer takes git's optional index lock and why.
acceptance:
  - 1. `tests/infra/git-optional-locks.test.ts`, new file, with a `GitProbe` over a recording runner. `status(cwd)` and `ignored(cwd)` each make one call whose `options.env['GIT_OPTIONAL_LOCKS']` is `'0'`, also when the inherited value is `1` (set for the test and put back in `finally`), whose `options.env` holds every other inherited key with its value, whose `options.cwd` is the directory given, whose `options.timeoutMs` is 60000, and whose argv is `status --porcelain=v1 --untracked-files=all` and `status --porcelain=v1 --ignored --untracked-files=normal`. RED on main, where `options.env` is undefined. [R1] [dod arm 3]
  - 2. `tests/infra/git.test.ts`, `tests/scenarios/dirty-success.test.ts` and `tests/scenarios/dod-record.test.ts`, whose scripted runners are keyed by the argv, and `tests/surface/mutants.test.ts`, whose runner sets its own git environment, pass unchanged, and `git diff origin/main --stat -- tests/` lists only the new file. [R1] [dod arm 3]
  - 3. The attempt evidence gives, for main and for the candidate, how many of 300 `git add -A` runs in a scratch repository were refused with `Unable to create ... index.lock` while a second process looped `GitProbe.status` on it (reviewer-verified). The counts are observations, not a required baseline: the audit's 49 of 300 was measured with plain `git status` beside the add and 0 of 300 with `git --no-optional-locks status`. [R1]
  - 4. `changelog.d/T0-GIT-PROBE-NO-LOCKS.md` holds one line in the form of `changelog.d/README.md` that states R2 (reviewer-verified against the diff). [R2] [dod arm 3]
  - 5. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 50
tdd: true
diagnosis:
  root_cause: "`GitProbe.status` and `GitProbe.ignored` (`src/probes/git.ts:148`, `:143`) run `git status`, which takes `index.lock` to write back refreshed stat data. The Stop hook runs `status` in the card worktree (`src/hooks/index.ts:662`, since card T0-STOP-JOURNAL), and the github ship maps a refused `git add -A` to `[SHIP-COMMIT-FAIL]` (`src/delivery/github-ship.ts:341`), a final STOP/tool."
  same_class: "`src/review/mutants.ts:38` already passes `--no-optional-locks` for its own reads, through a runner that sets its own `env`; that runner keeps its environment. `removeWorktree` calls the runner directly and stays as it is. `pinCandidate` runs its queries through a wrapper of its own, and its `update-ref` goes through `must` and `git`, so it gets the key too; a ref lock is not an optional lock and is taken as before."
forbid: [network, a change of any git argv]
non_goals:
  - "a second try of `git add -A` in the ship path (issue 613)"
  - "`--no-optional-locks` in the argv: six test files pin the status argv in scripted runners"
hygiene: "Issue 616 (audit of 2026-11-29, index issue 600), accepted by both planners in the environment form. The inherited environment is spread before the key, so `PATH` and the Windows `SystemRoot` reach git as today. No recorded incident: since 2026-11-27, 4 of 12 ships had a Stop event within 5 s of the ship's start."
doc_sync: none
---

# T0-GIT-PROBE-NO-LOCKS

## Deliverable
Issue 616. One environment key on the probe's git calls. A `git status` started by a hook or a command no longer writes the refreshed index back, which removes that source of `index.lock` contention with a ship running beside it.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/git-optional-locks.test.ts tests/infra/git.test.ts tests/scenarios/dirty-success.test.ts tests/scenarios/dod-record.test.ts tests/surface/mutants.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
`GitProbe` now runs git with `GIT_OPTIONAL_LOCKS=0` in the inherited environment. A new test checks the environment that `status` and `ignored` give the runner.

### Why / Intent
Issue 616. A `git status` writes refreshed stat data back to the index and takes `index.lock` for it. A ship that runs `git add -A` at that time is refused and stops with `[SHIP-COMMIT-FAIL]`.

### How / Behaviour
The private `git` method spreads `process.env` and then sets `GIT_OPTIONAL_LOCKS` to `0`. The argv, `cwd` and `timeoutMs` stay as they were. Git still takes every lock that a command needs, for example the ref lock of `update-ref`.

### System impact
Every probe that goes through `git` and `must` gets the key, which includes the Stop hook's status probe. `removeWorktree`, the `noHookOptions` query in `pinCandidate` and the mutants runner keep their own environment.

### Security
No new input, secret or network access. The inherited environment reaches git as before, so `PATH` and `SystemRoot` are unchanged.

### Tests and review
`tests/infra/git-optional-locks.test.ts` checks the key, the inherited keys, the argv, `cwd` and timeout, with the key unset and set to `1`. In a scratch repository, 34 of 300 `git add -A` runs were refused on main and 0 of 300 on the candidate.

### Risk
Low. A status no longer writes the refreshed index, so a later status can repeat the stat refresh. That costs some time on a large tree.

### Ownership
Card T0-GIT-PROBE-NO-LOCKS, goal g-20261129064117-ba91de. The probes layer owns the change.

### Docs
`changelog.d/T0-GIT-PROBE-NO-LOCKS.md` records the change. The card sets `doc_sync: none`.

## Attempt evidence
Build attempt 1. RED receipt `8785af54b0248a5d98b080e968e9430bf0f6cbf7:tests/infra/git-optional-locks.test.ts` (4 of 4 failed at `the runner is given an environment`: `options.env` undefined on main).

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/infra/git-optional-locks.test.ts`, 4 tests: `status` and `ignored`, each with `GIT_OPTIONAL_LOCKS` unset and set to `1` (put back in `finally`) | pass, 4 of 4 (failed at RED) |
| 2 | `tests/infra/git.test.ts`, `tests/scenarios/dirty-success.test.ts`, `tests/scenarios/dod-record.test.ts`, `tests/surface/mutants.test.ts` in the DoD, no line changed; `git diff origin/main --stat -- tests/` lists only `tests/infra/git-optional-locks.test.ts` | pass |
| 3 | 300 `git add -A` runs in a scratch repository of 1000 files, one file changed before each, while a second process looped `GitProbe.status` (scratch scripts `measure.ts`, `looper.ts`; main's probe sources taken with `git archive 4bd673a6`) | main 4bd673a6: 34 of 300 refused with `Unable to create ... index.lock` (323 status runs); candidate: 0 of 300 (331 status runs) |
| 4 | `changelog.d/T0-GIT-PROBE-NO-LOCKS.md`, one line; `tests/surface/changelog-fragments.test.ts` in the DoD | pass |
| 5 | `npm run typecheck`, `npm run check:tree` in the DoD | exit 0 |

Guard sweep (the added environment in `GitProbe.git`, each loosened form run against `tests/infra/git-optional-locks.test.ts`, then restored):

| Loosened form | Result |
|---|---|
| `env: { GIT_OPTIONAL_LOCKS: '0' }` (no inherited keys) | 4 of 4 fail |
| `env: { ...process.env }` (no key) | 4 of 4 fail |
| `env: { GIT_OPTIONAL_LOCKS: '0', ...process.env }` (key before the spread) | 2 of 4 fail (the inherited `1` cases) |
| `env: { ...process.env, GIT_OPTIONAL_LOCKS: '1' }` | 4 of 4 fail |
