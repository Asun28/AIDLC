---
id: T0-RUN-WITHOUT-LOGIN
title: "`aidlc run` starts its implementer without a login for GitHub, and `AIDLC_READ_TOKEN` can give it read access (issue 1635)"
status: todo
allow_paths:
  - src/cli/main.ts
  - src/core/env-name.ts
  - tests/infra/env-name.test.ts
  - tests/infra/implementer-env.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-RUN-WITHOUT-LOGIN.md
  - specs/tasks/T0-RUN-WITHOUT-LOGIN.md
dod_command: npm run typecheck && node --test tests/infra/implementer-env.test.ts tests/infra/env-name.test.ts tests/surface/providers.test.ts tests/scenarios/run-driver.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc run` starts its provider, the environment of the provider shall hold what `withoutSecrets` keeps of the process environment and of the variables of the request, `AIDLC_STATE_DIR`, `AIDLC_RUN_NO_SHIP=1` and `AIDLC_SESSION`.
  - R2. In that environment git shall find no credential helper of the host, also none that is set for one address, no askpass program, no prompt and no SSH, and shall keep the other settings that the host gives with `GIT_CONFIG_COUNT`.
  - R3. In that environment `GH_CONFIG_DIR` shall name `no-gh-login` in the state directory.
  - R4. WHERE `AIDLC_READ_TOKEN` has a value, `GH_TOKEN` shall hold that value and git shall use the helper of `gh` for https://github.com. `AIDLC_READ_TOKEN` itself shall not reach the provider. Without a value git shall get no helper of `gh`.
  - R5. The section on `aidlc run` in `docs/OPERATIONS.md` shall state R1 to R4 and their limits, and `changelog.d/T0-RUN-WITHOUT-LOGIN.md` shall state the change for a user.
acceptance:
  - "1. tests/infra/implementer-env.test.ts :: `the tokens go, the model login and the git settings of the host stay, and gh finds no login`. [R1] [R2] [R3] [dod arm 2]"
  - "2. Same file :: `AIDLC_READ_TOKEN is the one GitHub token the implementer gets`. [R4] [dod arm 2]"
  - "3. Same file :: `aidlc run starts the implementer in this environment, also when a request brings variables of its own`. [R1] [R3] [dod arm 2]"
  - "4. Same file :: `git finds the login of the host for the host, and none for the implementer`, with the real git: a helper, a helper of one address and an askpass program. The helpers and the program of the test print a fixed text. [R2] [dod arm 2]"
  - "5. tests/infra/env-name.test.ts passes with the new name in the map of `ENV_NAMES`; the other tests of the DoD pass unchanged. [R1] [R4] [dod arm 2]"
  - "6. Attempt evidence: each mutant of `mut-1635.mjs` alone fails a test of 1 to 4. [R1] [R2] [R3] [R4]"
  - "7. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R5. [R5] [dod arm 2]"
depends_on: []
budget: 95
tdd: true
sweep: "`runProviderFor` has one caller in src, the command `run`, and passes its runner to `ClaudeCodeProvider`. `ClaudeCodeProvider.complete` puts `process.env` below the variables of a request (src/providers/claude-code.ts:57), and only `src/evals/runner.ts` gives such variables today. So the new environment is made from both."
forbid:
  - "a change of `withoutSecrets` or of the environment of a reviewer"
  - "a test that reads or prints a login of the computer it runs on"
  - "a text that calls this a sandbox"
non_goals:
  - "the lanes of `aidlc orch`: they are agents of the owner's session (issues 1556 and 527)"
  - "a boundary for files and network around the implementer (option B of the issue)"
  - "the provider of the evals and of the bench"
doc_sync: "docs/OPERATIONS.md, one paragraph after the first one on `aidlc run`."
---

# T0-RUN-WITHOUT-LOGIN

Issue: 1635

## Deliverable
The implementer of `aidlc run` can write code and record its work, and holds no login with which it could push or merge.

## Decisions
- The environment is always this one, not only when `AIDLC_READ_TOKEN` is set. Decided on 2026-12-28 by Codex and the orchestrator under the owner's delegation of that day.
- Git gets the helper of `gh` only together with the read token. With an empty configuration folder that helper still gives git the login from the key ring of the system.
- A repository that needs a login to be read needs `AIDLC_READ_TOKEN`. A public one does not.

## RED
On the base `src/core/env-name.ts` has no `implementerEnv`. The RED commit holds the tests and an `implementerEnv` that returns a copy of its base, so each test of `implementer-env.test.ts` fails on an assertion.

## Draft
The whole change exists, tests and texts in. Checked on Windows 11 with the logins of a real computer, by yes or no and without a value: git finds no password, `gh auth status` exits 1, git over SSH fails, and a public repository can be read over HTTPS.

## Not proven
macOS, and a real run of `aidlc run` in a private repository.

## Attempt evidence
RED commit 0eb8de6c: the four tests of `implementer-env.test.ts` and the `ENV_NAMES` test fail on an assertion.

| Item | Proof | Result |
|---|---|---|
| 1 | `implementer-env.test.ts`, first test | pass |
| 2 | `implementer-env.test.ts`, second test, with the address of the helper and the count | pass |
| 3 | `implementer-env.test.ts`, third test, with a made-up process environment and an empty `AIDLC_READ_TOKEN` | pass |
| 4 | `implementer-env.test.ts`, fourth test, with the real git, which must refuse for want of a login; also a helper given with `git -c` (`GIT_CONFIG_PARAMETERS`), and a host that sets no count of git settings | pass |
| 5 | `env-name.test.ts`, `providers.test.ts`, `run-driver.test.ts` | pass |
| 6 | `mut-1635.mjs`: 11 mutants, and six more: `GIT_CONFIG_PARAMETERS` stays, an absent count gives no number, the count is not raised, the count is one too low, another address for the `gh` helper, a setting that git refuses | 17 of 17 fail a test |
| 7 | `changelog-fragments.test.ts`; the texts of R5 are for the reviewer | pass |

Guard sweep: `token ?` of the `gh` helper (mutant "gh helper always"), `?? 0` (mutant "an absent count"): each fails a test. `token ?` of `GH_TOKEN` is equivalent: always on, it gives the value undefined, and Node starts a process without such a variable.

## PR text
Closes #1635
