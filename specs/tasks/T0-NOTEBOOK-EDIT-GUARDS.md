---
id: T0-NOTEBOOK-EDIT-GUARDS
title: "A NotebookEdit tool call reaches the hook and protect-paths, secrets-guard and protect-tests decide it as the same Write"
status: merged
branch: T0-NOTEBOOK-EDIT-GUARDS
worktree: D:\wt\AIDLC\T0-NOTEBOOK-EDIT-GUARDS
allow_paths:
  - src/hooks/entry.ts
  - src/hooks/index.ts
  - .claude/settings.json
  - templates/claude/settings.json
  - tests/surface/notebook-edit-guards.test.ts
  - tests/surface/ps-guard-wire.test.ts
  - tests/surface/init-no-package.test.ts
  - tests/surface/readme.test.ts
  - docs/OPERATIONS.md
  - README.md
  - changelog.d/T0-NOTEBOOK-EDIT-GUARDS.md
  - specs/tasks/T0-NOTEBOOK-EDIT-GUARDS.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/notebook-edit-guards.test.ts tests/surface/hooks.test.ts tests/surface/secret-token-patterns.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/ps-guard-read.test.ts tests/surface/init-no-package.test.ts tests/surface/readme.test.ts tests/surface/templates.test.ts tests/surface/settings-deny.test.ts tests/surface/hook-wiring-local.test.ts tests/surface/hook-name.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-git-prefetch.test.ts tests/surface/command-lines.test.ts tests/infra/init.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `.claude/settings.json` and `templates/claude/settings.json` shall each hold one `PreToolUse` entry whose matcher is `Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit`, and the two files still differ only in the hook command.
  - R2. `hookNamesFor` (`src/hooks/entry.ts`) shall return, for a `PreToolUse` event whose `tool_name` is `NotebookEdit`, the list it returns for `Write` (`protect-paths`, `secrets-guard`, `protect-tests`), and for every other event the list it returns on main.
  - R3. `secretsGuard`, `protectPaths`, `protectTests` and the edit rules of `unusableConfig` (`src/hooks/index.ts`) shall take as the paths of an event `tool_input.file_path` and `tool_input.notebook_path`, each only when it is a string, and decide on each path as main decides on `file_path`. A path that blocks as `file_path` blocks; the `secrets-guard` reason names the first blocking path in that order; under a config that cannot be used, `protect-paths`, and `protect-tests` while a fix task is active, pass an event that has a path only when every path is the config file.
  - R4. `secretsGuard` shall read `tool_input.new_source`, only when it is a string and whatever `edit_mode` holds, as one more text beside `content`, `new_string`, `command` and each `edits[].new_string`.
  - R5. For a NotebookEdit event whose `tool_input` contains only `notebook_path`, `new_source` and optional `cell_id`, `cell_type` and `edit_mode`, the event shall get, under a usable config and under one that cannot be used, the exit code, stdout and stderr of the same event with `tool_name` `Write` and `tool_input` `{ file_path: notebook_path, content: new_source }`, through each entry that runs a guard, `node bin/aidlc-hook.js`, `aidlc hook auto`, `aidlc hook protect-paths`, `aidlc hook secrets-guard`, `aidlc hook protect-tests`, `dispatchHook`, `runHook` and the three exported guard functions. Events carrying additional input fields follow R3 and R4; the two-field Write conversion does not define their result. Unusable-config behaviour is exercised through `runHook`, `dispatchHook` and the process entries; direct `protectPaths` and `protectTests` calls receive `Required<HookConfig>`.
  - R6. An event other than a `PreToolUse` event whose `tool_name` is `NotebookEdit`, and whose `tool_input` holds neither `notebook_path` nor `new_source`, shall get from every guard and every entry the result it gets on main.
  - R7. `aidlc init` on a `.claude/settings.json` whose `PreToolUse` entry with matcher `Bash|PowerShell|Edit|Write|MultiEdit` holds the dispatcher shall leave the dispatcher once, in an entry with the matcher of R1, keep each foreign hook in the old entry, drop that entry when it is left empty, and change no byte on a second run.
  - R8. `docs/OPERATIONS.md`, Hooks section, shall carry these texts, each given here between double quotes, with no other sentence of the file changed. (a) In its first paragraph "(matcher `Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit`)" where main has the matcher without `|NotebookEdit`. (b) Guard table rows that open "| `protect-paths` | PreToolUse Edit, Write, MultiEdit, NotebookEdit, Bash, PowerShell | ", "| `secrets-guard` | PreToolUse Edit, Write, MultiEdit, NotebookEdit, Bash, PowerShell | " and "| `protect-tests` | PreToolUse Edit, Write, MultiEdit, NotebookEdit | ", each third cell as on main. (c) In the card lease heartbeat paragraph "in this repository that is `Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit`, so Read, Grep, Glob and MCP calls renew nothing." (d) A new paragraph right after the one that starts "A PowerShell tool call is under the same rule as a Bash call", exactly "A NotebookEdit tool call (card T0-NOTEBOOK-EDIT-GUARDS, issue 625) runs `protect-paths`, `secrets-guard` and `protect-tests`, and each decides it as a Write of its `new_source` to its `notebook_path`, with the reason that Write gets; `new_source` is read whatever `edit_mode` holds. The three guards read both `file_path` and `notebook_path` of an event, each when it is a string, and decide on a path in either field as on a `file_path`; while the config cannot be used, `protect-paths`, and `protect-tests` while a fix task is active, let an edit through only when every path it names is the config file. Before this card the dispatcher selected no guard for a NotebookEdit, the matcher did not name it, and no guard read `notebook_path` or `new_source`. `aidlc init` run again on a repository wired before this card moves the dispatcher onto the new matcher and leaves a foreign hook on the old one."
  - R9. `README.md` shall carry, in place of its three rows on main, these lines, each given here between double quotes, with no other line changed. "| `protect-paths` | `PreToolUse`: Bash, PowerShell, Edit, Write, MultiEdit, NotebookEdit | an edit of a frozen path (`hooks.frozenPaths`), or a command that writes one |", "| `protect-tests` | `PreToolUse`: Edit, Write, MultiEdit, NotebookEdit | an edit of a test file while a fix task is active |" and "| `secrets-guard` | `PreToolUse`: Bash, PowerShell, Edit, Write, MultiEdit, NotebookEdit | a write to a secret file such as `.env` or a `.pem` key, or text that holds a credential |".
  - R10. `changelog.d/T0-NOTEBOOK-EDIT-GUARDS.md` shall hold exactly this line, given here between double quotes, and a line feed. "- T0-NOTEBOOK-EDIT-GUARDS (bugfix, issue 625): a NotebookEdit tool call now runs `protect-paths`, `secrets-guard` and `protect-tests` through the `PreToolUse` matcher `Bash|PowerShell|Edit|Write|MultiEdit|NotebookEdit` of both settings files, and each decides it as a Write of its `new_source` to its `notebook_path`; before, no guard decided it. `aidlc init` moves the dispatcher of a repository wired before onto the new matcher."
