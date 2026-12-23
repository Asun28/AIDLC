---
id: T0-REVIEW-FIXES-DOCS
title: "The guides record thirteen changes of merged cards: the detail of a `disjoint` refusal, `SHORT_WRITE`, the removal of a cut lock file, the repeated release of a lock, the card leases of a DONE goal, the removal of an incomplete journal event, the `dry-run` review gate, the number in place of names in `aidlc cards impact`, a hook entry or CLI module with no callable `main`, the pull request text of a ruled commit, and command forms that each shell passes whole (issues 1494, 1497, 1498, 1500, 1503, 1358, 1360, 1513, 1514, 1515, 1516, 1520 and 1525)"
status: todo
branch: T0-REVIEW-FIXES-DOCS
worktree: D:\wt\AIDLC\T0-REVIEW-FIXES-DOCS
allow_paths:
  - docs/ARCHITECTURE.md
  - docs/OPERATIONS.md
  - docs/archive/operations-inventory.md
  - README.md
  - specs/tasks/T0-REVIEW-FIXES-DOCS.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts tests/infra/build-atomic.test.ts tests/surface/hook-load-fail-closed.test.ts tests/surface/budget-doc.test.ts tests/surface/coordinator-effort.test.ts tests/surface/doc-claims.test.ts tests/surface/edge-scope.test.ts tests/surface/lane-fresh-agent.test.ts tests/surface/loop-evidence-docs.test.ts tests/surface/r2-pass-notes.test.ts tests/surface/scope-stop-guidance.test.ts tests/surface/second-pass-history.test.ts tests/surface/unattended.test.ts tests/surface/readme.test.ts tests/surface/command-lines.test.ts tests/scenarios/t0-flow.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. The Claims paragraph of `docs/OPERATIONS.md` shall state (a) that a `disjoint` refusal names the pair and the first failed rule, and (b) the three rules.
  - R2. The `src/core/` paragraph of `docs/ARCHITECTURE.md` shall state what `resourceConflict` of `path-match.ts` gives.
  - R3. `docs/OPERATIONS.md` shall state the cause and content of `SHORT_WRITE`, the kept record, the best-effort removal of the temporary file, and the check of the free disk space.
  - R4. `docs/OPERATIONS.md` shall state the removal of an incomplete event, what stays, `APPEND_CLEANUP_FAILED`, the part that a process that ends inside the append can leave, and that `MALFORMED_JSON` gives the file and the non-blank line number.
  - R5. The `journal.ts` text of `docs/ARCHITECTURE.md` shall state that a failed append removes, in its section, the incomplete event that it left.
  - R6. The Hooks load-failure guidance shall state (a) `bin/aidlc-hook.js` blocks PreToolUse when its entry lacks callable `main`, (b) the diagnostic `mod.main is not a function`, and (c) attribution to T0-HOOK-MAIN-FAIL-CLOSED.
  - R7. The gap (b) Evidence cell shall state (a) an emptied hook entry now produces PreToolUse exit 2, (b) its former exit 1 predates T0-HOOK-MAIN-FAIL-CLOSED, and (c) the probe's entry-point and event scope.
  - R8. The Hooks load-failure guidance shall state (a) `aidlc hook auto` and `aidlc hook <name>` block a `PreToolUse` event when the CLI module lacks callable `main`, (b) the message `mod.main is not a function`, and (c) attribution to T0-CLI-HOOK-MAIN-FAIL-CLOSED.
  - R9. The guidance shall state (a) on any other event both hook forms then exit 0 with no output, where a load failure exits 1, and (b) any other command exits 1 with `TypeError: mod.main is not a function`.
  - R10. `docs/OPERATIONS.md` shall state, at the `shipPath` key and in the `capability` row, that a remote card with no verified merge on the `dry-run` path stops when `gateRequired` is true and `formalReview.command` is empty.
  - R11. The `capability` row of `docs/OPERATIONS.md` shall state that a card run keeps its stored stop after the correction, and that `aidlc goal cancel` and a new goal take the card on.
  - R12. The `DryRunShipPath` item of `docs/ARCHITECTURE.md` shall state the same condition and that `assess` gives the capability blocker.
  - R13. The Pull request text paragraph of `docs/OPERATIONS.md` shall state (a) the last line of a commit whose review block a ruling lifted, (b) that HEAD is the ruled candidate, and (c) that a reused pull request has three known `Card:` lines. The `GitHubShipPath` item of `docs/ARCHITECTURE.md` shall state (a).
  - R14. The After VERIFY_ARC paragraph of `docs/OPERATIONS.md` shall state (a) `--evidence` and why an unchanged command is refused, (b) the separators of `--cards`, and (c) the shells that need both.
  - R15. The `arc-verified` examples of `docs/OPERATIONS.md` and `README.md` shall use `--evidence`.
  - R16. The `goal amend` and `goal resume` texts of `docs/OPERATIONS.md` shall show `--replace <old id>=<new id>`; the second shall state (a) once for each pair, (b) that a JSON map is read, and (c) that a nonempty map received without double quotes is refused.
  - R17. `docs/OPERATIONS.md` shall state the limit of 30 test files for one path of `aidlc cards impact`, the key `omitted` and what the entry keeps, the text line, what `--all` names, and that CI runs every `*.test.ts` file.
  - R18. `docs/OPERATIONS.md` shall state for a cut or failed write of a lock text (a) that no section runs, (b) the attempted removal of the lock file, (c) `CREATE_CLEANUP_FAILED`, (d) the window between the check and the removal, and (e) that an incomplete lock file is deleted only when no aidlc command is running on that state directory.
  - R19. `docs/OPERATIONS.md` shall (a) state the empty lock file of a process that ends before the write, (b) name it in place of a full disk in the journal lock paragraph, and (c) limit the sentence `aidlc never removes a lock file` to the lock file of another writer.
  - R20. `docs/OPERATIONS.md` shall state that an intent file or a mutant marker stays after such a write, and that a person deletes an incomplete marker.
  - R21. `docs/OPERATIONS.md` shall state (a) that a refused lock release is repeated for up to 2 s, (b) which locks stay held during the waits, and (c) that the lock file stays with no message when the last try is refused.
  - R22. `docs/OPERATIONS.md` shall state (a) which due card lease a heartbeat scan does not renew, (b) that the lease then expires with no release, (c) when a reopened goal gets the renewal back, and (d) what the scan reads. No sentence there shall say that every due lease is renewed or that only `leases/` is listed. The heartbeat text of `docs/ARCHITECTURE.md` states (a).
