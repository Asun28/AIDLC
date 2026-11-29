---
id: T0-HOOK-STDIN-EOF
title: "The hook entries read the event to the end of stdin, so a PreToolUse event that arrives slowly is still decided"
status: merged
branch: T0-HOOK-STDIN-EOF
worktree: D:\wt\AIDLC\T0-HOOK-STDIN-EOF
allow_paths:
  - src/hooks/entry.ts
  - tests/surface/hook-stdin-eof.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-HOOK-STDIN-EOF.md
  - specs/tasks/T0-HOOK-STDIN-EOF.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/surface/hook-stdin-eof.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-name.test.ts tests/surface/hooks.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `readStdin` (`src/hooks/entry.ts`) shall resolve with the whole of stdin when stdin ends, with no time limit, and with what arrived when stdin reports an error.
  - R2. When stdin is an interactive terminal `readStdin` shall resolve at once with `{}`, as on main.
  - R3. An event whose bytes and end of stdin arrive within 2 s with no stdin error shall get the result, stdout and stderr it gets on main, through `bin/aidlc-hook.js`, `aidlc hook auto` and `aidlc hook <name>`, and `npm run bench -- --check` shall pass.
  - R4. `docs/OPERATIONS.md`, Hooks section, the paragraph that starts `A guard that throws (card T0-HOOK-FAIL-CLOSED)` shall state that the three entries read the event to the end of stdin with no time limit (card T0-HOOK-STDIN-EOF) and that stdin which does not parse as JSON is still read as `{}`.
acceptance:
  - 1. `tests/surface/hook-stdin-eof.test.ts`, new file, in a temporary git repository. A `PreToolUse` Bash event whose command is `git reset --hard HEAD~1`, written to the stdin of `node bin/aidlc-hook.js` in two parts 3 s apart, exits 2 with the protect-git block on stderr. RED on main, exit 0. [R1] [dod arm 3]
  - 2. Same file, the same split event to `node bin/aidlc.js hook auto` and to `node bin/aidlc.js hook protect-git` exits 2 through each. RED on main for each. [R1] [dod arm 3]
  - 3. Same file. An event whose first byte arrives 3 s after the entry attached its stdin reader exits 2; the same event written whole exits 2; a `Stop` event written in two parts 3 s apart exits 0 with no output. The first is RED on main. In items 1 to 3 the delay is counted from a line a test preload prints when the reader is attached, not from the start of the process; an early exit of the child or an `EPIPE` on a write does not replace the exit-code assertion; and the child is ended in `finally`. [R1] [R3] [dod arm 3]
  - 4. Same file, `readStdin` called with a stream that emits an error after one chunk resolves with that chunk, with a stream that emits an error before any chunk it resolves with the empty string, and with a stream that is a terminal it resolves with `{}` at once (the test replaces `process.stdin` for the call and puts it back in `finally`, or the card gives `readStdin` a stream parameter that defaults to `process.stdin`; the attempt evidence names which). [R1] [R2] [dod arm 3]
  - 5. `tests/surface/hook-entry-fail-closed.test.ts`, `hook-fail-closed.test.ts`, `hook-load-fail-closed.test.ts`, `hook-name.test.ts`, `hooks.test.ts` and `tests/infra/cli-inprocess.test.ts`, whose hook test gives the entry a stdin of its own, pass unchanged, and `npm run bench -- --check` passes on the candidate (output pasted in the attempt evidence). [R2] [R3] [dod arm 3]
  - 6. `docs/OPERATIONS.md` states R4 in the paragraph it names (reviewer-verified against the diff), and `changelog.d/T0-HOOK-STDIN-EOF.md` holds one line in the form of `changelog.d/README.md`. [R4] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: []
budget: 140
tdd: true
diagnosis:
  root_cause: "`readStdin` (`src/hooks/entry.ts:107-116`) resolves on a 2000 ms timer with the bytes that arrived, or `{}` when none did. A cut `PreToolUse` event does not parse, `readStdinJson` gives `{}`, no guard applies and the entry exits 0, so the tool call runs."
  same_class: "`bin/hook-load-failure.js:11-20` already reads to the end with no timer, for this reason (card T0-HOOK-LOAD-FAIL-CLOSED, R3 decision 1). `src/cli/main.ts:1731` (`aidlc hook <name>` and `hook auto`) calls the same `readStdin`, so one change covers the three entries."
