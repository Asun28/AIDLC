---
id: T0-PLAN-TABLE-ESCAPED-PIPES
title: "`parsePlanCards` keeps an escaped pipe in its task-table cell and reads the last cell of a row with no closing pipe, so `cards project` shifts no dependency and drops no freeze flag (issue 1306)"
status: todo
branch: T0-PLAN-TABLE-ESCAPED-PIPES
worktree: D:\wt\AIDLC\T0-PLAN-TABLE-ESCAPED-PIPES
allow_paths:
  - src/artifacts/plan.ts
  - tests/surface/plan.test.ts
  - changelog.d/T0-PLAN-TABLE-ESCAPED-PIPES.md
  - specs/tasks/T0-PLAN-TABLE-ESCAPED-PIPES.md
dod_command: npm run typecheck && node --test tests/surface/plan.test.ts tests/infra/claims.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a task-table row holds a pipe after an odd run of backslashes, `parsePlanCards` shall keep that pipe in its cell and remove the one backslash before it.
  - R2. WHEN a pipe follows no backslash or an even run of them, `parsePlanCards` shall end the cell there and keep every backslash that escapes no pipe.
  - R3. WHEN the text after a row's last unescaped pipe is not blank, `parsePlanCards` shall read that text as the row's last cell.
  - R4. `parsePlanCards` shall select the rows of the task-split section as on cb0f59e3.
  - R5. `changelog.d/T0-PLAN-TABLE-ESCAPED-PIPES.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/plan.test.ts`, test `T0-PLAN-TABLE-ESCAPED-PIPES acceptance 1`: rows `T1-CONTRACT`, `T1-IMPL`, `T1-TAIL`, `T1-EVEN` and `T1-ODD` of the Test cases section give their fields. RED on the T0-PLAN-SHIPPED-DEFAULTS prototype over cb0f59e3. [R1] [R2] [R3] [dod arm 2]
  - 2. Same test: the installed template's two example rows give their fields of the Test cases section, as on cb0f59e3. [R2] [R4] [dod arm 2]
  - 3. Every existing test of `tests/surface/plan.test.ts` and `tests/infra/claims.test.ts` passes with no line changed (reviewer-verified with `git diff origin/main...HEAD -U0 -- tests/`). [R4] [dod arm 2]
  - 4. Attempt evidence: each mutant of the Mutants table except N4, applied alone, fails acceptance 1. [R1] [R2] [R3]
  - 5. Reviewer-verified against the diff: the fragment meets R5, and the row selection and `evaluatePlanReadiness` are unchanged. [R4] [R5] [dod arm 2]
  - 6. The typecheck is clean, `check:tree` included. [dod arm 1]
depends_on: [T0-PLAN-SHIPPED-DEFAULTS]
budget: 44
tdd: true
diagnosis:
  root_cause: "`parsePlanCards` splits a row at every pipe and drops the last segment (src/artifacts/plan.ts:118 on cb0f59e3). An escaped `\\|` therefore splits its cell and shifts the later cells, and a row with no closing pipe loses its last cell."
  same_class: "`git grep -n \"split('|')\" cb0f59e3 -- src` finds no other Markdown table split; the two src/delivery/ship.ts hits split regular expression sources. Gate 7 of `evaluatePlanReadiness` counts rows by their start and reads no cell. The claims reader takes card ids from `parsePlanCards` (src/state/claims.ts:129)."
sweep: "The cited lines plan.ts:114-130 and src/cli/main.ts:1166-1176 hold on cb0f59e3; neither file changed since c5a2d262. `aidlc cards impact --worktree` names T0-PLAN-SHIPPED-DEFAULTS for plan.ts and plan.test.ts. `parsePlanCards` has two callers: `cards project` (main.ts:1166) and `planRows` (claims.ts:129)."
forbid:
  - network
  - "a change to the row selection, `evaluatePlanReadiness` or `cards project`"
non_goals:
  - "a pipe inside a code span with no backslash: it still ends the cell, as in GFM tables"
  - "a row with fewer or more than six cells: missing cells read as before, and extra cells are ignored"
  - "a new export: the cell scanner stays private to plan.ts"
