---
id: T0-EVIDENCE-RETAIN-SOURCE
title: "`aidlc evidence retain` requires exactly one of `--file` and `--content`, and `--card` without `--goal` writes to the goal of the card (issue 1578)"
status: todo
branch: T0-EVIDENCE-RETAIN-SOURCE
worktree: D:\wt\AIDLC\T0-EVIDENCE-RETAIN-SOURCE
allow_paths:
  - src/cli/main.ts
  - tests/scenarios/evidence-id.test.ts
  - docs/OPERATIONS.md
  - docs/ARCHITECTURE.md
  - changelog.d/T0-EVIDENCE-RETAIN-SOURCE.md
  - specs/tasks/T0-EVIDENCE-RETAIN-SOURCE.md
dod_command: npm run typecheck && node --test tests/scenarios/evidence-id.test.ts tests/scenarios/retain-stale-candidate.test.ts tests/scenarios/manifest-lock.test.ts tests/scenarios/seal-binding.test.ts tests/surface/cli-cwd-paths.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. IF `aidlc evidence retain` gets neither `--file` nor `--content`, or both, THEN it shall refuse the call and name the two options. A `--file` value that is empty text is refused first, with the present message.
  - R2. WHEN `--file` names a file of 0 bytes, or `--content` is empty text, and the other option is absent, `aidlc evidence retain` shall retain an empty artifact.
  - R3. WHEN `--card` is not empty and `--goal` is absent or empty, `aidlc evidence retain` shall write to the goal that `cardGoalId` returns for the card.
  - R4. IF no goal projects that card, or `cardGoalId` finds several goals for it, THEN `aidlc evidence retain` shall refuse the call with the message of `cardGoalId`.
  - R5. IF `aidlc evidence retain` refuses a call by R1 or R4, THEN it shall exit 1 and leave the evidence and journal directories as they were.
  - R6. WHERE `--goal` is not empty, or `--card` is absent or empty, `aidlc evidence retain` shall find the goal as on a07eb669.
  - R7. `docs/OPERATIONS.md`, Audit, shall state (a) that a call needs exactly one of `--file` and `--content`, (b) that a file of 0 bytes and an empty `--content` are accepted, (c) that a `--goal` that is not empty names the goal, whatever the card, (d) that without it a `--card` that is not empty names the one active goal of the card, else the one ended goal, (e) that no goal or several goals are refused, (f) the goal of a call with neither, or with both empty, and (g) that each refusal exits 1 and writes nothing.
  - R8. `docs/ARCHITECTURE.md`, Evidence and audit chain, item 2, shall state (a) and (d) of R7 for the command, and that both come before the check for a stale candidate.
  - R9. `changelog.d/T0-EVIDENCE-RETAIN-SOURCE.md` shall hold one line that states the deliverable.
acceptance:
  - "1. tests/scenarios/evidence-id.test.ts :: `T0-EVIDENCE-RETAIN-SOURCE acceptance 1`, through the CLI. A retain of an id that the goal holds, with no source, with a file of 0 bytes and an empty `--content`, and with both options empty, exits 1 with the message, and both directories keep their paths and bytes. A file of 0 bytes and an empty `--content` are then each retained. [R1] [R2] [R5] [dod arm 2]"
  - "2. Same file :: `T0-EVIDENCE-RETAIN-SOURCE acceptance 2`, through the CLI, with three goals: of T0-A, of T0-B and T0-C, and of T0-C. `--card T0-A` writes to the first goal; `--card T0-B --goal ''` to the second; an explicit goal that does not project the card, no card, and an empty card to the third. T0-C and a card of no goal exit 1 with the whole message of `resolveCardGoal`, and both directories keep their paths and bytes. [R3] [R4] [R5] [R6] [dod arm 2]"
  - "3. Same file :: `T0-EVIDENCE-RETAIN-SOURCE acceptance 3`: with the goal of T0-A in DONE and a newer active goal, `--card T0-A` writes to the goal of T0-A. [R3] [dod arm 2]"
  - "4. The other tests of the DoD pass with no line changed. tests/scenarios/retain-stale-candidate.test.ts retains with an explicit goal for another card, and tests/surface/cli-cwd-paths.test.ts with neither goal nor card. [R6] [dod arm 2]"
  - "5. Attempt evidence: each mutant alone fails a test of 1 to 3: no source accepted; two sources accepted; an empty `--content` read as absent; an empty file refused; `--card` ignored (the replaced call `latestActiveGoalId(c, o.goal)`); `--card` used with an explicit goal; an empty `--goal` read as given; an empty card resolved; a write before either check. [R1] [R2] [R3] [R4] [R5] [R6]"
  - "6. reviewer-verified against the diff: the texts of R7 to R9. [R7] [R8] [R9]"
