---
id: T0-OPS-ARCHIVE-INVENTORY-2
title: "docs/archive/operations-inventory.md names, by heading and quoted text, each passage after Setup that the archive cards move or keep, lists the tests that read the guide and leaves no section pending (issue 1342, inventory part 2 of 2)"
status: todo
branch: T0-OPS-ARCHIVE-INVENTORY-2
worktree: D:\wt\AIDLC\T0-OPS-ARCHIVE-INVENTORY-2
allow_paths:
  - docs/archive/operations-inventory.md
  - tests/surface/ops-archive-inventory.test.ts
  - specs/tasks/T0-OPS-ARCHIVE-INVENTORY-2.md
dod_command: npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. After the Setup rows, `docs/archive/operations-inventory.md` shall hold the rows of the Rows section, in that order.
  - R2. The inventory shall quote on a `No candidate:` line, in place of the `Not yet inventoried` line, each `##` heading of the guide whose section holds no row.
  - R3. The inventory's last line shall be ``Tests that read the guide by its path (<n>): <list>.``, where `<list>` names in backticks each of the `<n>` test files of the Design section's reader rule.
  - R4. Each test file that a row's fifth cell names shall be on that list.
  - R5. The text before the table shall state (a) that the inventory names passages of the whole guide; (b) the second search and its result; (c) the measurement rule; (d) that `aidlc cards impact` misses a test that builds the path from segments.
acceptance:
  - 1. `tests/surface/ops-archive-inventory.test.ts` tests `acceptance 2` and `acceptance 3` pass. This card changes `acceptance 3` to refuse a `Not yet inventoried` line and to read only the `No candidate:` line. [R1] [R2] [dod arm 2]
  - 2. The new test `T0-OPS-ARCHIVE-INVENTORY-2 acceptance 2` passes. Attempt evidence holds the output of the reader command of the Design section on the card's base. [R3] [R4] [dod arm 2]
  - 3. RED on the base with the test change alone: `acceptance 3` and the new test fail at their first assertion, not at module load. Attempt evidence holds the `not ok` line and the first error line of each failing test, verbatim. The complete TAP is retained in the lane evidence. [R2] [R3]
  - 4. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R4]
  - 5. Reviewer-verified against the diff: R1 and R5 hold, attempt evidence states the reason for each row the lane changed, and no file outside `allow_paths` changes, `docs/OPERATIONS.md` included. [R1] [R5]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-OPS-ARCHIVE-INVENTORY]
budget: 53
tdd: true
sweep: "On 7c3f911d with the prototype of card T0-OPS-ARCHIVE-INVENTORY: each of the 27 drafted part-2 rows was read against the guide, src/ and its tests, and the sentence of each quoted passage was searched in the 87 test files that name the guide (pins-part2.txt). More regexes over the sections after Setup gave the sentences outside the rows: 104 for dated, measured and before-card forms (uncovered-strong.txt); 11 for `0.1.0`, `instead of`, `any more` and like forms (uncovered-markers.txt); 19 for `replaced`, `removed`, `superseded` and `retired` (uncovered-lineage.txt). They gave three passages outside the first regex: a 0.1.0 keep passage and, found by Codex in round 1, two move rows (lines 225 and 635). The `measured` hits read under the measurement rule gave one more move row and two keep passages."
forbid:
  - network
  - "a change to docs/OPERATIONS.md or to any file under src/"
non_goals:
  - "moving or rewording a passage: the extraction cards of the Series section of card T0-OPS-ARCHIVE-INVENTORY do that"
  - "a change to the Setup rows or the `Baseline:` line: card T0-OPS-ARCHIVE-INVENTORY owns them"
  - "a reader list that follows tests added after this card: the list is a snapshot, and each extraction card also runs `aidlc cards impact` and the reader command"
  - "a changelog fragment: the card changes a planning file and no behaviour"
  - "the test in check:tree: `aidlc cards impact` lists it for a card that changes docs/OPERATIONS.md, that card puts it in its DoD, and CI runs it with the full suite"
hygiene: "Prototype on 7c3f911d plus the prototype of card T0-OPS-ARCHIVE-INVENTORY: 48 lines (inventory 36, test 12). Budget 53 is about 110% of 48; the 99-line PR cap binds first."
doc_sync: "none: the card changes docs/archive/operations-inventory.md, a planning file, and no documented behaviour."
---

# T0-OPS-ARCHIVE-INVENTORY-2

Issue: 1342

## Deliverable
`docs/archive/operations-inventory.md` covers the whole of `docs/OPERATIONS.md`. The card adds the rows of the sections after Setup, the `No candidate:` line and the list of the tests that read the guide. It moves nothing.

