---
id: T0-SHELL-SAFE-COMMANDS
title: "The `aidlc report` commands that aidlc prints work in PowerShell 7 and Windows PowerShell 5.1 through node, `aidlc.ps1` and `aidlc.cmd` (issue 1514)"
status: todo
branch: T0-SHELL-SAFE-COMMANDS
worktree: D:\wt\AIDLC\T0-SHELL-SAFE-COMMANDS
allow_paths:
  - src/cli/main.ts
  - src/loop/controller.ts
  - tests/scenarios/report-command-form.test.ts
  - tests/scenarios/arc-reentry.test.ts
  - tests/scenarios/arc-verified-evidence.test.ts
  - tests/scenarios/directive-base.test.ts
  - tests/scenarios/resume-done-goal.test.ts
  - changelog.d/T0-SHELL-SAFE-COMMANDS.md
  - specs/tasks/T0-SHELL-SAFE-COMMANDS.md
dod_command: npm run typecheck && node --test tests/scenarios/report-command-form.test.ts tests/scenarios/arc-reentry.test.ts tests/scenarios/arc-verified-evidence.test.ts tests/scenarios/directive-base.test.ts tests/scenarios/resume-done-goal.test.ts tests/scenarios/ambition-projection-report.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN every listed card is merged, the `verify-arc` narration, and the refusal of `arc-verified` without evidence, shall name `aidlc report --goal <goal id> --result arc-verified --evidence ""` in place of the `--data` form.
  - R2. WHEN `aidlc report` is given `--evidence <text>`, it shall pass the text as `data.evidence`.
  - R3. IF the command of R1 is run unchanged, with its last argument empty or dropped by the shell, THEN the CLI shall exit 1 and leave the goal record and its journal as they are.
  - R4. WHEN the one `--cards` argument of `aidlc report`, `goal resume`, `goal amend` or `goal repair` holds card ids separated by commas, white space or both, the CLI shall read the same list as for commas alone.
  - R5. `changelog.d/T0-SHELL-SAFE-COMMANDS.md` shall hold one line that states the deliverable.
acceptance:
  - 1. tests/scenarios/report-command-form.test.ts :: `T0-REPORT-COMMAND-FORM acceptance 2` (refused unchanged and without the last argument, accepted with a check result) [R1] [R2] [R3] [dod arm 2]
  - 2. Same file :: `T0-SHELL-SAFE-COMMANDS acceptance 2` (two reports and three goal commands, each with a list of commas, of spaces, and of both) [R4] [dod arm 2]
  - 3. `arc-reentry`, `arc-verified-evidence`, `directive-base` and `resume-done-goal` change only the expected command of R1. [R1] [dod arm 2]
  - 4. Attempt evidence: each mutant alone fails a test of the DoD: ids split on commas only, for all commands and for each one; no `--evidence`; a printed evidence that is not blank. [R1] [R2] [R4]
  - 5. Attempt evidence: a table of the exit code of each printed `aidlc report` command, unchanged and with real values, in PowerShell 7 and Windows PowerShell 5.1 through `node bin/aidlc.js`, `aidlc.ps1` and `aidlc.cmd`; the last two are made by the `cmd-shim` package of npm. [R1] [R3] [R4]
  - 6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R5. [R5] [dod arm 2]
depends_on: []
parallelizable_with: []
budget: 70
tdd: true
sweep: "`git grep -nF 'arc-verified --data' -- src tests` on c16f2b20: one hit in src (controller.ts) and the tests of arc-reentry, arc-verified-evidence, directive-base and resume-done-goal. `git grep -n \"cards?*.split(','\" -- src/cli`: main.ts 574, 586, 596 and 680."
forbid:
  - network
non_goals:
  - "ids given as separate arguments, such as `--cards T0-A T0-B`; the CLI refuses the second one as before"
  - "`--data`, which keeps its form and its error"
  - "`--ops` and `--migrations`, which are part of an authorization and keep the comma"
  - "`--replace`, which T0-REPLACE-PAIR-FORM changes"
  - "the guide text of docs/OPERATIONS.md and README.md, which T0-REVIEW-FIXES-DOCS updates"
doc_sync: "docs/OPERATIONS.md and README.md, by T0-REVIEW-FIXES-DOCS"
---

# T0-SHELL-SAFE-COMMANDS

Issue: 1514

## Deliverable
An `aidlc report` command that aidlc prints can be copied into PowerShell 7 or Windows PowerShell 5.1, whichever way aidlc is started.

## Decision
Windows PowerShell 5.1 and npm's `aidlc.cmd` remove double quotes inside an argument. PowerShell makes `A,B` a list, which `aidlc.ps1` passes on as `A B`. `--evidence "<text>"` has no inner quotes and arrives whole in each shell. The empty argument is last, so a shell that drops it leaves an option without its value.

## Order
This card, T0-REPLACE-PAIR-FORM and T0-ORCH-CLAIM-CONFLICT change `src/cli/main.ts`, so no two of them run at the same time. T0-REPLACE-PAIR-FORM waits for this card. This card and T0-ORCH-CLAIM-CONFLICT may go in either order.

