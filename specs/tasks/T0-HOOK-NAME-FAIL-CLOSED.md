---
id: T0-HOOK-NAME-FAIL-CLOSED
title: "aidlc hook <name> blocks a PreToolUse call when the config load of runHook throws, as the dispatcher does"
status: merged
branch: T0-HOOK-NAME-FAIL-CLOSED
worktree: D:\wt\AIDLC\T0-HOOK-NAME-FAIL-CLOSED
allow_paths:
  - src/hooks/index.ts
  - tests/surface/hook-name-fail-closed.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-HOOK-NAME-FAIL-CLOSED.md
  - specs/tasks/T0-HOOK-NAME-FAIL-CLOSED.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/hook-name-fail-closed.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-name.test.ts tests/surface/hooks.test.ts tests/surface/protect-git.test.ts tests/surface/ps-guard-read.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/stdin-script.test.ts tests/surface/stop-journal.test.ts tests/scenarios/prod-gate-generation.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When the config load that `runHook` (`src/hooks/index.ts`) makes for a caller that passes no `config` throws on a `PreToolUse` event, `runHook` shall return exit code 2, no stdout and one stderr line `[aidlc hook] <guard name> could not decide; the tool call is blocked: <message>`, the message's line breaks joined by ` | ` (the block of card T0-HOOK-FAIL-CLOSED), for each name of `HOOK_NAMES`, so that `aidlc hook <name>` exits 2 with that line.
  - R2. On any other event (`Stop`, `UserPromptSubmit`, no `hook_event_name`) `runHook` shall throw the error of that load, as on main, so that `aidlc hook <name>` exits 1 with `aidlc: <message>` on stderr (`bin/aidlc.js`).
  - R3. A call of `runHook` that is given a `config`, and a call whose load does not throw, shall return what it returns on main, so `bin/aidlc-hook.js` and `aidlc hook auto`, whose `dispatchHook` loads the config itself, keep their results and their line `[aidlc hook] the hook could not decide; the tool call is blocked: <message>` (card T0-HOOK-ENTRY-FAIL-CLOSED), and `npm run bench -- --check` shall pass.
  - R4. `docs/OPERATIONS.md`, Hooks section, shall gain one paragraph, the last of the section, that states for `aidlc hook <name>` (card T0-HOOK-NAME-FAIL-CLOSED): the case of R1, with a `cwd` that is not a string as its example; its result (exit 2, no stdout, the stderr line with the guard's name); that on a `Stop` or `UserPromptSubmit` event the command still exits 1 with `aidlc: <message>`; and that `bin/aidlc-hook.js` and `aidlc hook auto` keep the line of card T0-HOOK-ENTRY-FAIL-CLOSED. This card shall change no other paragraph of the file.
  - R5. `changelog.d/T0-HOOK-NAME-FAIL-CLOSED.md` shall state that `aidlc hook <name>` exits 2 on a `PreToolUse` event whose config load throws, where it exited 1 and Claude Code ran the tool call, and that every other event keeps its result.
acceptance:
  - 1. `tests/surface/hook-name-fail-closed.test.ts`, new file, in process, one test for each name of `HOOK_NAMES`, so each shows its own failure. On a `PreToolUse` Bash event (`npm test`) with `{}` as its `cwd` and as the `cwd` option, `runHook(<name>, event, { cwd, env: {} })` deep-equals `{ exitCode: 2, stderr }`, the R1 line with the message `path.resolve({})` throws, read from that call in the test. RED on main, where each call throws that TypeError at `src/hooks/index.ts:865`. [R1] [dod arm 3]
  - 2. Same file. A `cwd` that is an instance of a class whose `name` is `a\r\nb\rc\nd` puts the three kinds of line break into the message of `path.resolve`; `runHook('production-gate', ...)` then returns the R1 line whose message is the thrown one with that name replaced by the literal `a | b | c | d`. RED on main, where the call throws. [R1] [dod arm 3]
  - 3. Same file, through the entry. `node bin/aidlc.js hook production-gate`, with the child environment that `tests/surface/hook-entry-fail-closed.test.ts` builds (`childEnv`, an `AIDLC_STATE_DIR` inside a directory from `tmpDir` of `tests/infra/helpers.ts`), fed `{"hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"npm test"},"session_id":"hook-name","cwd":{}}`, exits 2 with empty stdout and a stderr that is the R1 line and one line feed. RED on main, where `bin/aidlc.js:30-33` prints `aidlc: ` and the message and exits 1. [R1] [dod arm 3]
  - 4. Same file, kept behaviour, passing on main too. In process with the `{}` `cwd`, `runHook` throws a `TypeError` with the message of `path.resolve({})` for `verify-before-done` on a `Stop` event, `route-new-work` on a `UserPromptSubmit` event and `production-gate` on the event of item 1 without its `hook_event_name`. Through the entry of item 3, `hook verify-before-done` fed a `Stop` event and `hook route-new-work` fed a `UserPromptSubmit` event, each with `"cwd":{}`, exit 1 with empty stdout and a stderr that is `aidlc: `, that message and one line feed. [R2] [dod arm 3]
  - 5. Same file, kept behaviour, passing on main too. `dispatchHook(event, { env: {} })` on the event of item 1 deep-equals `{ exitCode: 2, stderr }` with the line of card T0-HOOK-ENTRY-FAIL-CLOSED, not the R1 line, and `runHook('production-gate', event, { cwd, env: {}, config: DEFAULT_HOOK_CONFIG })` deep-equals `{ exitCode: 0 }`, since a call given a `config` loads none. [R3] [dod arm 3]
  - 6. The eleven test files of the DoD other than the new one and `changelog-fragments.test.ts`, which hold every call of `runHook` in `tests/` and the tests of the three hook entries, pass unchanged, `git diff origin/main...HEAD --stat -- tests/` (three dots, so a base that moved adds no file) lists only the new file, and `npm run bench -- --check` passes on the candidate (output pasted in the attempt evidence). [R3] [dod arm 3]
  - 7. Guard sweep in the attempt evidence, each change made alone, the new test file run, the failing test recorded, then restored: the load put back before the `try` fails items 1 to 3; a block on every event fails item 4; a line-break split the candidate adds, narrowed to `\n` alone, fails item 2 (a candidate that reuses the catch of main adds none and says so). [R1] [R2] [dod arm 3]
  - 8. `docs/OPERATIONS.md` holds the paragraph of R4 with its four statements and no other change, and `changelog.d/T0-HOOK-NAME-FAIL-CLOSED.md` holds one line in the form of `changelog.d/README.md` that states R5 (both reviewer-verified against the diff). [R4] [R5] [dod arm 3]
  - 9. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 140
tdd: true
diagnosis:
  root_cause: "`runHook` loads the config at `src/hooks/index.ts:865`, before the `try` of `:869`, so its catch (`:871-877`, card T0-HOOK-FAIL-CLOSED) never sees a throw of the load. `aidlc hook <name>` calls it with no `config` and no catch of its own (`src/cli/main.ts:1730-1739`), so the throw reaches `bin/aidlc.js:30-33`, which exits 1, and Claude Code runs the tool call on that exit code."
  same_class: "`dispatchHook` loads the config inside its own catch and passes it on (`src/hooks/entry.ts:67-74`, `:90`, `:94`, `:100`), so `bin/aidlc-hook.js` and `aidlc hook auto` already block; acceptance 5 pins their line. `src/cli/main.ts:1735` is the only call of `runHook` in `src/` without a `config`. An unknown name returns its exit 2 line before any load (`src/hooks/index.ts:862`). The load runs for every name, also for a guard that reads no config."
sweep: "Main at 594d720a. Every catch on the path of `node bin/aidlc.js hook <name>`: `bin/aidlc.js:19-24` sends a failed module import to `failHookLoad`; `bin/aidlc.js:28-34` catches every rejection, prints `aidlc: <message>` and exits 1; the `-C` check refuses with exit 2 under `hook` (`src/cli/main.ts:273-292`); `readStdinJson` turns a parse failure into `{}` and checks no field, so `cwd` can be any JSON value (`src/hooks/index.ts:838-844`); `renewSessionCardLeases` swallows every throw (`:592`, `:634`); `runHook` blocks a guard's throw on `PreToolUse` and rethrows on other events (`:869-877`). `loadHookConfig` returns a `HookConfigError` for a lookup, read, parse or pattern failure; the throws found in it come from `resolveRepoIdentity`, reached through `configDir` (`:190`, `:210`): `path.resolve` on a `cwd` that is not a string (`src/state/paths.ts:79`) and a repository lookup still running at 120 seconds (`:51`). `git grep -l 'runHook(' -- tests` lists nine files, all in the DoD; none expects a throw of the load, and `mainDecision` (`tests/surface/hooks.test.ts:568`) passes a `config`. No test pins the last paragraph of the Hooks section (`docs/OPERATIONS.md:435`) or its paragraph count. Overlap with cards in flight: T0-SECRET-TOKEN-PATTERNS changes `SECRET_PATTERNS` (`src/hooks/index.ts:523`), 338 lines above `runHook`; T0-HOOK-STDIN-EOF (in review on 2026-11-29) rewrites `readStdin` in `src/hooks/entry.ts`, which this card does not change, and adds a sentence to the paragraph at `docs/OPERATIONS.md:435`; T0-HOOK-COMMAND-ROOT edits `:390`. The paragraph of R4 is a new one after `:436`, so it shares no line with them; the second card to ship syncs its base and reruns its DoD."
forbid: [network, changing a guard's decision, changing the Stop or UserPromptSubmit result]
non_goals:
  - "a throw of `process.cwd()`, read only when neither `-C`, the event nor the caller names a directory (`src/cli/main.ts:1732`, `src/hooks/index.ts:863`): the command still exits 1 on it, under `aidlc hook auto` as well"
  - "a config load made only for the guards that read the config, and validating the event's fields with a schema"
  - "a catch in `src/cli/main.ts` or `src/hooks/entry.ts`, or a second form of the block line"
  - "the Setup sentence of `docs/OPERATIONS.md` (`:87`) that a command exits 1 when the repository lookup is still running at 120 seconds, which `aidlc hook auto` has not followed on a `PreToolUse` event since card T0-HOOK-ENTRY-FAIL-CLOSED"
hygiene: "Issue 597, the follow-up named in the non-goals of card T0-HOOK-ENTRY-FAIL-CLOSED (PR 595, issue 544). Reproduced in process on main at 594d720a: the calls of items 1 and 2 throw, and the in-process rows of items 4 and 5 hold. Run through the entry on main at c05e3368: `hook verify-before-done` fed a `Stop` event and `hook production-gate` fed the `PreToolUse` event of item 3, each with `\"cwd\":{}`, exit 1 with the stderr line `aidlc: The \"paths[0]\" argument must be of type string. Received an instance of Object`. The `UserPromptSubmit` entry row of item 4 is read from `bin/aidlc.js:28-34`, not from a run: if it fails on main at RED, stop and report before any source change."
doc_sync: none
---

# T0-HOOK-NAME-FAIL-CLOSED

## Deliverable
Issue 597. A `PreToolUse` event on which the config load of `runHook` throws is blocked, exit 2 with one stderr line that names the guard, so `aidlc hook <name>` blocks where `bin/aidlc-hook.js` and `aidlc hook auto` already do. Every other event keeps its result.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/hook-name-fail-closed.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-name.test.ts tests/surface/hooks.test.ts tests/surface/protect-git.test.ts tests/surface/ps-guard-read.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/stdin-script.test.ts tests/surface/stop-journal.test.ts tests/scenarios/prod-gate-generation.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
`aidlc hook <name>` now blocks a PreToolUse event when the config load of `runHook` throws. It exits 2 with one stderr line that names the guard.

### Why / Intent
Issue 597. Before this change the throw reached `bin/aidlc.js`, which exited 1, and Claude Code ran the tool call.

### How / Behaviour
`runHook` now loads the config inside its existing `try`. The catch of card T0-HOOK-FAIL-CLOSED blocks the throw on PreToolUse and rethrows it on every other event.

### System impact
Only `aidlc hook <name>` changes, and only on a PreToolUse event whose config load throws. `bin/aidlc-hook.js` and `aidlc hook auto` pass a config, so their result does not change.

### Security
The change closes a fail-open path in the per-guard hook entry. A malformed event can no longer let a tool call through by a load error.

### Tests and review
The new file `tests/surface/hook-name-fail-closed.test.ts` has one test for each guard name, a line-break case and an entry case. It also pins the Stop, UserPromptSubmit and dispatcher results, which pass on main too.

### Risk
Low. The diff in `src/hooks/index.ts` moves two statements into the `try` and changes one comment.

### Ownership
The hooks module owns this change. Card T0-HOOK-NAME-FAIL-CLOSED is the record.

### Docs
`docs/OPERATIONS.md` gets one new last paragraph in the Hooks section. `changelog.d/T0-HOOK-NAME-FAIL-CLOSED.md` records the change.

## Attempt evidence

Attempt 1, base 6683f1fa. RED commit d8ffefd6 adds the test file alone. On the base, tests 1 to 10 fail and tests 11 to 17 pass (17 tests, 7 pass, 10 fail).

| Item | Proof | Result |
|---|---|---|
| 1 | `hook-name-fail-closed.test.ts`, eight tests `acceptance 1: runHook('<name>') ...`, one for each name of `HOOK_NAMES` | Base: each fails, TypeError thrown at `runHook (src/hooks/index.ts:865:36)` through `loadHookConfig :210` and `configDir :190`. Candidate: 8 pass. |
| 2 | Same file, `acceptance 2: the block line joins each kind of line break ...` | Base: fails, the call throws TypeError. Candidate: pass. |
| 3 | Same file, `acceptance 3: aidlc hook production-gate exits 2 ...` | Base: fails with status 1 and stderr `aidlc: The "paths[0]" argument must be of type string. Received an instance of Object`. Candidate: pass. |
| 4 | Same file, five tests `acceptance 4: ...`, three in process (Stop, UserPromptSubmit, no `hook_event_name`) and two through `bin/aidlc.js hook` (Stop, UserPromptSubmit) | Base: each of the five passes, the UserPromptSubmit entry row included. Candidate: 5 pass. |
| 5 | Same file, `acceptance 5: dispatchHook keeps the entry block line ...` and `acceptance 5: runHook given a config ...` | Base: both pass. Candidate: both pass. |
| 6 | The DoD runs the eleven other test files unchanged. `git diff origin/main...HEAD --stat -- tests/` lists only `tests/surface/hook-name-fail-closed.test.ts` (116 insertions). `git diff origin/main...HEAD -U0 -- tests/` has one hunk, `@@ -0,0 +1,116 @@` in `/dev/null` to the new file, so no existing line changed. `npm run bench -- --check` on the candidate: `bench: every count within its ceiling (6 journeys)`, all six journeys `ok` (hook.pre-bash, hook.pre-edit, hook.prompt, hook.stop, hook.stop.200-goals, cli.start). | Pass. |
| 7 | Guard sweep, each change made alone, the new test file run, then the candidate restored and rerun (17 pass) | See the sweep rows below. |
| 8 | `git diff origin/main -U0 -- docs/OPERATIONS.md` adds one paragraph and one blank line after the last paragraph of the Hooks section, and removes nothing. The paragraph states: the R1 case with a `cwd` that is not a string; exit 2, no stdout and the stderr line with `<guard>`; Stop and UserPromptSubmit still exit 1 with `aidlc: <message>`; `bin/aidlc-hook.js` and `aidlc hook auto` keep the line of card T0-HOOK-ENTRY-FAIL-CLOSED. `changelog.d/T0-HOOK-NAME-FAIL-CLOSED.md` holds one line; `changelog-fragments.test.ts` runs in the DoD. | Pass (reviewer to verify against the diff). |
| 9 | `npm run typecheck` and `npm run check:tree`, arms 1 and 2 of the DoD | Pass (DoD output below). |

Guard sweep (item 7):

| Guard | Loosened form | Result |
|---|---|---|
| The load inside the `try` | The load put back before the `try` (the base file) | Tests 1 to 10 fail (items 1, 2, 3); 7 pass. |
| `if (event.hook_event_name !== 'PreToolUse') throw err;` (kept from main, now also covers the load) | Line removed, so every event blocks | Tests 11 to 15 fail (item 4); 12 pass. |
| Line-break split | The candidate adds none: it reuses the catch of main. As an extra check, main's split narrowed to `/\n/` | Test 9 fails (item 2); 16 pass. |

Sweep of the catches on the path of `node bin/aidlc.js hook <name>`, checked at 6683f1fa: the card's `sweep` still holds. `bin/aidlc.js:19-24` sends a failed import to `failHookLoad`; `bin/aidlc.js:28-34` catches every rejection and exits 1 (rethrow as exit 1); the `-C` check exits 2 under `hook` (`src/cli/main.ts:273-292`); `readStdinJson` swallows a parse failure (`src/hooks/index.ts:838-844`); `renewSessionCardLeases` swallows every throw (outer `try` at `:592`, catch at `:634`); the `runHook` catch blocks on PreToolUse and rethrows on other events (`:871-877` on the base). `git grep -l 'runHook(' -- tests` at 6683f1fa lists the nine files the card names, all in the DoD.
