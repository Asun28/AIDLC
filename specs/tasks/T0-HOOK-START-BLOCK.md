---
id: T0-HOOK-START-BLOCK
title: "T0-HOOK-START-BLOCK: A PreToolUse dispatcher that cannot start blocks the tool call"
status: merged
branch: T0-HOOK-START-BLOCK
worktree: D:\wt\AIDLC\T0-HOOK-START-BLOCK
allow_paths:
  - .claude/settings.json
  - templates/claude/settings.json
  - src/scaffold/init.ts
  - tests/surface/templates.test.ts
  - tests/surface/init-no-package.test.ts
  - tests/surface/notebook-edit-guards.test.ts
  - tests/surface/ps-guard-wire.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-HOOK-START-BLOCK.md
  - specs/tasks/T0-HOOK-START-BLOCK.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/init-no-package.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/ps-guard-wire.test.ts tests/infra/init.test.ts tests/infra/init-cli-path.test.ts tests/surface/hook-command-root.test.ts tests/surface/hook-wiring-local.test.ts tests/surface/settings-deny.test.ts tests/surface/init-base-ci.test.ts tests/surface/doc-claims.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/hook-name.test.ts tests/surface/ps-guard-read.test.ts tests/surface/command-lines.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T0-BUILD-ATOMIC acceptance 5|T1-REVIEW-BENCH acceptance 7" tests/infra/build-atomic.test.ts tests/surface/review-bench.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The `PreToolUse` dispatcher handler of `templates/claude/settings.json` and of `.claude/settings.json` shall carry `"onFailure": "block"`.
  - R2. No `Stop` or `UserPromptSubmit` handler of either settings file shall carry `onFailure`.
  - R3. When `aidlc init` keeps a `PreToolUse` dispatcher whose command equals the one it writes, in `.claude/settings.json` or `.claude/settings.local.json`, it shall set `onFailure` of that handler to `block`.
  - R4. When `aidlc init` runs again on its own output, it shall change no byte of either settings file.
  - R5. `aidlc init` shall keep foreign handlers, the other keys of a kept handler, the `Stop` and `UserPromptSubmit` handlers and the `--no-hooks` result as on main.
  - R6. `docs/OPERATIONS.md`, Hooks, shall state (a) to (e) of section Docs.
  - R7. `changelog.d/T0-HOOK-START-BLOCK.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/templates.test.ts`, new test `T0-HOOK-START-BLOCK acceptance 1`. For each of the two settings files, the `onFailure` values of the handlers by event deep-equal `{ PreToolUse: ['block'], Stop: [undefined], UserPromptSubmit: [undefined] }`. RED on main. [R1] [R2] [dod arm 2]
  - 2. `tests/surface/init-no-package.test.ts`, new test `T0-HOOK-START-BLOCK acceptance 2`, two rows. Shared file: `PreToolUse` holds `gate-a` and an npx dispatcher with `timeout: 30`, `Stop` an npx dispatcher; after `initProject({ target })` the dispatcher gains `onFailure: 'block'` and keeps `timeout`, `gate-a` and `Stop` are unchanged. RED on main. [R3] [R5] [dod arm 2]
  - 3. Same test, local file: a `settings.local.json` whose `PreToolUse` holds the absolute dispatcher; after `initProject({ target, hookEntry })` that handler gains `onFailure: 'block'`. In each row a second `initProject` changes no byte. RED on main. [R3] [R4] [dod arm 2]
  - 4. The expected `PreToolUse` dispatcher written by `init` gains `onFailure: 'block'` in `init-no-package.test.ts` :74-75 (`wiredHooks`), :175 (that event only), :200, :211 and :244, `notebook-edit-guards.test.ts` :376 and :386, and `ps-guard-wire.test.ts` :101, :110 and :123. No other line of an existing test changes. [R3] [dod arm 2]
  - 5. Every other test of the DoD passes with no line changed, among them `T1-INIT-HOOK-LOCAL acceptance 5` (`init-no-package.test.ts` :346, `--no-hooks` leaves both files as they were), `mirror.test.ts` (:65, the two settings files differ only by the hook command) and the `--no-hooks` tests of `tests/infra/init.test.ts` (:238-275). [R1] [R5] [dod arm 2] [dod arm 3]
  - 6. Attempt evidence, on the installed Claude Code (its version recorded, 2.1.332 or later) with Git Bash as the hook shell (recorded, since a Windows client without Git Bash blocks a shell-form hook either way), in a scratch project outside the repository: with a `PreToolUse` handler `node "<scratch>/missing.js"` and `"onFailure": "block"`, a Bash call that writes a marker file is blocked and the file is absent. The same handler without the key lets the call run and the file exists. [R1]
  - 7. Doc text (reviewer-verified against the diff). `docs/OPERATIONS.md` makes statements (a) to (e) of section Docs. [R6]
  - 8. The fragment of R7 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R7] [dod arm 2]