acceptance:
  - 1. `tests/surface/notebook-edit-guards.test.ts`, new file, one test per case named in items 1 to 9, never a loop over cases in one test body. Both settings files hold exactly one `PreToolUse` entry and its matcher equals the string of R1. RED on main, where it lacks `|NotebookEdit`. [R1] [dod arm 3]
  - 2. Same file. `hookNamesFor({ hook_event_name: 'PreToolUse', tool_name: 'NotebookEdit' })` deep-equals `['protect-paths', 'secrets-guard', 'protect-tests']`. RED on main, which returns `[]`. [R2] [dod arm 3]
  - 3. Same file, through `dispatchHook`, in a `tmpDir` cwd whose `aidlc.config.json` freezes `notebooks/frozen\.ipynb` and an env of `PATH` and `AIDLC_STATE_DIR` in that directory. N is a NotebookEdit event with an absolute `notebook_path` under the cwd, a `new_source`, `cell_id`, `cell_type: 'code'` and `edit_mode: 'replace'`; W is the Write of R5. For each case the result of N deep-equals that of W and equals the literal named. (a) A private-key header, assembled at run time, in the source of `notes/a.ipynb`, denied with `Blocked: content looks like a private key.` at the start of the reason. (b) `notebooks/frozen.ipynb`, denied with the reason that starts `FROZEN: `. (c) `tests/nb.ipynb` with `AIDLC_FIX_TASK` set to `T0-FIX`, denied with the reason that starts `A fix task is active ("T0-FIX")`. (d) `.secrets/nb.ipynb`, denied with `Writing to ` and the JSON-quoted path at the start of the reason. (e) `notes/a.ipynb` with plain source and `AIDLC_FIX_TASK` set, `{ exitCode: 0 }`. (f), (g) and (h) are case (a) with `edit_mode: 'insert'`, with `edit_mode: 'delete'` and with no `edit_mode` key, each with the denial of (a). (a) to (d) and (f) to (h) are RED on main, where N gives `{ exitCode: 0 }`; (e) passes on main too. [R3] [R4] [R5] [dod arm 3]
  - 4. Same file, the cases (a) to (d) of item 3 through `runHook` of the guard that denies each and through its exported function (`secretsGuard(N)`, `protectPaths(N, config)`, `protectTests(N, cwd, env, config)`), each result deep-equal to the same call on W and a deny; RED on main for each, where N passes. Under the same usable config with `AIDLC_FIX_TASK` set, each exported guard ignores a non-string path: `protectPaths(N, config)`, `protectTests(N, cwd, env, config)` and `secretsGuard(N)` each give `{ exitCode: 0 }` for an N whose `notebook_path` is an array whose sole element is the path of case 3 (b), 3 (c) and 3 (d) in that order, and `secretsGuard(N)` gives `{ exitCode: 0 }` for an N whose `new_source` is an array whose sole element is the private-key header of case 3 (a), assembled at run time; these pass on main too. [R3] [R4] [R5] [dod arm 3]
  - 5. Same file, one spawn per entry, each with an env built at the call with no `AIDLC_*` or `CLAUDE_CODE_SESSION_ID` variable but those the case sets, exit 0, empty stderr, and stdout equal to the stdout of the in-process call named on W followed by a line feed. (a) `node bin/aidlc-hook.js`, case 3 (a), `dispatchHook`. (b) `node bin/aidlc.js hook auto`, case 3 (c), `dispatchHook`. (c) `node bin/aidlc.js hook protect-paths`, case 3 (b), `runHook('protect-paths', W)`. (d) `node bin/aidlc.js hook secrets-guard`, case 3 (d), `runHook('secrets-guard', W)`. (e) `node bin/aidlc.js hook protect-tests`, case 3 (c), `runHook('protect-tests', W)`. RED on main for each, with empty stdout. [R5] [dod arm 3]
  - 6. Same file, under an `aidlc.config.json` that is not JSON. (a) `dispatchHook` on N for `notes/a.ipynb` deep-equals the result on W, a deny whose reason opens `Editing a file other than ` and holds `since the protect-paths guard cannot read hooks.frozenPaths`. (b) `runHook('protect-tests', N)` for the same path with `AIDLC_FIX_TASK` set deep-equals the result on W and holds `since the protect-tests guard cannot read hooks.testPathPatterns`. (c) N whose `notebook_path` is the config file gets `{ exitCode: 0 }`, as W does. (d) N with `notebook_path: 42` and `new_source: ['x']` gets `{ exitCode: 0 }`, as W with `file_path: 42` and `content: ['x']` does. (a) and (b) are RED on main, where N passes; (c) and (d) pass on main too. [R3] [R5] [dod arm 3]
  - 7. Same file, through `runHook` with events that carry both path fields, under the config of item 3 unless named. (a) `protect-paths` on a plain `file_path` and a frozen `notebook_path` denies with `FROZEN: `. (b) The reverse also denies. (c) `secrets-guard` on a plain `file_path` and a `.secrets/` `notebook_path` denies with the JSON-quoted notebook path. (d) `secrets-guard` on a `.env` `file_path` and a `.secrets/` `notebook_path` names the `file_path`. (e) `protect-tests` with `AIDLC_FIX_TASK` set on a `src/` `file_path` and a `tests/` `notebook_path` denies. (f) Under the config of item 6, `protect-paths` on the config file as `file_path` and `notes/a.ipynb` as `notebook_path` denies with `Editing a file other than `. (a), (c), (e) and (f) are RED on main; (b) and (d) pass on main too. [R3] [dod arm 3]
  - 8. Same file, `initProject` on a `tmpDir` target whose `PreToolUse` holds one entry with matcher `Bash|PowerShell|Edit|Write|MultiEdit`. (a) With only `npx --no-install aidlc hook auto`, the entries become exactly one, with the matcher of R1 and that command. (b) With that command and a foreign hook, they become the old entry with the foreign hook alone and then the new entry with the command, and a second `initProject` leaves the file byte-equal. RED on main for both, where the old entry keeps the dispatcher. [R7] [dod arm 3]
  - 9. Same file, one test per text, each comparing the exact text: R8 (a), each row of R8 (b), R8 (c), R8 (d) as a whole paragraph directly after the T1-PS-GUARD-WIRE paragraph, each row of R9, and the line of R10 read with `fragmentEntry`. RED on main for each, where the text is absent. [R8] [R9] [R10] [dod arm 3]
  - 10. `git diff origin/main...HEAD --stat -- tests/` lists the new file and three changed files, and their `-U0` diff changes only these literals, each to the text of R1, R8 or R9. `tests/surface/ps-guard-wire.test.ts:13` (`NEW_MATCHER`), `:142` (the matcher sentence), `:144` and `:145` (the two rows); `tests/surface/init-no-package.test.ts:19` (`NEW_MATCHER`); `tests/surface/readme.test.ts:108` (`TOOLS` gains `'NotebookEdit'` at its end) and `:139` (the matcher sentence). Every other test file of the DoD passes with no line changed (reviewer-verified against the diff). [R6] [dod arm 3]
  - 11. Guard sweep in the Attempt evidence section of this card. Each source hunk is reverted alone in a scratch copy (the matcher of each settings file, the `EDIT_TOOLS` entry, the `new_source` read, the `notebook_path` read of each of the three guards, each of the two `unusableConfig` edit rules, and the string check of each new field), and a test of the new file fails for each; one table row per hunk with the failing test (reviewer-verified). [R2] [R3] [R4]
  - 12. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "Main at 4bf79ad6. The dispatcher knows Edit, Write and MultiEdit as edit tools (`src/hooks/entry.ts:32`), so `hookNamesFor` gives a NotebookEdit no guard (`:47-48`), and the matcher of both settings files (`.claude/settings.json:51`, `templates/claude/settings.json:51`) does not name NotebookEdit. The guards also read only the Edit and Write fields: `secretsGuard` reads `content`, `new_string`, `command` (`src/hooks/index.ts:557`), each `edits[].new_string` (`:562-568`) and `file_path` (`:569-572`); `protectPaths` reads `file_path` and `command` (`:482-483`); `protectTests` reads `file_path` (`:501-502`); `unusableConfig` reads `file_path` for the edit rules of `protect-tests` (`:318`, `:321`) and `protect-paths` (`:327`). So a NotebookEdit, sent to the dispatcher, to `aidlc hook <name>` or to a guard function, passes with a credential in `new_source`, a secret-file, frozen or (during a fix task) test `notebook_path`, and, while the config cannot be used, any `notebook_path`. Claude Code's NotebookEdit input has `notebook_path` and `new_source` required, `cell_id`, `cell_type` and `edit_mode` optional, and no other key."
  same_class: "Every other tool that writes a file and that the matcher does not name, such as an MCP file-system tool, reaches no guard either; that is a follow-up issue. `src/evals/runner.ts:282` already reads `notebook_path` for a NotebookEdit in its not-wrote-path check. `stdin-script` and `protect-git` read `command` of Bash and PowerShell only (`src/hooks/stdin-script.ts:354-356`, `src/hooks/protect-git.ts:338-340`) and stay."
