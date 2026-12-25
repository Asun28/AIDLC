---
id: T0-HOOK-LOAD-FAILURE-EXIT
title: "bin/aidlc-hook.js ends only after its git lookup, also when an error ends it"
status: todo
branch: T0-HOOK-LOAD-FAILURE-EXIT
worktree: D:\wt\AIDLC\T0-HOOK-LOAD-FAILURE-EXIT
allow_paths:
  - bin/aidlc-hook.js
  - tests/surface/hook-exit-after-lookup.test.ts
  - changelog.d/T0-HOOK-LOAD-FAILURE-EXIT.md
  - specs/tasks/T0-HOOK-LOAD-FAILURE-EXIT.md
dod_command: npm run typecheck && node --test tests/surface/hook-exit-after-lookup.test.ts tests/surface/hook-load-fail-closed.test.ts tests/infra/bin-entry.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF the entry module of `bin/aidlc-hook.js` fails to load or has no callable `main` on an event other than `PreToolUse`, or its `main` throws, THEN the process shall end only after its git lookup has ended.
  - R2. In the cases of R1 the process shall exit with code 1 and write the text of 7b3d722f to stderr: the source line that threw, with its file, and the error.
  - R3. IF the entry module fails to load on a `PreToolUse` event, THEN the process shall write the block line and exit with code 2 after its git lookup has ended, as on 7b3d722f.
  - R4. `changelog.d/T0-HOOK-LOAD-FAILURE-EXIT.md` shall state R1, that the exit code and the text stay, and that the text comes after the lookup, which is ended at 120 seconds.
acceptance:
  - "1. tests/surface/hook-exit-after-lookup.test.ts :: `T0-HOOK-LOAD-FAILURE-EXIT acceptance 1`, three tests: a syntax error in the entry module and an entry with no callable `main`, each on a `Stop` event, and a `main` that throws on a `PreToolUse` event. Each asserts exit 1, an empty stdout, the error on stderr, and then that the stand-in git of this file wrote its marker. The first and the third assert that stderr starts with the file and line of the entry module. [R1] [R2] [dod arm 2]"
  - "2. Same file :: `T0-HOOK-LOAD-FAILURE-EXIT acceptance 2`: a load failure on a `PreToolUse` event gives exit 2, exactly the block line, and the marker. It passes on the base too. [R3] [dod arm 2]"
  - "3. The six older tests of that file, tests/surface/hook-load-fail-closed.test.ts and tests/infra/bin-entry.test.ts pass with no expectation changed. [R2] [R3] [dod arm 2]"
  - "4. Attempt evidence: each mutant alone fails a test of 1 to 3: the error of `failHookLoad` not caught; the error of `main` not caught; the error dropped; the error written with `console.error` and an exit code; `process.exit(1)` after the text; `failHookLoad` not called; the wait ended on the next turn of the event loop; the throw put into the `beforeExit` listener. [R1] [R2] [R3]"
  - "5. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R4. [R4] [dod arm 2]"
depends_on: []
budget: 59
tdd: true
sweep: "`git grep -n prefetchRepoIdentity -- src bin` on 7b3d722f: `bin/aidlc-hook.js` alone starts the lookup. After that start, three things can throw out of the file: `failHookLoad`, `main`, and the import of `bin/hook-load-failure.js` (non-goal). `main` of `src/hooks/entry.ts` catches its own errors, but `T0-HOOK-MAIN-FAIL-CLOSED acceptance 3` runs one that throws and then removes the directory. `bin/aidlc.js` starts no such lookup."
forbid:
  - "a change of `bin/hook-load-failure.js`, `bin/aidlc.js` or a file under `src/`"
  - "a retry or a wait in the removal of a test directory"
non_goals:
  - "an install without `bin/hook-load-failure.js`"
  - "an error outside the awaited call of `main`, such as an unhandled rejection: it ends the process at once, as on 7b3d722f"
  - "the time limit of the lookup"
doc_sync: "none. Two sentences of docs/OPERATIONS.md, Hooks, stay true: the end of the process for an entry whose modules load, and exit 1 with the error on stderr for one that fails to load. bin/ has no copy under templates/."
---

# T0-HOOK-LOAD-FAILURE-EXIT

## Deliverable
Issue 1595. When one of the errors of R1 ends `bin/aidlc-hook.js`, no git process of it is left in the event's directory. On Windows such a process kept a test from removing its directory (`EBUSY`).

## Decisions
- The error waits for `beforeExit` and is then thrown again from the module. Node.js emits that event when nothing is left to wait for, so the lookup has ended.
- The issue proposes to write the stack and set `process.exitCode`. For a syntax error in a `.js` module, thus in the compiled build, that stack does not name the file.
- A throw inside the `beforeExit` listener prints a source line of `bin/aidlc-hook.js` in place of the line that threw. A throw from the module keeps the text: it was equal in nine kinds of failure.
- `failHookLoad` stays as it is: `bin/aidlc.js` needs its second throw.

## Limit of the wait
A git that never ends delays the end of these cases by at most 120 seconds, as on every other route. `prefetchRepoIdentity` then ends the child and closes its pipes. The lookup is the one handle that the hook leaves open. `tests/infra/git-prefetch-timeout.test.ts` holds that limit. With the limit cut to 3 seconds in a copy, the hook ended after 3.2 seconds, also when a grandchild kept the pipes open.

## RED
On the base the three tests of acceptance 1 fail at the marker assertion, and their other assertions pass. The stand-in git waits 1500 ms before it writes the marker. A process that waits for it cannot end earlier, so a slow computer cannot make the candidate fail. A defect passes only when the hook itself needs more than 1500 ms to fail. On the base it needed about 200 ms.

## Order
This card waits for no card and shares no file with T0-AUDIT-LOST-RECORDS, T0-AUDIT-LOST-OPERATIONS, T0-WEB-LISTED-RELEASES, T0-PROD-GATE-LONG-LINE or T0-EMPTY-VERDICT-SHA.

## Attempt evidence
Windows 11, Node 22.23.1. RED commit db62c3ec, on base 951060ea.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-HOOK-LOAD-FAILURE-EXIT acceptance 1`, three tests | On db62c3ec each fails only at the marker assertion. On the candidate each passes. |
| 2 | `T0-HOOK-LOAD-FAILURE-EXIT acceptance 2` | Passes on db62c3ec and on the candidate. |
| 3 | The six older tests of the file, `tests/surface/hook-load-fail-closed.test.ts`, `tests/infra/bin-entry.test.ts` | Pass, no expectation changed. Also, exit code, stdout and stderr were equal to the base in 16 kinds of failure on each of `Stop`, `UserPromptSubmit` and `PreToolUse`, apart from the package folder and the line number in `bin/aidlc-hook.js`. |
| 4 | Each mutant alone, on a copy, against the tests of 1 to 3 | Control: 26 pass. See the table below. |
| 5 | `tests/surface/changelog-fragments.test.ts` | Passes. The changelog line states the four facts of R4. |

| Mutant of `bin/aidlc-hook.js` | Failing tests |
|---|---|
| the error of `failHookLoad` not caught | 2, of acceptance 1 |
| the error of `main` not caught | 1, of acceptance 1 |
| the error dropped | 6 |
| the error written with `console.error` and an exit code | 2, of acceptance 1 |
| `process.exit(1)` after the text | 3, of acceptance 1 |
| `failHookLoad` not called | 5, acceptance 2 among them |
| the wait ended on the next turn of the event loop | 3, of acceptance 1 |
| the throw put into the `beforeExit` listener | 1, of acceptance 1 |
| `if (mod)` dropped (guard sweep) | 4, acceptance 2 among them |