## Decision
Codex's solution (`_local/orch-2026-12-19/solutions/answer-A13.txt`) is the decision under the owner's delegation: READY, a series of cards, no size exception. Card T0-OPS-ARCHIVE-INVENTORY holds part 1 of the inventory. Its Size and split section names this card for the rest: the other rows, the `No candidate:` line, the test list and its check. Codex agreed that split in round 2 of card 1.

## Design
A row has the form of card T0-OPS-ARCHIVE-INVENTORY, and its test checks the form of every row. The rows are those of the Rows section. The lane may correct a row when the code shows a reason. Attempt evidence then states the reason.

The re-check on 7c3f911d changed these things in the 27 rows that card 1's drafter left in `part2-rows.md`:
- New move row: "Measured on Windows in two interleaved runs of 15" compares the hook process with the code before card T0-HOOK-LAZY-2.
- New move rows: the lineage "replaces T0-DOD-SCAFFOLD-SHELL-3, which replaced" (line 225) and the finished retirement "Card T0-REPAIR-FORMS-RETIRE removed a third sentence" (line 635).
- New keep passages: the 0.2 s and 1.4 s hook timings, the 0.1.0 upgrade step and the 12 to 47 s DoD timing. Each measures the current code or is an upgrade step.
- The placeholder row's evidence now names the read-on rule of `src/core/types.ts`, the rule that made the passage historical.
- Pins: `tests/core/parse-guard.test.ts` pins three sentences of the quota row, and `tests/surface/verifier-binding.test.ts` pins the Audit passage.
- The Hooks and Pre-review keep rows name the other tests that pin their passages. The Pre-review keep row names the rule that reads its R2 numbers.

Measurement rule: a dated measurement moves unless a current rule reads it or it measures the current code. Card 1's Setup rows apply it: the counts of 2026-11-28 move, the 2026-11-10 count and the 17-32 seconds stay. The R2 numbers of 2026-10-20 to 2026-11-06 stay: the restore rule "Review after 15 cards" compares with them.

Reader rule: a test file reads the guide by its path when it names `docs/OPERATIONS.md` in a string and reads that file. The reader command is `git grep -lE "OPERATIONS\.md['\"\`]" -- tests`. On 7c3f911d with card 1 it gives 87 files. Five name the path only as a fixture value, a changed path or a command string: `tests/core/review-effort.test.ts`, `tests/infra/claims.test.ts`, `tests/surface/card-impact.test.ts`, `tests/surface/settings-deny.test.ts` and `tests/surface/text-pilot.test.ts`. The list holds the other 82. `aidlc cards impact` lists 87 mentions of the guide. It misses five readers that build the path from segments: `tests/scenarios/extend-reason.test.ts`, `tests/scenarios/t1-plan.test.ts`, `tests/surface/hook-name.test.ts`, `tests/surface/mutant-gen.test.ts` and `tests/surface/notebook-edit-guards.test.ts`. The last one pins a Hooks paragraph that this inventory moves. The lane runs the reader command on its base and lists the readers it gives.

The test change: `acceptance 3` refuses a `Not yet inventoried` line and reads only the `No candidate:` line. The new test `T0-OPS-ARCHIVE-INVENTORY-2 acceptance 2` reads the list: its count, each listed file's mention of the guide's path, and each test that a row's fifth cell names. It proves that each listed file names the path in a string. It does not prove that the file reads the guide, or that the list is complete; acceptance item 2 asks for the command output, and the reviewer checks the five exclusions.