sweep: "Main at 71e98577. Callers of `readStdin`: `main` in `src/hooks/entry.ts:123` and `src/cli/main.ts:1731`; no test calls it (`git grep -n 'readStdin(' -- tests` is empty). `tests/surface/hook-load-fail-closed.test.ts:118` delivers an event in two parts 3 s apart to a hook whose modules fail to load; no test does so for a hook that loads. Lesson of 2026-11-26 (T0-HOOK-LOAD-FAIL-CLOSED): read a hook event to its end before classifying it, and end the process with `process.exitCode` when the entry may have started a child."
forbid: [network, changing a guard's decision, changing readStdinJson or what parsed JSON that is not an object gives]
non_goals:
  - "a block when stdin never ends: Claude Code ends the hook at its own timeout, and whether that blocks is the failure policy of the hook command (issue 622)"
  - "validating the event's fields with a schema"
hygiene: "Issue 623 (audit of 2026-11-29, index issue 600), accepted by both planners. Reproduced on main: the event whole exits 2; the same event in two parts 3 s apart exits 0 with empty stderr."
doc_sync: none
---

# T0-HOOK-STDIN-EOF

## Deliverable
Issue 623. `readStdin` has no timer. A `PreToolUse` event delivered late or in parts reaches the guards through all three hook entries; events that arrive whole are decided as before.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/surface/hook-stdin-eof.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-name.test.ts tests/surface/hooks.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0

## PR summary

### What
`readStdin` in `src/hooks/entry.ts` now reads the hook event to the end of stdin. It has no timer.

### Why / Intent
Issue 623. A 2 s timer cut a slow `PreToolUse` event. The cut event did not parse, no guard ran, and the tool call went ahead.

### How / Behaviour
`readStdin` resolves on the end of the stream with all bytes. A read error gives the bytes that arrived before it. An interactive terminal gives `{}` at once. The function takes a stream parameter that defaults to `process.stdin`.

### System impact
The three hook entries share `readStdin`: `bin/aidlc-hook.js`, `aidlc hook auto` and `aidlc hook <name>`. An event that arrives whole gets the same result as before. `npm run bench -- --check` passes.

### Security
A `PreToolUse` event that arrives late or in parts now reaches the guards. Before, such an event let the tool call run without a check.

### Tests and review
New file `tests/surface/hook-stdin-eof.test.ts` spawns each entry in a temporary git repository. A preload prints a line when the stdin reader is attached. The test counts the 3 s delay from that line. Each entry and each delivery form has its own test, so one failure hides no other. The existing hook tests pass unchanged.

### Risk
A hook whose stdin never ends now waits until Claude Code ends it at its own timeout. Issue 622 owns that failure policy. Claude Code closes stdin after each event.

### Ownership
Card T0-HOOK-STDIN-EOF, goal g-20261129065022-7f0027.

### Docs
`docs/OPERATIONS.md`, Hooks, states the read with no time limit and that unparsable stdin is still read as `{}`. `changelog.d/T0-HOOK-STDIN-EOF.md` holds the changelog line.

## Attempt evidence

Attempt 1. RED commit aa73d485 on fork point 4d52b8f3: items 1, 2 (auto) and 3 (late first byte) failed with exit 0 where 2 was expected; the whole event and the split `Stop` event passed on main.

Attempt 2 (R3 decision 1, F1, class missing-entry-red). The tests that checked several entries in one body are now one test per entry: acceptance 2 (2 tests) and both acceptance 3 entry forms (3 tests each). The repaired file was run against the base: `git checkout 4d52b8f3 -- src/hooks/entry.ts`, `node --test --test-name-pattern "acceptance [123]"` (bounded by `timeout 250`), then `git checkout HEAD -- src/hooks/entry.ts`. Result on the base: 10 tests, 6 fail, 4 pass. Each of the 6 fails with `0 !== 2`. The acceptance 4 tests are left out of the base run because on the base `readStdin` takes no stream and waits on the test process's own stdin.

| Entry | Test | Base 4d52b8f3 | Candidate |
|---|---|---|---|
| `bin/aidlc-hook.js` | acceptance 1: split event | fail, exit 0 (`0 !== 2`) | pass |
| `aidlc hook auto` | acceptance 2: split event | fail, exit 0 (`0 !== 2`) | pass |
| `aidlc hook protect-git` | acceptance 2: split event | fail, exit 0 (`0 !== 2`) | pass |
| `bin/aidlc-hook.js` | acceptance 3: first byte 3 s late | fail, exit 0 (`0 !== 2`) | pass |
| `aidlc hook auto` | acceptance 3: first byte 3 s late | fail, exit 0 (`0 !== 2`) | pass |
| `aidlc hook protect-git` | acceptance 3: first byte 3 s late | fail, exit 0 (`0 !== 2`) | pass |
| each of the three | acceptance 3: event written whole | pass (exit 2, as on main) | pass |
| `bin/aidlc-hook.js` | acceptance 3: split `Stop` event | pass (exit 0, no output) | pass |

The repair hunks change only the test file. Input forms and failure paths they handle, each with its test: split event, one test per entry (acceptance 1, acceptance 2 x2); first byte late, one test per entry (acceptance 3 x3); event written whole, one test per entry (acceptance 3 x3); each test makes its own fixture, so no test depends on the state of another; early exit or `EPIPE` stops the writes only and the exit code is still asserted, and the child is killed in `finally` (`runEntry`, used by all 10 child tests).

| Item | Proof | Result |
|---|---|---|
| 1 | `hook-stdin-eof.test.ts` "acceptance 1: bin/aidlc-hook.js blocks a PreToolUse event written in two parts 3 s apart" | RED on 4d52b8f3 (`0 !== 2`); pass on the candidate |
| 2 | same file, "acceptance 2: hook auto blocks the same split event" and "acceptance 2: hook protect-git blocks the same split event", one test each | each RED on 4d52b8f3 (`0 !== 2`, attempt 2 base run); each passes on the candidate |
| 3 | same file, "acceptance 3" tests: first byte 3 s late (one test per entry), event written whole (one test per entry), split `Stop` event exits 0 with no output | first byte late RED on 4d52b8f3 for each entry (`0 !== 2`); all 7 pass on the candidate. Delay counted from the preload line `[test preload] stdin reader attached`; an `EPIPE` or early exit only stops writes; the child is killed in `finally` when it has not ended |
| 4 | same file, "acceptance 4" tests: error after one chunk gives the chunk, error before any chunk gives `''`, terminal gives `{}` | pass. `readStdin` takes a stream parameter that defaults to `process.stdin` |
| 5 | DoD runs `hook-entry-fail-closed`, `hook-fail-closed`, `hook-load-fail-closed`, `hook-name`, `hooks`, `cli-inprocess` unchanged; `npm run bench -- --check` | pass; bench: `bench: every count within its ceiling (6 journeys)`, exit 0 |
| 6 | `docs/OPERATIONS.md` Hooks paragraph "A guard that throws (card T0-HOOK-FAIL-CLOSED)": names the three entries, "read the event to the end of stdin with no time limit (card T0-HOOK-STDIN-EOF)" and "Stdin that does not parse as JSON is still read as `{}`"; `changelog.d/T0-HOOK-STDIN-EOF.md`, checked by `changelog-fragments.test.ts` | pass (reviewer to verify against the diff) |
| 7 | `npm run typecheck`, `npm run check:tree` | pass, exit 0 |

Guard sweep (each loosened in turn in `src/hooks/entry.ts`, test file run, then restored; restore checked with `cmp`):

| Guard | Loosened form | Test that failed |
|---|---|---|
| `if (stream.isTTY) return resolve('{}')` | removed | "acceptance 4: readStdin resolves with {} at once on a terminal" |
| `stream.on('error', done)` | `resolve('{}')` on error | both "acceptance 4" error tests |
| `stream.on('error', done)` | handler removed | both "acceptance 4" error tests |
| no timer (removed guard) | `setTimeout(done, 2000)` restored | "acceptance 1" and "acceptance 2" |
