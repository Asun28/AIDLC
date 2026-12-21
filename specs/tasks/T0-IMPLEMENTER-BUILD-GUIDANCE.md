---
id: T0-IMPLEMENTER-BUILD-GUIDANCE
title: "Both implementer copies record an attempt with the build directive's command and the flags it names, and list the guard sweep in the card only when the directive asks and `allow_paths` lists the card (issues 1372 and 1373)"
status: todo
branch: T0-IMPLEMENTER-BUILD-GUIDANCE
worktree: D:\wt\AIDLC\T0-IMPLEMENTER-BUILD-GUIDANCE
allow_paths:
  - templates/claude/agents/implementer.md
  - .claude/agents/implementer.md
  - tests/surface/loop-evidence-docs.test.ts
  - tests/surface/guard-sweep.test.ts
  - changelog.d/T0-IMPLEMENTER-BUILD-GUIDANCE.md
  - specs/tasks/T0-IMPLEMENTER-BUILD-GUIDANCE.md
dod_command: npm run typecheck && node --test tests/surface/loop-evidence-docs.test.ts tests/surface/guard-sweep.test.ts tests/scenarios/dod-receipt-required.test.ts tests/surface/mirror.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. Step 3 of both implementer copies shall tell the worker to record the result with the `aidlc card attempt` command of the build directive and every flag it names.
  - R2. Step 3 of both copies shall name `--dod-receipt` on a success, `--red-receipt` where the directive asks for it, and `--cause` on a failure.
  - R3. Neither implementer copy shall hold a code span that names `aidlc card attempt` and `--outcome success` without `--dod-receipt`.
  - R4. Step 3 of both copies shall keep, unchanged, its first line and the five lines that state the `loopDod.timeoutMs` default, the 540000 ms bound, the 600000 ms shell timeout and the background wait.
  - R5. WHEN the build directive asks for the card's Attempt evidence table and `allow_paths` lists the card file, step 2 of both copies shall tell the worker to list the guard sweep in that table.
  - R6. IF either condition of R5 does not hold, THEN step 2 of both copies shall tell the worker to leave the card unchanged.
  - R7. Step 2 of both copies shall keep the guard sweep and tell the worker to list it in the report in every case.
  - R8. The two implementer copies shall stay byte-equal, ASCII and LF-only.
  - R9. `changelog.d/T0-IMPLEMENTER-BUILD-GUIDANCE.md` shall hold one line that states the deliverable.
acceptance:
  - 1. `tests/surface/loop-evidence-docs.test.ts` test `both implementer agents run a successful attempt with the 10-minute shell timeout` passes. Its `I1` holds the four new record lines, then the five timing lines unchanged. Its new check refuses a success code span without `--dod-receipt`. RED on the base at that check. [R1] [R2] [R3] [R4] [dod arm 2]
  - 2. `tests/surface/guard-sweep.test.ts` test `T0-GUARD-SWEEP acceptance 1` passes with the four-line `G1` and offsets of `G1.length`. Its report bullet `G2`, closing line and byte-equal check are unchanged. RED on the base at the `G1` assertion. [R5] [R6] [R7] [R8] [dod arm 2]
  - 3. `tests/scenarios/dod-receipt-required.test.ts` and `tests/surface/mirror.test.ts` pass unchanged. [R3] [R8] [dod arm 2]
  - 4. Replaced code, reviewer-verified against the diff: in both copies the step 2 line `says, and list the sweep in the card's Attempt evidence table.` and the step 3 line that runs `aidlc card attempt <id> --outcome success` are replaced. No other line of either copy changes. In the tests, line 1 of `I1`, line 2 of `G1` and the two `s + 3` offsets are replaced, and one check is added. [R1] [R4] [R5] [R6] [R7]
  - 5. Reviewer-verified against the diff: the fragment meets R9, and `tests/surface/changelog-fragments.test.ts` passes. [R9] [dod arm 2]
  - 6. Attempt evidence: each mutant of the Mutants table, applied alone, fails the test it names. [R1] [R2] [R3] [R5] [R6] [R7] [R8]
  - 7. The typecheck is clean, `check:tree` included. [R8] [dod arm 1]
