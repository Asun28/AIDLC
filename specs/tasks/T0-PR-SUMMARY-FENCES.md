---
id: T0-PR-SUMMARY-FENCES
title: "The GitHub ship path publishes the first `## PR summary` outside a fenced code block, up to the next level 1 or 2 heading outside one (issue 1374)"
status: todo
branch: T0-PR-SUMMARY-FENCES
worktree: D:\wt\AIDLC\T0-PR-SUMMARY-FENCES
allow_paths:
  - src/artifacts/run-records.ts
  - src/delivery/github-ship.ts
  - tests/infra/pr-summary.test.ts
  - tests/surface/public-surface.txt
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-PR-SUMMARY-FENCES.md
  - specs/tasks/T0-PR-SUMMARY-FENCES.md
dod_command: npm run typecheck && node --test tests/infra/pr-summary.test.ts tests/infra/strip-run-records.test.ts tests/surface/pr-template.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN a card holds a `## PR summary` line outside a fenced code block, `prBody` shall end the summary before the next level 1 or 2 ATX heading outside a fenced code block, or at the end of the text.
  - R2. `prBody` shall start the summary after the first line outside a fenced code block that reads `## PR summary`, trailing white space ignored, so a card whose only such lines are fenced gets `no PR summary section`.
  - R3. `prSummaryBody` shall count as one of the nine headings only a line outside a fenced code block that starts with `### `.
  - R4. `prBody` shall keep the CRLF rule, the nine ordered headings, the text under each, the 6000-character limit, the `@` and NUL checks, the order of the reasons and the `Card:` line.
  - R5. `prSummaryBody(summary, card, reviewed)` shall apply the checks and the two endings of `prBody` to the whole string it is given, with no extraction, line-end change or trimming.
  - R6. `prBody` shall return `prSummaryBody` of its extracted summary: the summary lines, with each CRLF made LF, joined and trimmed.
  - R7. `stripRunRecords` shall read fenced code blocks and level 1 or 2 headings through `lineKinds` of `src/artifacts/run-records.ts` and return the text it returned before.
  - R8. The Pull request text paragraph of `docs/OPERATIONS.md` and the module map of `docs/ARCHITECTURE.md` shall state (a) to (d) of acceptance item 7.
  - R9. `changelog.d/T0-PR-SUMMARY-FENCES.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/infra/pr-summary.test.ts` test `T0-PR-SUMMARY acceptance 1` passes with 12 new rows: each of 5 headings after the summary, with LF and with CRLF, and a whole summary in a `~~~` or backtick fence before the real one. RED on the base at its first new row. [R1] [R2] [dod arm 2]
  - 2. The same test passes a new assertion: a fenced `sh` sample with `# a shell comment`, `## not a boundary` and `### What` stays whole in the body, with LF and with CRLF. [R1] [R3] [dod arm 2]
  - 3. `T0-PR-SUMMARY acceptance 2` passes with 2 new rows: a card whose only `## PR summary` is in a `~~~` or backtick fence gets `no PR summary section`. RED on the base at its first new row. [R2] [dod arm 2]
  - 4. Every other test of `tests/infra/pr-summary.test.ts`, `tests/infra/strip-run-records.test.ts` and `tests/surface/pr-template.test.ts` passes unchanged. `git diff origin/main...HEAD -- tests/` adds lines only. [R4] [R7] [dod arm 2]
  - 5. Replaced code, reviewer-verified against the diff: the fence loop of `stripRunRecords` moves into `lineKinds`. The `/^##? /` search and the fence-blind `### ` count of `prBody` are removed. The checks move into `prSummaryBody`, which trims and converts nothing. `prBody` keeps its CRLF change and its trim. [R5] [R6] [R7]
  - 6. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R7]
  - 7. Reviewer-verified against the diff: `docs/OPERATIONS.md`, Pull request text, states (a) the summary starts after the first line outside a fenced code block that reads `## PR summary`, trailing white space ignored; (b) it ends before the next level 1 or 2 ATX heading outside one: up to three spaces, one or two hashes, then a space, a tab or the line end; (c) a fenced code block in it stays whole, and only a `### ` line outside one is a heading. `docs/ARCHITECTURE.md` states (d) `prBody` reads the summary with `lineKinds` of `run-records.ts`. The fragment meets R9, and `tests/surface/changelog-fragments.test.ts` passes. [R8] [R9] [dod arm 2]
  - 8. The typecheck is clean, `check:tree` included: `tests/surface/public-surface.test.ts` passes with `prSummaryBody` added to `tests/surface/public-surface.txt`. [R5] [dod arm 1]
