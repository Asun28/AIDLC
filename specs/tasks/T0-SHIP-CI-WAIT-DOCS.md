---
id: T0-SHIP-CI-WAIT-DOCS
title: "The operating guide, the architecture and CLAUDE.md describe the CI WAIT: when it is stored, how `card next` resumes it, and what stops it"
status: merged
branch: T0-SHIP-CI-WAIT-DOCS
worktree: D:\wt\AIDLC\T0-SHIP-CI-WAIT-DOCS
allow_paths:
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - CLAUDE.md
  - changelog.d/T0-SHIP-CI-WAIT-DOCS.md
  - specs/tasks/T0-SHIP-CI-WAIT-DOCS.md
dod_command: npm run typecheck && node --test tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/infra/github-ship.test.ts tests/infra/ship.test.ts tests/surface/claude-md-size.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `docs/OPERATIONS.md` shall state that a ship or resume ending `ci-timeout` of class `unknown` stores a CI WAIT on its PR when the ship path has `resumeCi` and the run holds a candidate and an owner generation.
  - R2. `docs/OPERATIONS.md` shall state (a) that the next `card next` resumes on that PR with no push, under a new merge operation and no review step; (b) that no `gh pr merge` starts once the card deadline is reached, a retry included.
  - R3. `docs/OPERATIONS.md` shall state (a) that a changed owner generation stops the CI WAIT with reason `ci`; (b) that a base that differs after one leading `origin/` is removed from each also does.
  - R4. `docs/OPERATIONS.md` shall state (a) that a ship path without `resumeCi` stops the CI WAIT with reason `capability`; (b) that each stop keeps the checkpoint, with no recovery command yet.
  - R5. `docs/ARCHITECTURE.md` shall state (a) that a `ci-timeout` of class `unknown`, with a PR, `resumeCi`, a candidate and an owner generation, stores `ciWait`; (b) the order: `CI_CLASSIFIED`, the run write owing `OPERATION_RESULT`, the failed mark.
  - R6. `docs/ARCHITECTURE.md` shall replace its statement that no code creates or replaces `ciWait` with one that names the path of R5 as its one writer.
  - R7. `CLAUDE.md` shall name the CI WAIT between BUILD and SHIP in the selection precedence.
  - R8. `changelog.d/T0-SHIP-CI-WAIT-DOCS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. Doc text (reviewer-verified against the diff and against the merged code of the issue 614 cards). `docs/OPERATIONS.md` makes the statement of R1, (a) and (b) of R2, (a) and (b) of R3, and (a) and (b) of R4. [R1] [R2] [R3] [R4]
  - 2. Doc text (reviewer-verified against the diff). `docs/ARCHITECTURE.md` makes statements (a) and (b) of R5 and R6's replacement; `CLAUDE.md` makes R7's change and stays within 200 lines. [R5] [R6] [R7] [dod arm 2]
  - 3. Every test of the DoD files passes with no line changed. [dod arm 2]
  - 4. The fragment of R8 states the deliverable (reviewer-verified against the diff), and `tests/surface/changelog-fragments.test.ts` passes with it. [R8] [dod arm 2]
depends_on: [T0-SHIP-CI-WAIT-ON]
budget: 40
tdd: false
diagnosis:
  root_cause: "After T0-SHIP-CI-WAIT-ON the operator guide still says a `ci-timeout` stops the card, and CLAUDE.md's precedence list has no CI WAIT (CLAUDE.md:49-54)."
  same_class: "Both card-loop.md copies list the selection (line 20) at 6493 of 6500 bytes: a follow-up issue."
sweep: "git grep at main f43aac8f. CLAUDE.md:49-54 (precedence), docs/OPERATIONS.md Ship gates (:831) and the CI text it holds, docs/ARCHITECTURE.md card-run row and precedence. Pins: journal-owed.test.ts:511-521, loop-evidence-docs.test.ts, templates.test.ts, github-ship.test.ts:1274, ship.test.ts, claude-md-size.test.ts, fault-points.test.ts `DOC_SENTENCES`."
non_goals:
  - "both card-loop.md copies: the agent reads the CI WAIT from its `wait` directive; a follow-up issue"
  - "a recovery command for a stopped CI WAIT: no card yet"
  - "the PR view after the merge, the check-run read and the merge-state read, which accept a timed-out receipt: unchanged, a follow-up issue"
hygiene: "Docs only, so `tdd: false`. Every statement is checked against the merged code of the issue 614 cards, not against their card text (lesson T0-SESSION-IDENTITY-3). Ten newest lessons of docs/LESSONS.md checked on 2026-12-07; the DoD timing lesson (T0-LEASE-RELEASED-DIR): time the whole DoD against the 540 s limit before `card attempt`; the rest do not apply. Estimate (added plus deleted): OPERATIONS.md 14, ARCHITECTURE.md 8, CLAUDE.md 4, changelog 1; 27."
doc_sync: docs/OPERATIONS.md, docs/ARCHITECTURE.md, CLAUDE.md
---

# T0-SHIP-CI-WAIT-DOCS

From issue 614. Order: T0-SHIP-CI-WAIT and T0-SHIP-CI-MERGE-BY, T0-SHIP-CI-WAIT-GUARDS, -RESUME, -RESULTS, -FAULTS, -ON, this card.

## Deliverable
An operator reading the guide knows when a CI WAIT is stored, how it resumes and what stops it.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/scenarios/journal-owed.test.ts tests/scenarios/fault-points.test.ts tests/infra/github-ship.test.ts tests/infra/ship.test.ts tests/surface/claude-md-size.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/templates.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: every DoD test passes with the new text.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1 | `docs/OPERATIONS.md`, Ship gates, paragraph "CI WAIT", read against `src/loop/card-runner.ts` (`applyShipResult` `ci-timeout` path, `ciWaitStop`, `ship` with `resume`) and `src/delivery/github-ship.ts` (`resumeCi`, `mergeBy`) | reviewer-verified at R3 |
| 2 | `docs/ARCHITECTURE.md` selection item 11 and the card-run row; `CLAUDE.md` precedence; `tests/surface/claude-md-size.test.ts` | DoD green; text reviewer-verified at R3 |
| 3 | `dod_command` | exit 0 (receipt in the attempt record) |
| 4 | `changelog.d/T0-SHIP-CI-WAIT-DOCS.md`; `tests/surface/changelog-fragments.test.ts` | DoD green |

Guard sweep: the card adds no code guard (`tdd: false`, docs only).

## PR summary

### What
The operating guide, the architecture and CLAUDE.md now describe the CI WAIT. The changelog fragment states the change.

### Why / Intent
After T0-SHIP-CI-WAIT-ON the guide did not say when a CI WAIT is stored. CLAUDE.md listed no CI WAIT in the selection precedence.

### How / Behaviour
A new Ship gates paragraph states when a ship or resume stores the CI WAIT. It states how `card next` resumes it and what stops it. The architecture names the one writer of `ciWait` and its write order.

### System impact
No code changes. Only documents change.
CLI/API/state compatibility: Not applicable: no command, option, key or record changes.
Performance and resource lifetime: Not applicable: no code runs differently.
Concurrency and locking: Not applicable: no lock or write changes.

### Security
No security impact. No secret, permission or input path changes.
Permissions and trust boundaries: Not applicable: documents only.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no data reaches logs or records.
Dependency changes: Not applicable: no package changes.

### Tests and review
The DoD runs the typecheck and the doc-pin tests. R3 checks the text against the merged code.
Failure cases: Not applicable: no code path changes.
Evidence and verification limits: The DoD passed in the card worktree on Windows; CI runs the full suite.

### Risk
Low. A wrong sentence misleads an operator but changes no behaviour.
Failure and detection: A doc-pin test fails, or a reader finds a statement that the code contradicts.
Rollback and state recovery: Revert the commit. No state is left behind.

### Ownership
Card T0-SHIP-CI-WAIT-DOCS, from issue 614.

### Docs
`docs/OPERATIONS.md`, `docs/ARCHITECTURE.md`, `CLAUDE.md` and `changelog.d/T0-SHIP-CI-WAIT-DOCS.md` change.
