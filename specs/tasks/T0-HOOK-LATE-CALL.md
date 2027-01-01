---
id: T0-HOOK-LATE-CALL
title: "The PreToolUse hook refuses a shell call of a subagent that starts more than 2 minutes after its message, so a wait no longer ends the prompt cache"
status: todo
branch: T0-HOOK-LATE-CALL
worktree: D:\wt\AIDLC\T0-HOOK-LATE-CALL
allow_paths:
  - src/hooks/late-call.ts
  - src/hooks/entry.ts
  - .claude/agents/implementer.md
  - templates/claude/agents/implementer.md
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - tests/surface/hooks.test.ts
  - changelog.d/T0-HOOK-LATE-CALL.md
  - specs/tasks/T0-HOOK-LATE-CALL.md
dod_command: npm run typecheck && node --test tests/surface/hooks.test.ts tests/surface/hook-name.test.ts tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-fail-closed.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/stdin-script.test.ts tests/surface/ps-guard-wire.test.ts tests/surface/lease-heartbeat.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/export-importers.test.ts tests/infra/stray-processes.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a Bash or PowerShell call of a subagent starts more than 120 seconds after the message that holds it and no guard blocks it, the `PreToolUse` hook shall deny the call, with a reason that says that the call did not run, gives the seconds since the message and asks for the call again in the next message.
  - R2. The hook shall decide as before this card on a call in the background, a call of a main session, a call of another tool and a call whose message time it cannot read in the last 1 MiB of the transcript of the subagent.
  - R3. WHEN a guard blocks a late call, the hook shall return the block of that guard.
  - R4. Both copies of the implementer agent and docs/OPERATIONS.md shall state that a message that waits holds one tool call, or what the hook refuses.
acceptance:
  - 1. tests/surface/hooks.test.ts :: `T0-HOOK-LATE-CALL acceptance 1` - the rows of the truth table below, each with the whole result of `dispatchHook` under a fixed clock. RED with the tests alone. [R1] [R2] [dod arm 2]
  - 2. tests/surface/hooks.test.ts :: `T0-HOOK-LATE-CALL acceptance 2` - a late call that `protect-git` and one that `stdin-script` blocks give the same result as the same call at once. It passes before the change too, and fails when the check runs before the guards. [R3] [dod arm 2]
  - 3. tests/surface/hooks.test.ts :: `T0-HOOK-LATE-CALL acceptance 3` - `bin/aidlc-hook.js` as a process, by its own clock - a message of 600 seconds ago is refused, a message of now runs with no output. The sentences of R4 stand in both agent copies and in the guide. RED with the tests alone. [R1] [R4] [dod arm 2]
  - 4. Attempt evidence - wrong versions of src/, each alone, and the test that fails for each - `>=` in place of `>`, no check of the tool, no check of `run_in_background`, no check of the form of `agent_id`, no check of an empty `tool_use_id`, a record of any type, the check before the guards, the whole transcript, its first 1 MiB, the system clock alone, no catch of a read error. [R1] [R2] [R3]
  - 5. Attempt evidence - one live run in a scratch project outside the repository - a subagent sends a loop of 130 seconds that writes a file and a second command that writes a file in one message. Its transcript shows that the second call was refused with the reason of R1, and that the call ran when it was sent again. [R1]
  - 6. Attempt evidence - after `npm run build`, `npm run bench -- --check` passes with an unchanged bench/baseline.json. [R2]
  - 7. Typecheck and tree checks pass, and the changelog fragment has its form. [R4] [dod arm 1] [dod arm 2]
depends_on: []
budget: 150
tdd: true
diagnosis:
  root_cause: "Claude Code runs the shell calls of one message one after another, except calls that only read, and calls the model again when the last one has ended. The prompt cache of a subagent ends 5 minutes after its last model call. Lanes put two to five waits of up to 3 minutes in one message, so the next call wrote the whole context again."
  same_class: "A single shell call cannot cause the loss in the measured window, because Claude Code moves a call of a subagent to the background after 180 seconds. A turn end that waits for a message of the orchestrator is the other cause (27 of 182 losses). No hook can shorten it."
sweep: "On b0742700 the events of a shell call reach the guards through `dispatchHook` alone (bin/aidlc-hook.js and `aidlc hook auto`). No file of src/ or bin/ reads `agent_id`, `tool_use_id` or `transcript_path`."
forbid:
  - a change of a guard, of its order or of its result
  - a change or removal of an existing assertion
  - a change of bench/baseline.json, of `.claude/settings.json` or of an allowance
non_goals:
  - A wait command of the `aidlc` CLI. Several of them in one message would lose the cache in the same way.
  - A configuration key for the limit. The 5 minutes and the 180 seconds are properties of Claude Code, equal for every repository.
  - The sentence of step 3 of the implementer agent about the 10-minute timeout of `card attempt`. It stays true, and a single call did not lose the cache once.
  - The cache of the main session, which lasts longer.
---

# T0-HOOK-LATE-CALL

## Deliverable
A lane that waits for the DoD, R3, the CI or a ship keeps its prompt cache. Before this card, a message with several waits paused the lane for 5 to 13 minutes, and the next model call wrote about 205,000 tokens again.

## Decisions
Decision D44 of 2027-01-01, under the owner's delegation of 2027-01-01T19:25Z. The owner at 20:04Z: "can you keep use one lane for token effective related cards next but not loose R3 or verifications and let's try to keep Cache Hit".