## Rows
| Section | Passages | Disposition | Evidence | Tests that pin it |
|---|---|---|---|---|
| T0 bugfix | "Every exit-0 receipt that was read as merged before is now" | move: loop | The before-and-now frame of a rule. The rule after its colon stays (`classifyShipOutput`, `src/delivery/ship.ts`). | `tests/scenarios/merge-unconfirmed.test.ts` (the sentence) |
| T0 bugfix | "no longer disagree on the interpreter" | move: loop | The loop DoD runs with the virtualenv (`src/probes/virtualenv.ts`), so the two runs no longer differ. | none |
| T0 bugfix | "replaces T0-DOD-SCAFFOLD-SHELL-3, which replaced" | move: loop | The lineage of superseded cards: each names its successor in `superseded_by`, and `dodCall` (`src/review/mutants.ts`) runs the current rule. The shell rule and the old-record sentence stay. | `tests/infra/dod-shell.test.ts` (the paragraph) |
| Running a goal | "a record without one, or written before this card, has no `virtualenv`"; "A record written before this card has no `shell`"; "as for a run written before this card"; "admitted with no ownership check, as before this card" | keep | Old-record compatibility and a current rule of the release runner. | `tests/infra/dod-shell.test.ts`, `tests/surface/loop-evidence-docs.test.ts` |
| Goal writes | "now fails after 2 s, not at once" | move: loop | `RENAME_RETRY_MS` bounds the retry on every platform (`src/state/store.ts`), as the sentences before it state. | none |
| Ambition assessment | "The refusals `plan-produced` had before" | keep | A current order of refusals. | none |
| Sessions | "(ruling of 2026-09-27)"; "a lease recorded under the default token by an earlier version belongs to that token" | keep | An owner ruling and old-record compatibility. The section keeps its byte cap and statements. | `tests/surface/prose.test.ts` |
| Review pools | "A record written before this card has no `limit`" | keep | Old-record compatibility. | none |
| Hooks | "Measured on Windows in two interleaved runs of 15" | move: hook | The gain of card T0-HOOK-LAZY-2 over the code before it. `bench/baseline.json` gates the module counts now. | `tests/surface/hook-lazy.test.ts` (the paragraph) |
| Hooks | "Before that card the Anthropic" | move: hook | Every entry reads on from just after the last placeholder word of a match (`src/core/types.ts`). | none |
| Hooks | "Before this card the dispatcher selected no guard" | move: hook | The `PreToolUse` matcher names `NotebookEdit` (`.claude/settings.json`). | `tests/surface/notebook-edit-guards.test.ts` (the paragraph) |
| Hooks | "Before that card, on an event whose guards did not wait" | move: hook | The entry sets `process.exitCode` and returns (`src/hooks/entry.ts`). | none |
| Hooks | "Before this card the entry exited 0"; "before this card the entry read for at most 2 s" | move: hook | `runHook` blocks a throw (`src/hooks/index.ts`), and the entries read stdin to its end. | none |
| Hooks | "Before this card the throw reached" | move: hook | `runHook` blocks a config load that throws (`src/hooks/index.ts`). | none |
| Hooks | "Before this card the command exited 1" | move: hook | The block line of `src/cli/main.ts`. The sentence on `bin/aidlc-hook.js` after it stays without its past clause. | none |
| Hooks | "Before this card such a failure let the tool call run." | move: hook | `"onFailure": "block"` (`.claude/settings.json`). | none |
| Hooks | "Measured on Windows: about 0.2 s per tool call"; "Re-running `aidlc init` on a repository with the 0.1.0 per-guard hooks"; "lists the earlier patterns keeps them"; "run again on a repository wired before this card"; "wherever it denied before it decides as before"; "A lease released before that card stays"; "blocks for about 40 ms on Windows" | keep | Downstream upgrade steps, the current decision order, old-record compatibility and the measured reasons for the direct entry and the early lookup. | `tests/surface/hooks.test.ts` (the decision-order paragraph), `tests/surface/notebook-edit-guards.test.ts`, `tests/surface/hook-git-prefetch.test.ts` (the paragraphs) |
| Pre-review (R2) | "which no pattern matched before that card" | move: review | The separators of the word rule (`src/core/parse-guard.ts`). | `tests/surface/pre-review.test.ts` (the sentence) |
| Pre-review (R2) | "where it used to wait 30 minutes"; "where the round used to be a `tool_error` no-verdict round"; "spent the no-verdict retry (issue 385)" | move: review | `detectQuotaHold` reads the unit, the billing state and the limit phrase (`src/core/parse-guard.ts`). | `tests/core/parse-guard.test.ts` (three sentences) |
| Pre-review (R2) | "Measured from the journal and `aidlc review stats`"; "a record written before this card, carries no `advisory`"; "A dispute recorded before this card has no kind"; "has no `repro` and parses unchanged"; "a run created before T1-CARD-CONTRACT-2"; "a finding recorded before the card has none"; "(owner, 2026-11-16)"; "A decision recorded before this card carries no `advisory`"; "retained exactly as they were before the setting existed"; "To run R3 without Codex again"; "Measured on the development machine, a targeted DoD takes 12 to 47 s" | keep | The baseline the R2 restore rule after it reads ("Review after 15 cards"), old-record compatibility, an owner ruling, a current revert step and the measured reason for the 120000 ms sweep bound. | `tests/surface/templates.test.ts`, `tests/surface/config.test.ts` |
| Findings and dispositions | "Card T0-REPAIR-FORMS-RETIRE removed a third sentence" | move: review | A finished retirement: `REPAIR_CHECK` (`src/loop/card-act.ts`) holds the two current sentences. The archive keeps the pointer to section 2 of `docs/reliability/rule-retirement.md`. | `tests/scenarios/repair-check.test.ts` (the paragraph) |
| Formal review (R3) as a command | "The R2 edge-cases angle twice returned a pass" | move: review | A dated incident. The prompt rule before it and the reader rule after it stay. | `tests/surface/r2-pass-notes.test.ts` (the sentence) |
| Formal review (R3) as a command | "Between 2026-10-22 and 2026-11-11"; "The replay of 2026-11-07" | move: review | Measurements. `secondPass` (`aidlc.config.json`) and its recount rule stay. | none |
| Reviewer bench | "at 597e9a2 that selects 49 of 157 card runs" | move: review | A count at one commit. The selection rule before it stays. | `tests/surface/review-bench.test.ts` (the paragraph) |
| Loop benchmark | "Each count was tied to wall time when it was added" | keep | The reason each gated count stays gated (`bench/ratchet.ts`). | `tests/surface/bench.test.ts` (the paragraph) |
| Audit | "A manifest sealed before this card with such an entry"; "the retain goes on as before this card" | keep | Old-record compatibility and a current rule. | `tests/surface/verifier-binding.test.ts` (the sentence) |
| Ship gates (GitHub ship path) | "which is how that line was merged with the scan red" | move: ship | A past incident clause. The instruction after its colon stays. | none |
| Ship gates (GitHub ship path) | "Before this sync a branch that conflicted" | move: ship | A dated incident (PR #15). The base sync before it stays. | none |
| Ship gates (GitHub ship path) | "Nothing calls `publish` until card T1-SHIP-PUBLISH-WIRE." | move: ship | Obsolete: `aidlc review r3` calls `publish` (`src/loop/card-formal-review.ts`), as the next paragraph states. | none |
| Upgrading a downstream repository | "A card worktree created before that commit" | keep | Downstream upgrade guidance: the whole section stays. | `tests/infra/init.test.ts` |

The `No candidate:` line quotes "Watching a goal", "Deadline extensions", "Provider operation bindings", "Evals", "Fault-point check", "STOP reasons", "Companion skills", "Project verify skills", "Web platform tools" and "Orchestrator (aidlc orch)".

## RED
The RED commit changes the test only, on a base where card T0-OPS-ARCHIVE-INVENTORY has merged. The inventory exists there, so the test loads and needs no stand-in. `acceptance 3` fails at its first assertion, `no section waits for a later inventory card`. `T0-OPS-ARCHIVE-INVENTORY-2 acceptance 2` fails at `the inventory lists the tests that read the guide`. `acceptance 1` and `acceptance 2` pass.

## Mutants
Each is applied alone to the inventory.

| Id | Change | Fails |
|---|---|---|
| M1 | the pending line in place of the `No candidate:` line | acceptance 3 |
| M2 | the pending line kept beside the `No candidate:` line | acceptance 3 |
| M3 | "Evals" left off the `No candidate:` line | acceptance 3 |
| M4 | no reader list | T0-OPS-ARCHIVE-INVENTORY-2 acceptance 2 |
| M5 | a count of 81 beside 82 listed tests | T0-OPS-ARCHIVE-INVENTORY-2 acceptance 2 |
| M6 | `tests/surface/claude-md-size.test.ts` on the list | T0-OPS-ARCHIVE-INVENTORY-2 acceptance 2 |
| M7 | a listed test that does not exist | T0-OPS-ARCHIVE-INVENTORY-2 acceptance 2 |
| M8 | `tests/surface/hook-lazy.test.ts` left off the list | T0-OPS-ARCHIVE-INVENTORY-2 acceptance 2 |
| M9 | a Goal writes row quotes "which no pattern matched before that card" (Pre-review) | acceptance 2 |
| M10 | a Ship gates row says `moved: ship` | acceptance 2 |

## Series forecast
The finished inventory has 27 move rows on 27 lines of the guide: setup 6, loop 4, hook 8, review 6, ship 3. The forecasts count lines outside the card file: two per changed guide line and per changed row, about 1.5 archive lines per passage, 4 for a new archive file, one index line per new file, and two or three per pinned test. A PR adds 35 to 45 lines of run records.

| Card | Rows (guide lines on 7c3f911d) | Pinning tests | Forecast |
|---|---|---|---|
| T0-OPS-ARCHIVE-QUOTA | review 613, 615 | `pre-review`, `parse-guard` | about 40 |
| T0-OPS-ARCHIVE-SETUP | setup 79, 81, 97, 109, 136, 140 | `config`, `card`, `stray-processes` | about 47 |
| T0-OPS-ARCHIVE-HOOKS | hook 512 to 575 | `hook-lazy`, `notebook-edit-guards` | about 54 |
| T0-OPS-ARCHIVE-REMAINDER-01 | loop 219, 223, 225, 407; ship 967, 981, 1001 | `merge-unconfirmed`, `dod-shell` | about 54 |
| T0-OPS-ARCHIVE-REMAINDER-02 | review 635, 755, 759, 868 | `repair-check`, `r2-pass-notes`, `review-bench` | about 37 |

The QUOTA forecast includes the archive index and the test rule for moved rows. A card whose prototype passes 54 lines splits before its run: HOOKS at line 569, REMAINDER-01 into loop and ship. So the series needs two or three REMAINDER cards.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 48 lines outside this file, which leaves 51 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/ops-archive-inventory.test.ts
```
- Expected exit code: 0
- Assertion: items 1 and 2 pass; on the base with the test change alone, `acceptance 3` and the new test fail at their first assertion.

## Draft evidence
In `_local/orch-2026-12-19/issue-1342/card2/`, on 7c3f911d plus card 1's prototype: `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (M1 to M10, run by `../tools/mutants2.mjs`), `proto.diff`, `numstat.txt`, `moves.txt`, `validate.txt`, `impact.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`. In the folder above: `part2-rows-v2.md` (built by `tools/rows-v2.mjs`, which states each change), `readers.txt`, `regex-list.txt`, `impact-ops-list.txt`, `uncovered-strong.txt`, `uncovered-markers.txt`, `uncovered-lineage.txt`, `pins-part2.txt` and `pins-part2-passage.txt`.

## PR summary

### What
The archive inventory of `docs/OPERATIONS.md` now covers the whole guide. It adds the rows after Setup, a `No candidate:` line and the list of the 84 tests that read the guide.

### Why / Intent
Issue 1342 moves historical passages out of the guide. The extraction cards need one complete list of what moves and what stays. This is part 2 of 2; it moves nothing.

### How / Behaviour
The rows are those of the card's Rows section, unchanged. The test refuses the pending line and checks the reader list: its count, each file's mention of the guide and each pinning test.

### System impact
None: no source, configuration or stored state changes.
CLI/API/state compatibility: Not applicable: a planning file and its test change.
Performance and resource lifetime: Not applicable: no runtime code. Concurrency and locking: Not applicable: no runtime code.

### Security
Permissions and trust boundaries: Not applicable: no new path. Untrusted input: Not applicable: the test reads repository files only.
Secrets and personal data: none. Dependency changes: none.

### Tests and review
`tests/surface/ops-archive-inventory.test.ts` changes `acceptance 3` and adds `T0-OPS-ARCHIVE-INVENTORY-2 acceptance 2`.
Failure cases: mutants M1 to M10 and a line after the list each fail the named test.
Evidence and verification limits: the DoD ran on Windows; CI runs the full suite. The test does not prove the list is complete.

### Risk
Low: documentation and one surface test; the test runs `git ls-files`.
Failure and detection: a stale row or list fails `ops-archive-inventory.test.ts`. Rollback and state recovery: revert the commit; no state remains.

### Ownership
Card T0-OPS-ARCHIVE-INVENTORY-2, goal g-20261221210033-5c14c0, issue 1342.

### Docs
`docs/archive/operations-inventory.md` is the deliverable. `docs/OPERATIONS.md` does not change.

## Attempt evidence

| Item | Proof | Result |
|---|---|---|
| 1, 6 | DoD: `npm run typecheck`, `acceptance 2` and `acceptance 3` | pass |
| 2 | DoD: `T0-OPS-ARCHIVE-INVENTORY-2 acceptance 2`. The reader command on base cb349f8f gives 89 files: the 84 of the list and the five exclusions of the Design section. | pass |
| 3 | RED commit 7ce39215, test change alone: `not ok 3 - acceptance 3: each \#\# section of the guide holds a row or is listed without one [R5]` / `error: 'no section waits for a later inventory card'`; `not ok 4 - T0-OPS-ARCHIVE-INVENTORY-2 acceptance 2: each listed test names the guide, and each row names listed tests only [R3] [R4]` / `error: 'the inventory lists the tests that read the guide'`. `acceptance 1` and `acceptance 2` pass. | fail as planned |
| 4 | M1 to M10, each alone, fail the named test. Guard sweep: a line after the list, and a listed `tests/../package.json`, each fail the new test (R3 decision 2: the test reads tracked test files only and prints no file text). | killed |
| 5 | Rows copied from the Rows section unchanged. The list has 84 files, not 82: `tests/scenarios/release.test.ts` and `tests/surface/scope-stop-guidance.test.ts` read the guide on the base. | reviewer |