hygiene: "Prototype on the T0-PLAN-SHIPPED-DEFAULTS prototype over cb0f59e3: 36 changed lines (plan.ts 20, plan.test.ts 15, fragment 1). Budget 44 is 120% of 36, rounded up. Evidence: _local/orch-2026-12-19/issue-1306/."
doc_sync: "No documentation change beyond the changelog fragment: no command or flag changes. templates/plans/README.md:8-11 and docs/ARCHITECTURE.md:28 stay true."
---

# T0-PLAN-TABLE-ESCAPED-PIPES

Issue: 1306

## Deliverable
`parsePlanCards` keeps an escaped pipe (`\|`) inside its task-table cell and reads the last cell of a row with no closing pipe. `aidlc cards project` then drafts the right title, `depends_on` and freeze flag.

## Decision
The owner re-sent the standing delegation on 2026-12-20 at 09:17Z: new issues run under `aidlc orch`, and Codex settles a decision. Issue 1306 was filed at 09:23Z under the owner's account by another session, so it is a new issue under that delegation. Codex's solution is the decision: class READY, this card, 65-95 lines. It replaces the raw split with a small cell scanner. A pipe after an odd run of backslashes is text and loses its escaping backslash; other backslashes stay. The last segment is dropped only after a real closing pipe. The CLI does not change. Codex's A7 answer put this issue before 1307, and its A8 answer put 1307 first. The orchestrator chose 1307 first, since both edit the same two files and neither fix needs the other. Codex found no owner question.

## Design
A private `tableCells(line)` in `src/artifacts/plan.ts` reads the row one character at a time. It counts the backslashes directly before each character. A pipe after an even count ends the cell. A pipe after an odd count joins the cell and removes the one backslash before it. The text after the last unescaped pipe is a cell when it is not blank. `parsePlanCards` calls `tableCells` in place of `line.split('|').slice(1, -1)`. The row selection stays.

## Test cases
The test replaces the installed template's two example rows with these five rows, as plan text:

```markdown
| T1-CONTRACT | MUST | Contract | - | - | yes
| T1-IMPL | MUST | Support A \| B | T1-CONTRACT | W1 | yes |
| T1-TAIL | MUST | Tail | - | - | yes \|
| T1-EVEN | MUST | C:\dir\\| - | W2 | - |
| T1-ODD | MUST | a\\\| b | - | W3 | - |
```

Each row gives these fields (output; depends_on; window; freeze):
- `T1-CONTRACT`: `Contract`; none; none; true. No closing pipe.
- `T1-IMPL`: `Support A | B`; `T1-CONTRACT`; `W1`; true. The issue's reproduction.
- `T1-TAIL`: `Tail`; none; none; true. An escaped pipe ends the row, so it has no closing pipe.
- `T1-EVEN`: `C:\dir\\`; none; `W2`; false. Two backslashes precede the pipe.
- `T1-ODD`: `a\\| b`; none; `W3`; false. Three backslashes precede the pipe.
- The installed template as shipped: `T1-EXAMPLE-CONTRACT` gives `<one-line output>`; none; none; true. `T1-EXAMPLE-IMPL` gives `<one-line output>`; `T1-EXAMPLE-CONTRACT`; `W1`; false.

The test reuses the `installed` constant that T0-PLAN-SHIPPED-DEFAULTS adds. It asserts that the replacement changed the text.