depends_on: []
budget: 59
tdd: true
diagnosis:
  root_cause: "`prBody` (src/delivery/github-ship.ts:268-285 on 07c8a97f) finds the section with its own line search. It starts at the first line that reads `## PR summary` and stops at a line that matches `/^##? /`. The search knows no fenced code block, no indented heading, no tab after the hashes and no bare heading. Closure already reads all of them (src/artifacts/run-records.ts:6-34)."
  same_class: "`git grep` of `src/` for a raw `## ` line search: `unionUnreleasedInsertions` (src/delivery/github-ship.ts:208-245) reads `## ` headings of `CHANGELOG.md` to merge `## Unreleased` lines. It publishes nothing and refuses any other shape, so it stays. `PR_SUMMARY_ASK` (src/loop/card-act.ts:38) is directive text, and `shipWroteBody` reads only the last line."
sweep: "On 07c8a97f, issue 1374's cited lines are where it says: `prBody` at src/delivery/github-ship.ts:268-285 and the closure reader at src/artifacts/run-records.ts:6-34. Main at cdb563b1 changes none of this card's files. No archive card prototype of issue 1342 changes the Pull request text line of docs/OPERATIONS.md. `card-closure.ts:507` calls `stripRunRecords` in `writeMergedStatus`; that file does not change. The card touches no function the verify-card-run-writes coverage record names: its store writes and journal appends do not change. `aidlc cards impact --worktree` output: impact.txt."
forbid:
  - network
  - "a change to src/loop/, PR-TEMPLATE.md, templates/ or the attempt schema: cards T0-ATTEMPT-PR-SUMMARY and T0-SHIP-ATTEMPT-PR-SUMMARY (issues 1378, 1379) own them"
non_goals:
  - "a summary with a fenced code block that does not close: the block runs to the end of the text, as CommonMark and closure read it. The nine-heading, 6000-character, `@` and NUL checks still apply."
  - "a `## PR summary` line with leading spaces: it does not start the summary, as before and as in closure (the row `an indented summary line`)"
  - "a `### ` heading with leading spaces or a tab after the hashes: it is text, as before"
  - "setext headings and indented code blocks: closure ignores them, and so does `prBody`"
  - "a caller of `prSummaryBody` other than `prBody`, and a check for a level 1 or 2 heading in a supplied summary: card T0-ATTEMPT-PR-SUMMARY (issue 1378)"
hygiene: "Prototype on 07c8a97f: 56 changed lines outside this file (run-records.ts 26, github-ship.ts 17, pr-summary.test.ts 7, public-surface.txt 1, docs/OPERATIONS.md 2, docs/ARCHITECTURE.md 2, fragment 1). Budget 59 counts lines outside this file; the 99-line limit of the whole PR binds first (Size)."
doc_sync: "docs/OPERATIONS.md, Ship gates, Pull request text (the section bounds and headings); docs/ARCHITECTURE.md, the `run-records.ts` sentence of the module map; the changelog fragment. README.md names no changed text. The strip-run-records paragraph of docs/OPERATIONS.md states the closure rule, which does not change."
---

# T0-PR-SUMMARY-FENCES

Issue: 1374

## Deliverable
The GitHub ship path publishes the first `## PR summary` outside a fenced code block, up to the next level 1 or 2 heading outside one. Today it can publish a fenced example, or an indented next section with the summary.

## Decision
Codex's solution is the decision under the owner's delegation (`_local/orch-2026-12-19/solutions/answer-A19.txt`, section `#1374`): READY, one card, no owner question. This card is order 1 of A19. Cards for issues 1378 and 1379 call `prSummaryBody` and own its other callers. In card round 1 Codex kept the validator split, both doc changes and the test rows at the measured size (Size).

