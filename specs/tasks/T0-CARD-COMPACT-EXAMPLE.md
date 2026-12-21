---
id: T0-CARD-COMPACT-EXAMPLE
title: "Both card templates show compact sweep and hygiene examples and keep prototype logs and sizing arithmetic out of the card (issue 1382)"
status: todo
branch: T0-CARD-COMPACT-EXAMPLE
worktree: D:\wt\AIDLC\T0-CARD-COMPACT-EXAMPLE
allow_paths:
  - specs/tasks/_TEMPLATE.md
  - templates/cards/_TEMPLATE.md
  - tests/surface/templates.test.ts
  - changelog.d/T0-CARD-COMPACT-EXAMPLE.md
  - specs/tasks/T0-CARD-COMPACT-EXAMPLE.md
dod_command: npm run typecheck && node --test tests/surface/templates.test.ts tests/surface/budget-doc.test.ts tests/surface/edge-scope.test.ts tests/surface/card.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Each card template shall show the `sweep` example as one line that holds (a) a search command and (b) its result, a hit count and where the hits lie.
  - R2. Each card template shall show the `hygiene` example as one outcome line and state that prototype diffs, mutation transcripts and sizing arithmetic go in an untracked draft evidence file under `_local/`, not in the card.
  - R3. Each card template shall state in its `acceptance:` comments that (a) `requirements`, `acceptance`, `non_goals` and `forbid` hold every behaviour, exclusion, proof id and required edge case; (b) a fresh checkout implements and reviews the card without the drafter's local files.
  - R4. WHEN a card template has a real id, six `allow_paths` and its `budget`, `sweep` and `hygiene` examples uncommented, `parseCardText` shall return the budget 150, the example sweep and no blocking finding.
  - R5. WHEN the `sweep` line of that filled template is removed, `parseCardText` shall return exactly one blocking finding, `[CARD-SWEEP]`.
  - R6. `changelog.d/T0-CARD-COMPACT-EXAMPLE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/templates.test.ts` test `T0-CARD-COMPACT-EXAMPLE acceptance 1` passes for both templates. One `# hygiene:` line names the R2 terms, and one acceptance comment line names the R3 terms. The filled card parses as R4 and R5 state, with a `git grep` sweep that reports hits. [R1] [R2] [R3] [R4] [R5] [dod arm 2]
  - 2. Every other test of the DoD files passes with no line changed. This covers the budget line of `budget-doc.test.ts`, the template line of `edge-scope.test.ts`, and the size_exception line and T0-CARD-SINGLE-DOD template test of `card.test.ts`. [R4] [dod arm 2]
  - 3. Attempt evidence: on the base, the new test fails at its hygiene assertion for `specs/tasks/_TEMPLATE.md`, not at load. The evidence holds its `not ok` line and first error line, verbatim. [R2]
  - 4. Attempt evidence: each mutant, applied alone, fails the new test. M1: both templates keep the old sweep example. M2: both keep the old hygiene example. M3: both drop the contract-field line. M4: the hygiene comment drops `under _local/`. M5: only `specs/tasks/_TEMPLATE.md` keeps the old sweep. M6: only `templates/cards/_TEMPLATE.md` keeps the old hygiene. M7: the budget example is `<n>`. M8: `[CARD-SWEEP]` needs more than six paths. M9: `[CARD-SWEEP]` warns on a strict parse. M10: the sweep example has no result. M11: the old hygiene line stays beside the new one. [R1] [R2] [R3] [R4] [R5]
  - 5. Reviewer-verified against the diff. In each template the `# sweep:` and `# hygiene:` lines are replaced and meet R1 and R2. One comment line that meets R3 follows the `State each behaviour once` line. No other template line changes. `src/`, `docs/` and every other card are unchanged. [R1] [R2] [R3]
  - 6. Reviewer-verified against the diff: the fragment meets R6, and `tests/surface/changelog-fragments.test.ts` passes. [R6] [dod arm 2]
  - 7. The typecheck is clean, `check:tree` included. [R1] [R2] [R3] [R4] [R5] [R6] [dod arm 1]
depends_on: [T0-CARD-SINGLE-DOD, T0-CONTEXT-LOCKED-REMEDY]
budget: 35
tdd: true
sweep: "`git grep -l '_TEMPLATE.md\\|initProject' -- tests`: 19 files; all pass with the change, 486 pass and 4 skipped."
forbid:
  - network
  - credentials
  - "a card PR over 99 changed lines by `git diff --numstat`, run records included: above 99 the lane stops before ship and reports"
non_goals:
  - "historical cards: not edited; their hygiene, sweep and size sections stay as written"
  - "the card reader and its rules, `[CARD-SWEEP]` and `[CARD-SIZE]` included: unchanged; no finding is added for a long sweep or for sizing arithmetic"
  - "the `budget`, `size_exception` and every other template line: unchanged"
  - "a form or name for the draft evidence file: none is prescribed"
  - "the agent and skill files: unchanged; the five aidlc-loop skill files are held for issue 1290"
