---
id: T0-REVIEW-FIXES-DOCS
title: "The guides record six changes of merged cards: the detail of a `disjoint` refusal, `SHORT_WRITE`, the removal of an incomplete journal event, the `dry-run` review gate, and a hook entry or CLI module with no callable `main` (issues 1494, 1497, 1498, 1500, 1358 and 1360)"
status: todo
branch: T0-REVIEW-FIXES-DOCS
worktree: D:\wt\AIDLC\T0-REVIEW-FIXES-DOCS
allow_paths:
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - docs/archive/operations-inventory.md
  - specs/tasks/T0-REVIEW-FIXES-DOCS.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/infra/build-atomic.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/budget-doc.test.ts tests/surface/coordinator-effort.test.ts tests/surface/doc-claims.test.ts tests/surface/edge-scope.test.ts tests/surface/lane-fresh-agent.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/scope-stop-guidance.test.ts tests/surface/second-pass-history.test.ts tests/surface/unattended.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The Claims paragraph of `docs/OPERATIONS.md` shall state (a) that a `disjoint` refusal names the pair and the first failed rule, and (b) the three rules.
  - R2. The `src/core/` paragraph of `docs/ARCHITECTURE.md` shall state what `resourceConflict` of `path-match.ts` gives.
  - R3. `docs/OPERATIONS.md` shall state the cause and content of `SHORT_WRITE`, the kept record, the best-effort removal of the temporary file, the check of the free disk space, and that lock files are not covered.
  - R4. `docs/OPERATIONS.md` shall state the removal of an incomplete event, what stays, `APPEND_CLEANUP_FAILED`, the part that a process that ends inside the append can leave, and that `MALFORMED_JSON` gives the file and the non-blank line number.
  - R5. The `journal.ts` text of `docs/ARCHITECTURE.md` shall state that a failed append removes, in its section, the incomplete event that it left.
  - R6. The Hooks load-failure guidance shall state (a) `bin/aidlc-hook.js` blocks PreToolUse when its entry lacks callable `main`, (b) the diagnostic `mod.main is not a function`, and (c) attribution to T0-HOOK-MAIN-FAIL-CLOSED.
  - R7. The gap (b) Evidence cell shall state (a) an emptied hook entry now produces PreToolUse exit 2, (b) its former exit 1 predates T0-HOOK-MAIN-FAIL-CLOSED, and (c) the probe's entry-point and event scope.
  - R8. The Hooks load-failure guidance shall state (a) `aidlc hook auto` and `aidlc hook <name>` block a `PreToolUse` event when the CLI module lacks callable `main`, (b) the message `mod.main is not a function`, and (c) attribution to T0-CLI-HOOK-MAIN-FAIL-CLOSED.
  - R9. The guidance shall state (a) on any other event both hook forms then exit 0 with no output, where a load failure exits 1, and (b) any other command exits 1 with `TypeError: mod.main is not a function`.
  - R10. `docs/OPERATIONS.md` shall state, at the `shipPath` key and in the `capability` row, that a remote card with no verified merge on the `dry-run` path stops when `gateRequired` is true and `formalReview.command` is empty.
  - R11. The `capability` row of `docs/OPERATIONS.md` shall state that a card run keeps its stored stop after the correction, and that `aidlc goal cancel` and a new goal take the card on.
  - R12. The `DryRunShipPath` item of `docs/ARCHITECTURE.md` shall state the same condition and that `assess` gives the capability blocker.
acceptance:
  - 1. Reviewer-verified against the diff: the texts of R1 to R5 and R10 to R12, each of them true for the merged code of its card. The sentence that an append error is rethrown names the exception of a failed cleanup. [R1] [R2] [R3] [R4] [R5] [R10] [R11] [R12]
  - 2. Reviewer-verified against the diff: the Hooks load-failure sentences state R6 (a) to (c), R8 (a) to (c) and R9 (a) and (b). The handler sentence says the handler is imported only after the import or the `main` check failed, so an install whose modules load and whose entry exports callable `main` runs as before. The sentence on any other event keeps its exit 1 for a load failure. [R6] [R8] [R9]
  - 3. Reviewer-verified against the diff: in the gap (b) row the Evidence cell replaces its sentence on `bin/aidlc-hook.js` with text that states R7 (a) to (c). The quoted passage, the disposition `keep`, the other Evidence sentences and the pin cell stay. [R7]
  - 4. Attempt evidence holds the output of `probe-all.mjs` on the lane's base: it probes every discovered module, shows no timeout or spawn failure for either event, and shows only PreToolUse exits 0 or 2. [R7]
  - 5. Attempt evidence: `node _local/orch-2026-12-19/issue-1360/docs-hits.mjs <worktree> origin/main`, run before the change is committed, exits 0. It counts the same hits of the inventory search regex in the guide before and after the change. [R1] [R3] [R4] [R6] [R8] [R9] [R10] [R11]
  - 6. The test files of the DoD pass with no line changed. The build paragraph that `build-atomic.test.ts` pins stays whole. [R1] [R3] [R4] [R6] [R7] [R8] [R9] [R10] [R11] [dod arm 2]
  - 7. Reviewer-verified against the diff: no other line of the three files changes, and no file outside `allow_paths` changes. [R1] [R2] [R3] [R4] [R5] [R6] [R7] [R8] [R9] [R10] [R11] [R12]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-ORCH-CLAIM-CONFLICT, T0-STORE-SHORT-WRITE, T0-JOURNAL-SHORT-APPEND, T0-DRY-RUN-REVIEW-GATE, T0-OPS-ARCHIVE-VERIFY, T0-HOOK-MAIN-FAIL-CLOSED, T0-CLI-HOOK-MAIN-FAIL-CLOSED]
