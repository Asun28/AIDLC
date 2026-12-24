---
id: T0-HOOK-UNREADABLE-EVENT
title: "A hook process that gets no JSON object on stdin blocks the tool call with exit code 2"
status: merged
branch: T0-HOOK-UNREADABLE-EVENT
worktree: D:\wt\AIDLC\T0-HOOK-UNREADABLE-EVENT
allow_paths:
  - src/hooks/index.ts
  - src/hooks/entry.ts
  - src/cli/main.ts
  - tests/surface/hook-entry-fail-closed.test.ts
  - tests/surface/hook-cwd-fail-closed.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-HOOK-UNREADABLE-EVENT.md
  - specs/tasks/T0-HOOK-UNREADABLE-EVENT.md
dod_command: npm run typecheck && node --test --test-concurrency=2 tests/surface/hook-entry-fail-closed.test.ts tests/surface/hook-cwd-fail-closed.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/hook-stdin-eof.test.ts tests/surface/hook-name.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF the text of stdin holds no JSON object and R2 does not name it, THEN `bin/aidlc-hook.js`, `aidlc hook auto` and `aidlc hook <name>` shall exit 2 with no stdout and one stderr line that ends in `the tool call is blocked` and the reason `the hook event is not a JSON object`.
  - R2. WHEN such text is blank, or the first `"hook_event_name":"<event>"` in it, with or without white space at the colon, holds the literal name `Stop` or `UserPromptSubmit`, the three entries shall read it as `{}`.
  - R3. An event that is a JSON object, `{}` included, shall be decided as before.
  - R4. `changelog.d/T0-HOOK-UNREADABLE-EVENT.md` shall hold one line that states the deliverable.
  - R5. `docs/OPERATIONS.md` shall state R1 and R2 in the paragraph on a guard that throws.
acceptance:
  - 1. tests/surface/hook-entry-fail-closed.test.ts :: `T0-HOOK-UNREADABLE-EVENT acceptance 1`, one test for each entry, each with an event that ends too early. [R1] [dod arm 2]
  - 2. Same file :: `T0-HOOK-UNREADABLE-EVENT acceptance 2`, one test for each entry, each with blank stdin and the text of the two events of R2. [R2] [dod arm 2]
  - 3. Same file :: `T0-HOOK-UNREADABLE-EVENT acceptance 3`, texts that are refused, texts read as `{}`, and objects that stay as they are. [R1] [R2] [R3] [dod arm 2]
  - "4. tests/surface/hook-cwd-fail-closed.test.ts :: the test of `aidlc hook production-gate` on stdin that is no JSON expects exit 2 and the line of R1 in place of exit 1, by the ruling of the owner of 2026-12-24. No other existing test changes. [R1] [dod arm 2]"
  - "5. Attempt evidence: each mutant alone fails a test of 1 to 4: nothing refused; `null`, a list or a number taken as an event; blank text refused; white space not blank; either event of R2 refused; every other name, or no name, passed; the last name read in place of the first; no space allowed at the colon; each entry without the block, or with a block for every event. [R1] [R2] [R3]"
  - 6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R4. [R4] [dod arm 2]
  - 7. Reviewer-verified against the diff: the text of R5. [R5]
depends_on: []
budget: 65
tdd: true
sweep: "`git grep -n readStdinJson -- src bin` on 56539ec7: the definition in src/hooks/index.ts and two callers, `main` of src/hooks/entry.ts and `aidlc hook` in src/cli/main.ts."
forbid:
  - network
non_goals:
  - "hook modules that fail to load (`bin/hook-load-failure.js`, tests/surface/hook-load-fail-closed.test.ts): decided as before"
  - "a JSON object with no `hook_event_name`, which is decided as before"
doc_sync: "docs/OPERATIONS.md (R5)"
---

# T0-HOOK-UNREADABLE-EVENT

## Deliverable
A hook process that cannot read its event blocks the tool call and names the reason.

## Decision
- `readStdinJson` throws, and each caller turns the throw into the block line that it already has. No new field goes through the guards.
- The text of a `Stop` or `UserPromptSubmit` event stands for no tool call. A block there would hold the session at a turn end or drop a prompt, so text that holds the whole name of one of them keeps its old reading. Every other name is blocked, an escaped spelling included.
- In text that holds no JSON object, only the first `hook_event_name` counts. A later one can be part of the input of the tool.

## Effect on a user
Claude Code writes each event as one JSON object, so a session sees no change. A hand-made call such as `echo x | aidlc hook auto` now exits 2.

## RED
On the base, acceptance 1, 3 and 4 fail. Acceptance 2 passes and guards what stays.