hygiene: "Each mutant of acceptance 4 fails the new test."
doc_sync: "None. No passage of `docs/OPERATIONS.md`, `docs/ARCHITECTURE.md`, `README.md`, `CLAUDE.md`, `templates/CLAUDE.aidlc.md` or an agent or skill file describes the sweep or hygiene example (grep `faces it found`, `hygiene note`, `sweep:`)."
---

# T0-CARD-COMPACT-EXAMPLE

Issue: 1382

## Deliverable
Both card templates show a one-line `sweep` and `hygiene` example, and send prototype logs and sizing arithmetic to an untracked draft evidence file.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A18.txt`, section `#1382`, READY, order 7 of A18.
T0-CARD-SINGLE-DOD changes both templates first. T0-CONTEXT-LOCKED-REMEDY states the same contract-field rule for `[CARD-CONTEXT-SIZE]`; Codex orders this card after it.
`aidlc init` lists `_local/` in `.gitignore` (`src/scaffold/init.ts`), so the installed template can name it.
The held T0-LOOP-COMMAND-VALIDATION (issue 1290) and T0-PLAN-PROJECT-GUIDANCE (issue 1308) also change `tests/surface/templates.test.ts`. The orchestrator serializes them with this card; this card does not wait for them.

## RED
On the base, the hygiene line names none of the R2 terms:

```
not ok 1 - T0-CARD-COMPACT-EXAMPLE acceptance 1: both card templates name the draft evidence file and the contract fields, and filled with six paths each parses with its sweep and blocks without it [R1] [R2] [R3] [R4] [R5]
    specs/tasks/_TEMPLATE.md: # hygiene: <mutation/test hygiene note>
```

## Draft evidence
`_local/orch-2026-12-19/issue-1382/`, on 251ae709 plus the T0-CARD-SINGLE-DOD prototype: `proto.diff`, `numstat.txt`, `red.txt`, `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `sweep-run.txt`, `validate.txt` and the Codex rounds.

## Attempt evidence
RED: commit a109ffee, `node --test --test-name-pattern "T0-CARD-COMPACT-EXAMPLE" tests/surface/templates.test.ts`, exit 1 at the hygiene assertion for `specs/tasks/_TEMPLATE.md`; verbatim `not ok` line and first error lines:

```
    not ok 1 - T0-CARD-COMPACT-EXAMPLE acceptance 1: both card templates name the draft evidence file and the contract fields, and filled with six paths each parses with its sweep and blocks without it [R1] [R2] [R3] [R4] [R5]
      error: |-
        specs/tasks/_TEMPLATE.md: # hygiene: <mutation/test hygiene note>
```

| Item | Proof | Result |
|---|---|---|
| 1 | templates.test.ts, `T0-CARD-COMPACT-EXAMPLE acceptance 1` | pass |
| 2 | Every other test of the DoD files, unchanged | pass |
| 3 | RED above | fails at hygiene, not at load |
| 4 | Mutants M1 to M11, each applied alone, fail acceptance 1 | 11 killed, 0 survivors |
| 5 | Reviewer check against the diff | for R3 |
| 6 | changelog-fragments.test.ts; reviewer check of the fragment | pass |
| 7 | dod_command: typecheck with `check:tree`, then the DoD tests | pass, DoD receipt |

Guard sweep: the test's guards are the one-line hygiene and contract-line matches, the term lists, the `hits` sweep pattern and the block filter; M1 to M4, M10 and M11 loosen them and fail the test.

## PR summary
### What
Both card templates show a one-line `sweep` (search and result) and `hygiene` (one outcome) example. They send prototype diffs, mutation transcripts and sizing arithmetic to an untracked file under `_local/`.
### Why / Intent
Issue 1382: 67 of 149 recent cards copied prototype logs and size arithmetic into the card. The card reader is not changed; no new finding is added.
### How / Behaviour
How it works: `specs/tasks/_TEMPLATE.md` and `templates/cards/_TEMPLATE.md` replace two comment lines and add one acceptance comment line on the contract fields.
### System impact
Only template comments change; `aidlc init` installs the new example.
CLI/API/state compatibility: no command, option, exit code or record changes; existing cards are not edited.
Performance and resource lifetime: Not applicable: comment text only.
Concurrency and locking: Not applicable: no lock or shared state changes.
### Security
Permissions and trust boundaries: Not applicable: no new path or permission.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: template text names no data.
Dependency changes: Not applicable: no package changes.
### Tests and review
`templates.test.ts` gains one test: each template names the terms, and filled with six paths parses with its sweep and blocks without it.
Failure cases: mutants M1 to M11 each fail the new test.
Evidence and verification limits: the DoD ran on Windows; CI runs the full suite and the build.
### Risk
Low: guidance text only.
Failure and detection: an author can still paste logs into a card; no check detects it (a non-goal).
Rollback and state recovery: revert the commit; no state changes.
### Ownership
Card T0-CARD-COMPACT-EXAMPLE, goal g-20261221110845-c5098d, issue 1382.
### Docs
Not applicable: no doc describes the sweep or hygiene example (card `doc_sync`); `changelog.d/T0-CARD-COMPACT-EXAMPLE.md` added.
