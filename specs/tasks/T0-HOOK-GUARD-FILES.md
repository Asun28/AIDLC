---
id: T0-HOOK-GUARD-FILES
title: "`protect-paths` refuses a session's edit of the files that wire or hold its guards in the main checkout (issue 1551, option A)"
status: todo
branch: T0-HOOK-GUARD-FILES
worktree: D:\wt\AIDLC\T0-HOOK-GUARD-FILES
allow_paths:
  - src/hooks/index.ts
  - tests/surface/guard-files.test.ts
  - tests/surface/hooks.test.ts
  - docs/OPERATIONS.md
  - docs/QUICKSTART.md
  - docs/reliability/bug-properties.json
  - README.md
  - changelog.d/T0-HOOK-GUARD-FILES.md
  - specs/tasks/T0-HOOK-GUARD-FILES.md
dod_command: npm run typecheck && node --test tests/surface/guard-files.test.ts tests/surface/hooks.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/bug-properties.test.ts tests/surface/readme.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN an edit event names `aidlc.config.json`, `.claude/settings.json`, `.claude/settings.local.json`, or a path in `node_modules/aidlc/`, `.git/` or the state directory, of the main checkout, `protect-paths` shall refuse it from every working directory of the repository, except as R3 and R4 state.
  - R2. WHERE the main checkout holds `bin/aidlc-hook.js`, R1 shall also apply to `bin/aidlc-hook.js`, `bin/resolve-entry.js`, `bin/hook-load-failure.js`, `src/hooks/` and `dist/hooks/`.
  - R3. `protect-paths` shall decide on every other path as on 32944f3d. That includes each file of a linked worktree outside the places of R1, and a file directly in `.git/` or `.git/worktrees/<name>/` whose name is letters, digits and `_` and ends in `MSG`.
  - R4. WHILE git answers that it does not track `aidlc.config.json`, or the file cannot be used, an edit of it shall pass as on 32944f3d. IF git names the main checkout but gives no answer about the file, THEN the edit shall be refused.
  - R5. The refusal shall name the file as a JSON string and say what to do, which is a card branch in its worktree or an edit by the owner. It shall replace no refusal of another guard.
  - R6. `docs/OPERATIONS.md` (Hooks), `docs/QUICKSTART.md` (step 4), `README.md` and `changelog.d/T0-HOOK-GUARD-FILES.md` shall state the rule and the first setup. `docs/OPERATIONS.md` shall also say that the repair of a config is one edit: once the config is valid, the next edit is refused.
acceptance:
  - "1. tests/surface/guard-files.test.ts :: `T0-HOOK-GUARD-FILES acceptance 1`, in a real repository with a linked worktree: each file of R1 and R2 is refused with the whole text, from the root, a subdirectory and the worktree. The same files of the worktree pass. A `notebook_path` and a moved state directory are refused. An active fix task keeps its own refusal. [R1] [R2] [R3] [R5] [dod arm 2]"
  - "2. Same file :: `acceptance 2`: in a repository without `bin/aidlc-hook.js` the paths of R2 pass, `src/hooks/` of an application among them. Git's message files, `_local/`, the plan files, `specs/`, `plans/`, `intent/`, `docs/`, skills and `.claude/worktrees/` pass. It passes on the base too. [R2] [R3] [dod arm 2]"
  - "3. Same file :: `acceptance 3`: the config passes when it is absent, and when it is there and not tracked. It is refused when it is tracked, also when it is gone from the working tree, and outside a repository. A tracked config that is not JSON passes. [R4] [dod arm 2]"
  - "4. Same file :: `acceptance 4`: with `.claude` and `src/hooks` links to another directory, their files are refused under both names. [R1] [R2] [dod arm 2]"
  - "5. tests/surface/hooks.test.ts: one test changes, `T0-HOOK-CONFIG-CLOSED-3 acceptance 2`, with its title and the helper `mainDecision`, which `T0-HOOK-CONFIG-NONSTRING acceptance 3` also uses. Under a valid config the edit of the config is now refused; every other cell of its table stays equal. The expectations of the other tests do not change. `docs/reliability/bug-properties.json` names the test by its title and takes the new one. [R1] [R3] [dod arm 2]"
  - "6. Attempt evidence: each mutant alone fails a test of 1 to 5: each entry of the two lists left out; the state directory left out; the sources guarded in every repository, or in none; no message file free; those of a linked worktree not free; the target, or the list, read without its links; the config always refused; the config free when git fails; the config free when it is absent; the worktree root or the working directory in place of the main checkout; the refusal in the first pass. [R1] [R2] [R3] [R4] [R5]"
  - "7. Attempt evidence: `npm run build && npm run bench -- --check` exits 0. The edit event makes 25 file system calls, 8 on the base, and the limit is 33. [R1]"
  - "8. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the texts of R6. [R6] [dod arm 2]"
