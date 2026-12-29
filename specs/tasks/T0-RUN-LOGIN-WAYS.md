---
id: T0-RUN-LOGIN-WAYS
title: "`aidlc run` closes two of the four ways to a GitHub login that its implementer still has: `GH_HOST` and the authorization header of a git setting (issue 1650)"
status: todo
branch: T0-RUN-LOGIN-WAYS
worktree: D:\wt\AIDLC\T0-RUN-LOGIN-WAYS
allow_paths:
  - src/core/env-name.ts
  - tests/infra/implementer-env.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-RUN-LOGIN-WAYS.md
  - specs/tasks/T0-RUN-LOGIN-WAYS.md
dod_command: npm run typecheck && node --test tests/infra/implementer-env.test.ts tests/infra/env-name.test.ts tests/surface/providers.test.ts tests/scenarios/run-driver.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The environment that `implementerEnv` gives shall hold no `GH_HOST`, in any letter case.
  - R2. In that environment git shall read an empty `http.extraHeader` for each address below https://github.com/, WHERE a setting of any file gives a header for every address or for https://github.com. The other settings of the host stay.
  - R3. The section on `aidlc run` in `docs/OPERATIONS.md` shall state R1, R2 and the ways that stay open, and `changelog.d/T0-RUN-LOGIN-WAYS.md` shall state the change for a user.
acceptance:
  - "1. tests/infra/implementer-env.test.ts :: `GH_HOST goes in any letter case`. [R1] [dod arm 2]"
  - "2. Same file :: `git reads the authorization header of the host for the host, and an empty one for the implementer`, with the real git: a setting for every address, one for https://github.com, and one in the configuration of the repository. The header of the test is a fixed text. [R2] [dod arm 2]"
  - "3. The two older tests of that file that count the settings of git now expect one more. No other line of an older test changes. [R2] [dod arm 2]"
  - "4. Attempt evidence: each of five mutants alone fails test 1, 2 or 3: `GH_HOST` stays, the filter reads one letter case or takes `GH_HOSTS` too, the header setting is left out or is set for every address. [R1] [R2]"
  - "5. Attempt evidence: `header.mjs` of the lane folder shows with a fake login and a server on the same computer that git sends no header after an empty setting of the same host, and still sends one that is set for one repository. [R2]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R3. [R3] [dod arm 2]"
depends_on: []
budget: 60
tdd: true
sweep: "`implementerEnv` in src/core/env-name.ts builds the environment; only `runProviderFor` in src/cli/main.ts calls it. The numbered settings of git come after every file, so they win."
forbid:
  - "a change of `withoutSecrets`, which also serves the reviewers"
  - "a new variable or a sandbox"
non_goals:
  - "a login in `.netrc`: git has no setting that turns the file off, and another home folder would take the login of the model away"
  - "a login in the address of a remote or in `url.<address>.insteadOf`"
  - "a header for another host, or for a longer address below https://github.com/, such as one organization or one repository"
  - "a command of the implementer that sets a variable back, and `gh auth token`"
doc_sync: "docs/OPERATIONS.md (R3)."
---

# T0-RUN-LOGIN-WAYS

## Deliverable
Two ways in which the implementer of `aidlc run` still reaches a login for GitHub, without a command that sets a variable back, are closed: `GH_HOST`, and an authorization header that a git setting gives for every address or for https://github.com. The ways of `non_goals` stay open.

## Decisions
- `GH_HOST` goes also when it names a GitHub Enterprise Server. Without a login `gh` cannot read there either, and `AIDLC_READ_TOKEN` is for github.com.
- The empty header is set for https://github.com alone. Git ignores a setting for every address when a file has one for the host.
- `.netrc` and addresses stay limits. The issue names no setting that turns them off, and none was found.

## RED
On the base, tests 1 and 2 fail: `GH_HOST` stays, and git reads the header.

## PR text
`Closes #1650`, with one sentence that names the ways that stay open: `.netrc`, a login in an address, and a header for a longer address or another host.

## Attempt evidence
Measured on Windows 11 with git 2.56.1.

| Item | Proof | Result |
|---|---|---|
| 1 | `GH_HOST goes in any letter case` of tests/infra/implementer-env.test.ts | fails on the base, passes on the candidate |
| 2 | `git reads the authorization header of the host for the host, and an empty one for the implementer` of the same file | fails on the base, passes on the candidate: the three places, and each with a `GIT_CONFIG_COUNT` of -2 |
| 3 | the two older tests of the file | one number changes in each: 2 to 3, and 3 to 4 |
| 4 | each mutant alone on its own copy, with a green control | the five mutants of the item fail test 1, 2 or 3 (list below) |
| 5 | `node header.mjs` in the lane folder, with a fake login and a server on the same computer | after an empty setting of the same host git sends no header of a setting for every address or for the host; it still sends one that is set for one repository |
| 6 | tests/surface/changelog-fragments.test.ts, and the texts in docs/OPERATIONS.md and changelog.d/ | passes; the texts are for the reviewer |

Guard sweep, each form alone:
- the filter of `GH_HOST`: left out, one letter case, without `$` (takes `GH_HOSTS`), without `^` (takes `OLD_GH_HOST`): test 1 fails.
- the header setting: left out: test 2 and both tests of item 3 fail; set for every address: test 2 fails.
- the lower bound of the first number, 0: left out, or -1: test 2 fails. Without it a `GIT_CONFIG_COUNT` of -2 gave a count of 0, and git read the header of the host. Git refuses a count that is no number, before and after the change.
- the count: without the settings of the user, or one less: test 3 fails.