budget: 32
tdd: false
forbid:
  - network
  - "a change to the build paragraph of the Hooks section, which `tests/infra/build-atomic.test.ts` pins whole"
  - "a change to bin/, src/ or tests/"
non_goals:
  - "moving the gap (b) passage to the archive: the build paragraph is pinned whole, and the decision of issue 1358 keeps its disposition"
  - "a changelog fragment: each code card of `depends_on` records its behaviour change"
  - "other text of the three files"
hygiene: "tdd false: text only. Prototype: 20 changed lines outside the card file (docs/ARCHITECTURE.md 6, docs/OPERATIONS.md 12, inventory 2). Budget 32 leaves one more rewrite of each of the six changed paragraphs and rows that hold more than one part."
doc_sync: "This card is the doc sync of the code cards of `depends_on` for the two guides and the inventory."
---

# T0-REVIEW-FIXES-DOCS

Issues: 1358 and 1360 close with this card, whose code cards are merged. The code cards T0-ORCH-CLAIM-CONFLICT, T0-STORE-SHORT-WRITE, T0-JOURNAL-SHORT-APPEND and T0-DRY-RUN-REVIEW-GATE close 1494, 1497, 1498 and 1500.

## Deliverable
The two guides and the archive inventory describe the merged behaviour.

## Why one card
Each code card had its guide text in its own contract. Every one of them then held `docs/OPERATIONS.md`, so none could run beside another card that changes that file. R1 to R5 and R10 to R12 moved here with their meaning unchanged; in R2 the function has its place in `path-match.ts`. R6 to R9 are the requirements of T0-HOOK-MAIN-FAIL-CLOSED-DOCS (issue 1358) and T0-CLI-HOOK-MAIN-FAIL-CLOSED-DOCS (issue 1360), word for word. Those two cards name this one in `superseded_by`.

## Text
The prototype adds or changes these sentences. A lane may word R1 to R5 and R10 to R12 in another way when the merged code differs.

R1, in the Claims paragraph of `docs/OPERATIONS.md`, after its first sentence:

```text
A `disjoint` refusal names the first member and running card that conflict and the first rule they fail: overlapping `allow_paths`, a resource that both name in any letter case, or two non-empty `parallelizable_with` lists of which neither names the other card (card T0-ORCH-CLAIM-CONFLICT).
```

R2, in `docs/ARCHITECTURE.md`, before the sentence on `arc.ts`:

```text
`resourceConflict` of `path-match.ts` gives the first rule that keeps two cards apart, with its values.
```

R3, a paragraph of its own in `docs/OPERATIONS.md`:

```text
Card T0-STORE-SHORT-WRITE: a state write that stores fewer bytes than its text has fails with `SHORT_WRITE` before the rename. The error names the record and both byte counts. The stored record does not change, and the write tries to remove its temporary file. Check the free disk space first. A lock file is written in place, so this check does not cover it.
```

R4, in the journal lock paragraph of `docs/OPERATIONS.md`. The first sentence is there; its last clause, from `unless`, is new, because the sentence is false for a failed cleanup without it:

```text
An error of the head read or of the append is rethrown once `withLock` has ended the section as it ends any section that throws, unless the cleanup of a failed append fails. When a failed append left an incomplete event, the section removes that part before the error is thrown (card T0-JOURNAL-SHORT-APPEND). When the cleanup fails, the append throws `APPEND_CLEANUP_FAILED` with both messages instead, and the part can stay. An event that lacks only its line feed stays, as do a whole event, other bytes and every byte ahead of the append. A process that ends inside the append can still leave a part. When `readAll`, `head` or an append parses a line that is not JSON, it throws `MALFORMED_JSON` with the file and the number of that line among the non-blank lines; `verify` returns such a line as a problem.
```

R5, in the `journal.ts` text of `docs/ARCHITECTURE.md`, after `(card T0-JOURNAL-APPEND-LOCK);`:

