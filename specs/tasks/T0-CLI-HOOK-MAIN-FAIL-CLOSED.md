---
id: T0-CLI-HOOK-MAIN-FAIL-CLOSED
title: "`aidlc hook auto` and `aidlc hook <name>` block a PreToolUse event, exit 2, when the CLI module loads with no callable `main`, and any other command exits 1 (issue 1360, card 1 of 2)"
status: todo
branch: T0-CLI-HOOK-MAIN-FAIL-CLOSED
worktree: D:\wt\AIDLC\T0-CLI-HOOK-MAIN-FAIL-CLOSED
allow_paths:
  - bin/aidlc.js
  - tests/surface/hook-load-fail-closed.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-CLI-HOOK-MAIN-FAIL-CLOSED.md
  - specs/tasks/T0-CLI-HOOK-MAIN-FAIL-CLOSED.md
dod_command: npm run typecheck && node --test tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-name.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/infra/bin-entry.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the CLI module loads with no callable `main`, on a `PreToolUse` event, `aidlc hook auto` and `aidlc -C <dir> hook <name>` shall exit 2 with no stdout and the stderr line of card T0-HOOK-LOAD-FAIL-CLOSED with the message `mod.main is not a function`.
  - R2. WHEN the CLI module loads with no callable `main`, on any other event or stdin that is not a JSON event, both hook forms shall exit 0 with no stdout and no stderr.
  - R3. WHEN the CLI module loads with no callable `main`, an `aidlc` command other than `aidlc hook` shall exit 1 with no stdout and `TypeError: mod.main is not a function` on stderr.
  - R4. WHEN the CLI module's `main` throws on a `PreToolUse` event, `aidlc hook auto` shall exit 1 with no stdout and the one stderr line `aidlc: <message>`.
  - R5. WHEN the CLI module fails to load, `bin/aidlc.js` shall end as card T0-HOOK-LOAD-FAIL-CLOSED states, for every event and command.
  - R6. `docs/ARCHITECTURE.md` shall state (a) both hook forms block a `PreToolUse` event when the CLI module has no callable `main`, (b) another event then exits 0, where a load failure exits 1, and (c) any other command exits 1.
  - R7. `changelog.d/T0-CLI-HOOK-MAIN-FAIL-CLOSED.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/hook-load-fail-closed.test.ts` test `T0-CLI-HOOK-MAIN-FAIL-CLOSED acceptance 1` passes for an empty `src/cli/main.ts` and for `export const main = 42;`, through both hook forms. Its other stdin are `Stop`, `UserPromptSubmit`, `{}`, `not json` and empty. RED on the base at its status assertion, actual 0, expected 2. [R1] [R2] [dod arm 2]
  - 2. The new test `T0-CLI-HOOK-MAIN-FAIL-CLOSED acceptance 2` passes: `aidlc goal list` with a `PreToolUse` event on stdin, for both modules of item 1. RED on the base at its status assertion, actual 0, expected 1. [R3] [dod arm 2]
  - 3. The new test `T0-CLI-HOOK-MAIN-FAIL-CLOSED acceptance 3` passes: a `main` that throws `boom` gives exit 1 and stderr `aidlc: boom`. [R4] [dod arm 2]
  - 4. The eight tests the file held before this card pass unchanged, and the other DoD files pass with no change. `git diff origin/main...HEAD -- tests/` adds lines only. [R5] [dod arm 2]
  - 5. Replaced code, reviewer-verified against the diff: the load try of `bin/aidlc.js` gains the `main` check after the import. The `failHookLoad` call gains a catch that drops its rethrow only when `mod` loaded and the value is the original error. `isHook`, the non-hook rethrow, the guard `typeof mod?.main === 'function'` and the call try stay unchanged. [R1] [R2] [R3] [R4] [R5]
  - 6. Attempt evidence: `npm run bench -- --check` passes on the candidate with the counts of the base, and each mutant of the Mutants table, applied alone, fails the test it names. RED evidence is, per failing test, the `not ok` line, the first line of its error text and its `expected` and `actual` lines, verbatim. [R1] [R2] [R3] [R4] [R5]
  - 7. Reviewer-verified against the diff: the `docs/ARCHITECTURE.md` sentences state R6 (a) to (c), and the fragment meets R7. [R6] [R7] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-HOOK-MAIN-FAIL-CLOSED]
