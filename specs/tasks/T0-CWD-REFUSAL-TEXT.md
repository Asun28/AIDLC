---
id: T0-CWD-REFUSAL-TEXT
title: "With -C, an unreadable process directory is refused with its error code, not as a missing -C directory"
status: merged
branch: T0-CWD-REFUSAL-TEXT
worktree: D:\wt\AIDLC\T0-CWD-REFUSAL-TEXT
allow_paths:
  - src/cli/main.ts
  - tests/surface/hook-cwd-fail-closed.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-CWD-REFUSAL-TEXT.md
  - specs/tasks/T0-CWD-REFUSAL-TEXT.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/hook-cwd-fail-closed.test.ts tests/surface/cli-cwd-paths.test.ts tests/scenarios/review-resolve.test.ts tests/surface/web-guidance.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the read of the process directory in the `-C` check (`src/cli/main.ts:347-369`) throws, the CLI shall refuse with `aidlc: --cwd "<value>": the process working directory could not be read (<code>); start aidlc in an existing directory`, `<value>` being the typed `-C` value in JSON form and `<code>` the error's `code`, else `unreadable`, and print no other path (none resolved from `-C`, none from `PWD`).
  - R2. The check shall read the process directory before any check of the value, as on main.
  - R3. The exit codes shall stay main's, 2 under `aidlc hook` whatever the event and 1 under any other command, a `web` command printing the text as `web: refused: --cwd ...` with exit 1; with a readable process directory every `-C` refusal keeps main's text.
  - R4. `docs/OPERATIONS.md` shall state R1 to R3, naming this card, in one sentence after the Setup sentence that ends `would let the tool call through.`, and in the Hooks paragraph that starts `A process directory that cannot be read` replace `the command reads ... names a directory` with "Without `-C`, the hook action reads the process directory only when the event's `cwd` supplies none. With `-C`, the global check reads it first; a failure gives the Setup refusal and exits 2 for every hook event.", the paragraph's later PreToolUse and Stop results scoped to the read without `-C`.
  - R5. `changelog.d/T0-CWD-REFUSAL-TEXT.md` shall state R1 in the form of `changelog.d/README.md`.
acceptance:
  - 1. `tests/surface/hook-cwd-fail-closed.test.ts:138`, the acceptance 5 test of `-C <dir> hook production-gate` in a removed directory: its assertion changes in place to status 2, empty stdout and the R1 line with `ENOENT` as a literal; still skipped on win32. RED on main on Linux. [R1] [R3] [dod arm 3]
  - 2. Same file, new tests through `runCliInProcess`, `PWD` set to an unused path. A test-local `mock.method` of `process.chdir` calls the real one and, on the helper's change into the test directory (`tests/infra/cli-inprocess.ts:156`), arms a `mock.method` of `process.cwd` to throw before `main` runs; `chdir` never throws, and `finally` restores both, on failure too. Each gives empty stdout and the R1 line as a literal: `-C <existing dir> hook production-gate` on PreToolUse, status 2, and with an `EACCES` error `(EACCES)`; `-C sub hook auto`, 2; `-C <dir> hook verify-before-done` on Stop, 2; `-C <dir> spec validate spec.md`, 1; an error with no `code`, `(unreadable)`, 2. RED on main. [R1] [R3] [dod arm 3]
  - 3. Same file, as item 2 with `hook production-gate`: the values `""`, `"  "`, a path that names nothing, a path that names a file and, on win32 only, `C:wt` and `\\x` each give status 2 and the R1 line for that value. RED on main. [R2] [dod arm 3]
  - 4. Kept, passing unchanged: `tests/surface/cli-cwd-paths.test.ts` (source allowlist `:761` too), `tests/scenarios/review-resolve.test.ts:348`, `tests/surface/web-guidance.test.ts:574` and the other tests of the file; `git diff origin/main...HEAD --stat -- tests/` lists only that file, whose existing lines change only for item 1 (reviewer-verified). [R3] [dod arm 3]
  - 5. Guard sweep in the attempt evidence, each change alone, then restored: `process.cwd()` restored inside the `resolvePathArg` call under the shared stat-error catch fails items 1 to 3; the empty-value check before the read fails the `""` rows; no read for a fully qualified value fails the absolute rows of items 1 and 2; no `unreadable` fallback fails the no-code row. [R1] [R2] [dod arm 3]
  - 6. `docs/OPERATIONS.md` states R4 and `git diff origin/main...HEAD -U0 -- docs/OPERATIONS.md` shows exactly the paragraphs at `:65` and `:453`; the changelog file holds one line that states R5 (reviewer-verified against the diff). [R4] [R5] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 80
