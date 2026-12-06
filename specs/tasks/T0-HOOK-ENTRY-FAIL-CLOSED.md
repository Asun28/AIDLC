---
id: T0-HOOK-ENTRY-FAIL-CLOSED
title: "A throw outside a guard during a PreToolUse event blocks the tool call, in both hook entries"
status: merged
branch: T0-HOOK-ENTRY-FAIL-CLOSED
worktree: D:\wt\AIDLC\T0-HOOK-ENTRY-FAIL-CLOSED
allow_paths:
  - src/hooks/entry.ts
  - tests/surface/hook-entry-fail-closed.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-HOOK-ENTRY-FAIL-CLOSED.md
  - specs/tasks/T0-HOOK-ENTRY-FAIL-CLOSED.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-name.test.ts tests/surface/hooks.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. When code of `src/hooks/entry.ts` outside `runHook` throws while handling a `PreToolUse` event (the guard list `hookNamesFor`, the config load `loadHookConfig`, or any other step of `dispatchHook` and of `main` after the event is parsed), the hook shall return exit code 2 with no stdout and one stderr line `[aidlc hook] the hook could not decide; the tool call is blocked: <message>`, where `<message>` is the error's message with its line breaks joined by ` | ` (the form of `runHook`, card T0-HOOK-FAIL-CLOSED).
  - R2. On any other event (`Stop`, `UserPromptSubmit`, no name, stdin that is not a JSON object) such a throw shall behave as before: `dispatchHook` throws, `main` names it on stderr and exits 0, and `aidlc hook auto` ends as before.
  - R3. An event no throw reaches shall get the same result, stdout and stderr as before, and `npm run bench -- --check` shall pass.
  - R4. `docs/OPERATIONS.md`, Hooks section, the paragraph that starts `A guard that throws (card T0-HOOK-FAIL-CLOSED)` shall state R1 and R2 for a throw outside a guard (card T0-HOOK-ENTRY-FAIL-CLOSED).
acceptance:
  - 1. `tests/surface/hook-entry-fail-closed.test.ts`, new file: `dispatchHook` on a `PreToolUse` event whose `tool_name` is `{"toString":1,"valueOf":1}` (ToPrimitive throws a TypeError in `hookNamesFor`) returns exit 2, no stdout, stderr exactly the R1 line. RED on main (the call throws). [R1] [dod arm 3]
  - 2. Same file, the same event piped to `node bin/aidlc-hook.js` and to `node bin/aidlc.js hook auto` in a temporary git repository exits 2 with the R1 line on stderr and empty stdout through each entry. RED on main (exit 0, and a non-2 exit). [R1] [dod arm 3]
  - 3. Same file, a config load that throws on a `PreToolUse` Bash event returns exit 2 with the R1 line, and a thrown message `a\nb` gives `a | b`. The throw comes from a loader option of `dispatchHook` that the card adds (default `loadHookConfig`). RED is shown on the candidate with the option wired and the new catch not yet written: the test fails because the injected error escapes `dispatchHook`, not because of a missing option or a type error; the RED receipt names it. [R1] [dod arm 3]
  - 4. Same file, the injected config throw of item 3 on a `UserPromptSubmit` event and on a `Stop` event makes `dispatchHook` throw the injected error, as on main. The non-`PreToolUse` branch of the catch in `main` still writes the message and exits 0 (a subprocess check where the implementer finds a setup that throws on `Stop`, named in the attempt evidence; otherwise reviewer-verified against the diff). [R2] [dod arm 3]
  - 5. `tests/surface/hook-fail-closed.test.ts`, `hook-load-fail-closed.test.ts`, `hook-name.test.ts` and `hooks.test.ts` pass unchanged; `git diff origin/main --stat -- tests/` lists only the new file. `npm run bench -- --check` passes on the candidate (output pasted in the attempt evidence). [R3] [dod arm 3]
  - 6. `docs/OPERATIONS.md` states R1 and R2 in the paragraph named in R4 (reviewer-verified against the diff). `changelog.d/T0-HOOK-ENTRY-FAIL-CLOSED.md` holds one line in the form of `changelog.d/README.md`. [R4] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 90
