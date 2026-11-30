---
id: T0-HOOK-COMMAND-ROOT
title: "The wired hook command names its entry from the project root, so the guards run when the session is in a subdirectory"
status: merged
branch: T0-HOOK-COMMAND-ROOT
worktree: D:\wt\AIDLC\T0-HOOK-COMMAND-ROOT
allow_paths:
  - src/scaffold/init.ts
  - src/probes/hook-wiring.ts
  - .claude/settings.json
  - tests/surface/hook-command-root.test.ts
  - tests/surface/init-no-package.test.ts
  - tests/surface/mirror.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-HOOK-COMMAND-ROOT.md
  - specs/tasks/T0-HOOK-COMMAND-ROOT.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/hook-command-root.test.ts tests/surface/init-no-package.test.ts tests/surface/hook-wiring-local.test.ts tests/surface/ps-guard-wire.test.ts tests/infra/init.test.ts tests/surface/hooks.test.ts tests/surface/hook-name.test.ts tests/surface/hook-lazy.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `resolveHookCommand` (`src/scaffold/init.ts`) shall return `node "${CLAUDE_PROJECT_DIR}/node_modules/aidlc/bin/aidlc-hook.js"` where it returns `node node_modules/aidlc/bin/aidlc-hook.js` on main and `node "${CLAUDE_PROJECT_DIR}/bin/aidlc-hook.js"` where it returns `node bin/aidlc-hook.js`, and the absolute spelling and the npx text as on main.
  - R2. `isDispatcherCommand` shall accept the two rooted spellings of R1 and every spelling it accepts on main, so `aidlc init` replaces a relative spelling a repository holds with the rooted one, once for each event, and a second run changes nothing.
  - R3. `hookWiringReport` (`src/probes/hook-wiring.ts`) shall read a rooted spelling against the root it inspects, `ok: <command>` when `<root>/<entry>` is a file and the `FAILED:` line otherwise, with every other spelling read as on main.
  - R4. The three handlers of `.claude/settings.json` shall hold the spelling `resolveHookCommand` gives for this repository, and no other part of the file shall change.
  - R5. `docs/OPERATIONS.md`, Hooks section, the sentence that starts `init` picks the fastest entry it can see shall name the two rooted spellings and say that Claude Code starts a hook in the session's current directory, with every other sentence of that paragraph as on main and the paragraph kept as one, and `changelog.d/T0-HOOK-COMMAND-ROOT.md` shall state R1 and that a repository wired earlier is rewired by running `aidlc init` again.
acceptance:
  - 1. `tests/surface/init-no-package.test.ts`, the two assertions on what `init` writes for a local package and for the aidlc repository (lines 96 and 102 on main) expect the rooted spellings; only those two expected values change. RED on main. [R1] [dod arm 3]
  - 2. `tests/surface/hook-command-root.test.ts`, new file. `isDispatcherCommand` is true for the two rooted spellings, the two relative ones, the npx text and an absolute spelling, and false for `node "${CLAUDE_PROJECT_DIR}/other.js"` and `node "${HOME}/bin/aidlc-hook.js"`. `initProject` on a package named `aidlc` that has `bin/aidlc-hook.js`, whose settings hold `node bin/aidlc-hook.js` three times, leaves three rooted handlers, no relative one and every foreign handler, and a second run leaves the file's bytes. RED on main for the rooted rows. [R2] [dod arm 3]
  - 3. Same file. `hookWiringReport` prints `ok:` with the rooted command when `<root>/bin/aidlc-hook.js` is a file and the `FAILED:` line when it is not, and the same for the local-package entry. RED on main, `not wired`. [R3] [dod arm 3]
  - 4. Same file, skipped by name when `bash` is not on PATH. In a temporary directory whose path holds a space, with a stub `bin/aidlc-hook.js` that writes a marker file, `CLAUDE_PROJECT_DIR` set to that directory and the working directory a subdirectory of it, `bash -c` of the rooted command exits 0 and the marker exists; `bash -c` of `node bin/aidlc-hook.js` from the same subdirectory exits non-zero. [R1] [dod arm 3]
  - 5. `tests/surface/mirror.test.ts` passes with `.claude/settings.json` holding three rooted handlers. Its one line that puts `resolveHookCommand(root)` into the template text escapes the value as a JSON string, since the rooted spelling holds double quotes; no other line of that file changes. RED on main once the settings file is changed alone. [R4] [dod arm 3]
  - 6. `tests/surface/hook-wiring-local.test.ts`, `tests/surface/ps-guard-wire.test.ts`, `tests/infra/init.test.ts`, `tests/surface/hooks.test.ts`, `tests/surface/hook-name.test.ts` and `tests/surface/hook-lazy.test.ts` pass unchanged (the last two pin a later sentence of the paragraph of R5 and its place as the second paragraph of the Hooks section), and `npm run bench -- --check` passes on the candidate (output pasted in the attempt evidence). [R2] [R3] [R5] [dod arm 3]
  - 7. `docs/OPERATIONS.md` states R5 in the sentence it names (reviewer-verified against the diff), and `changelog.d/T0-HOOK-COMMAND-ROOT.md` holds one line in the form of `changelog.d/README.md`. [R5] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 140