tdd: true
diagnosis:
  root_cause: "The `-C` check reads `process.cwd()` as an argument of `resolvePathArg` inside the try whose catch serves the stat of the target (`src/cli/main.ts:353-364`), so a throw of that read (ENOENT: the process directory was removed before node started) prints `no directory at <value> (ENOENT)` for an existing `-C` directory."
  same_class: "With `-C`, every other `process.cwd()` read of `src/cli/main.ts` takes the `-C` directory once the check passed; without `-C`, `:1879` is the hook action's read and the rest print `aidlc: <message>`, no path."
sweep: "Main d545ee2a, `git grep -n`. `no directory at`: `src/cli/main.ts:358`, `:363`, `tests/surface/cli-cwd-paths.test.ts:551-553`, `:565`, `tests/scenarios/review-resolve.test.ts:348`. `aidlc: --cwd ` in tests: `cli-cwd-paths.test.ts:190`, `hook-cwd-fail-closed.test.ts:142`, `web-guidance.test.ts:576`. No test pins `docs/OPERATIONS.md:65` or `:453`; four read other Hooks paragraphs, kept by an in-place edit. `PWD` in `src`, `bin`: none."
forbid: [network, changing an exit code]
non_goals:
  - "point 1 of issue 667: how often a hook process asks git and how long it waits"
  - "accepting a fully qualified `-C` value without the process directory (still refused)"
  - "a command without `-C` (it keeps `aidlc: <message>`) and the hook action's block line"
  - "a dedicated test of the `web` line"
hygiene: "Item 1 runs off Windows only: run the file on Linux (WSL) at RED and at the candidate and record both. The file's existing helper arms after `runCliInProcess` returns, too late for the synchronous `-C` check (main d545ee2a, Windows, Node 22.23.1: status 0); the seam of item 2 gave `no directory at`. 84 test files read `docs/OPERATIONS.md`: run `npm run check` before the first R3."
doc_sync: docs/OPERATIONS.md
---

# T0-CWD-REFUSAL-TEXT

## Deliverable
Issue 667, point 2: with `-C` and a removed process directory, the refusal says the process working directory could not be read, with the error code, not that the `-C` directory is missing.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/hook-cwd-fail-closed.test.ts tests/surface/cli-cwd-paths.test.ts tests/scenarios/review-resolve.test.ts tests/surface/web-guidance.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
With `-C`, the CLI reads the process directory in its own step before it checks the value. When that read fails, the refusal is `aidlc: --cwd "<value>": the process working directory could not be read (<code>); start aidlc in an existing directory`.

### Why / Intent
Issue 667, point 2. Before this change, a removed process directory gave `no directory at <path> (ENOENT)` for a `-C` directory that exists, so the message named the wrong directory.

### How / Behaviour
The `preAction` check in `src/cli/main.ts` calls `process.cwd()` in a separate try. A failure gives the new refusal with the error code, else `unreadable`. Only a successful read goes on to `resolvePathArg` and the stat, which keep their refusals.

### System impact
Only the text of one refusal changes. The exit codes stay the same: 2 under `aidlc hook`, 1 for other commands, and `web` prints `web: refused: --cwd ...` with exit 1.

### Security
No new input, file access or network use. The refusal prints the typed value in JSON form and no other path, as before.

