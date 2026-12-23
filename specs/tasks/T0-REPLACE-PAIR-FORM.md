---
id: T0-REPLACE-PAIR-FORM
title: "`goal resume` and `goal amend` take `--replace <old id>=<new id>`, which each shell passes whole, and a final `tool` stop prints that form (issue 1515)"
status: merged
branch: T0-REPLACE-PAIR-FORM
worktree: D:\wt\AIDLC\T0-REPLACE-PAIR-FORM
allow_paths:
  - src/cli/main.ts
  - src/core/stop.ts
  - src/loop/controller.ts
  - tests/core/stop.test.ts
  - tests/scenarios/adopt-merge-stopped-goal.test.ts
  - tests/scenarios/r2-fallback.test.ts
  - tests/scenarios/report-command-form.test.ts
  - tests/scenarios/ship-failure-text.test.ts
  - tests/scenarios/t0-flow.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-REPLACE-PAIR-FORM.md
  - specs/tasks/T0-REPLACE-PAIR-FORM.md
dod_command: npm run typecheck && node --test tests/scenarios/report-command-form.test.ts tests/core/stop.test.ts tests/scenarios/adopt-merge-stopped-goal.test.ts tests/scenarios/ship-failure-text.test.ts tests/scenarios/r2-fallback.test.ts tests/scenarios/t0-flow.test.ts tests/scenarios/amendment.test.ts tests/surface/ops-archive-inventory.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. WHEN `goal resume` or `goal amend` is given `--replace <old id>=<new id>`, once for each pair, the CLI shall replace each old card by its new card.
  - R2. WHEN a `--replace` value is valid JSON for a map of strings, the CLI shall read it as before.
  - R3. IF a `--replace` value is neither a pair of card ids nor such JSON, an empty value and a nonempty map received without double quotes included, THEN the CLI shall exit 1, name `--replace` and the pair form, and leave the goal record and its journal as they are.
  - R4. IF the `--replace` values give an old id twice, in one JSON map or in several values, THEN the CLI shall refuse them as in R3.
  - R5. The next action of a final `tool` stop shall name `aidlc goal resume <goal> --reason "..." --replace <card>=<replacement>`. The refusal of a revision on a terminal goal and the `tool` row of docs/OPERATIONS.md shall name the pair form too.
  - R6. `changelog.d/T0-REPLACE-PAIR-FORM.md` shall hold one line that states the deliverable.
acceptance:
  - 1. tests/scenarios/report-command-form.test.ts :: `T0-REPLACE-PAIR-FORM acceptance 1` (amend and resume, each with one pair, two pairs, a JSON map and an empty JSON map) [R1] [R2] [dod arm 2]
  - 2. Same file :: `T0-REPLACE-PAIR-FORM acceptance 2` (amend and resume, each with eight texts of R3 and three of R4). One text is `{T0-FORM:T0-FORM3,T0-FORM2:T0-FORM4}`, what a shell leaves of a JSON map with one pair and a bad new id; the whole map is refused for that id. [R3] [R4] [dod arm 2]
  - 3. Same file :: `T0-REPLACE-PAIR-FORM acceptance 3` (the command of the stop runs with the replacement id filled in; the refusal on a terminal goal names the pair form) [R5] [dod arm 2]
  - 4. `stop`, `adopt-merge-stopped-goal`, `ship-failure-text`, `r2-fallback` and `t0-flow` change only the `--replace` part of an expected text; `t0-flow` pins the `tool` row of the guide. [R5] [dod arm 2]
  - 5. Attempt evidence: each mutant alone fails a test of the DoD: a map without its quotes read as pairs; a JSON map with an old id twice accepted; a JSON list, or a map with a value that is no string, accepted; two values with one old id accepted; pair ids not checked; only the last value kept; a JSON map refused; each command without its replacements; each printed text in the old form. [R1] [R2] [R3] [R4] [R5]
  - 6. Attempt evidence: a table of the exit code of the command of R5, with one pair and with two, in bash, and in PowerShell 7 and Windows PowerShell 5.1 through `node bin/aidlc.js`, `aidlc.ps1` and `aidlc.cmd`; the last two are made by the `cmd-shim` package of npm. [R1] [R5]
  - 7. tests/surface/changelog-fragments.test.ts, and reviewer-verified against the diff: the text of R6. [R6] [dod arm 2]
depends_on: [T0-SHELL-SAFE-COMMANDS]
parallelizable_with: []
budget: 120
tdd: true
sweep: "`git grep -nE -- \"--replace '[{]\" -- src tests docs` on f62569bf: src/core/stop.ts, src/loop/controller.ts, five test files, and docs/OPERATIONS.md 276, 490 and 1056."
forbid:
  - network
non_goals:
  - "reading a map received without its quotes: `{A:B,C:D}` can be two pairs, or one pair whose new id is `B,C:D`"
  - "a JSON map whose ids hold escaped quotes, of which a shell can leave another valid JSON map: no card id holds a quote, and the CLI sees only the text it receives"
  - "the checks of the controller on the ids of a map, which stay as they are"
  - "lines 276 and 490 of docs/OPERATIONS.md, which T0-REVIEW-FIXES-DOCS updates"
doc_sync: "The `tool` row of docs/OPERATIONS.md, here, because `t0-flow` pins it. The other guide text by T0-REVIEW-FIXES-DOCS."
---

# T0-REPLACE-PAIR-FORM

Issue: 1515

## Deliverable
The replacement command that a final `tool` stop prints can be copied into bash, PowerShell 7 or Windows PowerShell 5.1, whichever way aidlc is started.

## Decision
Windows PowerShell 5.1 and npm's `aidlc.cmd` remove the double quotes of a JSON map, and the rest can no longer be read safely. `<old id>=<new id>` holds no character that bash, cmd.exe or PowerShell changes: it arrived whole in eight of eight pairs of shell and entry. A card id holds no `=`. An unchanged copy, with `<replacement>`, is refused by the shell or by R3.

## Order
After T0-SHELL-SAFE-COMMANDS, which changes the same lines of `src/cli/main.ts` and the same test file. Not at the same time as T0-ORCH-CLAIM-CONFLICT, which changes `src/cli/main.ts`; those two may go in either order.

## RED
On the base, acceptance 1 fails for the pair form, 2 on the message that does not name `--replace`, and 3 on the named command.
