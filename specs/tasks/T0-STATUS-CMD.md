---
id: T0-STATUS-CMD
title: "aidlc status prints one row per card of every open goal from the stored records, and computes no next step"
status: merged
branch: T0-STATUS-CMD
worktree: D:\wt\AIDLC\T0-STATUS-CMD
allow_paths:
  - src/cli/main.ts
  - tests/scenarios/status.test.ts
  - docs/OPERATIONS.md
  - changelog.d/T0-STATUS-CMD.md
  - specs/tasks/T0-STATUS-CMD.md
dod_command: npm run typecheck && npm run check:tree && node --test tests/scenarios/status.test.ts tests/infra/status.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `aidlc status` shall read every goal record of the state directory, take the goals whose `terminal` is false in the order of the goal list, read each through the read-only accessors `aidlc board --watch` uses (`readWatch`), and print the rows of `statusRows` for them, with exit code 0.
  - R2. The JSON form shall hold `at` (the time of the read, ISO) and `rows`, each row as `statusRows` returns it with one more key, `command`, which is `aidlc card status <card> --goal <goal>` for a row with a card and `aidlc goal status <goal>` for a row without one, and null when an id it would hold does not match `PLAIN_ID`.
  - R3. The text form shall begin with the line `aidlc status at <at>: stored records of <n> open goals (view only; no next step is computed)`, followed by `(none)` when there is no row, and else by one line per row that holds, in this order and separated by one space, the goal id, the card id or `-`, the recorded state, or `unreadable:<code>` for a row with an error, or `-` for a row with neither, `stop=<reason>` or `stop=-`, `lease=<leaseStatus>`, then `holder=<session>` and `until=<expiresAt>` only for a readable lease record, `actor=<nextActor>`, `age=<ageSeconds>s` or `age=-`, and after ` : ` the command of R2, or `-` when it is null.
  - R4. Every goal id, card id and session id of the text form shall be printed as the watch prints an identifier, as it is when it matches `PLAIN_ID` and as escaped ASCII JSON otherwise, and no stop detail, next action, blocker text, card title or request text shall be printed in either form.
  - R5. The command shall not construct the goal controller, call `next`, read or append the journal, resolve the session of the caller or write any file, and when the goal list cannot be read it shall exit 1 with `aidlc: status: <store error code>` and print no row.
  - R6. `docs/OPERATIONS.md`, section `Watching a goal`, shall hold a paragraph of its own at the end of the section that starts `All open goals (card T0-STATUS-CMD).`, which states (a) that `aidlc status` prints one row per card of every goal that is not terminal, (b) the fields of a row in the order of R3, (c) that the state is the one the last command stored, and that the next directive is not computed because computing it writes, (d) that `actor` is `session` only for one of the five working states under a live lease, `none` for a card that is done, and `unknown` otherwise, also for a stopped card, for a `WAIT` and for an expired lease, which is no sign that the card is free, (e) that `age` counts from the last saved update of the run, (f) that the last field is a command that shows the record and never an instruction to act, and (g) that the command reads only and exits 1 with the store error code when the goal list cannot be read.
  - R7. `changelog.d/T0-STATUS-CMD.md` shall hold one line in the form of `changelog.d/README.md` that states the deliverable of the title.