depends_on: []
budget: 37
tdd: true
diagnosis:
  root_cause: "Step 3 of both implementer copies (lines 26-32 on e52ce5bd) gives `aidlc card attempt <id> --outcome success` with no flag. `recordAttempt` refuses a success without a nonblank `--dod-receipt` (`src/loop/card-attempt.ts:119-126`). It also refuses a tdd success with no RED receipt (lines 57-61). Step 2 (lines 22-25) asks for the sweep in the card's Attempt evidence table in every case. The build narration asks for that table only when `allow_paths` lists the card file (`src/loop/card-act.ts:34-35`)."
  same_class: "The build narrations (`src/loop/card-act.ts:298-302`) already name `--dod-receipt` and, where RED is not recorded, `--red-receipt`. `card-loop.md` already names `--dod-receipt` for a success. `docs/LESSONS.md:245` already states the table condition. No other test, template, skill or doc holds the two replaced lines."
sweep: "`git grep` for the two replaced lines outside `specs/`: only both implementer copies and their two tests. The 10 test files that read either copy or pin the receipt directive (sweep-files.txt): 226 pass, 1 skipped, 0 fail (sweep-run.txt)."
forbid:
  - network
  - credentials
  - "a change to any file under `src/`: receipt admission, the scope gate and the build narration stay as on e52ce5bd"
  - "a change to the five `aidlc-loop` skill files, held for issue 1290"
non_goals:
  - "the evidence destination of a successful attempt and the narration helper of `src/loop/card-act.ts`: T0-ATTEMPT-PROOF-DIRECTIVE (issue 1377) owns them"
  - "a full success command in the implementer: step 3 points at the build directive's command, which carries the flags each ship path needs"
  - "`docs/OPERATIONS.md`: line 229 cites step 3 for the timeout bounds, which stay; no line changes"
  - "the earlier changelog entries and historical cards"
hygiene: "Prototype: 33 changed lines outside the card file by `git diff --numstat` (each implementer copy 9, guard-sweep.test.ts 8, loop-evidence-docs.test.ts 6, fragment 1). Budget 37 is 112% of 33."
doc_sync: "None. `docs/OPERATIONS.md:229` cites step 3 for the timeout bounds, which stay. `docs/ARCHITECTURE.md` and `README.md` name neither instruction."
---

# T0-IMPLEMENTER-BUILD-GUIDANCE

Issues: 1372, 1373

## Deliverable
Both implementer copies tell the worker to record an attempt with the build directive's command and the flags it names. They list the guard sweep in the card only when the directive asks for the table and `allow_paths` lists the card file.

## Decision
Codex's solution is the decision under the owner's delegation: `_local/orch-2026-12-19/solutions/answer-A18.txt`, sections `#1372`, `#1373` and `Dispatch and overlap decisions`. It is READY, order 4 of A18, one card for both issues. A18 owns both implementer copies and their instruction tests. A19 #1377 (T0-ATTEMPT-PROOF-DIRECTIVE) owns `src/loop/card-act.ts` and the evidence destination, and it follows this card. This card shares no file with T0-CARD-DOD-ROUNDTRIP, T0-CARD-SINGLE-DOD or T0-PROJECT-TASK-ANCHOR, so `depends_on` is empty.

## Design
Step 3 names the flags and points at the directive's command. The command differs by path: the scaffold path records RED with `aidlc card red`, and the others pass `--red-receipt`. "Every flag it names" also covers a flag a later narration adds. Step 2 keeps the sweep and makes only its card destination conditional. The report bullet of the sweep is unchanged.

New step 2 tail and step 3 head, in both copies:

```text
   Then sweep each guard the change adds, as the tdd skill's Guards section
   says. When the build directive asks for the card's Attempt evidence
   table and allow_paths lists the card file, list the sweep there;
   otherwise leave the card unchanged. Always list the sweep in the report.
3. Run `dod_command`. Paste the exact output; CI runs the full suite.
   Record the result with the `aidlc card attempt` command of the build
   directive and every flag it names: `--dod-receipt` on a success,
   `--red-receipt` where the directive asks for it, and `--cause` on a
   failure. On a success the command runs the
   DoD again for up to `loopDod.timeoutMs` of aidlc.config.json, 9 minutes
```

## RED
On e52ce5bd with the prototype tests, two tests fail at their assertions (red.txt). The verbatim `not ok` line and first error line of each:

```
not ok 1 - T0-GUARD-SWEEP acceptance 1 - both implementer copies carry the guard sweep in step 2 and in the report
    .claude/agents/implementer.md: G1 follows the second line of step 2
not ok 7 - both implementer agents run a successful attempt with the 10-minute shell timeout
  error: '.claude/agents/implementer.md: `aidlc card attempt <id> --outcome success` records a success with no --dod-receipt'
```

## Mutants
Each is applied alone to both copies unless named otherwise (mutants.txt). "LED" is `loop-evidence-docs.test.ts`; "GS" is `guard-sweep.test.ts`.