acceptance:
  - 1. Reviewer-verified against the diff: the texts of R1 to R5 and R10 to R22, each of them true for the merged code of its card. The sentence that an append error is rethrown names the exception of a failed cleanup. [R1] [R2] [R3] [R4] [R5] [R10] [R11] [R12] [R13] [R14] [R15] [R16] [R17] [R18] [R19] [R20] [R21] [R22]
  - 2. Reviewer-verified against the diff: the Hooks load-failure sentences state R6 (a) to (c), R8 (a) to (c) and R9 (a) and (b). The handler sentence says the handler is imported only after the import or the `main` check failed, so an install whose modules load and whose entry exports callable `main` runs as before. The sentence on any other event keeps its exit 1 for a load failure. [R6] [R8] [R9]
  - 3. Reviewer-verified against the diff: in the gap (b) row the Evidence cell replaces its sentence on `bin/aidlc-hook.js` with text that states R7 (a) to (c). The quoted passage, the disposition `keep`, the other Evidence sentences and the pin cell stay. [R7]
  - 4. Attempt evidence holds the output of `probe-all.mjs` on the lane's base: it probes every discovered module, shows no timeout or spawn failure for either event, and shows only PreToolUse exits 0 or 2. [R7]
  - 5. Attempt evidence: `node _local/orch-2026-12-19/issue-1360/docs-hits.mjs <worktree> origin/main`, run before the change is committed, exits 0. It counts the same hits of the inventory search regex in the guide before and after the change. [R1] [R3] [R4] [R6] [R8] [R9] [R10] [R11] [R13] [R14] [R15] [R16] [R17] [R18] [R19] [R20] [R21] [R22]
  - 6. The test files of the DoD pass with no line changed. The build paragraph that `build-atomic.test.ts` pins stays whole. [R1] [R3] [R4] [R6] [R7] [R8] [R9] [R10] [R11] [R13] [R14] [R15] [R16] [R17] [R18] [R19] [R20] [R21] [R22] [dod arm 2]
  - 7. Reviewer-verified against the diff: no other line of the four files changes, and no file outside `allow_paths` changes. [R1] [R2] [R3] [R4] [R5] [R6] [R7] [R8] [R9] [R10] [R11] [R12] [R13] [R14] [R15] [R16] [R17] [R18] [R19] [R20] [R21] [R22]
  - 8. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-IMPACT-COUNT-WIDE, T0-ORCH-CLAIM-CONFLICT, T0-STORE-SHORT-WRITE, T0-JOURNAL-SHORT-APPEND, T0-DRY-RUN-REVIEW-GATE, T0-OPS-ARCHIVE-VERIFY, T0-HOOK-MAIN-FAIL-CLOSED, T0-CLI-HOOK-MAIN-FAIL-CLOSED, T0-PR-TEXT-RULED-PASS, T0-SHELL-SAFE-COMMANDS, T0-REPLACE-PAIR-FORM, T0-LOCK-SHORT-WRITE, T0-LOCK-RELEASE-RETRY, T0-CARD-LEASE-DONE]
