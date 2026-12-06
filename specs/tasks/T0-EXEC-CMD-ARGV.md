---
id: T0-EXEC-CMD-ARGV
title: "The claude-code provider never sends its prompt through cmd.exe, and a status lookup refuses an operation id outside a plain character set"
status: merged
branch: T0-EXEC-CMD-ARGV
worktree: D:\wt\AIDLC\T0-EXEC-CMD-ARGV
allow_paths:
  - src/providers/claude-code.ts
  - src/delivery/ops.ts
  - tests/infra/exec-cmd-argv.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-EXEC-CMD-ARGV.md
  - specs/tasks/T0-EXEC-CMD-ARGV.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/infra/exec-cmd-argv.test.ts tests/surface/providers.test.ts tests/infra/ops.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/exec.test.ts tests/surface/pre-review.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `ClaudeCodeProvider.complete` shall pass `shell: false` in the options of its runner call.
  - R2. On win32, when `needsShell(binary, undefined)` is true for the provider's binary, `complete` shall start no process and return outcome `error` whose `error` names the binary and `cmd.exe`, while the binary `claude` and an `.exe` path run as on main.
  - R3. `lookupOperation` shall start no process and return `UNKNOWN` with a detail that contains `status lookup not run` when the operation id does not match `^[A-Za-z0-9._:/@+-]{1,200}$` as a whole string, no `m` flag, and run as on main for an id that matches.
  - R4. `docs/OPERATIONS.md`, the paragraph that starts `Rules: commands are argv arrays`, shall state R3, and `docs/ARCHITECTURE.md`, a sentence after the one that ends `starts no process and returns an error`, shall state R2; `changelog.d/T0-EXEC-CMD-ARGV.md` shall state R2 and R3 and that a `.cmd` or `.bat` wrapper as the claude-code binary on Windows is unsupported on purpose.
acceptance:
  - 1. `tests/infra/exec-cmd-argv.test.ts`, new file. A recording runner shows `complete` passing `shell: false` in json and stream mode, on every platform. RED on main, where `shell` is absent. [R1] [dod arm 3]
  - 2. Same file, skipped by name off win32. With a `.cmd` fixture in a `tmpDir` as binary and the prompt `" & echo.RAN>marker & echo "`, `complete` returns `error`, the error holds the fixture path and `cmd.exe`, a recording runner sees no call, and with the default runner no marker file exists; a recording runner also sees no call for a `.bat` binary and for `npm`, and sees one call for `claude` and for an `.exe` path. RED on main: the marker exists. [R2] [dod arm 3]
  - 3. Same file, one test per row of Test cases: `lookupOperation` with a recording runner makes no call and returns status `UNKNOWN` with a detail that contains `status lookup not run` for each refused id, and passes each accepted id into argv unchanged. RED on main for the refused rows. [R3] [dod arm 3]
  - 4. Same file, skipped off win32. A `.cmd` status tool fixture with the id `dep-1"&echo.RAN>marker&"` and the default runner leaves no marker. RED on main. [R3] [dod arm 3]
  - 5. The other test files of the DoD pass unchanged, the npm shell fallback test of `tests/infra/exec.test.ts:910` included; `git diff origin/main...HEAD --stat -- tests/` lists only the new file. [R1] [R3] [dod arm 3]
  - 6. The two doc sentences and the changelog line state R4 (reviewer-verified against the diff). [R4] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 120
tdd: true
diagnosis:
  root_cause: "On win32 `needsShell` (`src/probes/exec.ts:418-422`) starts a `.cmd`, `.bat` or listed wrapper through `cmd.exe`, and both runners (`:191-192` sync, `:293-294` async) quote each argument with `quoteForShell` (`:424-426`), which writes a double quote as backslash and quote, which cmd.exe does not read, and leaves `%` alone. The provider puts the prompt in argv with no `shell` option (`src/providers/claude-code.ts:39-52`); `lookupOperation` puts an id read from deploy output (`src/delivery/ops.ts:161`) into argv (`:229`)."
  same_class: "`runReviewPanel` already forces `shell: false` when the prompt is in argv (`src/review/pre-review.ts:1356-1361`), the precedent for R1. `ops.ts:229` is the only `{id}` substitution in `src/`. Checking at `:229` covers ids stored by earlier deploys."