| Id | Change | Fails |
|---|---|---|
| M1 | step 3 holds the bare success command in place of the record lines | LED, the code-span check |
| M2 | step 3 drops `--dod-receipt` on a success | LED, `I1` |
| M3 | step 3 drops `--red-receipt` | LED, `I1` |
| M4 | step 3 drops `--cause` on a failure | LED, `I1` |
| M5 | step 1 gains the bare success command; steps 2 and 3 stay new | LED, the code-span check |
| M6 | step 2 drops the `allow_paths` condition | GS, `G1` |
| M7 | step 2 drops the directive condition | GS, `G1` |
| M8 | step 2 drops the report sentence | GS, `G1` |
| M9 | step 2 holds the unconditional table line again | GS, `G1` |
| M10 | M8 in the template copy only | GS, byte-equal; `mirror.test.ts` |

## Size
The card PR, run records included, stays within 99 changed lines by `git diff --numstat`. The card is registered on main first, so the PR changes this file by run records only. IF the card PR exceeds 99 changed lines THEN the lane stops before ship and reports.

## Draft evidence
`_local/orch-2026-12-19/issue-1372/`, on e52ce5bd.

## PR summary
### What
Both implementer copies now tell the worker to record an attempt with the build directive's command and the flags it names. They list the guard sweep in the card only when the directive asks for the table and `allow_paths` lists the card.
### Why / Intent
The old step 3 gave a bare `--outcome success` command, which the loop refuses without `--dod-receipt` (issue 1372). The old step 2 always wrote the sweep to the card, also when the card was out of scope (issue 1373). A full success command in the implementer was not taken: the flags differ by ship path.
### How / Behaviour
Step 3 names `--dod-receipt`, `--red-receipt` and `--cause` and points at the directive's command. Step 2 makes only the card destination of the sweep conditional; the report always lists it.
### System impact
Only agent instructions change.
CLI/API/state compatibility: Not applicable: no command, option, exit code or stored record changes.
Performance and resource lifetime: Not applicable: no process or file changes.
Concurrency and locking: Not applicable: no lock changes.
### Security
No trust boundary changes.
Permissions and trust boundaries: Not applicable: no new path to run or reach.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: no new output.
Dependency changes: Not applicable: no package changes.
### Tests and review
`loop-evidence-docs.test.ts` pins the new step 3 lines. It refuses any `--outcome success` text in either copy, with Markdown marks removed, so no success span lacks `--dod-receipt`. `guard-sweep.test.ts` pins the new step 2 lines.
Failure cases: mutants M1 to M17 each fail the named test; M11 to M17 add success commands with a prefix, line break, double backticks, escaped backtick, blockquote or suffixed option.
Evidence and verification limits: the DoD passed on Windows 11, Node 22; CI runs the full suite and the build.
### Risk
Low: text only, pinned by tests.
Failure and detection: a drift between the copies fails `mirror.test.ts` and `guard-sweep.test.ts`.
Rollback and state recovery: revert the commit; no state is left behind.
### Ownership
Card T0-IMPLEMENTER-BUILD-GUIDANCE, goal g-20261221082318-0e0cd6, issues 1372 and 1373.
### Docs
`changelog.d/T0-IMPLEMENTER-BUILD-GUIDANCE.md`. `docs/OPERATIONS.md` cites step 3 only for the timeout bounds, which stay.

## Attempt evidence
RED: commit bd6711e1, the two `not ok` lines and first error lines of `## RED`, verbatim (test 1 of `guard-sweep.test.ts`, test 7 of `loop-evidence-docs.test.ts`).
Guard sweep: the one guard added is the success-command check; R3 decisions 1 to 3 showed span parsing gaps, so it reads the whole text with Markdown marks removed. M1, M5 and M11 to M17 fail it. Mutants M1 to M17, each alone: 17 fail the named test, 0 survive.
DoD: exit 0; typecheck and `check:tree` 481 pass, the DoD test files 53 pass, 0 fail.

| Item | Proof | Result |
|---|---|---|
| 1 | `loop-evidence-docs.test.ts` test 7 | pass |
| 2 | `guard-sweep.test.ts` `T0-GUARD-SWEEP acceptance 1` | pass |
| 3 | `dod-receipt-required.test.ts`, `mirror.test.ts` | pass |
| 4 | `git diff origin/main` | reviewer |
| 5 | `changelog-fragments.test.ts`; fragment | pass, reviewer |
| 6 | mutants M1 to M17 | pass |
| 7 | `npm run typecheck` | pass |
