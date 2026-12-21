---
id: T0-HOOK-MAIN-FAIL-CLOSED
title: "`bin/aidlc-hook.js` blocks a PreToolUse event, exit 2, when its entry module loads with no callable `main`, as it does when the module fails to load (issue 1358)"
status: todo
branch: T0-HOOK-MAIN-FAIL-CLOSED
worktree: D:\wt\AIDLC\T0-HOOK-MAIN-FAIL-CLOSED
allow_paths:
  - bin/aidlc-hook.js
  - tests/surface/hook-load-fail-closed.test.ts
  - docs/ARCHITECTURE.md
  - changelog.d/T0-HOOK-MAIN-FAIL-CLOSED.md
  - specs/tasks/T0-HOOK-MAIN-FAIL-CLOSED.md
dod_command: npm run typecheck && node --test tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-name.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/infra/bin-entry.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN the entry module of `bin/aidlc-hook.js` loads and its `main` export is not a function, on a `PreToolUse` event, the entry shall exit 2 with no stdout and the stderr line of card T0-HOOK-LOAD-FAIL-CLOSED with the message `mod.main is not a function`.
  - R2. WHEN the entry module loads with no callable `main`, on any other event or stdin that is not a JSON event, the entry shall exit 1 with no stdout and `mod.main is not a function` on stderr.
  - R3. WHEN the entry module's `main` is a function, the entry shall call it outside the load catch, so a `main` that throws exits 1 with no load-failure line.
  - R4. `docs/ARCHITECTURE.md` shall state that `bin/aidlc-hook.js` blocks a `PreToolUse` event when its entry module fails to load or loads with no callable `main`.
  - R5. `changelog.d/T0-HOOK-MAIN-FAIL-CLOSED.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/hook-load-fail-closed.test.ts` test `T0-HOOK-MAIN-FAIL-CLOSED acceptance 1` passes for an empty `src/hooks/entry.ts` and for `export const main = 42;`. RED on the base at its status assertion, actual 1, expected 2. [R1] [dod arm 2]
  - 2. The new test `T0-HOOK-MAIN-FAIL-CLOSED acceptance 2` passes: `Stop`, `UserPromptSubmit`, `{}`, `not json` and empty stdin, for both modules of item 1. [R2] [dod arm 2]
  - 3. The new test `T0-HOOK-MAIN-FAIL-CLOSED acceptance 3` passes: a `main` that throws `boom` exits 1 on a `PreToolUse` event. [R3] [dod arm 2]
  - 4. Replaced code, reviewer-verified against the diff: the load try of `bin/aidlc-hook.js` no longer assigns the import to `mod` directly. It assigns it only after the check. The `failHookLoad` catch and the line `if (mod) await mod.main(text);` stay unchanged. [R1] [R3]
  - 5. The five tests the file held before this card pass unchanged, and the other DoD files pass with no change. `git diff origin/main...HEAD -- tests/` adds lines only. [R3] [dod arm 2]
  - 6. Attempt evidence: `npm run bench -- --check` passes on the candidate with the counts of the base, and each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3]
  - 7. Reviewer-verified against the diff: the `docs/ARCHITECTURE.md` sentence states R4, and the fragment meets R5. [R4] [R5] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: []
budget: 60
tdd: true
diagnosis:
  root_cause: "`bin/aidlc-hook.js:37` assigns the import to `mod` inside the load try, and line 41 calls `mod.main(text)` after it. A module that loads with no callable `main` passes the try. The call then throws a TypeError, and the process exits 1. Claude Code runs the tool call on exit 1."
  same_class: "`bin/aidlc.js` calls `main` only when it is a function, so `aidlc hook auto` with an empty `src/cli/main.ts` exits 0 on a `PreToolUse` event (probe-sibling.txt). Issue 1358 and answer A15 leave `bin/aidlc.js` unchanged; it is a follow-up. With the prototype, each of the 109 modules of `src/`, emptied alone, gives a `PreToolUse` Bash event exit 0 or 2 (probe-all-fix.txt). On the base only `hooks/entry.ts` gives exit 1 (probe-all-base.txt)."
