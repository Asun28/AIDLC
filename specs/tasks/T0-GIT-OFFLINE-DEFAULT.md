---
id: T0-GIT-OFFLINE-DEFAULT
title: "`GitProbe` reads offline by default, and a counted list holds the direct git calls (issue 1646)"
status: merged
branch: T0-GIT-OFFLINE-DEFAULT
worktree: D:\wt\AIDLC\T0-GIT-OFFLINE-DEFAULT
allow_paths:
  - src/probes/git.ts
  - src/cli/main.ts
  - tests/infra/git-optional-locks.test.ts
  - tests/infra/git.test.ts
  - tests/surface/convention-checks.test.ts
  - changelog.d/T0-GIT-OFFLINE-DEFAULT.md
  - specs/tasks/T0-GIT-OFFLINE-DEFAULT.md
sweep: "`fetchBase` is the only method of `GitProbe` whose call through `GitProbe.git` needs the remote. The `git worktree add` of `src/probes/git.ts` runs outside that method and stays as it is. The copies of the setting are in `src/probes/git.ts` (4) and `src/cli/main.ts` (1)."
dod_command: npm run typecheck && node --test tests/infra/git-optional-locks.test.ts tests/infra/git.test.ts tests/infra/base-sync.test.ts tests/surface/convention-checks.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Each git call of the shared method `GitProbe.git` shall carry `GIT_NO_LAZY_FETCH=1` and an empty `GIT_ALLOW_PROTOCOL`, except the one of `fetchBase`.
  - R2. WHEN a read of `GitProbe` needs an object that the clone lacks, the read shall give its existing answer for a failed read and shall not reach a remote.
  - R3. The convention check shall fail when a file of `src`, `scripts`, `bench` or `eval` has another number of direct git calls without the setting than its list names. A direct git call is a call expression whose first argument is the string literal `git`, or whose second argument is that literal with a third after it. The call carries the setting when the `env` object literal of a later argument gives both variables their value of R1, and no later spread or computed name can replace them. A helper that starts no command is exempt by file and name.
  - R4. The copies of the setting that R1 makes redundant in `src/probes/git.ts` and `src/cli/main.ts` shall be removed.
acceptance:
  - 1. tests/infra/git-optional-locks.test.ts :: every read carries both settings and `fetchBase` carries neither [R1] [dod arm 2]
  - 2. tests/infra/git.test.ts :: the partial-clone rows pass without a wrapper [R2] [R4] [dod arm 2]
  - 3. tests/surface/convention-checks.test.ts :: a new direct call fails, and so does a list number that is too high [R3] [dod arm 2]
  - 4. Typecheck and tree checks pass. [R1] [dod arm 1]
  - 5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the fragment states the change in one line. [R1] [dod arm 2]
depends_on: []
budget: 100
tdd: true
non_goals:
  - The direct git calls of today stay as they are; later cards lower the numbers.
  - A git command whose name stands in a variable is not counted.
  - The check reads argument positions and resolves no value. It does not see a git start in spread arguments, `.apply`, `.bind`, `.call` without an argument list, or a shell command string such as `execSync('git status')`. Today the four folders hold no such start.
  - A new call of a local helper that starts git is not counted; the git call inside the helper is.
  - A setting that the definition of R3 does not read, such as one in a nested spread, a constant or a wrapper, counts as missing.
  - A call with `git` at these positions that starts no command counts until the exempt list names its file and name.
---

# T0-GIT-OFFLINE-DEFAULT

## Deliverable
A new read through `GitProbe` cannot fetch. Start from the trial diff of issue 1646 (67 lines, applies on 5ab6c8c6). The trial did not run on Windows or on git 2.45 or later; the lane runs on git 2.56.1. Count the list of R3 again on the base.
