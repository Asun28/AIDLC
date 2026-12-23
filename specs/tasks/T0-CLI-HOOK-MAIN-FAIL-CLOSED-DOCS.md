---
id: T0-CLI-HOOK-MAIN-FAIL-CLOSED-DOCS
title: "The Hooks load-failure sentences of docs/OPERATIONS.md state what `bin/aidlc.js` does when the CLI module loads with no callable `main` (issue 1360, card 2 of 2)"
status: todo
branch: T0-CLI-HOOK-MAIN-FAIL-CLOSED-DOCS
worktree: D:\wt\AIDLC\T0-CLI-HOOK-MAIN-FAIL-CLOSED-DOCS
superseded_by: T0-REVIEW-FIXES-DOCS
allow_paths:
  - docs/OPERATIONS.md
  - specs/tasks/T0-CLI-HOOK-MAIN-FAIL-CLOSED-DOCS.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/infra/build-atomic.test.ts tests/surface/hook-load-fail-closed.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The Hooks load-failure guidance shall state (a) `aidlc hook auto` and `aidlc hook <name>` block a `PreToolUse` event when the CLI module lacks callable `main`, (b) the message `mod.main is not a function`, and (c) attribution to T0-CLI-HOOK-MAIN-FAIL-CLOSED.
  - R2. The guidance shall state (a) on any other event both hook forms then exit 0 with no output, where a load failure exits 1, and (b) any other command exits 1 with `TypeError: mod.main is not a function`.
acceptance:
  - 1. Reviewer-verified against the diff: the Hooks load-failure sentences state R1 (a) to (c) and R2 (a) and (b). The sentence on any other event keeps its exit 1 for a load failure, and the handler sentence stays as T0-HOOK-MAIN-FAIL-CLOSED-DOCS leaves it. [R1] [R2]
  - 2. `tests/surface/ops-archive-inventory.test.ts`, `tests/infra/build-atomic.test.ts` and `tests/surface/hook-load-fail-closed.test.ts` pass with no line changed. The build paragraph that `build-atomic.test.ts` pins stays whole. [R1] [R2] [dod arm 2]
  - 3. Attempt evidence: `node _local/orch-2026-12-19/issue-1360/docs-hits.mjs <worktree> origin/main`, run before the change is committed, exits 0. It counts the same hits of the inventory search regex in the guide before and after the change. [R1] [R2]
  - 4. Reviewer-verified against the diff: no other line of `docs/OPERATIONS.md` changes, and no file outside `allow_paths` changes. [R1] [R2]
  - 5. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-HOOK-MAIN-FAIL-CLOSED-DOCS, T0-CLI-HOOK-MAIN-FAIL-CLOSED]
budget: 4
tdd: false
sweep: "On the stack of main 6caeb21e, the prototype of T0-CLI-HOOK-MAIN-FAIL-CLOSED over the T0-HOOK-MAIN-FAIL-CLOSED prototype, the 12 archive prototypes of issue 1342 (`issue-1342/card8/all12-cumulative.diff` and `proto.diff`, on 4d1aa8fc, merged) and `issue-1358/docs-proto.diff`: the load-failure sentences are in the Hooks paragraph that opens `A guard that throws (card T0-HOOK-FAIL-CLOSED)`. No test reads them. The archive cards leave them as on main, and the inventory quotes none of them."
forbid:
  - network
  - "a change to the build paragraph of the Hooks section, which `tests/infra/build-atomic.test.ts` pins whole"
  - "a change to bin/, src/, tests/ or docs/archive/"
non_goals:
  - "a change to the gap (b) row of `docs/archive/operations-inventory.md`: it describes `bin/aidlc-hook.js` only"
  - "a changelog fragment: card T0-CLI-HOOK-MAIN-FAIL-CLOSED records the behaviour change"
hygiene: "Prototype on the stack named in sweep: 2 changed lines outside the card file (docs/OPERATIONS.md, one line). Budget 4 is 200% of 2, one more rewrite of the line. Draft evidence: _local/orch-2026-12-19/issue-1360/ (docs-proto.diff by docs-edit.mjs, docs-green.txt, docs-hits.txt by docs-hits.mjs, docs-mutants.txt by docs-mutants.mjs, docs-validate.txt)."
doc_sync: "This card is the doc sync of card T0-CLI-HOOK-MAIN-FAIL-CLOSED for docs/OPERATIONS.md. docs/ARCHITECTURE.md changed in that card."
---

# T0-CLI-HOOK-MAIN-FAIL-CLOSED-DOCS

Issue: 1360 (card 2 of 2; T0-CLI-HOOK-MAIN-FAIL-CLOSED is card 1)

## Deliverable
The guide's Hooks section states what `bin/aidlc.js` does when the CLI module loads with no callable `main`. A `PreToolUse` hook event blocks, another event exits 0, and another command exits 1.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A16.txt`) is the decision under the owner's delegation. It updates the Hooks paragraph after T0-HOOK-MAIN-FAIL-CLOSED-DOCS, which edits the same sentences. It keeps the build paragraph and the archive inventory. In card round 1 Codex agreed to the split it chose for issue 1358: this card holds the guide change, so the code card need not wait for the archive series of issue 1342.

## Text
In the Hooks paragraph that opens `A guard that throws (card T0-HOOK-FAIL-CLOSED)`, after the sentence of T0-HOOK-MAIN-FAIL-CLOSED-DOCS, the prototype adds:

```text
`aidlc hook auto` and `aidlc hook <name>` block a `PreToolUse` event in the same way, with the same message, when the CLI module loads with no callable `main` (card T0-CLI-HOOK-MAIN-FAIL-CLOSED).
```

The sentence "On any other event, or stdin that is not a JSON event, the process ends as before, exit 1 with the error on stderr; any other `aidlc` command ends as before and never reads stdin." becomes:

```text
On any other event, or stdin that is not a JSON event, a module that fails to load, or an entry module of `bin/aidlc-hook.js` with no callable `main`, ends the process as before: exit 1 with the error on stderr. Through both hook forms of `bin/aidlc.js`, a CLI module with no callable `main` exits 0 there with no output. Any other `aidlc` command never reads stdin and exits 1 with the error; with no callable `main` the error is `TypeError: mod.main is not a function`.
```

In card round 1 Codex agreed to this card and suggested naming the exit-1 conditions before the exit-0 case. The text above applies that note.

## Mutants
`tdd: false`: the DoD tests guard the kept parts. Each mutant is applied alone to the prototype (`docs-mutants.txt`, by `docs-mutants.mjs`).

| Id | Change | Fails |
|---|---|---|
| D1 | the pinned build sentence states the new exit | `T0-BUILD-ATOMIC acceptance 5` |
| D2 | the added sentence says the hook forms "now" exit 0 | `docs-hits.mjs` (one more hit) |

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 2 lines outside this file. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/infra/build-atomic.test.ts tests/surface/hook-load-fail-closed.test.ts
```
- Expected exit code: 0
- Assertion: items 2 and 5 pass; items 1 and 4 are reviewer-verified, and item 3 is attempt evidence.

## Draft evidence
In `_local/orch-2026-12-19/issue-1360/`, on the stack named in sweep: `docs-proto.diff` (by `docs-edit.mjs`), `docs-green.txt`, `docs-hits.txt` (by `docs-hits.mjs`), `docs-mutants.txt` (by `docs-mutants.mjs`), `docs-validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.
