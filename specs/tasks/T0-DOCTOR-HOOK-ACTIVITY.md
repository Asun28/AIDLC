---
id: T0-DOCTOR-HOOK-ACTIVITY
title: "aidlc doctor prints hookActivity, whether a hook event of this session reached the hook entry in the current or the previous minute"
status: merged
branch: T0-DOCTOR-HOOK-ACTIVITY
worktree: D:\wt\AIDLC\T0-DOCTOR-HOOK-ACTIVITY
allow_paths:
  - src/hooks/index.ts
  - src/probes/hook-wiring.ts
  - src/cli/main.ts
  - tests/surface/hook-activity.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-DOCTOR-HOOK-ACTIVITY.md
  - specs/tasks/T0-DOCTOR-HOOK-ACTIVITY.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/hook-activity.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/hook-wiring-local.test.ts tests/surface/init-no-package.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/surface/hook-lazy.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `src/hooks/index.ts` shall export the path of a session's heartbeat marker and the length of its window as one function and one constant that `renewSessionCardLeases` itself uses, with the marker path, its content and every decision of that function as on main.
  - R2. `hookActivityReport`, in `src/probes/hook-wiring.ts`, given the session id or none, whether the state has a leases directory, the marker as its text, as absent or as a read error code, the time and the window length, shall return `unavailable: not a Claude Code session` for no session, else `unavailable: no lease directory yet` for a state without that directory, else `unreadable: <code>` for a read error, `none: no hook event recorded for this session` for an absent marker, and `invalid: the marker holds no minute window` for a text that is not made of decimal digits only or that names a number above `Number.MAX_SAFE_INTEGER`.
  - R3. For a marker that holds the window `w`, with `c` the window of the given time, the function shall return `recent: a hook event of this session reached the hook entry in the current or the previous minute; whether a guard ran for this call is not shown` when `w` is `c` or `c - 1`, `older: the recorded window of this session is <c - w> minute windows behind the current one` when `w` is below `c - 1`, and `invalid: the marker is later than now` when `w` is above `c`.
  - R4. `aidlc doctor` shall print the key `hookActivity` directly after `hookCommand`, with the value of `hookActivityReport` for the session named by `AIDLC_SESSION`, else by `CLAUDE_CODE_SESSION_ID`, else none, for the marker of that session under the state directory, and for the time of the run, while every other key, the exit code of doctor and the files of the state directory stay as on main.
  - R5. `docs/OPERATIONS.md`, Hooks section, shall hold a paragraph of its own that starts `Hook activity (card T0-DOCTOR-HOOK-ACTIVITY).`, directly after the paragraph that starts `On a repository with no Node package (card T1-INIT-HOOK-PATH)`, which states (a) that on a `PreToolUse` or `UserPromptSubmit` event the hook entry tries to record the current minute window in the session's marker under `<state>/heartbeat/` when the state has a leases directory, that a later event of the same window writes nothing, and that a write that fails is not reported, (b) that `aidlc doctor` prints `hookActivity` from that marker and what each of its values `recent`, `older`, `none`, `invalid`, `unreadable` and `unavailable` means, (c) that `recent` shows that a hook event reached the hook entry and does not show that a guard ran or passed, for this call or any other, because the marker is written before the guards are chosen, (d) that `none` or `older` means that no recent marker was read, which also happens when the hooks ran and the marker could not be written, and that the `hookCommand` line and the settings file are the place to look, (e) that the session is the one `AIDLC_SESSION` names, else the Claude Code session, and that the line is `unavailable` with neither, and (f) that the line changes no exit code and writes nothing.
  - R6. `docs/ARCHITECTURE.md`, Module map, shall state in one sentence added to the `hook-wiring.ts` part of the paragraph that starts with `src/probes/` in backticks (a) that `hookActivityReport` gives doctor its `hookActivity` line from the heartbeat marker of the session and (b) that it is evidence that a hook event arrived and not that a guard decided.
  - R7. `changelog.d/T0-DOCTOR-HOOK-ACTIVITY.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/surface/hook-activity.test.ts`, new file, one test per value of R2 and R3 on `hookActivityReport`: no session; no leases directory; a read error code; an absent marker; the texts `x`, an empty text, `12.5`, `-5`, a number with a space before it and a number of 20 digits, each `invalid`; a window equal to the current one; the previous one; two windows back, with `2 minute windows behind`; one window ahead. RED on main, where the function does not exist. [R2] [R3] [dod arm 3]
  - 2. Same file, minute boundary, one test per case: a marker written for `2026-11-30T10:00:59.999Z` is `recent` at `10:01:00.000Z` and at `10:01:59.999Z` and `older` at `10:02:00.000Z`. [R3] [dod arm 3]
  - 3. Same file. After one call of `renewSessionCardLeases` for a `PreToolUse` event of session `s1` in a state with a leases directory, `aidlc doctor --json` through `runCliInProcess` with `CLAUDE_CODE_SESSION_ID` `s1` and no `AIDLC_SESSION` has a `hookActivity` that starts `recent:`; with `CLAUDE_CODE_SESSION_ID` `s2` it starts `none:`; with `AIDLC_SESSION` `s1` and `CLAUDE_CODE_SESSION_ID` `s2` it starts `recent:`; with neither variable it is `unavailable: not a Claude Code session`. One test per case; the keys of the doctor JSON are those of main with `hookActivity` directly after `hookCommand`; the marker that hook call wrote is the file `<state>/heartbeat/<first 16 hex characters of the sha256 of s1>`, a path the test computes itself and not with the exported function. RED on main. [R1] [R4] [dod arm 3]
  - 4. Same file. The files under the state directory are byte-equal before and after each doctor call of item 3, and the exit code of doctor equals the one it has with the marker removed. [R4] [dod arm 3]
  - 5. `tests/surface/lease-heartbeat.test.ts`, `tests/surface/hook-wiring-local.test.ts`, `tests/surface/init-no-package.test.ts`, `tests/surface/doctor-interrupted-writes.test.ts`, `tests/surface/hook-lazy.test.ts` and `tests/surface/bench.test.ts` pass with no line changed. [R1] [R4] [dod arm 3]
  - 6. Guard sweep in the attempt evidence: with `c - 1` read as `older`, with a later window read as `recent`, with the order of the first three answers of R2 changed, and with the marker path of the exported function changed by one character, at least one test of items 1 to 3 fails, named in a table of rule, test and result. [R1] [R2] [R3]
  - 7. `docs/OPERATIONS.md` holds the paragraph of R5 with its six statements, `docs/ARCHITECTURE.md` the sentence of R6 with its two, and no other sentence of either file changed (reviewer-verified against the diff); the changelog fragment holds its one line. [R5] [R6] [R7] [dod arm 3]
  - 8. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-HOOK-COMMAND-ROOT]
