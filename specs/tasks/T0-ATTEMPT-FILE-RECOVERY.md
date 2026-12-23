---
id: T0-ATTEMPT-FILE-RECOVERY
title: "The error for a changed or missing attempt file gives its recorded SHA-256 and the way on, and the operations guide says where a copy can be and what to do without one (issue 1481)"
status: merged
branch: T0-ATTEMPT-FILE-RECOVERY
worktree: D:\wt\AIDLC\T0-ATTEMPT-FILE-RECOVERY
allow_paths:
  - src/loop/card-review-common.ts
  - tests/scenarios/dod-record.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-ATTEMPT-FILE-RECOVERY.md
  - specs/tasks/T0-ATTEMPT-FILE-RECOVERY.md
dod_command: npm run typecheck && node --test tests/scenarios/dod-record.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF `attemptProof` cannot read a `review-proof` or `pr-summary` file, THEN it shall throw the text of the read error followed by the recorded SHA-256 and the recovery steps of section Error text.
  - R2. WHEN the recorded bytes are back in the file, the refused command shall pass as if the file had never changed.
  - R3. An `Attempt file recovery` paragraph after the attempt-files paragraph of `docs/OPERATIONS.md` Audit shall make the statements (a) to (g) of section Guide.
  - R4. `changelog.d/T0-ATTEMPT-FILE-RECOVERY.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/scenarios/dod-record.test.ts` :: `T0-ATTEMPT-FILE-RECOVERY acceptance 1` passes for each file, changed and missing. RED at its `deepEqual` of the error text. [R1] [R2] [dod arm 2]
  - 2. Review proof: each change of section Guard checks, applied alone to the candidate, fails item 1. [R1]
  - 3. Review proof: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate, the outcome of the verify-card-run-writes skill (in sync). [R1]
  - 4. The typecheck is clean and the other tests of `dod-record.test.ts` pass unchanged. [R1] [dod arm 1] [dod arm 2]
  - 5. Reviewer-verified against the diff: the paragraph meets R3 and the fragment meets R4. [R3] [R4]
depends_on: [T0-REMOTE-PR-SUMMARY-DIRECTIVE]
budget: 45   # prototype: 38
tdd: true
sweep: "Main 44c8b9d8: `attemptProof` (`card-review-common.ts:441`) is the only caller of `readAttemptArtifact` in `src/`. It has four callers: R2, R3, the publish and the ship."
forbid:
  - network
  - "a new command or option, or a change to the digest check, to which attempt is read, or to what a success, a withdrawal or an amendment admits"
non_goals:
  - "an automatic restore or a second stored copy of the text"
  - "a `publish` retry after the file is back: the ship opens the pull request"
  - "steps for any other read error: its text still leads the message, and the steps name their condition"
doc_sync: "docs/OPERATIONS.md, Audit: one new paragraph."
---

# T0-ATTEMPT-FILE-RECOVERY

Issue: 1481

## Deliverable
The error alone tells an operator how to restore an attempt file, or whom to ask.

## Error text
After the read error:

```text
. If the file is changed or missing, restore the bytes with SHA-256 <sha256> from any copy, then run `aidlc card next <card>`. With no copy, run `aidlc card withdraw <card> --cause "<finding>"`; if that is refused, ask the owner (docs/OPERATIONS.md, Attempt file recovery)
```

## Guide
- (a) A bad `review-proof` file refuses each new dispatch of `review pre` and `review r3`, a second pass included. A bad `pr-summary` file refuses at `card next` a remote ship that is no CI resume. While an R3 pass is the standing decision, a new success for the same commit and a withdrawal are refused.
- (b) The error and the `evidence` list of `aidlc card status <card> --json` give the SHA-256; `sha256sum` or `Get-FileHash` gives that of a copy. Only equal digests make a copy trusted.
- (c) Copies: the `card attempt` command in its session. For the summary, the text the ship wrote to the pull request or to `.review/pr-body-<draft|final>-<sha>.md`, up to the last `\n\n---\nCard: `. For the proof, the decoded JSON string below `## Attempt proof` in the `.review/` log of a reviewer that prints its prompt.
- (d) Restore the bytes at the path in the error, with no change to line ends, then run `card next`. Never edit the run record or the journal to match.
- (e) With no copy: withdraw, commit a repair, record the success with a fresh text.
- (f) When the withdrawal is refused, while an R3 pass stands or by the effort ladder: stop and ask the owner.
- (g) The owner can amend an `acceptance` item. That reopens the attempt on the same commit and needs a new R3 decision from the allowance that is left.

## Decision
A guide alone is not enough: after an R3 pass, `card next` names only a file, `card attempt` points to the withdrawal, and the withdrawal points back to the ship.

## Guard checks
The error is rethrown unchanged for both files, for the proof only, or for a missing file only; it loses the read error, the SHA-256, the `card next` step, the withdrawal, the refusal condition or the owner step; the read returns `undefined` in place of the error.

## Size
IF the card PR, run records included, exceeds 99 changed lines by `git diff --numstat` THEN the lane stops before ship and reports.