budget: 58
tdd: false
forbid:
  - network
  - "a change to the build paragraph of the Hooks section, which `tests/infra/build-atomic.test.ts` pins whole"
  - "a change to bin/, src/ or tests/"
non_goals:
  - "moving the gap (b) passage to the archive: the build paragraph is pinned whole, and the decision of issue 1358 keeps its disposition"
  - "a changelog fragment: each code card of `depends_on` records its behaviour change"
  - "the `tool` row of `docs/OPERATIONS.md`, which T0-REPLACE-PAIR-FORM changes with the test that pins it"
  - "other text of the four files"
hygiene: "tdd false: text only. Prototype: 42 changed lines outside the card file (docs/ARCHITECTURE.md 10, docs/OPERATIONS.md 28, inventory 2, README.md 2). Budget 58 leaves one more rewrite of each of the eight changed paragraphs and rows that hold more than one part."
doc_sync: "This card is the doc sync of the code cards of `depends_on` for the two guides, the inventory and the README."
---

# T0-REVIEW-FIXES-DOCS

Issues: 1358 and 1360 close with this card, whose code cards are merged. The code cards T0-ORCH-CLAIM-CONFLICT, T0-STORE-SHORT-WRITE, T0-JOURNAL-SHORT-APPEND and T0-DRY-RUN-REVIEW-GATE close 1494, 1497, 1498 and 1500. T0-PR-TEXT-RULED-PASS, T0-SHELL-SAFE-COMMANDS and T0-REPLACE-PAIR-FORM close 1513, 1514 and 1515. T0-IMPACT-COUNT-WIDE closes 1503. T0-LOCK-SHORT-WRITE closes 1516, T0-LOCK-RELEASE-RETRY closes 1520, and T0-CARD-LEASE-DONE closes 1525.

## Deliverable
The two guides, the archive inventory and the README describe the merged behaviour.

## Why one card
Each code card had its guide text in its own contract. Every one of them then held `docs/OPERATIONS.md`, so none could run beside another card that changes that file. R1 to R5 and R10 to R12 moved here with their meaning unchanged; in R2 the function has its place in `path-match.ts`. R6 to R9 are the requirements of T0-HOOK-MAIN-FAIL-CLOSED-DOCS (issue 1358) and T0-CLI-HOOK-MAIN-FAIL-CLOSED-DOCS (issue 1360), word for word. Those two cards name this one in `superseded_by`. R13 to R22 are the guide text of the last seven code cards. R3 required the statement that the `SHORT_WRITE` check does not cover lock files. T0-LOCK-SHORT-WRITE makes that statement false, so R3 no longer requires it, R18 and R19 state the behaviour of lock files, and R20 that of the other files.