tdd: true
diagnosis:
  root_cause: "`.claude/settings.json:55`, `:65` and `:75` hold `node bin/aidlc-hook.js`, and `resolveHookCommand` (`src/scaffold/init.ts:220`, `:222`) writes that spelling and `node node_modules/aidlc/bin/aidlc-hook.js`. Claude Code starts a hook in the session's current directory, which follows a `cd`; from any other directory than the root node prints `Cannot find module` and exits 1, and Claude Code runs the tool call on that exit code."
  same_class: "The absolute spelling names its own file whatever the current directory. The npx text stays as it is; it finds a package only in the current directory or above it. Open card T1-INIT-HOOK-LOCAL writes the absolute spelling to `.claude/settings.local.json` for a repository with no aidlc package and changes `init.ts` too: run the two cards one after the other."
sweep: "Main at 71e98577. `git grep -n -E 'node (bin|node_modules/aidlc/bin)/aidlc-hook' -- . ':!specs' ':!CHANGELOG.md' ':!changelog.d'` finds the two spellings in `.claude/settings.json` (3 lines), `src/scaffold/init.ts` (lines 200, 220, 222), `docs/OPERATIONS.md:390`, `tests/surface/init-no-package.test.ts` (lines 17, 102, 193, 254, 283, 295, 296), `tests/surface/hook-wiring-local.test.ts:11` and `tests/surface/ps-guard-wire.test.ts:16`. Of the test lines only 96 and 102 of init-no-package assert what `init` writes; the others feed an old spelling in as the state of an earlier install, which R2 and R3 keep readable. `tests/surface/mirror.test.ts:66` builds the expected settings by putting `resolveHookCommand(root)` into the raw template text. `templates/claude/settings.json` holds the npx text and does not change. `git grep -n CLAUDE_PROJECT_DIR` is empty. `bench/journeys.ts` starts `bin/aidlc-hook.js` itself, so no ceiling moves."
forbid: [network, a change of templates/claude/settings.json, a change of a guard, the onFailure key]
non_goals:
  - "`\"onFailure\": \"block\"` on the PreToolUse handler, so a hook that cannot start blocks the call: it needs a decision on the oldest Claude Code the installed template supports (issue 622)"
  - "the handler form with `args` and no shell, which saves about 60 ms a hook event (issue 622)"
  - "rewiring a downstream repository without a second `aidlc init`"
hygiene: "Issue 621 (audit of 2026-11-29, index issue 600), accepted by both planners as the first of two steps; the second is issue 622. Evidence on main: from `src/` the wired command exits 1 with `Cannot find module`, from the root the same event exits 2. This project's session transcripts hold 150 `hook_non_blocking_error` records of that failure in 18 sessions between 2026-11-07 and 2026-11-29; the 141 that carry an event name are 93 Bash, 14 Edit, 8 Write, 8 PowerShell, 10 UserPromptSubmit and 8 Stop. Tested on Claude Code 2.1.332 in a scratch project: `node \"${CLAUDE_PROJECT_DIR}/hook.cjs\"` starts under Git Bash and with `\"shell\": \"powershell\"`, and the hook process has `CLAUDE_PROJECT_DIR`. Under Git Bash the shell expands the variable (a single-quoted copy stays literal), so the double quotes matter for a path with a space. T0-HOOK-CONFIG-DISCOVERY already promises that a session in a subdirectory is guarded; this card makes the process start there."
doc_sync: none
---