sweep: "Main at 4bf79ad6. `git grep -n -E \"MultiEdit|EDIT_TOOLS|'Edit', 'Write'|notebook_path|new_source|NotebookEdit\" -- src tests bench docs README.md templates .claude`, and `tool_input` in `src/hooks`. `src/scaffold/init.ts:198` (`OLD_PRE_TOOL_MATCHER`) stays: `settleDispatcher` (`:317-335`) takes the dispatcher off every entry whose matcher differs from the template's (item 8). Matcher pins: `tests/surface/ps-guard-wire.test.ts:13` and `tests/surface/init-no-package.test.ts:19` (`NEW_MATCHER`); `tests/surface/templates.test.ts:75` (asks only for Bash, Edit, Write and MultiEdit) and `tests/infra/init.test.ts:257` (an old-matcher fixture) pass unchanged. Doc-text pins: `tests/surface/readme.test.ts:108` (`TOOLS`, which builds the README rows) and `:139`, `tests/surface/ps-guard-wire.test.ts:142`, `:144`, `:145`; `tests/surface/command-lines.test.ts:117` pins only the `production-gate` row; `docs/OPERATIONS.md:438` (heartbeat) has no pin. Placement pins in Hooks: `tests/surface/hook-lazy.test.ts:256` (paragraph 1), `tests/surface/hook-git-prefetch.test.ts:364`, `tests/surface/init-no-package.test.ts:329` (order only), `tests/surface/ps-guard-read.test.ts:146`; `tests/surface/prose.test.ts` caps only Sessions. Bench: `bench/journeys.ts:27-33` and `tests/surface/bench.test.ts:131` pin the journeys; no journey or module is added. No test event uses NotebookEdit, `notebook_path` or `new_source` except `tests/surface/evals.test.ts:117`. Open goals: T0-HOOK-EXIT-AFTER-LOOKUP lists `src/hooks/entry.ts` and `docs/OPERATIONS.md`, T1-WEB-SKILL-DEVTOOLS and T1-WEB-DOCS list `docs/OPERATIONS.md`; the second card to ship syncs its base."
forbid:
  - network
  - "a credential literal in any file: a test assembles each credential text at run time"
  - "a change of any line of an existing test file other than the literals named in acceptance 10"