## RED
The new test calls only `parsePlanCards`, which exists on cb0f59e3, and imports no new export. It needs no stand-in: `tableCells` stays private, so the test cannot fail at module load. On the T0-PLAN-SHIPPED-DEFAULTS prototype over cb0f59e3 it fails at its first `deepEqual`. `T1-CONTRACT` gets freeze false, and `T1-IMPL` gets output `Support A \`, `depends_on` `B` and window `T1-CONTRACT`.

## Mutants

| Id | Change | Fails |
|---|---|---|
| N1 | every pipe splits | acceptance 1 |
| N2 | an escaped pipe keeps its backslash | acceptance 1 |
| N3 | the last segment always dropped (cb0f59e3) | acceptance 1 |
| N4 | the last segment always kept | none: equivalent, since `parsePlanCards` reads six cells and a blank seventh is ignored |
| N5 | any backslash run escapes | acceptance 1 (`T1-EVEN`) |
| N6 | only the one character before the pipe counts | acceptance 1 (`T1-EVEN`) |
| N7 | an escaped pipe loses its whole backslash run | acceptance 1 (`T1-ODD`) |
| N8 | every backslash removed from a cell | acceptance 1 (`T1-EVEN`) |
| N9 | an escaped terminal pipe read as a closing pipe | acceptance 1 (`T1-TAIL`) |

## Order with other cards
This card depends on T0-PLAN-SHIPPED-DEFAULTS (issue 1307). Both change `src/artifacts/plan.ts` and `tests/surface/plan.test.ts`, in different hunks. This card's test uses that card's `installed` constant. T0-PLAN-PROJECT-GUIDANCE (issue 1308) and the issue 1290 cards change `templates/plans/README.md`, skill text and `tests/surface/templates.test.ts`. This card changes none of those files.

## Size estimate
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. The prototype has 36 lines, which leaves 63 for run records and R3 repairs. Recent card PRs wrote 35 to 45 lines of run records. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/plan.test.ts tests/infra/claims.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 3 and 6 pass; on the T0-PLAN-SHIPPED-DEFAULTS prototype acceptance 1 fails at its first `deepEqual`.

## Draft evidence
In `_local/orch-2026-12-19/issue-1306/`: `repro.txt` (the issue's rows on cb0f59e3), `red.txt`, `green.txt`, `dod.txt`, `project.txt` (the drafted T1-IMPL card on cb0f59e3 and on the prototype), `neighbours.txt`, `mutants.txt` (by `mutants.mjs` over `mutants-list.mjs`), `validate.txt` and `proto.diff`.

## PR summary
### What
`parsePlanCards` split a task-table row at every pipe. Now the row `| T1-IMPL | MUST | Support A \| B | T1-CONTRACT | W1 | yes |` gives output `Support A | B`, `depends_on` `T1-CONTRACT`, window `W1` and freeze true.
### Why / Intent
Issue 1306: `aidlc cards project` drafted a wrong dependency and dropped the freeze flag. A full GFM table parser was not taken: the plan rows need only the pipe rule.
### How / Behaviour
A private `tableCells` in `src/artifacts/plan.ts` reads the row one character at a time. A pipe after an odd run of backslashes is text and loses one backslash. The text after the last unescaped pipe is a cell when it is not blank.
### System impact
CLI/API/state compatibility: no command, option, exit code or export changes. Rows without `\|` and with a closing pipe read as before.
Performance and resource lifetime: one pass over each row. No new file, process or lock.
Concurrency and locking: Not applicable: `tableCells` is a pure function.
### Security
Permissions and trust boundaries: unchanged.
Untrusted input: plan text, read as before; only the cell boundaries change.
Secrets and personal data: none.
Dependency changes: none.
### Tests and review
`tests/surface/plan.test.ts` acceptance 1 checks five rows and the installed template rows. Mutants N1 to N9 ran alone; all but the equivalent N4 fail it.
Failure cases: an even backslash run before a pipe ends the cell; a row ending in `\|` has no closing pipe.
Evidence and verification limits: the DoD ran on Windows with Node 22; CI runs the full suite.
### Risk
Low: one private helper with two callers, `cards project` and the claims reader.
Failure and detection: a wrong split shows as wrong fields in a drafted card.
Rollback and state recovery: revert the commit; no stored state changes.
### Ownership
Card T0-PLAN-TABLE-ESCAPED-PIPES, goal g-20261220121413-c111d4, issue 1306.
### Docs
`changelog.d/T0-PLAN-TABLE-ESCAPED-PIPES.md`. No other document describes the cell split.

## Attempt evidence
RED on e7b3b56f (tests only, base b0105919): acceptance 1 fails at its first `deepEqual`. `T1-CONTRACT` gets freeze false; `T1-IMPL` gets output `Support A \`, `depends_on` `B` and window `T1-CONTRACT`.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-PLAN-TABLE-ESCAPED-PIPES acceptance 1`, five rows | pass |
| 2 | same test, `fields(installed)` | pass |
| 3 | DoD; `git diff origin/main...HEAD -U0 -- tests/` adds lines only | pass |
| 4 | N1-N3 and N5-N9 applied alone each fail acceptance 1; N4 survives | pass |
| 5 | row selection and `evaluatePlanReadiness` unchanged; one changelog line | reviewer |
| 6 | `npm run typecheck` in the DoD | pass |

Guard sweep: the parity test `run % 2 === 0` (N1, N5, N6), the one-backslash removal (N2, N7, N8), the non-blank last segment (N3, N9). equivalent: N4 keeps a blank last segment, a seventh cell that `parsePlanCards` never reads.