# T0-HOOK-COMMAND-ROOT

## Deliverable
Issue 621. `init`, doctor and this repository's own settings use `node "${CLAUDE_PROJECT_DIR}/<entry>"` for the two spellings that were relative to the current directory. A session that has changed directory keeps its guards.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/hook-command-root.test.ts tests/surface/init-no-package.test.ts tests/surface/hook-wiring-local.test.ts tests/surface/ps-guard-wire.test.ts tests/infra/init.test.ts tests/surface/hooks.test.ts tests/surface/hook-name.test.ts tests/surface/hook-lazy.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
`aidlc init` writes the two direct hook commands from the project root. This repository's own settings use the same command.

### Why / Intent
Issue 621. Claude Code starts a hook in the session's current directory. A relative command fails after a `cd`, and the guards are off.

### How / Behaviour
`resolveHookCommand` returns `node "${CLAUDE_PROJECT_DIR}/<entry>"` for a local install and for the aidlc repository. `isDispatcherCommand` accepts the rooted and the relative spellings, so `init` replaces a relative command. Doctor reads a rooted command against the root it inspects.

### System impact
A downstream repository wired earlier keeps the relative command until `aidlc init` runs again. The npx text and the absolute spelling do not change.

### Security
The guards now run in a subdirectory, where they did not run before. No guard changes. The command reads one environment variable, which Claude Code sets.

### Tests and review
New file `tests/surface/hook-command-root.test.ts` covers acceptance 2 to 4. Two expected values in `init-no-package.test.ts` and one line in `mirror.test.ts` change.

### Risk
Low. A shell that does not expand `${CLAUDE_PROJECT_DIR}` would not start the hook. Git Bash and PowerShell were tested in the card's hygiene note.

### Ownership
Card T0-HOOK-COMMAND-ROOT, goal g-20261130182054-2e3306. Follow-up issue 622 adds `onFailure` and the `args` form.

### Docs
`docs/OPERATIONS.md`, Hooks section, names the two rooted commands. The changelog fragment states the change and the rerun of `aidlc init`.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/surface/init-no-package.test.ts` acceptance 1, lines 96 and 102 (RED at 4d11b96c) | pass |
| 2 | `tests/surface/hook-command-root.test.ts` acceptance 2, two tests (RED at 4d11b96c) | pass |
| 3 | `tests/surface/hook-command-root.test.ts` acceptance 3 (RED at 4d11b96c: `not wired`) | pass |
| 4 | `tests/surface/hook-command-root.test.ts` acceptance 4, Git Bash, path with a space (not skipped) | pass |
| 5 | `tests/surface/mirror.test.ts` (RED with only `.claude/settings.json` changed: 1 fail) | pass |
| 6 | hook-wiring-local, ps-guard-wire, infra/init, hooks, hook-name, hook-lazy unchanged; `npm run bench -- --check`: `bench: every count within its ceiling (6 journeys)`, exit 0 | pass |
| 7 | `docs/OPERATIONS.md` sentence; `changelog.d/T0-HOOK-COMMAND-ROOT.md`; `tests/surface/changelog-fragments.test.ts` | pass |
| 8 | `npm run typecheck`; `npm run check:tree` | pass |

Guard sweep (each loosened, test run, restored):

| Guard | Loosened form | Test that failed |
|---|---|---|
| rooted spellings in `DISPATCHER_COMMANDS` | both removed | hook-command-root acceptance 2 and 3 (3 fail) |
| exact rooted spellings | any `node "${CLAUDE_PROJECT_DIR}/...` accepted | hook-command-root acceptance 2, false rows |
| doctor strips `${CLAUDE_PROJECT_DIR}/` | no strip | hook-command-root acceptance 3 |
| strip prefix ends in `/` | prefix without `/` | hook-command-root acceptance 3 |

Note: the acceptance 2 init test at 4d11b96c expected the dispatcher before the foreign handler in PreToolUse. The merge appends it to its matcher entry, as on main; the card names no order, so the expected order was corrected to that.