## RED
On the base, acceptance 1 fails on the named command and 2 on `cards not found` for the list joined by a space.

## Attempt evidence

| # | Proof | Result |
|---|---|---|
| 1 | `T0-REPORT-COMMAND-FORM acceptance 2` in tests/scenarios/report-command-form.test.ts | fails on the RED commit ab6e1671, passes |
| 2 | `T0-SHELL-SAFE-COMMANDS acceptance 2` in the same file | fails on ab6e1671 with `cards not found in specs/tasks: T0-FORM T0-FORM2 T0-FORM4`, passes |
| 3 | `git diff 422b89a5 --numstat -- tests`: one line changed in each of the four files, the expected command | the four files fail on ab6e1671, pass |
| 4 | the mutants below, each on its own copy | the control passes, 15 of 15 killed |
| 5 | the shell table below | as R1, R3 and R4 state |
| 6 | tests/surface/changelog-fragments.test.ts | passes |

Mutants. Acceptance 2 of T0-SHELL-SAFE-COMMANDS kills 1 to 10, and acceptance 2 of T0-REPORT-COMMAND-FORM kills 11 to 15.
- 1 to 6, ids split on commas only: all commands; `goal resume`; `goal amend`; `goal repair`; `report` cards-projected; `report` arc-failed.
- 7 to 10, the guards of the split: no trim; white space only; at most one white space on each side of a comma; one white space between ids.
- 11 to 15: no `--evidence` option; its value not passed on; a blank value not passed on; `data.evidence` replaced when `--evidence` is absent; a printed evidence that is not blank.
- `o.cards === undefined` of `goal resume` and `goal amend`: without it the typecheck refuses the call.

Exit codes, base 422b89a5 -> this change, for every `aidlc report` command that `src` prints: `projectedForm` (three narrations and one refusal), `verifiedForm`, and the `responseRoute` of the plan checkpoint. Each run is a script file with the printed command, on a scratch state directory. `aidlc.ps1` and `aidlc.cmd` come from the `cmd-shim` that npm holds. P7 is PowerShell 7, P5 is Windows PowerShell 5.1.

| Printed command | P7 node | P7 .ps1 | P7 .cmd | P5 node | P5 .ps1 | P5 .cmd |
|---|---|---|---|---|---|---|
| cards-projected, two ids, unchanged | 0 -> 0 | 1 -> 0 | 0 -> 0 | 0 -> 0 | 1 -> 0 | 0 -> 0 |
| the same with `--assessment <file>`, unchanged | 1 -> 1 | 1 -> 1 | 1 -> 1 | 1 -> 1 | 1 -> 1 | 1 -> 1 |
| the same with a real file | 0 -> 0 | 1 -> 0 | 0 -> 0 | 0 -> 0 | 1 -> 0 | 0 -> 0 |
| `--cards <ids>`, unchanged | 1 -> 1 | 1 -> 1 | 1 -> 1 | 1 -> 1 | 1 -> 1 | 1 -> 1 |
| `--cards <ids>` with two real ids | 0 -> 0 | 1 -> 0 | 0 -> 0 | 0 -> 0 | 1 -> 0 | 0 -> 0 |
| `--cards <ids> --assessment <file>`, unchanged | 1 -> 1 | 1 -> 1 | 1 -> 1 | 1 -> 1 | 1 -> 1 | 1 -> 1 |
| the same with two real ids and a real file | 0 -> 0 | 1 -> 0 | 0 -> 0 | 0 -> 0 | 1 -> 0 | 0 -> 0 |
| `--result approved\|rejected`, unchanged | not started | not started | not started | not started | not started | not started |
| `--result approved` | 0 -> 0 | 0 -> 0 | 0 -> 0 | 0 -> 0 | 0 -> 0 | 0 -> 0 |
| `--result rejected` | 0 -> 0 | 0 -> 0 | 0 -> 0 | 0 -> 0 | 0 -> 0 | 0 -> 0 |
| arc-verified, unchanged | 1 -> 1 | 1 -> 1 | 1 -> 1 | 1 -> 1 | 1 -> 1 | 1 -> 1 |
| arc-verified with a check result | 0 -> 0 | 0 -> 0 | 1 -> 0 | 1 -> 0 | 1 -> 0 | 1 -> 0 |

Each exit 1 left the goal record and its events unchanged. The four `<ids>` rows ran on both narrations that print them, a goal in CARDS with no card and an accepted plan, with the same exit codes. PowerShell itself refuses the placeholders `<ids>` and `<file>` as a parse error. "not started": PowerShell reads `|` as a pipe and does not find a command `rejected`, so aidlc does not run and gives no exit code; the goal is unchanged. The unchanged arc-verified is refused by `requires data.evidence`, or by `'--evidence <text>' argument missing` where the shell dropped the empty argument (P7 .cmd and all of P5).