non_goals:
  - "an `aidlc doctor` line for a settings file whose `PreToolUse` matcher does not name NotebookEdit (follow-up issue)"
  - "a file write by an MCP tool or any other tool the matcher does not name (follow-up issue)"
  - "reading `cell_id`, `cell_type`, `edit_mode` or the notebook file; a delete still has its `new_source` read"
  - "a bench journey for NotebookEdit, and a change of `src/scaffold/init.ts`"
hygiene: "RED first in the new test file. Make temporary directories with `tmpDir` (`tests/infra/helpers.ts`) and build each child env at the call. Join every credential text from parts at run time, as `tests/surface/hooks.test.ts` does. Keep the readers in `src/hooks/index.ts` (a new `src/` module needs `docs/ARCHITECTURE.md`) and correct its header comment (`:12-14`). Before the first R3: run `npm run check` once; read `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md README.md tests/`; check each sentence of R8 (d) against `src/hooks/index.ts` and `src/scaffold/init.ts`; paste the whole output of each command the items name, with the commit. If a DoD test fails for a reason the literals of item 10 do not cover, stop and report it."
doc_sync: none
---

# T0-NOTEBOOK-EDIT-GUARDS

## Deliverable
Issue 625, Recommended option, as R1 to R10 state. Every event that is not a `PreToolUse` NotebookEdit and whose `tool_input` holds neither `notebook_path` nor `new_source` is decided as on main (R6).