## Text
The prototype adds or changes these sentences. A lane may word R1 to R5 and R10 to R22 in another way when the merged code differs.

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
Card T0-STORE-SHORT-WRITE: a state write that stores fewer bytes than its text has fails with `SHORT_WRITE` before the rename. The error names the record and both byte counts. The stored record does not change, and the write tries to remove its temporary file. Check the free disk space first.
```

R18 to R21, at the end of that paragraph:

```text
A lock file, the intent file of an incident and the first marker of a mutant sweep are written at their final path. A cut or failed write of one of them is an error. When the file is a lock, no section runs under it, and the command tries to remove it (card T0-LOCK-SHORT-WRITE). When the lock file may stay, the error is `CREATE_CLEANUP_FAILED`: it names the file and says when to delete it. The removal has two steps, a check and the unlink, as the release has (Sessions): a lock deleted by hand and replaced between them is removed as well. Delete an incomplete lock file only when no aidlc command is running on that state directory, because a cut process id can name another process. A process that ends between the create and the write of a lock leaves an empty lock file, which refuses later commands. `aidlc doctor` lists it in the directories that it reads. An intent file or a marker stays, and its name is taken. The next filing uses the next free name. An incomplete marker refuses each later sweep, `aidlc card attempt` and `--restore`. Delete only a marker known to have been cut during its initial creation, after the sweep has stopped. Windows can refuse the release of a lock while another process holds the lock file open. The release then repeats the read and the removal after `EPERM`, `EACCES` or `EBUSY`, with the waits of a refused rename (Goal writes) and for up to 2 s (card T0-LOCK-RELEASE-RETRY). A hook that renews a lease waits too. The locks around that lock stay held during these waits. When the last try is refused, the locked section keeps its result, the release prints nothing, and the lock file stays.
```

R22, in the paragraph that opens `Card lease heartbeat`, three replacements:
- "renews every card lease that is unreleased" becomes "renews, except as said below, every card lease that is unreleased".
- "once, the only directory it lists." becomes "once."
- "keeps its lease live." becomes "keeps each lease live that the scan renews."

Then, after the sentence that ends with `are not written.`:

```text
A due lease is not renewed either when the state directory holds a run with its card id and every goal that holds such a run is terminal in DONE, since such a goal takes no card work (card T0-CARD-LEASE-DONE). The lease is not released: it expires after 10 minutes without a further renewal, also while the session goes on with tool calls. When a revision reopens the goal and the lease has expired, `aidlc card close` is refused with `lease expired` until a renewal at the same generation succeeds. Repeat it as a tool call in the next UTC minute: the hook event of that call renews the lease first, and the next scan tries a refused renewal again while the lease is due. `aidlc card next` renews the lease at once, but it takes a run with a complete closure to DONE, and `aidlc card close` refuses that run. For this check a scan with a due lease lists the card runs of every goal and reads the goal records of the cards with a due lease. A goal record that cannot be read counts as a goal that is not DONE. When the card runs cannot be listed, every due lease is renewed.
```

R22, in the `src/hooks/index.ts` paragraph of `docs/ARCHITECTURE.md`, before the sentence on the goal controller that counts a stopped card run:

```text
A due lease is not renewed when the state directory holds a run with its card id and every goal that holds such a run is terminal in DONE (card T0-CARD-LEASE-DONE).
```

R19, in the journal lock paragraph: `(its process died, its removal failed, the disk was full when it was written)` becomes `(its process died, also when the file was created and no text was written, or its removal failed)`.

R19, in the paragraph that opens `` `evidence retain` and `audit seal` change ``: `aidlc never removes a lock file: when the process` becomes `aidlc never removes the lock file of another writer, except in the two windows stated for the release and for a failed create: when the process`.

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

R13, in the Pull request text paragraph of `docs/OPERATIONS.md`, before `and` and the `no pass recorded` line; its reuse sentence says three `Card:` lines, not two, and its sentence on the card path says "In all four lines", not "In the three lines":

```text
`Card: <cardsDir>/<card>.md. Formal review: block, lifted by the owner's ruling.` when, besides, HEAD is the candidate whose review block a ruling lifted (`blockLifted` of the ship request, card T0-PR-TEXT-RULED-PASS),
```

R13, in the `GitHubShipPath` item of `docs/ARCHITECTURE.md`, after the `Formal review: pass.` line:

```text
`Card: <p>. Formal review: block, lifted by the owner's ruling.` (a ruling lifted the review block of that commit, card T0-PR-TEXT-RULED-PASS)
```

R14, in place of the sentence "The `arc-verified` command holds empty evidence, so an unchanged copy is refused.":

```text
The `arc-verified` command ends with `--evidence ""`, so an unchanged copy is refused. `--evidence "<text>"` sets `data.evidence` and holds no inner double quotes, which Windows PowerShell 5.1 and npm's `aidlc.cmd` remove (card T0-SHELL-SAFE-COMMANDS). The one `--cards` argument takes ids separated by commas or white space, because PowerShell passes `A,B` through npm's `aidlc.ps1` as `A B`.
```

R15, the T0 example of `docs/OPERATIONS.md` and the first run of `README.md`:

```text
aidlc report --result arc-verified --evidence "regression test green on integrated SHA"
aidlc report --result arc-verified --evidence "node --test tests/claims.test.mjs: exit 0, 2 pass, 0 fail"
```

R16, the `goal amend` text shows `[--replace T2-OLD=T2-NEW]` and the `goal resume` text `[--replace <old id>=<new id>]`; the second gets, at the start of its parenthesis:

```text
`--replace` is given once for each pair, or once as a JSON map; a nonempty map received without double quotes is refused, card T0-REPLACE-PAIR-FORM;
```

R17, a paragraph of its own in `docs/OPERATIONS.md`, after the paragraph that opens `Card impact (card T0-CARDS-IMPACT-CLI)`:

```text
Widely read paths (card T0-IMPACT-COUNT-WIDE). When more than 30 test files refer to a path or hold it as text, `aidlc cards impact <id>` gives their number in place of their names. In the JSON the entry keeps `path`, `kind` and `cards`, its `references` and `mentions` are empty, and `omitted` holds the number. The text form gives the line `test files <n>: more than 30, so not named; --all names them`. With `--all` the report names each file that it counted. CI runs every `*.test.ts` file under `tests/`, named or not.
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

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | each text of R1 to R5 and R10 to R22 read against the merged code of its card on 185e0809; the `capability` commands of R11 run in a scratch repository | true for that code; the two wordings that differ from Text are below |
| 2 | the diff of the Hooks paragraph, read against `bin/aidlc-hook.js`, `bin/aidlc.js` and `bin/hook-load-failure.js` | R6, R8 and R9 are stated |
| 3 | the diff of the gap (b) row | only the sentence on `bin/aidlc-hook.js` differs |
| 4 | `probe-all.mjs` on 185e0809, output below | exit 0, 114 of 114 modules, no `prompt error:` |
| 5 | `docs-hits.mjs <worktree> origin/main`, before the commit | exit 0, hits at origin/main 385, in the working tree 385 |
| 6 | DoD arm 2 | 230 pass, 0 fail; no test file differs |
| 7 | `git diff --numstat origin/main` | README.md 2, ARCHITECTURE.md 10, OPERATIONS.md 32, inventory 2: 46 lines |
| 8 | DoD arm 1 | typecheck clean, `check:tree` 484 pass, 0 fail |