depends_on: []
budget: 148
tdd: true
sweep: "`git grep -n 'protectPaths(' -- src` on 32944f3d: `legacyDecision` and `decideGuard`. Only `decideGuard` gets the rule, because `unusableConfig` already refuses every edit but the config's own. `git grep -n 'aidlc.config.json' -- .claude templates docs README.md`: QUICKSTART step 4 and the README setup ask for an edit at setup, and both change. Other texts of docs/OPERATIONS.md name a key and its value, not who edits, and stay. The skills `orch` and `aidlc-loop` name no such edit."
forbid:
  - "a change of `protectPaths`, `unusableConfig`, `loadHookConfig` or `aidlc init`"
  - "a refusal of a path that R1 and R2 do not list"
  - "a new configuration key"
non_goals:
  - "command events: issue 1552"
  - "how the main checkout is found: `resolveRepoIdentity` gives it, as for the config that the guards read"
  - "deny rules in the settings files: option B of issue 1551"
doc_sync: "docs/OPERATIONS.md (one table row and one paragraph in Hooks), docs/QUICKSTART.md (step 4) and README.md (one place at setup, one below the guard table). `.claude/` and `templates/` do not change."
---

# T0-HOOK-GUARD-FILES

## Deliverable
Issue 1551, option A. A change of a guard file that git tracks goes through a card branch and its review. The owner changes the others.

## Decision of the owner
On 2026-12-25 the owner approved option A in the session, and with it that sessions no longer edit a valid `aidlc.config.json` in the main checkout. This reverses one accepted decision of card T0-HOOK-CONFIG-CLOSED-3: that a valid config stays open. Its acceptance 2 is the one existing test that changes, and it becomes stricter. The repair of a config that cannot be used stays open.

The orchestrator then asked whether the rule covers every file of R1 and R2 or only `aidlc.config.json`. The owner answered on 2026-12-25T19:41Z: "all files".

## Differences from the trial in the issue
- **`src/hooks/`**: the trial refuses this folder in every repository. In many applications it holds React hooks. R2 limits the guard's sources to a checkout that holds them.
- **First setup**: the trial refuses the config from the start. `aidlc init` writes the file, and QUICKSTART and the README then ask for values. No base holds the file yet, so no card branch can change it. R4 leaves it open until git tracks it. The directory must be a git repository first.
- **Message files**: the trial refuses `.git/COMMIT_EDITMSG` on Windows, and that of a linked worktree everywhere.
- **Links**: the target and each listed file are compared by their real path. So a `node_modules/aidlc` that is a link guards all of its target.

## What changes for users
- A session in the main checkout no longer adds a permission or a hook to `.claude/settings.json` or `.claude/settings.local.json`. The person does that. For the first file a branch in a linked worktree works too.
- `aidlc init` still writes both settings files and the config.
- In the transcripts of two repositories on one computer, none of 28,523 edit events names a file of R1 or R2.

## RED
On 32944f3d with the new tests, acceptance 1, 3 and 4 and the changed test of `hooks.test.ts` fail: the edit passes where the test expects the refusal. Acceptance 2 passes on both sides. It holds the limit of the rule.

## Order
Before issue 1552, which builds on it. It shares `docs/OPERATIONS.md` with T0-SHIP-GITLEAKS, in other paragraphs, so the two run one after the other.

## PR text
Closes #1551

## Attempt evidence
Runs of 2026-12-26 (Windows 11, Node 22) on base 0957089b, and again on 56567449 after the amendment, except the mutants: `src/hooks/index.ts` and `guard-files.test.ts` did not change. The test commit is d8fbf83e.

| Item | Proof | Result |
|---|---|---|
| 1 | `guard-files.test.ts` acceptance 1 | fails on d8fbf83e, passes with the code |
| 2 | `guard-files.test.ts` acceptance 2 | passes on both |
| 3 | `guard-files.test.ts` acceptance 3, with an index that git cannot read for the last sentence of R4 | fails on d8fbf83e, passes with the code |
| 4 | `guard-files.test.ts` acceptance 4 | fails on d8fbf83e, passes with the code |
| 5 | `hooks.test.ts`, `T0-HOOK-CONFIG-CLOSED-3 acceptance 2`; `bug-properties.test.ts` for the title in the index | the first fails on d8fbf83e; both pass with the code and the index row |
| 6 | 40 mutants, each alone, against `guard-files.test.ts` | each fails a test of 1 to 4; the unchanged control passes |
| 7 | `npm run build && npm run bench -- --check` | exit 0; `hook.pre-edit` makes 25 file system calls, 8 on the base |
| 8 | `changelog-fragments.test.ts`; the texts of `docs/OPERATIONS.md`, `docs/QUICKSTART.md`, `README.md` and the changelog entry | passes; the diff holds the rule, the first setup and the repair in one edit |

Guards of the change that need a word: the return before `guardFiles` when an event names no path is `equivalent:`, because without a path no file can match. The check for another drive and the end at a missing drive have a test on Windows only; on Linux every path has one root.