## Acceptance
The `dod_command` above, expected exit code 0, with the `acceptance` items.

## PR summary

### What
A NotebookEdit tool call now runs `protect-paths`, `secrets-guard` and `protect-tests`. Each guard decides it as a Write of `new_source` to `notebook_path`.

### Why / Intent
Issue 625. Before this change, no guard examined a NotebookEdit. A notebook edit could write a credential, a frozen path or a locked test file.

### How / Behaviour
Both settings files add `NotebookEdit` to the `PreToolUse` matcher. `hookNamesFor` gives NotebookEdit the guard list of Write. A new reader, `editPaths`, gives `file_path` and then `notebook_path`, each only when it is a string. `secretsGuard` also reads `new_source`.

### System impact
The three guards and the edit rules for an unusable config use `editPaths`. Other events decide as before. `aidlc init` moves the dispatcher of an old wiring onto the new matcher, with no change to `src/scaffold/init.ts`.

### Security
This change closes a guard gap. Credentials, secret files, frozen paths and locked tests now block a notebook edit as they block a Write.

### Tests and review
The new file `tests/surface/notebook-edit-guards.test.ts` has 57 tests for acceptance items 1 to 9. Three existing test files change only the literals that acceptance 10 names. The guard sweep is in the Attempt evidence section.

### Risk
Low. An event with neither `notebook_path` nor `new_source` gets the same result as before. A repository with the old matcher runs no guard on a notebook edit until `aidlc init` runs again.

### Ownership
Hooks layer: `src/hooks/entry.ts` and `src/hooks/index.ts`, with the two settings files.

### Docs
`docs/OPERATIONS.md` Hooks and the README guard table name NotebookEdit. The changelog fragment is `changelog.d/T0-NOTEBOOK-EDIT-GUARDS.md`.

## Attempt evidence

RED: c858eb0d, `tests/surface/notebook-edit-guards.test.ts` on main 933367a2: 50 tests, 9 pass, 41 fail. The 9 that pass are the items the card says pass on main (3 (e), the four array cases of 4, 6 (c), 6 (d), 7 (b), 7 (d)). Each other test fails at its assertion: the matcher lacks `|NotebookEdit`, `hookNamesFor` gives `[]`, N gives `{ exitCode: 0 }`, a process entry gives empty stdout, init keeps the dispatcher on the old entry, or a doc text is absent.