- **A hook and not only a text.** The lane brief had the line "One waiting command per message" from the start. All 66 implementers of the window read it, and 285 of their 1,152 waiting messages still held several waits. 153 of these lost the cache.
- **The measurement.** 2026-12-31T11:00Z to 2027-01-01T20:00Z on this PC, both repositories: 182 losses after a pause of 5 to 60 minutes, 37.2 M tokens. 155 of them (31.9 M) followed a message with several tool calls, 0 followed a message with one, and 27 followed a turn end.
- **The limit of 120 seconds.** The same transcripts, replayed with the rule: all 155 losses avoided, 436 extra model calls. With a cache read counted as 0.05 of a fresh input token, the net saving is about 16 percent of the weighted tokens. With 150 seconds 10 losses stay, with 100 seconds the net is a little smaller.
- **The refused call is not lost.** The model reads that the call did not run and sends it again, after it has read the results of the earlier calls.
- **It runs every call that it cannot judge.** It protects tokens and no data. A guard that cannot decide still blocks, as before.
- **Calls that only read are not affected.** Claude Code runs these in parallel and starts the hook of each at once, so none is late (live run: 0.2 seconds after the first). A wait loop over a file does not count as such a call, and ran in sequence in the 155 losses.
- **A live run of the draft** on 2027-01-01 with Claude Code 2.1.358: the second call was refused 133 seconds after its message, the subagent sent it again, and it ran.
- **The transcript, because the event does not name its message.** The event of a subagent holds `agent_id`, `tool_use_id` and the `transcript_path` of the session. The transcript of the subagent is `<session>/subagents/agent-<agent_id>.jsonl`. Claude Code writes it with a delay, and a call that is 2 minutes late is long past it. If Claude Code changes this form, every call runs as before this card.

## Truth table of acceptance 1
| Call | Message sent | Result |
|---|---|---|
| Bash or PowerShell of a subagent | 121 s ago | refused |
| the same, its id also in a record of another type, before or after | 121 s ago | refused |
| the same | 120 s ago | runs |
| Write; `run_in_background`; no `agent_id`; an `agent_id` that is no file name | 121 s ago | runs |
| no `tool_use_id`, another one, no `transcript_path`, no transcript | 121 s ago | runs |
| a message without a time, a line that is no JSON, a message before the last 1 MiB | 121 s ago | runs |

## Notes for the lane
- Draft: `tests.patch` and `source.patch` beside this card in `_local/orch-2027-01-01/cards-D44/T0-HOOK-LATE-CALL/`. Read it as your own work. Commit the tests first and show that they fail.
- docs/OPERATIONS.md and docs/ARCHITECTURE.md: start after the merge of T0-ORCH-UNATTENDED. CLAUDE.md asks for both, because the hook refuses calls that ran before. Each gets one insertion, so a later base sync of another card is small.
- tests/surface/protect-git.test.ts is not in `dod_command`: one of its tests has a limit of 20 seconds of real time and took 23.8 seconds while an emulator and other lanes ran. CI runs it, and acceptance 2 covers the order with that guard.
- PR text: no issue to close.

## Attempt evidence
R3 decision 1 blocked with three findings, all repaired: the exact block id, the exact time form, and the test file without inherited git settings (every test passes with `GIT_DIR` set and with `GIT_CONFIG_COUNT` set). R3 decision 2 blocked with two findings, both repaired: the check of an empty call id is back with a row that needs it, and a line that is cut or has another form no longer ends the search.

| Item | Proof | Result |
|---|---|---|
| 1, 3 | RED commit 98cb4275: `node --test --test-name-pattern "T0-HOOK-LATE-CALL" tests/surface/hooks.test.ts` fails tests 1 (row "121 s": no deny) and 3 (no output for a call of 600 s ago). On the candidate both pass | pass |
| 2 | The same command. It passes at RED too, because it fences the order | pass |
| 4 | Table "Wrong versions" | 20 caught, 1 equivalent |
| 5 | Section "Live run" | pass |
| 6 | `npm run build`, then `npm run bench -- --check`: "every count within its ceiling (6 journeys)", bench/baseline.json unchanged | pass |
| 7 | `dod_command`: typecheck with `check:tree`, then the DoD tests | pass |

Wrong versions. Each ran alone on a copy of the tree. The row is the first one that fails in test 1, unless the table names another test.

| Wrong version | Fails |
|---|---|
| `>=` for `>` | 120 s |
| no check of the tool | a file tool |
| no check of `run_in_background` | a call in the background |
| no check of the form of `agent_id`, no `^`, no `$` (3 versions) | an agent id that is no file name |
| no check of an empty `tool_use_id` | no call id |
| a `tool_use_id` of any type | a call id that is no text |
| an `agent_id` of any type | an agent id that is no text |
| the call id only contained in the id of a block | a longer id and a text with the id in earlier messages |
| a block of any type | a longer id and a text with the id in earlier messages |
| a time of any form | a time of another form |
| a line of another form ends the search | the id in a record that the last 1 MiB cuts, before the message |
| a record of any type | the id in an earlier record of another type |
| the check before the guards | test 2, `git push --force` |
| the whole transcript | a message before the last 1 MiB |
| its first 1 MiB | the id in a record that the last 1 MiB cuts, before the message |
| the system clock alone | 121 s |
| no catch of a read error | no transcript |
| a call with no known message time is refused | another call |
| a `transcript_path` of any type | equivalent: the throw on a value that is no text is caught, so the call runs |

Live run, 2027-01-01, Claude Code 2.1.358, scratch project outside the repository, hook of this worktree. The transcript of the subagent shows:

| Time (UTC) | Record |
|---|---|
| 21:18:08.192 and 21:18:08.420 | one message: a loop of 130 s that writes first.txt, and `echo second > second.txt` |
| 21:20:24.606 | the loop has ended |
| 21:20:26.304 | second call: "This call did not run. Its message was sent 137 s ago: ..." |
| 21:20:28.255 | the same command, sent again in a new message |
| 21:20:30.353 | it ran; second.txt exists |