depends_on: []
budget: 90
tdd: true
sweep: "Main 572bd022 (no cited file changed since 24693eb5). init.ts: `HookEntry` :254 types a handler as `{ type, command }`; `settleDispatcher` :389-407 keeps a dispatcher of the home matcher whose command equals the incoming one as it is (:396-397), else pushes the template handler (:402-404); `mergeSettings` :450-495 settles the shared file (:480) and the local file (:487) through it; `--no-hooks` deletes the incoming hooks (:454), so nothing is settled. Probe on a scratch copy of main (the two settings keys plus `Object.assign` of the incoming handler onto the kept one): 19 of 368 tests in the init and settings files failed, at exactly the lines of acceptance 4; a second probe ran the rows of acceptance 2 and 3, which failed on main and passed on the change. Readers of the touched files: the settings and init tests of the DoD; bench.test.ts T0-CHILDENV-BENCHENV (:158, every .ts file under tests/) and acceptance 5 (:233, src/); review-bench.test.ts acceptance 7 (:419, src/); the check:tree tests (mirror.test.ts :65, readme.test.ts). Docs: Hooks is docs/OPERATIONS.md:423-482, and the new paragraph goes after its last one (:482). 83 test files read OPERATIONS.md. Matching every string literal of 25 or more characters in tests/ against :423-484 finds the files that pin Hooks text: build-atomic.test.ts acceptance 5, command-lines, hook-command-root, hook-git-prefetch, hook-lazy, hook-name, hooks, init-base-ci, init-no-package, notebook-edit-guards, ps-guard-wire and readme; the DoD runs each. The others pin text of other sections, which this card does not change. Hook output: bench/baseline.json gives `outBytes` 0 for hook.pre-bash and hook.pre-edit, so a passing PreToolUse event prints nothing that could fail as invalid JSON. DoD on main, Windows, TEMP in a scratch directory: 135 s. Estimate (added plus deleted): settings files 6, init.ts 4, templates.test.ts 8, init-no-package.test.ts 18 new and 12 changed, notebook-edit-guards.test.ts 4, ps-guard-wire.test.ts 6, OPERATIONS.md 2, changelog 1; 61."
non_goals:
  - "the `args` handler form without a shell (issue 622, alternative A): deferred"
  - "`onFailure` on the `Stop` or `UserPromptSubmit` handler: Claude Code ignores it on `Stop`, and a blocked prompt is not asked for"
  - "a client older than 2.1.332: not tested; the docs say so"
  - "an owner's `onFailure` on a dispatcher that `init` keeps: `init` sets `block`; a handler whose command is no dispatcher spelling is foreign and stays as it is"
  - "`aidlc doctor`: it reads the dispatcher command only, as on main"
hygiene: "Decided under the owner's delegation of 2026-12-08 (fresh Codex proposal in _local/owner-decisions-2026-12-08/codex-answer.md, Fable 5.2 max ruling). From issue 622. The `onFailure` claim: verified in the hooks reference at code.claude.com on 2026-12-08 (command hooks need v2.1.295 or later; a failure is a start failure, an exit code other than 0 or 2, a timeout, or JSON output that cannot be parsed or fails schema validation; plain-text stdout is no failure; `Stop` ignores the key) and in the installed 2.1.337 binary (default `continue`). Not rerun: the issue's experiment on 2.1.332; acceptance 6 reruns it on the installed client. Unverified: a client older than 2.1.295. This session's own `.claude/settings.json` takes effect on the next tool call: write it as one whole valid file, since a broken dispatcher with the key blocks every PreToolUse call. Lessons (twenty newest, 2026-12-08): rerun the sweep greps at PREPARE (T1-SHIP-PUBLISH); compare whole objects, as the edited pins do. Overlap: no todo card names these paths at main 572bd022."
doc_sync: docs/OPERATIONS.md
---

# T0-HOOK-START-BLOCK

From issue 622.

## Deliverable
On Claude Code 2.1.332 or later, a `PreToolUse` dispatcher that cannot start, times out or fails blocks the tool call, in this repository and in every repository `aidlc init` wires.

## Design
The two settings files carry `"onFailure": "block"` after `command` on the `PreToolUse` handler. `HookEntry` types the key. When `settleDispatcher` keeps an existing dispatcher, it copies the keys of the template handler onto it, so a `PreToolUse` dispatcher gains the key and a `Stop` or `UserPromptSubmit` dispatcher, whose template handler has none, stays as it is.

## Docs
A new paragraph after the last paragraph of Hooks in `docs/OPERATIONS.md` states:
- (a) the `PreToolUse` dispatcher of both settings files carries `"onFailure": "block"`, and the supported client is Claude Code 2.1.332 or later;
- (b) on that client a `PreToolUse` dispatcher that cannot start, times out, exits with a code other than 0 or 2, or prints JSON that cannot be parsed or fails schema validation blocks the tool call;
- (c) the `Stop` and `UserPromptSubmit` dispatchers carry no `onFailure`, so a failure of theirs blocks nothing, as before;
- (d) a client older than 2.1.332 is not tested with the key;
- (e) `aidlc init` sets the key on a `PreToolUse` dispatcher it keeps in `.claude/settings.json` or `.claude/settings.local.json`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/init-no-package.test.ts tests/surface/notebook-edit-guards.test.ts tests/surface/ps-guard-wire.test.ts tests/infra/init.test.ts tests/infra/init-cli-path.test.ts tests/surface/hook-command-root.test.ts tests/surface/hook-wiring-local.test.ts tests/surface/settings-deny.test.ts tests/surface/init-base-ci.test.ts tests/surface/doc-claims.test.ts tests/surface/hooks.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/hook-name.test.ts tests/surface/ps-guard-read.test.ts tests/surface/command-lines.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts && node --test --test-name-pattern "T0-BUILD-ATOMIC acceptance 5|T1-REVIEW-BENCH acceptance 7" tests/infra/build-atomic.test.ts tests/surface/review-bench.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 fail on main and pass after; the pins of item 4 change as named; every other DoD test passes with no line changed.