## Design
`lineKinds()` in `src/artifacts/run-records.ts` returns a reader for the lines of one Markdown text, in order, without line ends. The reader returns `fence` for a line in a fenced code block, fence lines included. It returns `heading` for a level 1 or 2 ATX heading outside one, and `text` for any other line. These are the closure rules, moved without change. `stripRunRecords` starts or ends a section at each `heading` line.

`prBody` makes each CRLF LF and reads the kind of each line. The summary is the lines after the first `heading` line that reads `## PR summary`, up to the next `heading` line, joined and trimmed. `prBody` returns `prSummaryBody(summary, card, reviewed)`.

`prSummaryBody` checks the whole string it is given. It does not extract, convert line ends or trim. It holds the checks and the two endings of `prBody`, unchanged except one rule: only a line outside a fenced code block that starts with `### ` is a heading. Its `reason` is the check issue 1378 needs, and its `body` gives issue 1379 the same `Card:` line. It repeats the one-line `fixed` function of `prBody`; the test constant `FIXED` pins both.

The new tests are rows of the two `T0-PR-SUMMARY` tables of `prBody`. They take 7 lines; a new suite took 17.

## Test cases
The rows use the fixtures of the file: `LINES`, `card`, `swap` and `HEAD_LINES`. The new helper `example(fence)` gives a whole summary, with `EXAMPLE` under Ownership, inside a fenced code block.

| Test | Card text | Expected |
|---|---|---|
| acceptance 1 | the summary, then `  ## Attempt evidence`, `   # Other`, `##<tab>Attempt evidence`, `##` or `#` and `INTERNAL`, with LF and with CRLF | the summary, rule and `Card:` line |
| acceptance 1 | `example('~~~')` or `` example('```') ``, a blank line, then the real summary | the real summary |
| acceptance 1 | a fenced `sh` block under Tests and review with `# a shell comment`, `## not a boundary` and `### What`, with LF and with CRLF | the summary with the block whole |
| acceptance 2 | `HEAD_LINES`, then `example('~~~')` or `` example('```') `` alone | fixed line, `no PR summary section` |

## RED
No stand-in: the rows use only names the file holds on the base, and `example` is new test code. On the base both tests fail at an assertion, at their first new row (red.txt):

```text
    not ok 1 - acceptance 1: a valid summary is the body, then a rule and the line that names the card and the review [R1]
        "  ## Attempt evidence" follows
    not ok 2 - acceptance 2: each other text gets the fixed line and the first reason that applies [R2]
        only a summary in a ~~~ fence
```

`rows.mjs` judges each new row alone. On the base all 16 fail: 10 publish `INTERNAL`, 4 publish `EXAMPLE`, and 2 give `the headings are not the nine in order` (rows-base.txt). On the prototype all 16 pass (rows-fix.txt).

## Mutants
Each is applied alone to the prototype (mutants.txt, by mutants.mjs).

| Id | Change | Fails |
|---|---|---|
| M1 | the start line ignores fences | T0-PR-SUMMARY acceptance 1 and 2 |
| M2 | the end is the old `/^##? /` search | T0-PR-SUMMARY acceptance 1 |
| M3 | the end ignores fences | T0-PR-SUMMARY acceptance 1 |
| M4 | a fenced `### ` line counts as a heading | T0-PR-SUMMARY acceptance 1 |
| M5 | a backtick fence opens whatever its info string holds | strip-run-records acceptance 2 |
| M6 | a fence closes on the other fence character | strip-run-records acceptance 2 |
| M7 | a shorter fence closes a longer one | strip-run-records acceptance 2 |
| M8 | closure ignores fences | strip-run-records acceptance 2 and 3 |