### Tests and review
`tests/surface/hook-cwd-fail-closed.test.ts`: the Linux removed-directory test now asserts the whole line, and new in-process tests make `process.cwd` throw after the helper changes into the test directory. The guard sweep is in the Attempt evidence table.

### Risk
Low. The change is a reorder inside one catch block; a readable process directory takes the same path as before.

### Ownership
CLI global options (`src/cli/main.ts`, `-C` check).

### Docs
`docs/OPERATIONS.md`: one sentence in the `-C` Setup paragraph and the Hooks paragraph on an unreadable process directory. Changelog fragment `changelog.d/T0-CWD-REFUSAL-TEXT.md`.

## Attempt evidence

| Item | Evidence |
|---|---|
| 1 | `hook-cwd-fail-closed.test.ts:138` asserts status 2, empty stdout, the R1 line with `ENOENT`. Linux (WSL Ubuntu, Node 24.3.0): RED at f5a5255a (`no directory at /tmp/aidlc-hook-cwd-keep-... (ENOENT)`), pass at the candidate (25 pass, 0 fail, 2 skipped). Skipped on win32. |
| 2 | Six in-process tests (ENOENT, EACCES, `-C sub hook auto`, Stop, `spec validate` exit 1, no code `(unreadable)`): RED at f5a5255a on Windows and Linux, pass at the candidate. |
| 3 | `""`, `"  "`, a missing path, a file, and on win32 `C:wt` and `\\x`: RED at f5a5255a, pass at the candidate. |
| 4 | DoD runs `cli-cwd-paths`, `review-resolve`, `web-guidance` unchanged; `tests/` diff lists only `hook-cwd-fail-closed.test.ts`. |
| 5 | Guard sweep below. |
| 6 | `git diff -U0 -- docs/OPERATIONS.md` shows hunks `@@ -65 +65 @@` and `@@ -453 +453 @@` only; changelog one line. |
| 7 | Typecheck and `check:tree` in the DoD. |
| F1 (R3 decision 1) | At 7d247f6a the `\\x` row's source literal was `'\\x'`, which gives one backslash at run time (`\x`, a drive-root-relative path). Now the literal is `'\\\\x'`, which gives `\\x` (char codes 92,92,120). Run-time values of the other `-C` values in items 2 and 3, printed once: `""`, `"  "`, `sub`, `<dir>` and `<dir>\nothing-here` and `<dir>\a-file` (`path.join` with `C:\...` on Windows, `/tmp/...` on Linux), `C:wt`. Only that one row was wrong. Windows: RED with main's `src/cli/main.ts` (`no directory at \\x (ENOENT)`), pass at the candidate. The row now detects the value check placed before the read: the M5 row in the table below fails it with `a network path needs a server and a share`. No `review repro`: the source at 7d247f6a already behaves correctly and the defect was only that the test could not detect a wrong order, so a repro command exits the same at both candidates. A mutant is the only way to show it. |

Guard sweep (each mutant alone on `src/cli/main.ts`, file restored after; Windows and Linux):

| Guard | Loosened form | Tests that failed |
|---|---|---|
| Separate read of `process.cwd()` | read inside the `resolvePathArg` call under the shared stat catch (main's form) | Windows: 12 (items 2 and 3, all rows); Linux: 11 (item 1 and items 2 and 3) |
| Read before any check of the value | empty-value check before the read | `""` and `"  "` rows of item 3 (both platforms) |
| Read before any check of the value (all checks) | the full `resolvePathArg` value check before the read (M5, Windows, after F1) | `""`, `"  "`, `C:wt` and `\\x` rows of item 3, and `-C sub` (on win32, `path.resolve('/', 'sub')` reads the process directory outside the catch): 5 |
| Read for every value | no read for a fully qualified value | absolute rows of items 1 (Linux), 2 and 3 (8 on each platform; after F1 this includes `\\x` on Windows) |
| `?? 'unreadable'` | no fallback | the no-code row of item 2 |