acceptance:
  - 1. `tests/scenarios/status.test.ts`, new file, through `runCliInProcess` on a state directory written by the test, one test per case. Two open goals and one terminal goal give the rows of the two open goals in the order of the goal list, with the keys of R2 and the `command` of each row; the two open goals list one card id in common, and the command of each of its two rows names its own goal; the `--no-json` output is the header of R3 and one line per row with the fields in the order of R3. RED on main, where `aidlc status` is an unknown command. [R1] [R2] [R3] [dod arm 3]
  - 2. Same file, one test per case. A state with no open goal prints the header and `(none)`; an open goal with no card gives one row with `-` and `aidlc goal status <goal>`; a card run that is not JSON gives `unreadable:<code>` and the other rows still print; a lease with `holder` gives `holder=` and `until=`, and an absent one neither. [R2] [R3] [dod arm 3]
  - 3. Same file, one test per case. A card run whose stop detail and blocker hold a line break, an escape sequence and the text `aidlc card takeover` prints none of that text in either form. A lease whose session id holds a line break and an escape sequence keeps that id as data in the JSON form and prints it as escaped ASCII JSON, on one line, in the text form. A goal whose id does not match `PLAIN_ID` has a null `command` and `-` in its place in the text form. [R2] [R3] [R4] [dod arm 3]
  - 4. Same file. With a goal record that is not JSON the command exits 1 with the message of R5 and an empty stdout; after every call of items 1 to 3 the files of the state directory are byte-equal to a copy made before it and the journal directory holds no new file. [R5] [dod arm 3]
  - 5. `tests/infra/status.test.ts` and `tests/infra/cli-inprocess.test.ts` pass with no line changed. [R1] [dod arm 3]
  - 6. `docs/OPERATIONS.md` holds the paragraph of R6 with its seven statements and no other sentence of the file changed (reviewer-verified against the diff), and the changelog fragment holds its one line. [R6] [R7] [dod arm 3]
  - 7. The typecheck is clean and `npm run check:tree` passes. [dod arm 1] [dod arm 2]
depends_on: [T0-STATUS-ROWS]
budget: 248
size_exception: "Owner, in session 2026-12-02 (ruling 1A): one-time approval at the measured size. The built candidate c16ab270 changes 248 lines (241 added, 7 deleted): 40 in src/cli/main.ts, 205 in the 13 one-per-case tests the acceptance requires, 3 in docs and changelog."
tdd: true
sweep: "Main at c0bc7709. `aidlc goal status` (`src/cli/main.ts:471`) prints one goal record, `aidlc goal list` (`:479`) every goal, and `aidlc board --watch` (`:681-709`) one goal through `readWatch` with accessors that build no controller (the `controller` of the context is made on first use, `:85-86`). `PLAIN_ID` is exported by `src/state/board.ts:130` and `asciiJson` by `src/state/bounds.ts`. No top-level `status` command exists (`goal status`, `card status` and `review status` are nested). The section `Watching a goal` ends with the table of exit codes of the watch (`docs/OPERATIONS.md:361-370`); `git grep -n 'Watching a goal' -- tests` is empty. The import of `src/state/status.ts` adds one module to the CLI start, inside the slack of the `cli.start` ceiling that CI checks."
forbid: [network, "a call of the goal controller, of `next` or of the journal", "a write to the state directory"]
non_goals:
  - "terminal goals, a filter or a sort option, and a watch mode"
  - "the review queue, the operation ledger, the reason of a `WAIT` and any stall or takeover advice"
  - "the command lists of `CLAUDE.md`, `templates/CLAUDE.aidlc.md` and `README.md`"
hygiene: "Borrow review of 2026-11-30, accepted by Claude and Codex; evidence in card T0-STATUS-ROWS. Record text never reaches the output: the fields are enum values, ids, times and whole numbers, as on the watch screen (card T1-BOARD-WATCH). Before the first R3, run every test file that reads `docs/OPERATIONS.md` (lesson of 2026-11-11, T0-RELEASE-OP-REISSUE). One test per case an item asks a RED for (lesson of 2026-11-29, T0-HOOK-STDIN-EOF)."
doc_sync: none
---

# T0-STATUS-CMD

## Deliverable
One command, `aidlc status`, shows every open goal and its cards at once: the stored state, why a card is stopped, whether a session holds it, who acts next where the records show it, and how long ago the run was last saved. It reads only.

## Acceptance
```powershell
npm run typecheck && npm run check:tree && node --test tests/scenarios/status.test.ts tests/infra/status.test.ts tests/infra/cli-inprocess.test.ts tests/surface/changelog-fragments.test.ts
```
- Expected exit code: 0
