---
id: T0-CI-ACTION-COMMITS
title: "The workflows of this repository and of `aidlc init` name each action by its full commit (issue 1560)"
status: todo
branch: T0-CI-ACTION-COMMITS
worktree: D:\wt\AIDLC\T0-CI-ACTION-COMMITS
allow_paths:
  - .github/workflows/agent-evals.yml
  - .github/workflows/aidlc-ci.yml
  - .github/workflows/ci.yml
  - .github/workflows/docs-check.yml
  - .github/workflows/security-scanners.yml
  - templates/github/workflows/agent-evals.yml
  - templates/github/workflows/aidlc-ci.yml
  - templates/github/workflows/security-scanners.yml
  - tests/surface/ci-macos.test.ts
  - tests/surface/ci-node24.test.ts
  - tests/surface/ci-shard.test.ts
  - tests/surface/workflow-action-commits.test.ts
  - changelog.d/T0-CI-ACTION-COMMITS.md
  - specs/tasks/T0-CI-ACTION-COMMITS.md
dod_command: npm run typecheck && node --test tests/surface/workflow-action-commits.test.ts tests/surface/ci-macos.test.ts tests/surface/ci-node24.test.ts tests/surface/ci-shard.test.ts tests/surface/workflow-permissions.test.ts tests/surface/install-smoke.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Each `uses:` in `.github/workflows/` and `templates/github/workflows/` shall name the action by its commit of 40 hexadecimal digits, with the release `# v<major>.<minor>.<patch>` as a comment. A `uses:` of a path in the repository is not part of this rule.
  - R2. The 30 lines shall name the commits of the table in Commits.
  - R3. The candidate shall change no other line of the eight workflow files, and each template shall stay byte-equal to the file of the same name in `.github/workflows/`.
  - R4. The three tests that state the steps of ci.yml shall read a commit with the comment `# v7.0.1` as the ref `v7`, so a later release of the same major changes no test. Their expected values stay.
  - R5. `changelog.d/T0-CI-ACTION-COMMITS.md` shall say in one line that the workflows name commits, and that a repository that installs them takes a later release by changing the commit.
acceptance:
  - "1. tests/surface/workflow-action-commits.test.ts :: `T0-CI-ACTION-COMMITS acceptance 1` parses each workflow of the two directories with the `yaml` package, so the spelling of the key and the place of the value do not matter. It fails on a `uses` of another form, and on an action that has two commits or two releases. [R1] [dod arm 2]"
  - "2. In tests/surface/ci-macos.test.ts, tests/surface/ci-node24.test.ts and tests/surface/ci-shard.test.ts only the line of the function `read` changes, and the tests pass. [R4] [dod arm 2]"
  - "3. tests/surface/workflow-permissions.test.ts, install-smoke.test.ts and templates.test.ts pass with no line changed, and so does the full suite in CI. [R3] [dod arm 2]"
  - "4. Attempt evidence: each mutant alone fails the test of 1: a tag in a workflow; a tag in a template; a short commit; no release in the comment; another commit in one file; a quoted tag; another action by a tag in a flow mapping; the same after a local path on one line; a tag on the line after `uses:`; a tag under a key with an escape. [R1]"
  - "5. Reviewer-verified against the diff: the 30 lines have the values of R2, the diff of the eight files holds no other line, and the changelog line states R5. [R2] [R3] [R5]"
depends_on: []
budget: 105
tdd: true
sweep: "On 339c3c3e `git grep -n 'uses: ' -- .github templates` gives 30 lines in eight files, all `@v7`: 14 `actions/checkout`, 12 `actions/setup-node`, 4 `actions/upload-artifact`. `git grep -n 'actions/[a-z-]*@v' -- tests src docs` gives the three tests of R4 and step names in the fixtures of tests/infra/github-ship.test.ts, which stay. No check of `aidlc doctor` and no other file under src/ reads an action ref."
forbid:
  - network
  - credentials
non_goals:
  - "a configuration for Dependabot, and the GitHub setting that refuses an action without a full commit: both are decisions of the owner"
  - "the lock file of option B in the issue"
  - "a later release of an action: each commit is the one that `v7` names today"
  - "a workflow that `aidlc init` installed before: `init` keeps an existing file, and replaces it only with `--force`"
doc_sync: "none: no file under docs/ names the ref of an action"
---

# T0-CI-ACTION-COMMITS

Issue: 1560

## Deliverable
A workflow run executes the action code of a named commit, here and in a repository that installs the templates.

## Commits
Read with `gh api repos/actions/<name>/git/matching-refs/tags/v7` on 2026-12-24. On that day `v7` and the release name the same commit.

| Action | Release | Commit | Lines |
|---|---|---|---|
| `actions/checkout` | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` | 14 |
| `actions/setup-node` | v7.2.0 | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` | 12 |
| `actions/upload-artifact` | v7.0.2 | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | 4 |

## Decisions
- T0-CI-ACTIONS-V7 left out the commit and a test of the ref, because a later major would fail the test. This test checks the form of the ref and not the release, so a later release or major passes it.
- The comment names the full release and not `v7`. A reader then sees which code runs. GitHub says that Dependabot updates such a comment with the commit (changelog of 2022-10-31).
- The tests keep `actions/checkout@v7` in their expected steps. With the commit there, each update would change seven more lines. A new major changes them, as before.

## Effect on a user
- A fix that GitHub publishes under `v7` no longer arrives without a change. The update is one new commit and release for each action, in the workflows and the templates.
- A failed step without a name of its own is shown as `Run actions/checkout@<commit>`.

## RED
On the base the new test fails and lists the 30 lines.

## Order
Run it after T0-COMMAND-TIME-LIMITS and not beside it: both change ci.yml and tests/surface/ci-node24.test.ts. Neither needs the code of the other, so `depends_on` is empty. The two diffs touch at the `bench` job: the prototype of this card applies after that one with `git apply --3way`. It shares no file with T0-INIT-MERGE-INPUTS, T0-HOOK-NESTED-COMMANDS, T0-REVIEWER-ENV-NAMES or T0-AUDIT-LOST-RECORDS.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `T0-CI-ACTION-COMMITS acceptance 1` in tests/surface/workflow-action-commits.test.ts | fails on aa0317c7 with the 30 lines; passes on the candidate |
| 2 | `git diff origin/main -- tests/surface/ci-*.test.ts`; the three files in the DoD | one line changed in each file, the line of `read`; they pass. Each fails when the comments of ci.yml name `v8`, and passes with another commit and release of `v7` |
| 3 | the DoD command | workflow-permissions, install-smoke and templates pass with no line changed. The full suite runs in CI |
| 4 | the ten mutants of item 4, each alone on a copy | each fails the test of 1 |
| 5 | `git diff origin/main -U0 -- .github templates`; `git grep -n 'uses: ' -- .github templates`; `cmp` of the three templates | only `uses:` lines differ: 14 checkout, 12 setup-node and 4 upload-artifact lines with the values of Commits; the templates are byte-equal; the changelog line states R5 |

The commits were read again on 2026-12-25 with `gh api`: in each action's own repository, the tag of the release and `v7` name the commit of the table, and the default branch holds it.

Guards of the new test, each loosened alone on a copy: a commit of any length passes the short commit; a limit of two commits for one action passes the other commit; no end anchor passes text after the release; without the exemption of a local path the test fails on `./local`; a key that no workflow has fails on the check that the workflows use actions. With the guard, each of the first three inputs fails the test, and `./local` passes.