budget: 200
size_exception: "Owner, in session 2026-12-02 (ruling 1A): approved at the size Codex estimated before intake (about 200: about 140 test lines for the report, boundary and integration cases plus about 60 implementation and docs lines); the source-card cap is 150."
tdd: true
sweep: "Main at 1b282e9d (refreshed before intake). `renewSessionCardLeases` (`src/hooks/index.ts:634`) runs first on every `PreToolUse` and `UserPromptSubmit` event (`src/hooks/entry.ts:87`), before `hookNamesFor` chooses the guards; it returns before the marker when the state has no leases directory (`:641`), builds the marker path at `:642` from the sha256 of the session, and writes the window of `HEARTBEAT_WINDOW_MS` (`:619`, one minute) at `:653` when the stored window is older. Its session is `AIDLC_SESSION`, else the event's `session_id` (`hookSession`, `:611`), else `CLAUDE_CODE_SESSION_ID`. Doctor prints `hookCommand` from `hookWiringReport` (`src/cli/main.ts:455`, in `doctor` at `:419`), which shows that the wired file exists and not that it ran. `src/cli/main.ts` already imports `src/hooks/index.ts` (`:62`) and `src/probes/hook-wiring.ts` (`:20`), so the CLI start loads no new module, and `src/probes/` cannot import `src/hooks/` under the layer rule, so the report takes the marker as an argument. T0-HOOK-COMMAND-ROOT (PR 696) and T0-HOOK-EXIT-AFTER-LOOKUP (PR 691) have merged, and so have T0-STATUS-CMD, T0-REVIEW-R3-AREAS and T0-CARDS-IMPACT-CLI (PRs 737, 741, 743), which edited `src/cli/main.ts` and `docs/OPERATIONS.md`. Doc anchors at this base: the Hooks card-base paragraph `docs/OPERATIONS.md:414`, `On a repository with no Node package` `:451`, the `src/probes/` paragraph `docs/ARCHITECTURE.md:22`. The card adds no file under `src/`, so the bench start file-call count (138, at its ceiling) does not move."
forbid: [network, "a change of what a hook event decides, prints or writes", "a doctor exit code that depends on the new line"]
non_goals:
  - "proof that a guard ran, passed or covers a tool: the marker is written before the guards are chosen"
  - "the events the wiring does not match (issue 625) and a hook that cannot start (issue 622): the line shows their effect as `none` or `older` and repairs neither"
  - "a new marker, a new write on the hook path, or a session with `AIDLC_SESSION` set for one command only, whose marker has another name"