sweep: "On 4d1aa8fc `bin/aidlc-hook.js:35-41` holds the load try and the call, as issue 1358 cites. `src/hooks/entry.ts:28` imports named exports of `index.ts`, so an empty `index.ts` fails at link time and already exits 2. Both settings files carry `onFailure: block`, which covers exit 1 on a supported client only. No test reads the source lines this card changes; tests/surface/hook-load-fail-closed.test.ts reads only the handler import. The bench journeys run a healthy entry, so the counts do not change (bench.txt, bench-base.txt)."
forbid:
  - network
  - "a change to bin/aidlc.js, bin/resolve-entry.js, bin/hook-load-failure.js, src/, templates/, .claude/ or either settings file"
  - "a change to docs/OPERATIONS.md or docs/archive/: card T0-HOOK-MAIN-FAIL-CLOSED-DOCS changes them after T0-OPS-ARCHIVE-VERIFY"
non_goals:
  - "`bin/aidlc.js` with a CLI module that has no callable `main`: it exits 0 as before (same_class, a follow-up)"
  - "a `main` that throws: it exits 1 as before (R3; card T0-HOOK-FAIL-CLOSED covers guard throws)"
  - "Stop and UserPromptSubmit events, which stay fail-open (R2)"
  - "a changed stdin read, repository prefetch or entry resolution"
hygiene: "Prototype on 4d1aa8fc: 53 changed lines outside the card file (bin/aidlc-hook.js 8, test 42, docs/ARCHITECTURE.md 2, fragment 1). Budget 60 is 113% of 53. The temporary package lives in a temporary directory, so the checkout is never broken."
doc_sync: "docs/ARCHITECTURE.md (R4) and the changelog fragment. docs/OPERATIONS.md (the Hooks load-failure sentences) and the gap (b) row of docs/archive/operations-inventory.md change in card T0-HOOK-MAIN-FAIL-CLOSED-DOCS, after T0-OPS-ARCHIVE-VERIFY."
---

# T0-HOOK-MAIN-FAIL-CLOSED

Issue: 1358