depends_on: []
budget: 100
tdd: true
sweep: "On a07eb669 `git grep -n latestActiveGoalId -- src/cli/main.ts` shows the commands that guess the goal. Of these `evidence retain` and `report` have a `--card` option. `report` stays: it commits the result of a directive of the goal, the directive names the goal, and docs/OPERATIONS.md says that without `--goal` it takes the newest active goal. `git grep -n -F '.retain(' -- src` finds one caller of `EvidenceStore.retain`, this command."
forbid:
  - network
non_goals:
  - "`EvidenceStore.retain`: a library caller that gives neither `sourcePath` nor `content` still retains an empty file"
  - "a check that the goal of `--goal` projects the card: tests/scenarios/retain-stale-candidate.test.ts retains for another card"
  - "a move of an entry that is in the wrong goal"
  - "the retain commands in the skill files: `ui-verify` gives a whole command with `--goal` and `--file`; `card-loop.md` and `web-devtools` give a short form without the required `--id`"
diagnosis:
  root_cause: "`evidence retain` takes the newest active goal and does not read `--card`; and it passes an absent `--content` to the store, which writes `input.content ?? ''`."
  repro: "With an older goal of T0-A and a newer goal of T0-B, `aidlc evidence retain --card T0-A --id x --kind log --content x` writes to the goal of T0-B. Without `--content` it retains a file of 0 bytes. Both exit 0."
  same_class: "The sweep: `aidlc report` is the only other command with a `--card` option that guesses the goal, and its rule is documented."
doc_sync: "docs/OPERATIONS.md, Audit, and docs/ARCHITECTURE.md, Evidence and audit chain, are part of the card."
---

# T0-EVIDENCE-RETAIN-SOURCE

Issue: 1578

## Deliverable
`aidlc evidence retain` guesses neither the artifact nor the goal of a card that the call names.

## Decisions
- One card for both defects: they are two lines of the same action, and their tests share a fixture.
- Presence of the option decides, not its value. A DoD command can print nothing, so an empty artifact that the caller names is valid evidence of that.
- The goal comes from `cardGoalId`, the function of the card commands. `aidlc card close --evidence` then looks in the goal that holds the entry.
- The check of a blank `--file` stays first, so its message does not change.

## Contract change
- A call without a source exited 0 with an empty artifact. It now exits 1.
- A call with both sources exited 0 with the file. It now exits 1.
- A call with `--card` and without `--goal` wrote to the newest active goal. It now writes to the goal of the card, or exits 1 when no goal or several goals fit.
- No test on the base expects one of these results.

## RED
On the base all three tests fail. Acceptance 1: exit 0 and no message. Acceptance 2 and 3: the entry is in the newest goal.

## Order
- This card is independent of T0-INIT-MERGE-INPUTS. Both change other paragraphs of docs/OPERATIONS.md.
- T0-REVIEWER-ENV-NAMES changes other lines of src/cli/main.ts and docs/OPERATIONS.md, and T0-HOOK-NESTED-COMMANDS other lines of docs/OPERATIONS.md. Both are stopped. T0-MOVE-CHECK-CREATE-REQUIRE shares no file. This card waits for none of them.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | tests/scenarios/evidence-id.test.ts, `T0-EVIDENCE-RETAIN-SOURCE acceptance 1` | RED at 843ea224 (exit 0, no message), then passes. The case of `--file C:drive-relative` with `--content` failed on f92c8061 on Windows, and passes since the repair of R3 decision 1 |
| 2 | Same file, `T0-EVIDENCE-RETAIN-SOURCE acceptance 2` | RED at 843ea224 (each entry in the newest goal), then passes |
| 3 | Same file, `T0-EVIDENCE-RETAIN-SOURCE acceptance 3` | RED at 843ea224 (the entry in the newest goal), then passes |
| 4 | `dod_command`; `git diff --stat origin/main...HEAD -- tests` names one file | The other five test files pass and have no changed line |
| 5 | The mutants below, each alone, with a control run | 13 of 13 fail a test; the control passes 3 of 3 |
| 6 | The diff of docs/OPERATIONS.md, docs/ARCHITECTURE.md and changelog.d/T0-EVIDENCE-RETAIN-SOURCE.md | For the reviewer |

Mutants of the changed statements in src/cli/main.ts:

| Mutant | Failing acceptance |
|---|---|
| no source accepted | 1 |
| two sources accepted | 1 |
| an empty `--content` read as absent | 1 |
| an empty file refused | 1 |
| a blank `--file` not refused first | 1 |
| only an empty `--file` read as blank, not white space | 1 |
| `--card` ignored (`latestActiveGoalId(c, o.goal)`) | 2, 3 |
| `--card` used with an explicit goal | 2 |
| an explicit goal must project the card | 2 |
| an empty `--goal` read as given | 2 |
| an empty card resolved | 2 |
| a journal write before the source check | 1, 2 |
| a journal write before the goal check | 2 |