hygiene: "Borrow review of 2026-11-30, accepted by Claude and Codex. ai-sdlc reads a module as healthy only from a record the module wrote after it did its work (`pipeline-cli/src/hierarchy/module-health.ts:103-131` at 01dae642, and its tasks aisdlc-1357 and aisdlc-1358, where a component had read as healthy without having done its work). Here issues 621 and 622 describe guards that are wired and do not run, which `hookCommand` cannot show. The claim must stay as narrow as the evidence: the words of `recent` say what is not shown. Before the first R3, run every test file that reads `docs/OPERATIONS.md` or `docs/ARCHITECTURE.md` (lesson of 2026-11-11, T0-RELEASE-OP-REISSUE). One test per case an item asks a RED for (lesson of 2026-11-29, T0-HOOK-STDIN-EOF)."
doc_sync: none
---

# T0-DOCTOR-HOOK-ACTIVITY

## Deliverable
`aidlc doctor`, the entry check of every route, says whether a hook event of the session arrived in the last minute or two. A session whose hooks are wired and do not run reads `none` or `older` there, where today every line of doctor reads the same as in a guarded session. The line is evidence that an event arrived, not that a guard decided.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/hook-activity.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/hook-wiring-local.test.ts tests/surface/init-no-package.test.ts tests/surface/doctor-interrupted-writes.test.ts tests/surface/hook-lazy.test.ts tests/surface/bench.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
`aidlc doctor` prints a new line, `hookActivity`, directly after `hookCommand`. It says whether a hook event of this session reached the hook entry in the current or the previous minute. Example in a session whose hooks ran: `hookActivity recent: a hook event of this session reached the hook entry in the current or the previous minute; whether a guard ran for this call is not shown`. Before this change, doctor had no such line.

### Why / Intent
Issues 621 and 622 describe guards that are wired and do not run. The `hookCommand` line shows only that the wired file exists, so such a session reads the same as a guarded session. The option not taken: a new record on the hook path. The line reads the heartbeat marker that the hook entry already writes, and it claims no more than that marker shows.

### How / Behaviour
`src/hooks/index.ts` exports `heartbeatMarkerPath` and `HEARTBEAT_WINDOW_MS`, and `renewSessionCardLeases` uses them, with no change of behaviour. `hookActivityReport` in `src/probes/hook-wiring.ts` maps the session, the leases directory, the marker and the time to one of `recent`, `older`, `none`, `invalid`, `unreadable` or `unavailable`. `doctorHookActivity` in `src/cli/main.ts` reads the marker of the session `AIDLC_SESSION` names, else `CLAUDE_CODE_SESSION_ID`, and passes it in, because `src/probes/` may not import `src/hooks/`.
Files in reading order: `src/hooks/index.ts`, `src/probes/hook-wiring.ts`, `src/cli/main.ts`, `tests/surface/hook-activity.test.ts`.

### System impact
Doctor output has one more key. Every other key, the exit code of doctor and the hook path stay as before.
CLI/API/state compatibility: `aidlc doctor --json` gains the key `hookActivity` after `hookCommand`. No option, exit code, configuration key or stored record changes. A marker that an older version wrote has the same form and reads the same.
Performance and resource lifetime: doctor does one `stat` of the leases directory and at most one read of one small file. It starts no process and writes no file.
Concurrency and locking: doctor takes no lock. A hook that writes the marker at the same time gives a whole old or new marker, because the hook writes it atomically.

### Security
Permissions and trust boundaries: the new code reads one file under the state directory of the user who runs doctor. It writes nothing and starts nothing.
Untrusted input: the marker text is accepted only when it holds decimal digits only and is at most `Number.MAX_SAFE_INTEGER`; any other text reads `invalid`. The session id goes only into a sha256 hash for the file name.
Secrets and personal data: the line prints no session id and no file content, only a fixed text, a window count or an error code.
Dependency changes: Not applicable: no package is added, removed or updated.