budget: 55
tdd: true
diagnosis:
  root_cause: "`bin/aidlc.js:25` calls `main` only when it is a function, outside the load try. A CLI module that loads with no callable `main` passes the try and skips the call. So every command, `aidlc hook` included, exits 0 with no output, and Claude Code runs the tool call."
  same_class: "`bin/aidlc-hook.js` had the same gap with exit 1; card T0-HOOK-MAIN-FAIL-CLOSED fixes it, and this card reuses its message. Issue 1360 says other commands already fail. On 6caeb21e `aidlc goal list` exits 0 for both modules (probe-base.txt), so R3 corrects that claim, as answer A16 decides."
sweep: "On 6caeb21e `bin/aidlc.js:18-25` holds the load try and the guarded call, as issue 1360 cites. `.claude/settings.json` runs `bin/aidlc-hook.js`. `templates/claude/settings.json` runs `npx --no-install aidlc hook auto`, which reaches `bin/aidlc.js`; `src/scaffold/init.ts` picks one of the two. Only `tests/infra/bin-entry.test.ts` and `hook-load-fail-closed.test.ts` run `bin/aidlc.js` on stub CLI modules, and the bin-entry stubs export `main`. The test that reads the handler import still matches. The bench journeys run a healthy CLI module, so the counts do not change."
forbid:
  - network
  - "a change to src/, bin/aidlc-hook.js, bin/resolve-entry.js, bin/hook-load-failure.js, templates/, .claude/ or either settings file"
  - "a change to docs/OPERATIONS.md or docs/archive/: card T0-CLI-HOOK-MAIN-FAIL-CLOSED-DOCS changes the guide after T0-HOOK-MAIN-FAIL-CLOSED-DOCS"
non_goals:
  - "a `Stop` or `UserPromptSubmit` event with no callable `main`: it exits 0 as before (R2)"
  - "a changed `isHook` test, stdin read or entry resolution"
  - "the direct entry `node src/cli/main.ts`"
hygiene: "Prototype on main 6caeb21e with the T0-HOOK-MAIN-FAIL-CLOSED prototype applied, which equals main 07c8a97f in every file this card touches: 48 changed lines outside the card file (bin/aidlc.js 8, test 37, docs/ARCHITECTURE.md 2, fragment 1). Budget 55 is 115% of 48. The temporary package lives in a temporary directory, so the checkout is never broken."
doc_sync: "docs/ARCHITECTURE.md (R6) and the changelog fragment. docs/OPERATIONS.md (the Hooks load-failure sentences) changes in card T0-CLI-HOOK-MAIN-FAIL-CLOSED-DOCS."
---

# T0-CLI-HOOK-MAIN-FAIL-CLOSED

Issue: 1360 (card 1 of 2; T0-CLI-HOOK-MAIN-FAIL-CLOSED-DOCS is card 2)

