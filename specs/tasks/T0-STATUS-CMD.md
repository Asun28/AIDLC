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

## PR summary

### What
This change adds the command `aidlc status`. It prints one row per card of every goal that is not terminal.

### Why / Intent
An operator had to read each goal on its own to see all open work. Now one command shows all open goals and their cards.

### How / Behaviour
The command reads the goal list and keeps the open goals. It reads each goal through the read-only accessors of `aidlc board --watch` and prints the rows of `statusRows`. Each row gets a command that shows the record, or null when an id is not a plain identifier.

### System impact
`src/cli/main.ts` gets the command and one shared helper, `recordReads`. `aidlc board --watch` now uses the same helper, with no change in behaviour.

### Security
The output holds only enum values, ids, times and whole numbers. An id that is not plain is printed as escaped ASCII JSON. No stop detail, blocker text or request text is printed.

### Tests and review
`tests/scenarios/status.test.ts` has 13 tests, one per case. Each successful call checks that the state directory is byte-equal after it. R3 reviews the candidate.

### Risk
Low. The command only reads. It builds no goal controller, does not read the journal and writes no file.

### Ownership
The aidlc loop maintainers own this command.

### Docs
`docs/OPERATIONS.md`, section `Watching a goal`, has a new paragraph. The changelog fragment `changelog.d/T0-STATUS-CMD.md` has one line.

## Attempt evidence

### Attempt 1

Base: origin/main 5d861775, merged into the branch at 87a1531d (merge-based). Budget 248 (amendment revision 1, ruling 1A).

RED, commit c96993c2 (test only; `aidlc status` is an unknown command on main), `node --test tests/scenarios/status.test.ts`, each test failing with `error: unknown command 'status'`:
```
# tests 12
# pass 0
# fail 12
# skipped 0
# duration_ms 1001.2812
```
The thirteenth test (card id longer than a plain identifier) was added in the guard sweep; see the table below.

GREEN, per file of the DoD, on the merged candidate:
```
== tests/scenarios/status.test.ts
# tests 13
# pass 13
# fail 0
# skipped 0
# duration_ms 1996.5567
== tests/infra/status.test.ts
# tests 45
# pass 45
# fail 0
# skipped 0
# duration_ms 514.3105
== tests/infra/cli-inprocess.test.ts
# tests 13
# pass 13
# fail 0
# skipped 0
# duration_ms 94311.7423
== tests/surface/changelog-fragments.test.ts
# tests 4
# pass 4
# fail 0
# skipped 0
# duration_ms 11835.2907
```

Every test file that reads `docs/OPERATIONS.md` (`git grep -l "OPERATIONS.md" -- 'tests/**/*.test.ts'`), before the merge, at c16ab270:
```
exit=0
# tests 2319
# pass 2303
# fail 0
# skipped 16
```

`git diff --numstat origin/main -- . ':!specs'`:
```
1	0	changelog.d/T0-STATUS-CMD.md
2	0	docs/OPERATIONS.md
33	7	src/cli/main.ts
205	0	tests/scenarios/status.test.ts
```
`git diff --stat origin/main -- . ':!specs'`:
```
 changelog.d/T0-STATUS-CMD.md   |   1 +
 docs/OPERATIONS.md             |   2 +
 src/cli/main.ts                |  40 ++++++--
 tests/scenarios/status.test.ts | 205 +++++++++++++++++++++++++++++++++++++++++
 4 files changed, 241 insertions(+), 7 deletions(-)
```

| Item | Proof | Result |
|---|---|---|
| 1 | `tests/scenarios/status.test.ts`, the three `T0-STATUS-CMD 1` tests | pass |
| 2 | same file, the five `T0-STATUS-CMD 2` tests | pass |
| 3 | same file, the four `T0-STATUS-CMD 3` tests | pass |
| 4 | same file, `T0-STATUS-CMD 4` (exit 1, empty stdout) and the byte-equal snapshot of the state directory in every successful call of items 1 to 3 | pass |
| 5 | `tests/infra/status.test.ts` 45/45 and `tests/infra/cli-inprocess.test.ts` 13/13, neither file changed (numstat above) | pass |
| 6 | `docs/OPERATIONS.md` paragraph `All open goals (card T0-STATUS-CMD).` (2 added lines, no other line changed) and `changelog.d/T0-STATUS-CMD.md`; `tests/surface/changelog-fragments.test.ts` 4/4 | pass; the paragraph is for the reviewer to check |
| 7 | `npm run typecheck` and `npm run check:tree` in the DoD | pass |

Guard sweep (each mutant applied to `src/cli/main.ts` on an anchor found once, `node --test tests/scenarios/status.test.ts`, then restored):

| Guard | Loosened form | Result |
|---|---|---|
| terminal filter | `listGoals()` without `.filter((x) => !x.terminal)` | exit 1, 3 fail; first: `T0-STATUS-CMD 1: the JSON form holds the rows ...` |
| goal id plain check of the command | `false \|\| (r.card ...` | exit 1, 1 fail: `T0-STATUS-CMD 3: a goal id that is not a plain identifier ...` |
| card id plain check of the command | `false ? null` | exit 1, 1 fail: `T0-STATUS-CMD 3: a card id longer than a plain identifier ...` |
| card or goal command | `true ? \`aidlc goal status ...\`` | exit 1, 6 fail; first: `T0-STATUS-CMD 1: the two rows of a card ...` |
| `unreadable:<code>` | `false ? \`unreadable:...\`` | exit 1, 1 fail: `T0-STATUS-CMD 2: a card run that is not JSON ...` |
| holder and until only with a holder | `...(true ? [` | exit 1, 6 fail; first: `T0-STATUS-CMD 1: the --no-json form ...` |
| `age=-` | `false ? '-'` | exit 1, 5 fail; first: `T0-STATUS-CMD 1: the --no-json form ...` |
| `(none)` | `rows.map(line)` | exit 1, 1 fail: `T0-STATUS-CMD 2: a state with no open goal ...` |
| id escaping | `(id)` | exit 1, 3 fail; first: `T0-STATUS-CMD 3: a lease session id ...` |
| goal list error exit | `} finally { /* */ }` in place of the catch | exit 1, 1 fail: `T0-STATUS-CMD 4: a goal record that is not JSON ...` |