## Order with other cards
This card has no `depends_on`. It is order 1 of A19. Cards for issues 1378 and 1379 call `prSummaryBody`. Card T0-LOCAL-NO-PR-SUMMARY (issue 1375) and the #1116 ship cards change other functions of `src/delivery/github-ship.ts`. The orchestrator runs them one at a time on that file. The archive cards of issue 1342 move other paragraphs of Ship gates; this card changes only the Pull request text paragraph.

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`; a moved line counts twice. The card is registered on main first, so the PR changes this file by run records only. The prototype has 56 lines outside this file, which leaves 43 for run records and R3 repairs. Recent card PRs wrote 40 to 42 lines of run records (PRs 1354 to 1361). Keep each run-record section to what its instruction asks. IF the card PR, run records included, exceeds 99 changed lines THEN the lane stops before ship and reports.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/infra/pr-summary.test.ts tests/infra/strip-run-records.test.ts tests/surface/pr-template.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
- Assertion: items 1 to 4, 7 and 8 pass; on the base acceptance 1 and 2 fail at their first new row.

## Draft evidence
In `_local/orch-2026-12-19/issue-1374/`, on 07c8a97f: `repro-base.txt` and `repro-fix.txt` (by `repro.mjs`, the issue's cases with `PR-TEMPLATE.md`), `red.txt`, `rows-base.txt` and `rows-fix.txt` (by `rows.mjs`), `green.txt`, `dod.txt`, `mutants.txt` (by `mutants.mjs`), `proto.diff`, `numstat.txt`, `impact.txt`, `validate.txt`, and the Codex rounds `prompt-<n>.md` and `answer-<n>.txt`.
## PR summary
### What
The GitHub ship path now takes the PR text from the first `## PR summary` outside a fenced code block. The text ends at the next level 1 or 2 heading outside a fence, so an indented `  ## Attempt evidence` no longer reaches the PR.
### Why / Intent
Issue 1374: `prBody` used its own line search, which knew no fences. It could publish a fenced example or the next section. Closure already read these lines correctly, so `prBody` now uses the same reader.
### How / Behaviour
`lineKinds` in `src/artifacts/run-records.ts` holds the fence and heading rules of `stripRunRecords`, moved without change. `prBody` in `src/delivery/github-ship.ts` finds the section with it. The new `prSummaryBody` checks a whole summary as given, and a fenced `### ` line is no heading.
### System impact
CLI/API/state compatibility: a card with no fence and no indented heading gets the same PR text; `prSummaryBody` is a new export.
Performance and resource lifetime: one pass over the card lines; no process or file.
Concurrency and locking: Not applicable: pure functions.
### Security
Permissions and trust boundaries: Not applicable: no new path.
Untrusted input: the card text; the at sign, NUL and 6000-character checks are unchanged.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: none.
### Tests and review
`tests/infra/pr-summary.test.ts`: 14 new rows and two fenced-sample assertions; the other tests do not change.
Failure cases: five heading forms with LF and CRLF, a fenced example first or alone, and a CRLF summary given to `prSummaryBody`.
Evidence and verification limits: the DoD ran on Windows; CI runs the full suite and the build.
### Risk
Low: one reader moved, and one search replaced in PR text only.
Failure and detection: a wrong section gives the fixed line, and the ship output names the reason.
Rollback and state recovery: revert the commit; no state is left.
### Ownership
Card T0-PR-SUMMARY-FENCES, goal g-20261221065554-0bac31, issue 1374.
### Docs
`docs/OPERATIONS.md` (Pull request text), `docs/ARCHITECTURE.md` (module map), `changelog.d/T0-PR-SUMMARY-FENCES.md`.
## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1, 2 | RED fdcef504: `not ok 1 - acceptance 1: a valid summary is the body, then a rule and the line that names the card and the review [R1]`, `"  ## Attempt evidence" follows`; GREEN: DoD | pass |
| 3 | RED fdcef504: `not ok 2 - acceptance 2: each other text gets the fixed line and the first reason that applies [R2]`, `only a summary in a ~~~ fence`; GREEN: DoD | pass |
| 4 | DoD; `git diff origin/main...HEAD -- tests/` adds lines only | pass |
| 5, 7 | `git diff origin/main` of `src/`, `docs/`, `changelog.d/`; DoD: changelog-fragments | reviewer |
| 6 | `mutants.mjs`: M1 fails acceptance 1 and 2; M2 to M4 fail acceptance 1; M5 to M7 fail strip-run-records acceptance 2; M8 fails strip-run-records acceptance 2 and 3. Guards added: the start reads only a `heading` line (M1); the end is the next `heading` line (M2, M3); a `fence` line is no `### ` heading (M4); `prSummaryBody` splits on CRLF or LF (split on LF fails acceptance 1, RED 12972f24, R3 decision 1 F1) | pass |
| 8 | DoD: `npm run typecheck`, `check:tree` included; public-surface passes | pass |
