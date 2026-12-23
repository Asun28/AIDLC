---
id: T0-ORCH-AGREE-TIMEOUT-START
title: "The `timeout` and `linger` tests of `aidlc orch agree` tell a stub that started too late from a failed timeout, and `timeout` fails on Windows when only the root process is ended (issue 1495)"
status: merged
branch: T0-ORCH-AGREE-TIMEOUT-START
worktree: D:\wt\AIDLC\T0-ORCH-AGREE-TIMEOUT-START
allow_paths:
  - tests/surface/orch-cli.test.ts
  - specs/tasks/T0-ORCH-AGREE-TIMEOUT-START.md
dod_command: npm run typecheck && node --test tests/surface/orch-cli.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The tests `timeout` and `agree linger as S1 refuses agreement timed out` shall first run with `orch.agree.timeoutMs` 1000, and on every run assert exit 1, `agreement timed out`, equal ledger bytes and an unchanged state directory.
  - R2. IF the stub did not note its two pids before the refusal, THEN the test shall run again with 5000 and then 25000 ms, and after the last run fail with a message that names the failed start.
  - R3. The test `timeout` shall pass only when the noted stub and its noted child, which the stub starts detached, are both dead within 5 s of the refusal.
  - R4. The `linger` stub shall note its second pid only after it started a child that holds standard output and wrote its reply lines.
  - R5. After its last run each test, passed or failed, shall remove the stub file of every run.
  - R6. The child of both stubs, noted or not, and the stub of `timeout` shall end when the stub file of their run is gone, or at a timer of 60 s.
acceptance:
  - 1. tests/surface/orch-cli.test.ts :: `timeout` and `agree linger as S1 refuses agreement timed out` [R1] [R2] [R3] [R4] [R5] [R6] [dod arm 2]
  - 2. The other tests of the file pass with no line of theirs changed. [dod arm 2]
  - 3. Attempt evidence, in a scratch copy. With the stub 1500 ms late, `timeout` fails on the base with `ENOENT` and both tests pass on the candidate. With the stub 30000 ms late both fail with the message of R2. [R1] [R2]
  - 4. Attempt evidence. `timeout` fails when production ends the root process alone, and when any count of pids is taken with the stub 1500 ms late. `linger` fails when production settles at the exit of the stub, and when the late stub starts no child. On the base the first and the last pass. [R2] [R3] [R4]
  - 5. Attempt evidence, for each test alone, with production that ends the root process alone and a stub that no attempt lets note its child: the test fails and no process is left. When no process looks for the stub file, some are left. [R5] [R6]
  - 6. reviewer-verified against the diff: the timer of R6. [R6]
depends_on: [T0-ORCH-CLAIM-CONFLICT]
budget: 66
tdd: false
forbid:
  - network
  - "a change under src/"
  - "a weaker or removed assertion of the two tests"
non_goals:
  - "the time budget of `aidlc orch agree` on a loaded machine"
  - "a committed test with a late stub: it adds at least 6 s to each run and tests only the test"
diagnosis:
  root_cause: "`orch.agree.timeoutMs` runs from the spawn of the stub, and neither test checks that the stub did its part before the timeout. The child of `timeout` is not detached, and on Windows the test then passes when production ends the stub alone."
  same_class: "`agreeRoot` runs every other mode with 30000 ms and asserts the reply of the stub, so a late start fails there."
hygiene: "tdd false: a late start needs a scratch change of the stub, so acceptance 3 is the RED. No behaviour of aidlc changes: no changelog fragment."
doc_sync: none
---

# T0-ORCH-AGREE-TIMEOUT-START

Issue: 1495

## Deliverable
A slow start of the stub no longer fails `timeout` or empties `linger`, and `timeout` proves on Windows that the process tree is ended.