R11: once `aidlc next` has read the stop of the card, the goal is terminal and `aidlc goal cancel` is refused, so the text says "unless the goal has stopped already". R22: a goal record that is missing or fails its schema also counts as not DONE.

```text
modules discovered: 114; probed: 114; PreToolUse exit 0: 98; exit 2: 16; other: 0
pre 0 | prompt 0: 98 modules: artifacts/ambition.ts, artifacts/card-impact.ts, artifacts/card.ts, artifacts/frontmatter.ts, artifacts/intent.ts, artifacts/lessons.ts, artifacts/markdown-containers.ts, artifacts/plan.ts, artifacts/run-records.ts, artifacts/spec.ts, audit/manifest.ts, audit/verifier.ts, cli/main.ts, coordination/lease.ts, coordination/reconcile.ts, coordination/review-queue.ts, core/arc.ts, core/card-goal.ts, core/card-machine.ts, core/ci-red-checks.ts, core/continuation.ts, core/deadlines.ts, core/effort.ts, core/goal-machine.ts, core/health.ts, core/iana-zones.ts, core/limit-reset.ts, core/migrate.ts, core/orch.ts, core/path-match.ts, core/quoted-text.ts, core/release-machine.ts, core/review-effort.ts, core/review-policy.ts, core/roles.ts, core/router.ts, core/stop.ts, core/trial-compare.ts, delivery/github-ship.ts, delivery/ops.ts, delivery/ship.ts, delivery/web-devtools-checks.ts, delivery/web-devtools.ts, delivery/web.ts, delivery/worktree.ts, evals/runner.ts, hooks/lazy.ts, index.ts, loop/card-act.ts, loop/card-assess.ts, loop/card-attempt.ts, loop/card-closure.ts, loop/card-findings.ts, loop/card-formal-gate.ts, loop/card-formal-review.ts, loop/card-host.ts, loop/card-pre-review.ts, loop/card-review-common.ts, loop/card-runner.ts, loop/card-ship-result.ts, loop/card-ship.ts, loop/context-pack.ts, loop/controller.ts, loop/directive.ts, loop/release-runner.ts, loop/run-driver.ts, loop/wait-text.ts, loop/worktree-reclaim.ts, maintain/bands.ts, maintain/incident.ts, probes/base-sync.ts, probes/cpu.ts, probes/exec-tree-helper.ts, probes/gh.ts, probes/hook-wiring.ts, probes/processes.ts, probes/toolchain.ts, probes/virtualenv.ts, providers/claude-api.ts, providers/claude-code.ts, providers/mock.ts, providers/types.ts, review/bench.ts, review/formal-artifacts.ts, review/mutant-gen.ts, review/mutants.ts, review/pre-review.ts, review/repro.ts, review/stats.ts, scaffold/init.ts, state/attempt-artifacts.ts, state/board.ts, state/bounds.ts, state/claims.ts, state/goal-store.ts, state/journal.ts, state/orch-ledger.ts, state/status.ts
pre 2+blocked | prompt 1: 16 modules: config.ts, core/amendments.ts, core/authorization.ts, core/ci-policy.ts, core/contract.ts, core/env-name.ts, core/parse-guard.ts, core/types.ts, hooks/entry.ts, hooks/index.ts, hooks/protect-git.ts, hooks/stdin-script.ts, probes/exec.ts, probes/git.ts, state/paths.ts, state/store.ts
exit 0
```