| Item | Evidence |
| --- | --- |
| 1 | `acceptance 1` (two tests, one per settings file): pass. |
| 2 | `acceptance 2`: pass. |
| 3 | `acceptance 3 (a)` to `(h)`, one test each: pass. |
| 4 | `acceptance 4`, 12 tests (4 runHook, 4 exported guards, 4 non-string fields): pass. |
| 5 | `acceptance 5 (a)` to `(e)`, one spawn each: pass. Attempt 2 (R3 finding F1): `acceptance 5/6`, one test per process entry under an `aidlc.config.json` that is not JSON (bin entry, `hook auto`, `hook protect-paths`, `hook secrets-guard`, `hook protect-tests`), N and W spawned, exit code, stdout and stderr equal, and each a deny: pass. |
| 6 | `acceptance 6 (a)` to `(d)`: pass. Attempt 2: `acceptance 5/6` runHook `protect-paths` and runHook `secrets-guard` on N under the unusable config, each equal to W and a deny: pass. The exported guard functions receive `Required<HookConfig>` (R5), so they have no unusable-config case. |
| 7 | `acceptance 7 (a)` to `(f)`: pass. |
| 8 | `acceptance 8 (a)` and `(b)`: pass. |
| 9 | `acceptance 9`, 10 tests (R8 (a), three R8 (b) rows, R8 (c), R8 (d), three R9 rows, R10): pass. |
| 10 | `git diff origin/main...HEAD --stat -- tests/`: the new file and `init-no-package.test.ts` (2), `ps-guard-wire.test.ts` (8), `readme.test.ts` (4). The `-U0` diff changes only the lines that item 10 names. |
| 11 | Guard sweep below: each hunk reverted alone, and a test of the new file fails for each. |
| 12 | `npm run typecheck` clean; `npm run check:tree` 102 pass, 0 fail. |

Guard sweep (each hunk reverted alone in the worktree at 42914f4b, the new test file run, the file restored from the commit; `git status` clean after):

| Hunk reverted | Loosened form | Failing test(s) |
| --- | --- | --- |
| Matcher, `.claude/settings.json` | `...|MultiEdit` | acceptance 1 (.claude) |
| Matcher, `templates/claude/settings.json` | `...|MultiEdit` | acceptance 1 (templates), 8 (a), 8 (b) |
| `EDIT_TOOLS` entry | no `'NotebookEdit'` | acceptance 2, 3 (a)-(d), (f)-(h), 5 (a), 5 (b), 6 (a), 5/6 bin entry, 5/6 `hook auto` |
| `new_source` read | key list without `'new_source'` | acceptance 3 (a), (f), (g), (h), 4 runHook/secretsGuard case (a), 5 (a) |
| `secretsGuard` `notebook_path` read | `file_path` only | acceptance 3 (d), 4 case (d) x2, 5 (d), 7 (c), 5/6 `hook secrets-guard`, 5/6 runHook `secrets-guard` |
| `protectPaths` `notebook_path` read | `file_path` only | acceptance 3 (b), 4 case (b) x2, 5 (c), 7 (a) |
| `protectTests` `notebook_path` read | `file_path` only | acceptance 3 (c), 4 case (c) x2, 5 (b), 5 (e), 7 (e) |
| `unusableConfig` protect-tests edit rule | main's `file_path` rule | acceptance 6 (b), 5/6 `hook protect-tests` |
| `unusableConfig` protect-paths edit rule | main's `file_path` rule | acceptance 6 (a), 7 (f), 5/6 bin entry, 5/6 `hook auto`, 5/6 `hook protect-paths`, 5/6 runHook `protect-paths` |
| `notebook_path` string check | any defined value, as `String(v)` | acceptance 4 array `notebook_path` x3, 6 (d) |
| `new_source` string check | any defined value, as `String(v)` | acceptance 4 array `new_source` |
| `onlyConfig` uses `every` | `some` | acceptance 7 (f) |
| `editPaths` order | `notebook_path` first | acceptance 7 (d) |
| `protectTests` uses `some` over paths | `every` | acceptance 7 (e) |

Attempt 2 (R3 round 1, finding F1, class missing-unusable-config-process-tests): seven tests added under `acceptance 5/6`, with no source change. Against `src/hooks/entry.ts`, `src/hooks/index.ts` and both settings files from origin/main, all seven fail (0 pass, 7 fail). On the fixed code all seven pass. The sweep above was run again at attempt 2, and each new test fails under at least one reverted hunk.