sweep: "Main at e50e3a5c. `git grep -n -E \"replace\\(.\\{[a-z]+\\}\" -- src` finds only `src/delivery/ops.ts:229`. `git grep -n -E \"shell: false|shell: promptInArgv\" -- src` finds the reviewer (`pre-review.ts:1361`) and other callers that already force direct execution with `shell: false`, among them `src/delivery/web.ts:311` and `src/review/repro.ts:193`, which accept supplied argv. The CLI builds the provider without `binary` (`src/cli/main.ts:233`, `:240`) and `needsShell('claude')` is false, so `aidlc run` and `aidlc evals run` start `claude` without a shell today; R2 reaches a library caller that sets `binary`. `git grep -n -i -E \"cmd\\.exe|through a shell|without a shell\" -- docs` finds no sentence on the provider or the status lookup; `docs/OPERATIONS.md:465` and `:624` describe the reviewer and stay."
forbid: [network, credentials]
non_goals:
  - "alternative B of issue 630, `quoteForShell` throwing on win32: an owner decision"
  - "any change of `needsShell` or of the shell fallback for npm, npx and other wrappers"
  - "the prompt on stdin (alternative A, issue 561), and `available()`, whose argv is `--version`"
  - "refusing an id at capture (`ops.ts:161`), or one that starts with `-`"
hygiene: "Reproduced on Windows 11, Node 22.23.1, with a `.cmd` fixture outside the repository: `run` of `\" & echo.RAN>m & echo \"` wrote the marker, `x-%OS%-y` arrived as `x-Windows_NT-y`, the provider with that binary wrote the marker and returned `ok`, and `lookupOperation` with id `dep-1\"&echo.RAN>m&\"` wrote the marker. With `shell: false` the async runner rejects with `EINVAL` and `runSync` returns `[spawn error] ... EINVAL`, so R2 refuses before any runner call. 84 test files read `docs/OPERATIONS.md`: run `npm run check` once before the first R3."
doc_sync: docs/OPERATIONS.md, docs/ARCHITECTURE.md
---

# T0-EXEC-CMD-ARGV

## Deliverable
Issue 630 (audit of 2026-11-29, index issue 600), the issue's Recommended fix. On Windows the claude-code provider refuses a `.cmd` or `.bat` binary before it starts anything, with an error that names `cmd.exe`, and passes `shell: false` as the reviewer does; a Windows wrapper as that binary becomes unsupported on purpose. `lookupOperation` refuses an operation id outside `[A-Za-z0-9._:/@+-]{1,200}` before it enters argv, which also covers ids stored by earlier deploys.

## Test cases
Refused ids: `dep-1"&echo.RAN&"`, `x-%OS%-y`, `a b`, `dep-1` followed by a line feed, `$&`, the empty string, 201 characters. Accepted ids: `dep-1`, `a.b:c/d@e+f_g`, 200 characters. Node's `$` without the `m` flag already refuses a trailing line feed; the row guards the flag.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/infra/exec-cmd-argv.test.ts tests/surface/providers.test.ts tests/infra/ops.test.ts tests/infra/exec-sync-tree.test.ts tests/infra/exec.test.ts tests/surface/pre-review.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
The claude-code provider passes `shell: false` to its runner. On Windows it refuses a binary that would start through `cmd.exe`. `lookupOperation` refuses an operation id outside a plain character set.

### Why / Intent
Issue 630: cmd.exe reads a prompt or an operation id in argv as commands. A quote and an ampersand in the text ran a second command.

### How / Behaviour
`complete` checks `needsShell(binary, undefined)` before the effort check and any runner call. It returns outcome `error` that names the binary and `cmd.exe`. `lookupOperation` checks the id against `^[A-Za-z0-9._:/@+-]{1,200}$` first, before the binding check, and returns UNKNOWN with `status lookup not run`.

### System impact
On Windows, a `.cmd` or `.bat` wrapper as the claude-code binary is now unsupported on purpose. `claude` and an `.exe` path run as before. The CLI does not set a binary, so `aidlc run` and `aidlc evals run` do not change.

### Security
The change closes a command injection path through cmd.exe on Windows. Request text and deploy output no longer reach a shell through argv.

### Tests and review
New file `tests/infra/exec-cmd-argv.test.ts` covers each acceptance item. On Windows, the marker tests run real `.cmd` fixtures. A guard sweep loosened each added guard and saw a test fail.

