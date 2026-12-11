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