## Deliverable
`aidlc hook auto` and `aidlc -C <dir> hook <name>` block a `PreToolUse` event, exit 2, when the CLI module loads with no callable `main`. Any other command then exits 1 with the error. Today all of them exit 0, and the tool call runs.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A16.txt`) is the decision under the owner's delegation: READY, no owner question. This card takes its code, tests, `docs/ARCHITECTURE.md` sentences and DoD. A16 orders the whole card after T0-HOOK-MAIN-FAIL-CLOSED-DOCS. That card waits for T0-OPS-ARCHIVE-VERIFY, and the archive series of issue 1342 is held for an owner ruling. In card round 1 Codex agreed to the split it chose for issue 1358: this card waits only for T0-HOOK-MAIN-FAIL-CLOSED, which shares its test file and `docs/ARCHITECTURE.md`. T0-CLI-HOOK-MAIN-FAIL-CLOSED-DOCS changes the guide later.

## Design
The load try of `bin/aidlc.js` throws `new TypeError('mod.main is not a function')` after the import when `mod.main` is not a function. The existing catch then rethrows for a command other than `aidlc hook` (R3). For `aidlc hook` it calls `failHookLoad`, which blocks a `PreToolUse` event (R1) and rethrows on any other. A catch on that call drops the rethrow when `mod` loaded and the value is the original error. So that event exits 0, as before (R2). A load failure leaves `mod` unset, and its rethrow ends the process as before (R5). The guarded call of `main` stays outside the try (R4).

## RED
Stand-in: none needed; the new tests use only helpers the file holds on the base. On the base acceptance 1 and 2 fail at their status assertions (`red.txt`). The excerpt of item 6 adds the `expected` and `actual` lines, because the first error line names only the case. Codex approved it in card round 1 for this card; it does not settle the pending ruling on issue 1342. Acceptance 3 passes on the base: it pins kept behaviour, and mutant M8 proves it.

## Mutants
Each is applied alone to `bin/aidlc.js` of the prototype (`mutants.txt`, by `mutants.mjs`).

| Id | Change | Fails |
|---|---|---|
| M1 | the check removed, as on the base | acceptance 1, acceptance 2 |
| M2 | the check reads only a missing `main` | acceptance 1, acceptance 2 (`main = 42`) |
| M3 | another message | acceptance 1, acceptance 2 |
| M4 | the check only for `aidlc hook` | acceptance 2 |
| M5 | the rethrow of `failHookLoad` not dropped | acceptance 1 (other stdin) |
| M6 | every rethrow dropped | `acceptance 3` of T0-HOOK-LOAD-FAIL-CLOSED |
| M7 | the `mod` test dropped from the catch | `acceptance 3` of T0-HOOK-LOAD-FAIL-CLOSED |
| M8 | `main` called inside the try | acceptance 3 |
| M9 | the check blocks on every event without the handler | acceptance 1 (other stdin) |

M10 drops the identity test `e !== err` and fails no test. It is equivalent today: `failHookLoad` throws only the error it receives. A16 keeps the test, so another error from a later handler still ends the process.

## Order with other cards
`depends_on: [T0-HOOK-MAIN-FAIL-CLOSED]`. That card changed `tests/surface/hook-load-fail-closed.test.ts` and line 52 of `docs/ARCHITECTURE.md`; it merged at b978162b (PR 1361). This card adds after both, and it reuses `noMain` of that card's tests. This card changes no file of the 12 archive cards of issue 1342. Registered card T1-R3-PANEL may edit the same line of `docs/ARCHITECTURE.md`; on a conflict the lane keeps both additions.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 48 lines outside this file, which leaves 51 for run records and R3 repairs. Recent card PRs wrote 40 to 49 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-name.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/infra/bin-entry.test.ts tests/surface/changelog-fragments.test.ts
npm run bench -- --check
```
- Expected exit code: 0
- Assertion: items 1 to 4 and 8 pass, and `changelog-fragments.test.ts` checks the form of the fragment. Item 5 and the text of item 7 are reviewer-verified. On the base acceptance 1 and 2 fail at their status assertions. The bench line is attempt evidence (item 6), outside the `dod_command`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1360/`, on main 6caeb21e with the T0-HOOK-MAIN-FAIL-CLOSED prototype applied: `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `bench.txt`, `bench-base.txt`, `probe-base.txt` and `probe-fix.txt` (by `probe.mjs`), `proto.diff`, `numstat.txt`, `impact.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## PR summary
### What
`aidlc hook auto` and `aidlc hook <name>` now block a `PreToolUse` event, exit 2, when the CLI module loads with no callable `main`. Any other command then exits 1 with `TypeError: mod.main is not a function`. Before, all of them exited 0 and Claude Code ran the tool call.
### Why / Intent
Issue 1360: `bin/aidlc.js` skipped a non-callable `main` silently. The issue said other commands already fail; on main they exited 0, so this card corrects that too.
### How / Behaviour
The load try throws a `TypeError` after the import when `mod.main` is not a function. The existing catch rethrows for a non-hook command and calls `failHookLoad` for a hook. A catch on that call drops its rethrow only when `mod` loaded and the value is the original error, so another event still exits 0.
### System impact
CLI/API/state compatibility: only a broken install changes: a hook on `PreToolUse` exits 2, any other command exits 1.
Performance and resource lifetime: one `typeof` check; `npm run bench -- --check` keeps the base counts.
Concurrency and locking: Not applicable: no lock or state.
### Security
Permissions and trust boundaries: a broken CLI install now blocks tool calls instead of letting them run.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none.
Dependency changes: Not applicable: none.
### Tests and review
Three new tests in `tests/surface/hook-load-fail-closed.test.ts`: both hook forms, `goal list`, and a throwing `main`.
Failure cases: mutants M1 to M9 each fail the test the card names; M10 is equivalent.
Evidence and verification limits: the DoD ran on Windows; CI runs the full suite and the build.
### Risk
Low: one check and one catch in the launcher, on paths a healthy install never takes.
Failure and detection: a broken install shows `cannot load the hook modules` with `mod.main is not a function`.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-CLI-HOOK-MAIN-FAIL-CLOSED, goal g-20261221045830-fc0cca, issue 1360.
### Docs
`docs/ARCHITECTURE.md` (hooks paragraph) and `changelog.d/T0-CLI-HOOK-MAIN-FAIL-CLOSED.md`. `docs/OPERATIONS.md` follows in T0-CLI-HOOK-MAIN-FAIL-CLOSED-DOCS.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | RED e3522275 (tests only on bbff0ec2): `not ok 9 - T0-CLI-HOOK-MAIN-FAIL-CLOSED acceptance 1: both hook forms exit 2 on a PreToolUse event and 0 with no output on any other stdin when the CLI module has no callable main [R1] [R2]`, `"" aidlc.js hook auto: `, `expected: 2`, `actual: 0`; GREEN: DoD | pass |
| 2 | RED e3522275: `not ok 10 - T0-CLI-HOOK-MAIN-FAIL-CLOSED acceptance 2: aidlc goal list exits 1 and names the missing main when the CLI module has no callable main [R3]`, `"":`, `expected: 1`, `actual: 0`; GREEN: DoD | pass |
| 3 | DoD: acceptance 3 (passes on the base too; M8 fails it) | pass |
| 4 | DoD: the eight earlier tests and the other DoD files; `tests/` adds lines only | pass |
| 5 | `git diff bbff0ec2 -- bin/aidlc.js`: the check in the try, the catch on `failHookLoad` | reviewer |
| 6 | bench `--check` exit 0, 6 journeys, counts equal the base in a checkout without `dist/`; `mutants.mjs`: M1-M3 fail acc. 1 and 2, M4 acc. 2, M5 and M9 acc. 1, M6 and M7 T0-HOOK-LOAD-FAIL-CLOSED acc. 3, M8 acc. 3 | pass |
| 7 | `git diff bbff0ec2 -- docs/ARCHITECTURE.md changelog.d/` | reviewer |
| 8 | DoD: `npm run typecheck`, `check:tree` included | pass |

Guards added: the `typeof` check (M1, M2 fail acc. 1 and 2); the `!mod` test (M7 fails); the drop of the rethrow (M5, M6 fail). Equivalent: M10 drops `e !== err`, since `failHookLoad` throws only the error it receives.