### Risk
Low. A library caller that set a `.cmd` binary now gets an error, not a run. An operation id with other characters now reads as UNKNOWN.

### Ownership
Card T0-EXEC-CMD-ARGV, goal g-20261130183159-c037d7.

### Docs
`docs/OPERATIONS.md` states the id rule in the `Rules:` paragraph. `docs/ARCHITECTURE.md` states the provider refusal. `changelog.d/T0-EXEC-CMD-ARGV.md` records both.

## Attempt evidence

RED: `edc8e608` `tests/infra/exec-cmd-argv.test.ts`, 14 fail and 5 pass on main code; both marker tests saw the marker file.

| Item | Proof | Result |
|---|---|---|
| 1 | `complete passes shell: false to its runner in json mode` / `... in stream mode` | pass |
| 2 | `win32: a .cmd binary is refused ...`, `win32: a .cmd binary with the default runner writes no marker`, `win32: binary <x> makes <n> runner call(s)` for `.bat`, `npm`, `claude`, `.exe` | pass (win32) |
| 3 | `lookupOperation refuses an id with ...` (7 rows), `lookupOperation passes ... into argv unchanged` (3 rows) | pass |
| 4 | `win32: a .cmd status tool with an injected id and the default runner writes no marker` | pass (win32) |
| 5 | DoD arm 3, other files unchanged; `git diff origin/main...HEAD --stat -- tests/` lists only the new file | pass |
| 6 | `docs/OPERATIONS.md` `Rules:` paragraph, `docs/ARCHITECTURE.md` after the `forwardEffort` sentence, `changelog.d/T0-EXEC-CMD-ARGV.md` | reviewer check |
| 7 | `npm run typecheck`, `npm run check:tree` | pass |

Guard sweep (each loosened form run against `tests/infra/exec-cmd-argv.test.ts`, then restored):

| Guard | Loosened form | Test that failed |
|---|---|---|
| `needsShell(binary, undefined)` early return | `if (false)` | `.cmd` refused, no marker, `.bat` 0 calls, `npm` 0 calls |
| `shell: false` option | removed | json mode, stream mode |
| `^` anchor | dropped | percent variable, space, 201 characters (and 3 more) |
| `$` anchor | dropped | quote and ampersands, percent variable, space (and 3 more) |
| no `m` flag | `m` added | trailing line feed |
| `{1,` lower bound | `{0,200}` | the empty string |
| `,200}` upper bound | `{1,}` / `{1,199}` | 201 characters / 200 characters accepted |
| character class | adds space / `%` / `$&` / `"&` | space / percent variable / replacement pattern / quote and ampersands |
| character class | drops `@` | every allowed punctuation mark |
| wrapper refusal before the effort check (F1) | refusal moved back after the effort check | `win32: a .cmd binary with forwardEffort and CLAUDE_CODE_EFFORT_LEVEL set is refused for cmd.exe first` |
| id check before the binding check (F2) | id check moved back after the binding check | `lookupOperation refuses an invalid id before it reads the missing status lookup` |

R3 repair (attempt 2). RED of both rows against `6f73624f`: 2 fail, 21 pass.

| Finding | Input form | Test | Result |
|---|---|---|---|
| F1 | effort error alone (`claude`, forwardEffort, CLAUDE_CODE_EFFORT_LEVEL set) | `complete with claude, forwardEffort and CLAUDE_CODE_EFFORT_LEVEL set still returns the effort error` | pass |
| F1 | wrapper alone | `win32: a .cmd binary is refused with an error naming the binary and cmd.exe` | pass (win32) |
| F1 | both | `win32: a .cmd binary with forwardEffort and CLAUDE_CODE_EFFORT_LEVEL set is refused for cmd.exe first` | pass (win32) |
| F2 | invalid id, no binding | `lookupOperation refuses an invalid id before it reads the missing status lookup` | pass |
| F2 | invalid id, with binding | `lookupOperation refuses an id with ...` (7 rows) | pass |
| F2 | valid id, no binding | `lookupOperation with a valid id and no status lookup still reports no status lookup bound` | pass |
| F2 | valid id, with binding | `lookupOperation passes ... into argv unchanged` (3 rows) | pass |

Terminal operations: both callers (`src/cli/main.ts:543`, `src/loop/release-runner.ts:312`) call `lookupOperation` only for unresolved operations, and both treat UNKNOWN the same whatever the detail, so the move changes only the detail for an invalid id with no binding.