tdd: true
diagnosis:
  root_cause: "`dispatchHook` (`src/hooks/entry.ts:68-70`) calls `hookNamesFor` and `loadHookConfig` outside any catch, and `main` maps every throw to exit 0 (`entry.ts:113-116`), so the fail-closed rule of `runHook` (`src/hooks/index.ts:871-879`) never sees them."
  same_class: "`aidlc hook auto` (`src/cli/main.ts:1735`) reaches the same code through `dispatchHook`, so a catch inside `dispatchHook` covers both entries; `main` also calls `hookNamesFor` itself (`entry.ts:105`) before `dispatchHook`. `renewSessionCardLeases` catches its own failures (`src/hooks/index.ts:594`, `:636`). `aidlc hook <name>` calls `runHook` directly: a guard-body throw is already blocked there, but its config load (`src/hooks/index.ts:867`) stays outside that catch and outside this card."
sweep: "Issue 544, audit index 532, main at 77a066c2. `readStdinJson` (`src/hooks/index.ts:840`) casts parsed JSON with no check, so `tool_name` can be any JSON value; `String()` of an object whose `toString` and `valueOf` are not callable throws. `loadHookConfig` resolves the repository through `configDir` before its read-error handling (`src/hooks/index.ts:210`). Callers of `dispatchHook`: `main` in `entry.ts` and `src/cli/main.ts:1735`."
forbid: [network, changing a guard's decision, changing the Stop or UserPromptSubmit result]
non_goals:
  - "a module load failure (card T0-HOOK-LOAD-FAIL-CLOSED) or a guard throw (card T0-HOOK-FAIL-CLOSED), already covered"
  - "validating the event's fields with a schema"
  - "`aidlc hook <name>`, which reaches only `runHook`, whose config load stays outside its catch (a follow-up issue)"
---

# T0-HOOK-ENTRY-FAIL-CLOSED

## Deliverable
Issue 544: a `PreToolUse` event whose handling throws outside a guard is blocked (exit 2) in `bin/aidlc-hook.js` and in `aidlc hook auto`; other events keep their result.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-name.test.ts tests/surface/hooks.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
The hook entry blocks a `PreToolUse` tool call when its own code throws outside a guard. Both `bin/aidlc-hook.js` and `aidlc hook auto` do this.

### Why / Intent
Issue 544. A throw in `hookNamesFor` or in the config load made the entry exit 0. Claude Code then ran the tool with no guard decision.

### How / Behaviour
`dispatchHook` catches a throw on a `PreToolUse` event and returns exit 2 with one stderr line. `main` does the same for its own `hookNamesFor` call. On `PreToolUse`, `main` also passes a throw of the repository lookup wait (`settleRepoIdentity`, a malformed `cwd` only) to that block. Other events rethrow and exit 0 as before.

### System impact
Only `src/hooks/entry.ts` changes. `dispatchHook` gets a `loadConfig` option for tests; the default is `loadHookConfig`.

### Security
The hook now fails closed on more errors. No guard decision changes, and no new input is read.

### Tests and review
A new file, `tests/surface/hook-entry-fail-closed.test.ts`, tests four acceptance items in-process and through both bin entries. The existing hook tests pass unchanged. R3 review follows.

### Risk
Low. A throw that repeats on every `PreToolUse` event blocks Bash and edit calls. Read, Grep and Glob still work, so the session can read the error.

### Ownership
The aidlc hooks area owns this change.

### Docs
`docs/OPERATIONS.md`, Hooks section, states the new rule. The changelog fragment is `changelog.d/T0-HOOK-ENTRY-FAIL-CLOSED.md`.

## Attempt evidence

RED: commit d98d2b8b (`loadConfig` option wired, no catch): items 1 and 3 failed with the thrown error escaping `dispatchHook` (`Cannot convert object to primitive value`, `no config`); item 2 failed with `expected: 2, actual: 0` from `bin/aidlc-hook.js`; item 4 passed (behaviour as on main).

| Item | Proof | Result |
|---|---|---|
| 1 [R1] | `acceptance 1` in `tests/surface/hook-entry-fail-closed.test.ts`: `tool_name` `{"toString":1,"valueOf":1}` gives exit 2, stderr the R1 line | pass (RED at d98d2b8b) |
| 2 [R1] | `acceptance 2`: same event piped to `node bin/aidlc-hook.js` and `node bin/aidlc.js hook auto` in a temp git repo: exit 2, empty stdout, R1 line | pass (RED at d98d2b8b: exit 0) |
| 2 [R1], R3 F1 | `acceptance 2 (R3 F1)`: `{"hook_event_name":"PreToolUse","tool_name":"Read","cwd":{}}` piped to `node bin/aidlc-hook.js`: the repository lookup wait throws; exit 2, empty stdout, R1 line with the `path.resolve({})` message | pass (RED at f3c0d2ec: `expected: 2, actual: 0`) |
| 3 [R1] | `acceptance 3`: injected `loadConfig` throw on a Bash event gives exit 2; `a\nb` gives `a \| b`, `a\r\nb\rc` gives `a \| b \| c` | pass (RED at d98d2b8b: `no config` escaped) |
| 4 [R2] | `acceptance 4`: the injected throw escapes `dispatchHook` on `UserPromptSubmit` and `Stop`. Subprocess: `Stop` with `"cwd":{}` makes the config load throw; `bin/aidlc-hook.js` exits 0, stderr `[aidlc hook] The "paths[0]" argument must be of type string. Received an instance of Object` | pass |
| 5 [R3] | hook-fail-closed, hook-load-fail-closed, hook-name, hooks tests pass unchanged; `git diff origin/main --stat -- tests/` lists only `tests/surface/hook-entry-fail-closed.test.ts`. `npm run bench -- --check`: `bench: every count within its ceiling (6 journeys)`, exit 0 | pass |
| 6 [R4] | `docs/OPERATIONS.md` Hooks paragraph extended; `changelog.d/T0-HOOK-ENTRY-FAIL-CLOSED.md` one line | pass (reviewer-verified) |
| 7 | `npm run typecheck` clean; `npm run check:tree` 87/87 pass | pass |

Guard sweep (each loosened form run against `tests/surface/hook-entry-fail-closed.test.ts`, then restored):

| Guard | Loosened form | Test that failed |
|---|---|---|
| `dispatchHook` catch: rethrow unless `PreToolUse` | rethrow removed (always block) | acceptance 4 |
| `dispatchHook` catch: block on `PreToolUse` | always rethrow | acceptance 1, 2, 3 |
| `main` catch: `event?.hook_event_name === 'PreToolUse'` | `event !== null` (always block) | acceptance 4 |
| `main` catch: same | branch removed | acceptance 2 |
| `entryBlock` split `/\r\n\|\r\|\n/` | `/\n/` | acceptance 3 |
| `entryBlock` split | `/\r\|\n/` (CRLF gives two separators) | acceptance 3 |
| `main` settlement catch: rethrow only on `PreToolUse` (R3 F1) | rethrow removed | acceptance 2 (R3 F1) |
| `main` settlement catch: same | rethrow on every event | equivalent: the wait throws only on a malformed `cwd`; on `Stop` and `UserPromptSubmit` that `cwd` makes the config load in `dispatchHook` throw the same TypeError, so the entry prints the same line and exits 0 either way (checked by hand: both events print `[aidlc hook] The "paths[0]" argument must be of type string. Received an instance of Object`, exit 0); an event with no name never waits |

bench (`npm run bench -- --check`, exit 0):
```
ok   hook.pre-bash        [src] modules 114/109  depBytes 854k/853k  startFsCalls 1/113 (other entry)  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.pre-edit        [src] modules 114/109  depBytes 854k/853k  startFsCalls 1/113 (other entry)  fsCalls 9/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.prompt          [src] modules 115/110  depBytes 854k/853k  startFsCalls 1/113 (other entry)  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 258/258  | deps zod 854k
ok   hook.stop            [src] modules 118/113  depBytes 854k/853k  startFsCalls 1/113 (other entry)  fsCalls 8/8  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   hook.stop.200-goals  [src] modules 118/113  depBytes 854k/853k  startFsCalls 1/113 (other entry)  fsCalls 208/409  fsBytesRead 310k/307k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   cli.start            [src] modules 260/254  depBytes 1.27M/1.27M  startFsCalls 1/113 (other entry)  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet
```