### Tests and review
`tests/surface/hook-activity.test.ts` is new. It tests each value of `hookActivityReport`, the minute boundary, and four doctor runs in process after a real hook call.
Failure cases: no session, no leases directory, a read error, an absent marker, six invalid texts, a marker one window ahead, and a session that has no marker each have a test.
Evidence and verification limits: the DoD result and the guard sweep are in the card, Attempt evidence. The full suite runs in CI and was not run locally.

### Risk
Low. The change adds one read-only doctor line and moves two definitions to exports.
Failure and detection: a wrong value shows on the doctor line only. A doctor crash in the new code is not possible from a missing or unreadable marker, because each read error becomes a value.
Rollback and state recovery: revert the commit. The change leaves no new state.

### Ownership
Card T0-DOCTOR-HOOK-ACTIVITY, goal g-20261201221236-a072cd. Issues 621 and 622 give the reason.

### Docs
`docs/OPERATIONS.md` (Hooks, the paragraph `Hook activity`), `docs/ARCHITECTURE.md` (Module map, `hook-wiring.ts`) and `changelog.d/T0-DOCTOR-HOOK-ACTIVITY.md`.

## Attempt evidence

Attempt 1. RED commit `5ba799b604beba01b6e9ee9d383330f20bb87a3e` (the test file only, on main code): `node --test tests/surface/hook-activity.test.ts` exit 1, the file fails at import with `SyntaxError: The requested module '../../src/probes/hook-wiring.ts' does not provide an export named 'hookActivityReport'`, the function that does not exist on main (acceptance 1 and 3).

```
# tests 1
# pass 0
# fail 1
# skipped 0
# duration_ms 388.3264
```

GREEN commit `28614667`. After RED the test file changed in two lines only (diff below): the doctor fixture holds a `session-default` file. Reason: with neither session variable, doctor's `session` line on main (`resolveSessionId`, `src/state/journal.ts:39-46`) writes `<state>/session-default` on its first call, so the byte-equal check of acceptance 4 failed on that file, which R4 keeps as on main. With the file present, doctor reads it and writes nothing, and the check covers every doctor call of item 3.

```
@@ -6 +6 @@ import { createHash } from 'node:crypto';
-import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
+import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
@@ -94,0 +95,2 @@ async function doctorActivity(sessionEnv: NodeJS.ProcessEnv): Promise<string> {
+  // The default identity a used state holds: without it, doctor's `session` line (as on main) writes it on the first call with no session variable.
+  writeFileSync(path.join(state, 'session-default'), 'default-0123abcd\n');
```

`git diff --numstat 7bb530db HEAD` (card file excluded; 192 lines against the budget of 200):

```
1	0	changelog.d/T0-DOCTOR-HOOK-ACTIVITY.md
1	1	docs/ARCHITECTURE.md
2	0	docs/OPERATIONS.md
24	2	src/cli/main.ts
7	2	src/hooks/index.ts
21	0	src/probes/hook-wiring.ts
131	0	tests/surface/hook-activity.test.ts
 7 files changed, 187 insertions(+), 5 deletions(-)
```

DoD run on `28614667`: `npm run typecheck` clean; `npm run check:tree`:

```
# tests 102
# pass 102
# fail 0
# skipped 0
# duration_ms 2633.6063
```

Each node --test file of the DoD, run one at a time, exit 0 each:

```
== hook-activity
# tests 21
# pass 21
# fail 0
# skipped 0
# duration_ms 3015.8281
== lease-heartbeat
# tests 10
# pass 10
# fail 0
# skipped 0
# duration_ms 2292.4074
== hook-wiring-local
# tests 17
# pass 17
# fail 0
# skipped 0
# duration_ms 905.6472
== init-no-package
# tests 38
# pass 38
# fail 0
# skipped 0
# duration_ms 9374.5761
== doctor-interrupted-writes
# tests 28
# pass 28
# fail 0
# skipped 0
# duration_ms 4884.4966
== hook-lazy
# tests 6
# pass 6
# fail 0
# skipped 0
# duration_ms 4664.786
== bench
# tests 8
# pass 8
# fail 0
# skipped 0
# duration_ms 19410.3971
== changelog-fragments
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 1117.3264
```

Every test file that reads `docs/OPERATIONS.md` or `docs/ARCHITECTURE.md` (`grep -rlE "OPERATIONS\.md|ARCHITECTURE\.md" tests`, 92 files), exit 0:

```
# tests 2357
# pass 2341
# fail 0
# skipped 16
# duration_ms 286221.0536
```

`npm run build && npm run bench -- --check`, exit 0 (start file calls 138 of ceiling 138 at main, unchanged):

```
ok   hook.pre-bash        [dist] modules 114/109  depBytes 854k/853k  startFsCalls 138/113  fsCalls 8/7  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 0/0  | deps zod 854k
ok   cli.start            [dist] modules 262/254  depBytes 1.27M/1.27M  startFsCalls 138/113  fsCalls 6/6  fsBytesRead 3.7k/3.6k  spawns 1/1  outBytes 3/3  | deps zod 854k, yaml 288k, commander 127k
bench: every count within its ceiling (6 journeys)
```

Guard sweep (acceptance 6 and the tdd skill): each guard loosened in turn, `node --test tests/surface/hook-activity.test.ts` run, the file restored.

| Rule | Loosened form | Result | Test that failed |
| --- | --- | --- | --- |
| R3 `w >= c - 1` is recent | `w >= c` (c - 1 read as older) | exit 1, # fail 3 | R3: a marker of the previous window is recent; both minute-boundary `recent:` cases |
| R3 `w > c` is invalid | check removed (later window read as recent) | exit 1, # fail 1 | R3: a marker one window ahead is invalid, later than now |
| R2 order, session before leases | the two checks swapped | exit 1, # fail 1 | R2: no session is unavailable, even with no leases directory and an unreadable marker |
| R2 order, leases before read error | read error checked first | exit 1, # fail 1 | R2: a state without a leases directory is unavailable, even with an unreadable marker |
| R1 marker path | `slice(0, 15)` in `heartbeatMarkerPath` (one character) | exit 1, # fail 7 | the three minute-boundary tests and the four R4 doctor tests (the marker of s1 is not at the path the test computes) |
| R2 digits only | `/\d+/` in place of `/^\d+$/` | exit 1, # fail 3 | R2: the marker text 12.5 / -5 / a number with a space before it is invalid |
| R2 `<= MAX_SAFE_INTEGER` | bound removed | exit 1, # fail 1 | R2: the marker text a number of 20 digits is invalid |
| R4 absent marker is none (`ENOENT` filter in `doctorHookActivity`) | ENOENT read as a read error | exit 1, # fail 1 | R4: doctor with CLAUDE_CODE_SESSION_ID s2 reads no marker, none |
| R3 older count `c - w` | `c - w - 1` | exit 1, # fail 1 | R3: a marker two windows back is older, 2 minute windows behind |

equivalent: the `session && hasLeases` condition before the marker read in `doctorHookActivity`: `hookActivityReport` returns before it reads the marker when either is false, so reading the marker anyway gives the same line; doctor writes nothing either way.

| Item | Proof | Result |
| --- | --- | --- |
| 1 [R2] [R3] | `tests/surface/hook-activity.test.ts`, the R2 and R3 tests (4 + 6 invalid texts + 4) | RED at `5ba799b6` (no export), pass at `28614667` |
| 2 [R3] | same file, the three `R3 minute boundary` tests, marker written by `renewSessionCardLeases` at `10:00:59.999Z` | pass |
| 3 [R1] [R4] | same file, the four `R4` tests through `runCliInProcess`; key list asserted, marker path computed in the test from sha256 | RED at `5ba799b6`, pass at `28614667` |
| 4 [R4] | same file, `doctorActivity`: state files byte-equal around each doctor call, exit code equal with the marker removed | pass (fixture note above) |
| 5 [R1] [R4] | lease-heartbeat, hook-wiring-local, init-no-package, doctor-interrupted-writes, hook-lazy, bench: no line changed (`git diff --numstat` above lists none) | pass |
| 6 [R1] [R2] [R3] | guard sweep table above | each loosened form fails a test |
| 7 [R5] [R6] [R7] | `docs/OPERATIONS.md` paragraph `Hook activity (card T0-DOCTOR-HOOK-ACTIVITY).` after the T1-INIT-HOOK-PATH paragraph, statements (a) to (f); `docs/ARCHITECTURE.md` one sentence after the `hookCommand` sentence; changelog fragment, changelog-fragments.test.ts pass | reviewer to verify against the diff |
| 8 | `npm run typecheck` clean, `npm run check:tree` 102/102 | pass |