```text
a failed append removes in that section the incomplete event that it left, or throws `APPEND_CLEANUP_FAILED` (card T0-JOURNAL-SHORT-APPEND);
```

R6 and R8, in the Hooks paragraph that opens `A guard that throws (card T0-HOOK-FAIL-CLOSED)`, after the sentence on card T0-HOOK-LOAD-FAIL-CLOSED that ends with `` joined by ` | ` ``:

```text
`bin/aidlc-hook.js` handles an entry module that loads with no callable `main` in the same way, with the message `mod.main is not a function` (card T0-HOOK-MAIN-FAIL-CLOSED).
`aidlc hook auto` and `aidlc hook <name>` block a `PreToolUse` event in the same way, with the same message, when the CLI module loads with no callable `main` (card T0-CLI-HOOK-MAIN-FAIL-CLOSED).
```

R9: the sentence "On any other event, or stdin that is not a JSON event, the process ends as before, exit 1 with the error on stderr; any other `aidlc` command ends as before and never reads stdin." becomes:

```text
On any other event, or stdin that is not a JSON event, a module that fails to load, or an entry module of `bin/aidlc-hook.js` with no callable `main`, ends the process as before: exit 1 with the error on stderr. Through both hook forms of `bin/aidlc.js`, a CLI module with no callable `main` exits 0 there with no output. Any other `aidlc` command never reads stdin and exits 1 with the error; with no callable `main` the error is `TypeError: mod.main is not a function`.
```

R6: the handler sentence becomes:

```text
The handler is `bin/hook-load-failure.js`, imported only after the import or the `main` check failed, so an install whose modules load and whose entry exports callable `main` runs as before.
```

R7: in the gap (b) row, the Evidence sentence "`bin/aidlc-hook.js` calls `main` of an emptied entry module outside its load catch, so a PreToolUse event exits 1 with no deny." becomes:

```text
Since card T0-HOOK-MAIN-FAIL-CLOSED, an emptied hook entry blocks a PreToolUse event, exit 2. The quoted exit 1 describes that entry before the fix. For one PreToolUse Bash event through `bin/aidlc-hook.js`, emptying each source module separately produced only exits 0 or 2.
```

R10, at the `shipPath` key, in place of `` `dry-run` for fixtures) ``:

```text
`dry-run` for fixtures, where a remote card with no verified merge stops for `capability` when `gateRequired` is true and `formalReview.command` is empty (card T0-DRY-RUN-REVIEW-GATE))
```

R10 and R11, the Meaning and the Next action of the `capability` row:

```text
a required control is missing (no reviewer backend, `gateRequired: true` with an empty `formalReview.command` for a remote card with no verified merge on the `dry-run` path, advisory ship could merge a defect, no evidence that a migration ran) | configure the control (`gateRequired`, reviewer) or choose a blocking path; a card run keeps its stored stop after the correction, so run `aidlc goal cancel` and start a new goal for the card; run and verify a migration outside aidlc under recorded owner authority
```

R12, at the end of the `DryRunShipPath` item of `docs/ARCHITECTURE.md`:

```text
With `gateRequired: true` and an empty `formalReview.command`, `assess` (`src/loop/card-assess.ts`) gives a remote run on that path a capability blocker until its merge is verified (card T0-DRY-RUN-REVIEW-GATE).
```

The text adds no hit of the inventory search regex: no "earlier", "now" or "(issue <n>)" in the guide.

## The probe
`node _local/orch-2026-12-19/issue-1358/probe-all.mjs <worktree> <work dir>` empties each module of `src/` alone and sends one `PreToolUse` Bash event and one `UserPromptSubmit` event to `bin/aidlc-hook.js`. Its summary line counts the discovered and probed modules and each PreToolUse exit. It exits 1 on a missed module, and on a PreToolUse event that times out, does not start or exits other than 0 or 2. Its exit code says nothing about the prompt events. A timeout or a failed start of one shows as `prompt error:` in the groups below the summary line, so the lane reads the groups too. The probe covers neither `bin/aidlc.js`, other events, compiled modules nor a partial rewrite.

## Mutants
`tdd: false`: the checks guard the kept parts. Each mutant is applied alone to the prototype.

| Id | Change | Fails |
|---|---|---|
| D1 | the gap (b) passage shortened | `T0-OPS-ARCHIVE-VERIFY acceptance 1` |
| D2 | the gap (b) row says `moved: hook` | inventory `acceptance 2`, `T0-OPS-ARCHIVE-VERIFY acceptance 1` |
| D3 | the pinned build sentence states exit 2 | `T0-BUILD-ATOMIC acceptance 5` |
| D4 | the text of R9 says a CLI module "now" exits 0 | `docs-hits.mjs` (one more hit) |

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. IF it exceeds 99 changed lines THEN the lane stops before ship and reports.
