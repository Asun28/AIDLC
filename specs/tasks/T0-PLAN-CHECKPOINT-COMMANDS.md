---
id: T0-PLAN-CHECKPOINT-COMMANDS
title: "The T2 plan checkpoint gives one whole command that approves and one that rejects, each with the goal id, and the command for a ship of unknown outcome is refused when it is pasted unchanged (issue 1528)"
status: todo
branch: T0-PLAN-CHECKPOINT-COMMANDS
worktree: D:\wt\AIDLC\T0-PLAN-CHECKPOINT-COMMANDS
allow_paths:
  - src/loop/controller.ts
  - src/loop/directive.ts
  - src/loop/card-ship-result.ts
  - tests/scenarios/report-command-form.test.ts
  - tests/scenarios/ship-effect-unknown.test.ts
  - changelog.d/T0-PLAN-CHECKPOINT-COMMANDS.md
  - specs/tasks/T0-PLAN-CHECKPOINT-COMMANDS.md
dod_command: npm run typecheck && node --test tests/scenarios/report-command-form.test.ts tests/scenarios/ship-effect-unknown.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `aidlc next` returns the `checkpoint` of a T2 plan, `responseRoute` shall be the list of `aidlc report --goal <goal id> --result approved --kind plan-checkpoint` and `aidlc report --goal <goal id> --result rejected`, in this order.
  - R2. WHEN a command of R1 is run unchanged while the goal is at that checkpoint, the CLI shall record the plan-checkpoint approval of that goal for the first and its `checkpoint` stop for the second, and change no other goal.
  - R3. WHEN a ship ends with an effect of unknown outcome and the card waits on that operation, the narration of the `wait` shall name `aidlc ops reconcile <operation id> --status <succeeded|failed|cancelled>`, with the angle brackets around the three words.
  - R4. `changelog.d/T0-PLAN-CHECKPOINT-COMMANDS.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/scenarios/report-command-form.test.ts :: `T0-PLAN-CHECKPOINT-COMMANDS acceptance 1` (three T2 goals at the checkpoint; the first is approved and the second rejected by the command as given). [R1] [R2] [dod arm 2]"
  - "2. tests/scenarios/ship-effect-unknown.test.ts :: `a ship whose effect is unknown waits on its operation for aidlc ops reconcile` changes only the expected command. [R3] [dod arm 2]"
  - "3. Attempt evidence: each mutant alone fails a test of 1 or 2: either command of R1 without the goal; the first without its kind, or with the kind `development`; the two in the other order; the first alone; `aidlc plan approve`; the old text of R1; the old text of R3; R3 without the last bracket. [R1] [R3]"
  - "4. Attempt evidence: a table of each command, pasted unchanged into Bash, PowerShell 7, Windows PowerShell 5.1 and cmd.exe, against a temporary state directory. Both commands of R1 exit 0 with the result of R2. The command of R3 exits with another code and aidlc does not start. [R2] [R3]"
  - "5. Attempt evidence: `node --test tests/scenarios/fault-points.test.ts` passes on the candidate (skill `verify-card-run-writes`). [R3]"
  - "6. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R4. [R4] [dod arm 2]"
depends_on: []
parallelizable_with: []
budget: 40
tdd: true
sweep: "`git grep -nE -e '--[a-z-]+ [a-z-]+[|][a-z]' -- src` on 43b0ac82: controller.ts:407 and card-ship-result.ts:305. `git grep -n responseRoute -- src tests .claude templates docs`: two lines each in controller.ts, directive.ts and docs/ARCHITECTURE.md; no code, test or skill file reads the field."
forbid:
  - network
non_goals:
  - "`responseRoute` of `ask`, `aidlc goal amend --text`, which the CLI refuses unchanged because the text is missing"
  - "the text form of `aidlc next`, which prints the narration of a directive and no `responseRoute`, as before"
  - "an approval bound to the revision that was shown: the command approves the revision that is current when it runs, as before"
  - "guide text: each sentence of docs/ARCHITECTURE.md and docs/OPERATIONS.md on these commands stays true. Lines 403 and 1029 of docs/OPERATIONS.md list the outcomes without brackets, but after `<opId>`: the four shell probes did not start aidlc in a directory without a file `opId`"
diagnosis:
  root_cause: "One text named several commands with `|` between the choices. Bash reads `|` as a pipe and runs the left half."
  repro: "In Bash, `aidlc report --result approved|rejected` recorded a plan-checkpoint authorization for a goal and the goal went on to RUN. PowerShell 7, Windows PowerShell 5.1 and cmd.exe recorded nothing."
  same_class: "`--status succeeded|failed|cancelled` of a ship of unknown outcome: Bash ran `--status succeeded`. R3 gives it the form of the two other waits that name this command."
doc_sync: "The Sync commit line of `.claude/skills/verify-card-run-writes/SKILL.md` moves to the merge commit: outcome in sync, since only a text of card-ship-result.ts changes."
---

# T0-PLAN-CHECKPOINT-COMMANDS

Issue: 1528

## Deliverable
A person approves or rejects a T2 plan with a command that they copy as it is, and no copy records a choice that nobody made.

## Decision
- `responseRoute` of the checkpoint becomes a list, because any separator in one text would be part of what a person copies. The type of that field in the exported `Directive` changes from a string to a list of strings; `ask` keeps its string.
- The first command is `aidlc report`, not `aidlc plan approve`. The deny rules of `.claude/settings.json` stop a session that runs the first form by itself, and they do not cover the second.
- `--kind` stays in the command: without it, a paste while the goal is in RUN would record a development approval.
- For R3 aidlc does not know the outcome, so the command is one to fill in. Each shell refuses the angle brackets before it starts aidlc.

## Order
No file is shared with T0-CARD-LEASE-DONE, T0-LOCK-RELEASE-RETRY or T0-REVIEW-FIXES-DOCS. T0-LOCK-RELEASE-RETRY also moves the Sync commit line after its merge, so the two do that step one after the other.

## RED
On the base, acceptance 1 fails on the one text in place of the list, and 2 on the command without brackets.

## Attempt evidence
Code commit fced8965, on Windows. RED ran at 3f0c7508: `acceptance 1` fails on the one text in place of the list, and the reconcile test fails on the command without brackets.

| Item | Proof | Result |
|---|---|---|
| 1 | tests/scenarios/report-command-form.test.ts, `T0-PLAN-CHECKPOINT-COMMANDS acceptance 1` | RED at 3f0c7508; passes at fced8965 |
| 2 | tests/scenarios/ship-effect-unknown.test.ts, `a ship whose effect is unknown waits on its operation for aidlc ops reconcile` | RED at 3f0c7508; passes at fced8965; only the expected command changed |
| 3 | each mutant alone on a copy of fced8965, with the two test files | the control passes; 10 of 10 mutants fail a test (table below) |
| 4 | each command unchanged in four shells, with a temporary state directory | both commands of R1 exit 0 with the result of R2; the command of R3 exits with 1 or 2 and aidlc does not start (table below) |
| 5 | `node --test tests/scenarios/fault-points.test.ts` at fced8965 | 51 passed, 0 failed |
| 6 | tests/surface/changelog-fragments.test.ts | passes; the changelog file holds one line |

| Mutant | Failing test |
|---|---|
| the approval without the goal | item 1 |
| the rejection without the goal | item 1 |
| the approval without its kind | item 1 |
| the approval with the kind `development` | item 1 |
| the two commands in the other order | item 1 |
| the approval alone | item 1 |
| `aidlc plan approve` | item 1 |
| the old text of R1 | item 1 |
| the old text of R3 | item 2 |
| R3 without the last bracket | item 2 |

The change adds no guard, so the sweep has no other row.

For R1, two T2 goals were at the checkpoint and the command named goal 1. For R3, a stub `aidlc` on the path recorded each start.

| Command | Shell | Exit | Result |
|---|---|---|---|
| approve | Bash, PowerShell 7, Windows PowerShell 5.1, cmd.exe | 0 in each | goal 1 holds the plan-checkpoint approval and is in RUN; goal 2 stays in CARDS |
| reject | Bash, PowerShell 7, Windows PowerShell 5.1, cmd.exe | 0 in each | goal 1 is in STOP for `checkpoint`; goal 2 stays in CARDS |
| reconcile | Bash | 2 | aidlc did not start |
| reconcile | PowerShell 7, Windows PowerShell 5.1, cmd.exe | 1 in each | aidlc did not start |