## Deliverable
`bin/aidlc-hook.js` blocks a `PreToolUse` event, exit 2, when its entry module loads with no callable `main`. It blocks with the load-failure line of card T0-HOOK-LOAD-FAIL-CLOSED. Today such an event exits 1, and the tool call runs.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A15.txt`) is the decision under the owner's delegation: READY, one fix, no owner question. This card takes its code, tests and `docs/ARCHITECTURE.md` sentence. A15 orders the whole card after T0-OPS-ARCHIVE-VERIFY, the last of 12 archive cards, because its doc text meets theirs. In card round 1 Codex chose to split it: this card runs now, and T0-HOOK-MAIN-FAIL-CLOSED-DOCS changes the guide and the inventory after VERIFY. Codex also chose a follow-up issue for `bin/aidlc.js` (same_class).

## Design
The load try of `bin/aidlc-hook.js` imports the entry module into a local `entry`. It throws `new TypeError('mod.main is not a function')` when `entry.main` is not a function. It assigns `entry` to `mod` only after that check. The existing catch then calls `failHookLoad`, which blocks a `PreToolUse` event and rethrows on any other. The call `if (mod) await mod.main(text);` stays outside the try. So a `main` that throws ends as before.

Assigning after the check matters. `failHookLoad` returns after it sets exit code 2. A `mod` assigned before the check would reach the call and throw again.

## Test cases
The new tests use the helpers of the file: `withPackage`, `run`, `event`, `bash` and `blockLine`. Each test writes `src/hooks/entry.ts` of the temporary package.

| Test | Entry module | Input | Expected |
|---|---|---|---|
| acceptance 1 | empty; `export const main = 42;` | `PreToolUse` Bash event | exit 2, no stdout, stderr `blockLine('mod.main is not a function')` |
| acceptance 2 | empty; `export const main = 42;` | `Stop`, `UserPromptSubmit`, `{}`, `not json`, empty | exit 1, no stdout, stderr holds `mod.main is not a function` and not `blocked` |
| acceptance 3 | `export async function main() { throw new Error('boom'); }` | `PreToolUse` Bash event | exit 1, no stdout, stderr holds `boom` and not `cannot load the hook modules` |

## RED
Stand-in: none needed; the new tests use only helpers the file holds on the base. On the base acceptance 1 fails at its status assertion for the empty module (red.txt). Acceptance 2 and 3 pass on the base: they pin kept behaviour, and mutants M4 to M6 prove them.

## Mutants
Each is applied alone to `bin/aidlc-hook.js` of the prototype (mutants.txt, by mutants.mjs).

| Id | Change | Fails |
|---|---|---|
| M1 | the check removed, as on the base | acceptance 1 |
| M2 | `mod` assigned before the check | acceptance 1 |
| M3 | the check reads only a missing `main` | acceptance 1 (`main = 42`) |
| M4 | another message | acceptance 1, acceptance 2 |
| M5 | `main` called inside the try | acceptance 3 |
| M6 | the check writes the block line and sets exit code 2 on every event, without the handler | acceptance 2 |

## Order with other cards
This card has no `depends_on`. It shares no file with the 12 archive cards of issue 1342. With all 12 prototypes applied on this prototype, `tests/surface/ops-archive-inventory.test.ts`, `tests/infra/build-atomic.test.ts` and the hook tests of the DoD pass (stack.txt). This card does not change the build paragraph of `docs/OPERATIONS.md` that `build-atomic.test.ts` pins.

This card makes one sentence of the T0-OPS-ARCHIVE-VERIFY gap (b) row describe the outcome before this card. VERIFY writes that row as its Gaps section gives it, and its tests read only the quoted passage and the disposition. So VERIFY runs unchanged. T0-HOOK-MAIN-FAIL-CLOSED-DOCS then corrects the row and the guide's load-failure sentences.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 53 lines outside this file, which leaves 46 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-lazy.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-name.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/infra/bin-entry.test.ts tests/surface/changelog-fragments.test.ts
npm run bench -- --check
```
- Expected exit code: 0
- Assertion: items 1 to 3, 5 and 8 pass; on the base acceptance 1 fails at its status assertion. The bench line is attempt evidence (item 6), outside the `dod_command`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1358/`, on 4d1aa8fc: `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `bench.txt`, `bench-base.txt`, `stack.txt`, `probe-sibling.txt` (by `probe-sibling.mjs`), `probe-all-fix.txt` and `probe-all-base.txt` (by `probe-all.mjs`), `proto.diff`, `numstat.txt`, `impact.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.

## PR summary
### What
`bin/aidlc-hook.js` now blocks a `PreToolUse` event, exit 2, when its entry module loads with no callable `main`. Before, it exited 1 and Claude Code ran the tool call.
### Why / Intent
Issue 1358: the load try caught a failed import only, so an empty `src/hooks/entry.ts` failed open. The sibling `bin/aidlc.js` is a follow-up, as the card says.
### How / Behaviour
The load try checks `typeof entry.main === 'function'` and throws a `TypeError` when it is not. The existing `failHookLoad` catch then blocks or rethrows. `mod` is set only after the check, and `main` still runs outside the try.
### System impact
CLI/API/state compatibility: only the exit of a broken install changes, 1 to 2 on `PreToolUse`; other events keep exit 1.
Performance and resource lifetime: one `typeof` check; `npm run bench -- --check` keeps the base counts.
Concurrency and locking: Not applicable: no lock or state.
### Security
Permissions and trust boundaries: a broken hook install now blocks tool calls instead of letting them run.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: none.
Dependency changes: Not applicable: none.
### Tests and review
Three new tests in `tests/surface/hook-load-fail-closed.test.ts`: the block, the kept exit 1 on other events, and a throwing `main`.
Failure cases: mutants M1 to M6 each fail the test the card names.
Evidence and verification limits: the DoD ran on Windows; CI runs the full suite and the build.
### Risk
Low: one check in the launcher, on a path a healthy install never takes.
Failure and detection: a broken install shows the stderr line `cannot load the hook modules` with `mod.main is not a function`.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-HOOK-MAIN-FAIL-CLOSED, goal g-20261221041637-faba7c, issue 1358.
### Docs
`docs/ARCHITECTURE.md` (hooks paragraph) and `changelog.d/T0-HOOK-MAIN-FAIL-CLOSED.md`.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | RED a9e2522f (test only on 6caeb21e): `not ok 5 - T0-HOOK-MAIN-FAIL-CLOSED acceptance 1`, `expected: 2` `actual: 1`; GREEN: DoD | pass |
| 2, 3 | DoD: acceptance 2 and 3 | pass |
| 4 | `git diff 6caeb21e -- bin/aidlc-hook.js`: `entry` checked, then `mod = entry` | reviewer |
| 5 | DoD: the five earlier tests and the other DoD files; `tests/` adds lines only | pass |
| 6 | bench `--check` exit 0, 6 journeys, counts equal the base; `mutants.mjs`: M1-M3 fail acc. 1, M4 acc. 1 and 2, M5 acc. 3, M6 acc. 2 | pass |
| 7 | `git diff 6caeb21e -- docs/ARCHITECTURE.md changelog.d/` | reviewer |
| 8 | DoD: `npm run typecheck`, `check:tree` included | pass |

Guards added: the `typeof` check; M1 (removed) and M3 (`=== undefined`) fail acceptance 1. Doc readers (13 files, 282 tests) pass.
