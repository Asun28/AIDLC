---
id: T0-TEXT-INVENTORY-FRAGMENTS
title: "`inventory.ts check` reads one inventory file per batch card under eval/text-ablation/inventory.d, and `inventory.ts join` writes them to inventory.csv"
status: merged
branch: T0-TEXT-INVENTORY-FRAGMENTS
worktree: D:\wt\AIDLC\T0-TEXT-INVENTORY-FRAGMENTS
plan_ref: plans/agent-text-audit.md#order-of-work
allow_paths:
  - eval/text-ablation/scripts/inventory.ts
  - tests/surface/text-inventory.test.ts
  - specs/tasks/T0-TEXT-INVENTORY-FRAGMENTS.md
dod_command: npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `inventory.ts check` shall read as a fragment each regular file directly in `inventory.d/` of the audit directory whose name is one character or more followed by `.csv`, in byte order of the name, and none when `inventory.d/` does not exist.
  - R2. `check` shall report one problem line that names the entry for each other entry of `inventory.d/`, and for each fragment that `parseCsv` does not parse or whose first record is not `INVENTORY_HEADER`.
  - R3. While `inventory.d/` holds a fragment, `check` shall report one problem line when `inventory.csv` holds a row.
  - R4. `check` shall report each breach of Validator rules 2, 4, 5 and 6 by a fragment row in one problem line that names the fragment, the file and the rule.
  - R5. `check` shall report one problem line for each fragment row whose `start` and `end` are not decimal safe integers with `0 <= start < end <= bytes`, where `bytes` is the size of the row's file at the base SHA.
  - R6. `check` shall report one problem line for each gap and for each overlap between neighbouring rows of one file in one fragment, and none because those rows start after offset 0 or end before the file's end.
  - R7. `check` shall report one problem line that names the file and both fragments for each file and each pair of fragments whose rows of that file overlap, however many of those rows overlap.
  - R8. `inventory.ts check --complete` shall report, besides the problems of `check`, one line for each fragment and one for each `files.csv` row with an empty `copy_of` and a group other than `record` that has no row in `inventory.csv`.
  - R9. When `check` is clean, the fragment rows tile each file they name and each file `--complete` requires has rows, `inventory.ts join` shall write the rows to `inventory.csv` by `files.csv` row and then `start`, delete `inventory.d/` and exit 0.
  - R10. When `check` reports a problem, the fragment rows of a file do not tile it, or a file `--complete` requires has no row, `inventory.ts join` shall print one line for each problem, exit 1 and change no file.
  - R11. When `inventory.d/` holds no fragment, `inventory.ts join` shall print one line that says so, exit 1 and change no file.
  - R12. The test of the committed data shall assert, in place of its bare-header assertion and with its other assertions kept, that `inventory.csv` starts with its header line and holds a row only when `inventory.d/` holds no fragment.
acceptance:
  - 1. `tests/surface/text-inventory.test.ts`, on a temporary audit directory with fixture `files.csv` rows and a fixture view, without git. No `inventory.d/` gives no problem, and a regular file `b.csv` with the header and no row gives none. An entry `notes.txt`, a directory `sub.csv`, a file named `.csv`, a fragment with another header, an empty fragment and a fragment with an unclosed quote each give one problem line that names the entry. RED before the functions exist. [R1] [R2] [dod arm 2]
  - 2. Same file. With one valid fragment, an `inventory.csv` that holds a row gives one problem line. The same `inventory.csv` with no fragment gives none from this rule. [R3] [dod arm 2]
  - 3. Same file. One invalid form of each of rules 2, 4, 5 and 6 in a fragment row gives one problem line that names the fragment, the file and the rule. [R4] [dod arm 2]
  - 4. Same file. A fragment row with `start` `1e2`, one with `start` after `end`, one with `start` equal to `end`, and one whose `end` is past the file's bytes each give one problem line. A row from 0 to the file's bytes gives none. [R5] [dod arm 2]
  - 5. Same file. In one fragment a gap between two rows of a file gives one line and an overlap gives one line. A row that ends at 3 before a row that starts at 3 gives none, and rows that cover bytes 2 to 4 of a 6-byte file give none. [R6] [dod arm 2]
  - 6. Same file. Two fragments in which two rows of one file overlap two rows of the other give one line that names the file and both fragments. Two fragments with adjacent spans of one file give none. [R7] [dod arm 2]
  - 7. Same file. `--complete` with one fragment gives a line for it. With no fragment, a `files.csv` row of group `doc` without rows gives one line, and a row of group `record` and a row with `copy_of` set give none. [R8] [dod arm 2]
  - 8. Same file. Join of two fragments that together tile two files, one file split across both fragments, one claim holding a comma, a quote and a line break - `inventory.csv` then holds the rows in `files.csv` order and then `start` with equal field values, `inventory.d/` is gone, and the rules of `check --complete` give no problem for the result. [R9] [dod arm 2]
  - 9. Same file. Join is refused with its problem lines and exit 1, and every file keeps its bytes, in four cases - a fragment row with an unknown class, fragments that leave the last bytes of a file uncovered, a file `--complete` requires with no row, and no fragment at all. [R10] [R11] [dod arm 2]
  - 10. Same file, the committed data read without git. `inventory.csv` starts with its header line and holds a row only when `inventory.d/` holds no fragment. Mutation in the attempt evidence - a scratch fragment beside a scratch row in `inventory.csv` makes this test fail, then both are removed. The other assertions of that test are unchanged (reviewer-verified against the diff). [R12] [dod arm 2]
  - 11. `node eval/text-ablation/scripts/inventory.ts check` exits 0 on the candidate tree, which holds no fragment. [R1] [dod arm 3]
  - 12. The typecheck is clean. [R1] [dod arm 1]
depends_on: [T1-TEXT-INVENTORY-FRAME]
budget: 280
tdd: true
forbid: [network, a change to an agent-facing file, a change under src/]
non_goals:
  - "any classification row, and the run of `join` on the real data"
  - "a check that a fragment covers the span the cut list of issue 912 assigned to its card; a gap between two batch cards shows at the join"
  - "recovery from an interrupted join or from an I/O error while reading or writing; the command stops with Node's error and `git checkout` restores the files"
  - "a CSV grammar other than that of the existing `parseCsv`"
  - "the miscounts of `segment` (issue 936)"
  - "a change of Validator rule 3 for the rows of `inventory.csv`"
hygiene: "Replaces one assertion of T1-TEXT-INVENTORY-FRAME acceptance 6, that `inventory.csv` equals the bare header (`tests/surface/text-inventory.test.ts:269`), with the assertion of R12. The bare header stays required while a fragment exists, and the join ends it by design. The owner chose one inventory file per batch card on 2026-12-09 in the session."
---

# T0-TEXT-INVENTORY-FRAGMENTS

## Deliverable
The inventory validator accepts one inventory file per classification batch card, so those cards change different files and can run in parallel lanes, and one command joins the files into `inventory.csv`. Plan: `plans/agent-text-audit.md`, Order of work.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check
```
- Expected exit code: 0
- Assertion: the typecheck is clean, the test file passes, and `check` prints no problem line.

## Why
`inventory.ts check` reads the single file `eval/text-ablation/inventory.csv` (`inventory.ts:423`). Every classification batch card of issue 912 would list that path, so `aidlc orch` would run about 55 cards one after another. A committed test also holds `inventory.csv` to the bare header (`tests/surface/text-inventory.test.ts:269`). The repository already uses one file per card for the changelog (`changelog.d/`).

## Validator rules this card adds
The rules continue the numbered list of section Validator of T1-TEXT-INVENTORY-FRAME. A problem line of these rules names its rule by number in the form of the existing lines.

8. A fragment is a regular file directly in `inventory.d/` of the audit directory whose name is one character or more followed by the literal `.csv`. The existing `parseCsv` parses it, and its first record equals `INVENTORY_HEADER`. Any other entry of `inventory.d/` is a problem.
9. While a fragment exists, `inventory.csv` holds no row. Fragments and joined rows never stand side by side.
10. Rules 2, 4, 5 and 6 hold for each fragment row.
11. `start` and `end` of a fragment row are decimal safe integers with `0 <= start < end <= bytes` of its file at the base SHA. A row covers the bytes from `start` up to and not including `end`, so a row that ends where the next starts does not overlap it. A row that breaks this rule takes no part in rules 12 and 13.
12. The rows of one file in one fragment, sorted by `start`, are contiguous. They need not start at 0 or end at the file's bytes.
13. No two fragments hold overlapping rows of one file. One problem line stands for one file and one pair of fragments, however many of their rows overlap.
14. With `--complete`: no fragment exists, and each `files.csv` row with an empty `copy_of` and a group other than `record` has rows in `inventory.csv`.

Rule 3 is unchanged. It holds for the rows of `inventory.csv`.

## Join
`join` changes no file unless all of these hold: `check` reports no problem, the fragment rows together pass rule 3 for each file they name, and each file that rule 14 requires has rows among them. It checks all three before it writes or deletes. Then it writes the header and the rows to `inventory.csv`, ordered by the row order of `files.csv` and then by `start`, with the existing `toCsv`, and deletes the fragments and `inventory.d/`.

## Use by the later cards
A batch card of issue 912 adds exactly one file, `eval/text-ablation/inventory.d/<its card id>.csv`. It covers whole files, or one contiguous span of a file that the cut list assigns to it. The last card of phase 1 runs `node eval/text-ablation/scripts/inventory.ts join`, and its DoD runs `check --complete`.

## Testability
The rules of this card are exported as functions that take the audit directory, the `files.csv` rows and a base view, in the way `inventoryProblems` takes a view. The test runs them on a temporary directory without git, and `check` passes the git view.

## PR summary

### What
`inventory.ts check` now also validates one inventory file per batch card under `eval/text-ablation/inventory.d/`. A new `inventory.ts join` writes those files to `inventory.csv` and deletes the directory.
Example: `node eval/text-ablation/scripts/inventory.ts join` on the current tree prints `inventory.d: holds no fragment to join` and exits 1. Before this change the command printed the usage line and exited 2.

### Why / Intent
About 55 classification batch cards (issue 912) would all change `inventory.csv`, so `aidlc orch` would run them one after another. One file per card lets the cards run in parallel lanes, as `changelog.d/` does for the changelog. The owner chose this form on 2026-12-09.

### How / Behaviour
Read `eval/text-ablation/scripts/inventory.ts`, then `tests/surface/text-inventory.test.ts`. `auditProblems` applies rules 2 to 6 to `inventory.csv` and the new rules 8 to 14 to `inventory.d/`. `joinInventory` checks every rule, rule 3 over all fragment rows and rule 14 before it writes or deletes anything.
`check` takes `complete` and `join`. With `join` it returns the lines of `joinInventory`, which reports every problem of the check, rule 3 and rule 14 at once, also after a rule 1 or 7 problem, and then writes nothing.

### System impact
Nothing under `src/` and no agent-facing file changes. `segment` does not change.
CLI/API/state compatibility: `inventory.ts` gains `check --complete` and `join`. `check` without a fragment gives the same lines as before.
Performance and resource lifetime: `check` also reads each file of `inventory.d/`. `join` writes `inventory.csv` once and removes `inventory.d/` once.
Concurrency and locking: Not applicable: the script takes no lock. Two joins at once are not supported, and `git checkout` restores the files.

### Security
Permissions and trust boundaries: the script reads and writes under `eval/text-ablation/` only. It starts git with an argument array and no shell.
Untrusted input: fragment names must match `<name>.csv` and be regular files. Fragment content is parsed as CSV data and validated row by row.
Secrets and personal data: Not applicable: the files hold paths, offsets and claims only.
Dependency changes: Not applicable: no package changes.

### Tests and review
Eight new tests run each new rule and `join` on temporary audit directories without git. Acceptance 9 runs the `join` command in a temporary git repository and checks its exit status, output and file bytes. The test of the committed data now allows rows in `inventory.csv` only when no fragment exists.
Failure cases: each invalid entry, each broken fragment rule and each refused join gives exactly one problem line, and a refused join changes no file.
Evidence and verification limits: the DoD result, the guard sweep and the mutation of item 10 are in the card's Attempt evidence. The full suite runs in CI.

### Risk
Low: the change adds rules to an audit script and changes no product code.
Failure and detection: a broken fragment makes `check` exit 1 with one line that names the fragment, the file and the rule.
Rollback and state recovery: revert the commit; `join` on real data is a later card, so no data changes here.

### Ownership
Card T0-TEXT-INVENTORY-FRAGMENTS, plan `plans/agent-text-audit.md`, issue 912.

### Docs
Not applicable: the card forbids a change to an agent-facing file, and no command or flag of `aidlc` changes.

## Attempt evidence

Base `dcb588f54123ac478395cdbaa246a9bf5c183e6f`. RED: commit `d661db8c` holds the tests alone. `node --test tests/surface/text-inventory.test.ts` exits 1: the 9 new tests fail with `inv.auditProblems is not a function` (7) and `inv.joinInventory is not a function` (2), and the 9 existing tests pass.

| Item | Proof | Result |
|---|---|---|
| 1 | `T0-TEXT-INVENTORY-FRAGMENTS acceptance 1`: no `inventory.d/`, a header-only `b.csv` and a header-only `b<U+2028>.csv` give none; `notes.txt`, `n.csv.txt`, `n_csv`, directory `sub.csv`, `.csv`, an 8-field header with another last field, a 2-field prefix of the header, the header as one quoted field, an empty file and an unclosed quote each give one `inventory.d/<name>: rule 8:` line | RED at d661db8c, pass |
| 2 | `acceptance 2`: rows in `inventory.csv` beside a valid fragment give one `inventory.csv: rule 9:` line; without the fragment none. An `inventory.csv` whose header is one quoted field gives one `inventory.csv: rule 2:` line | pass |
| 3 | `acceptance 3`: class `vague`, lines `1-2` for 0-2, a copy file and `path:docs/gone.md` each give one `inventory.d/b.csv: <file>: rule <n>:` line for rules 2, 4, 5 and 6 | pass |
| 4 | `acceptance 4`: start `1e2`, start `1e0`, end `6e0`, a file without bytes at the base, 4-2, 2-2 and 0-7 each give one rule 11 line; 0-6 gives none | pass |
| 5 | `acceptance 5`: a gap and an overlap each give one rule 12 line; 0-3 then 3-6, and 2-3 with 3-4 of a 6-byte file, give none | pass |
| 6 | `acceptance 6`: four overlapping row pairs of fragments `a.csv` and `B.csv` give one line `docs/f.md: rule 13: rows of inventory.d/B.csv and inventory.d/a.csv overlap` (byte order); adjacent spans give none | pass |
| 7 | `acceptance 7`: `--complete` names fragment `b.csv`; without a fragment, only the `doc` row without rows gives a line, not the `record` row or the copy | pass |
| 8 | `acceptance 8`: `joinInventory` on two fragments over two files, `docs/f.md` split across both, a claim `a, "b"` plus a line break: no line, rows in `files.csv` order (`docs/g.md` first) then `start`, `inventory.d/` gone, `auditProblems(..., true)` gives none | pass |
| 9 | `acceptance 9`: a temporary git repository with two `doc` files and a copy of the script; `node <copy> join` exits 1, prints exactly the expected lines in order, and leaves every file of the audit directory byte for byte, for: unknown class; last bytes uncovered; a gap between fragments; first bytes uncovered; a required file without rows; a span past the bytes (rule 11 only); no fragment; `notes.txt` and no fragment (rule 8 line, then the no-fragment line); rules 2, 3 and 14 at once; a rule 7 problem with a tiling problem; a rule 7 problem alone | pass |
| 10 | `T1-TEXT-INVENTORY-FRAME acceptance 6`: header line, and rows only when `inventory.d/` holds no regular file named `<name>.csv`. Mutation: `inventory.d/scratch.csv`, and after decision 2 `inventory.d/b<U+2028>.csv`, beside a scratch row in `inventory.csv` each fail it (`rowsBesideFragment: true`); a directory `x.csv` beside the row passes; all removed after. Its other assertions are unchanged | pass |
| 11 | DoD arm 3 `node eval/text-ablation/scripts/inventory.ts check` | exit 0, no output |
| 12 | DoD arm 1 `npm run typecheck` | exit 0 |

Guard sweep after the R3 decision 2 repair (each guard loosened, test file run, restored; all 46 mutants fail a test or DoD arm 3):

| Guard | Loosened form | Failing test |
|---|---|---|
| fragment is a regular file | `!e.isFile()` dropped | acceptance 1 |
| name is more than 4 characters and ends in `.csv` | `< 4`; length test dropped; suffix test dropped | acceptance 1 (each) |
| entries in byte order | sort dropped | acceptance 6 |
| fragment and `inventory.csv` header equal `INVENTORY_HEADER` | fragment header test dropped; length test dropped; field test dropped; `inventory.csv` compare by joined fields | acceptance 1 (first three), acceptance 2 |
| rule 5 empty `copy_of` | `row.copy_of` test dropped | acceptance 3 |
| rule 11 file at the base | `!blob` dropped | acceptance 4 |
| rule 11 decimal digits | start test dropped; end test dropped | acceptance 4 (each) |
| rule 11 `start < end` | `s > t` | acceptance 4 |
| rule 11 `end <= bytes` | `t >= bytes`; test dropped | acceptances 2-6, 8, 9; acceptance 4 |
| rule 4 lines | test dropped | acceptance 3 |
| rule 12 gap / overlap | `>=`; `<=`; sort dropped | acceptances 2, 5, 6, 8, 9; same; 5, 8 |
| rule 13 overlap | `<=` both sides; pair loop `j = i` | acceptances 6, 8; 2-6, 8, 9 |
| rule 9 | fragment test dropped; row test dropped | acceptances 2, 8; 1, 3-6, 8, 9 |
| rule 14 | `complete` always on; `copy_of`, `record`, row tests each dropped | acceptances 1-6, 8, 9; 7-9; 7-9; 8, 9 |
| join | no-fragment return; check lines before the no-fragment line dropped; tiling filter dropped; `first`, `gap`, `last` each dropped from the filter; tiling over all rows, not the rows that pass rule 11; rule 14 pass dropped; problem gate dropped; prior gate dropped; file order; start order; `rmSync` | acceptance 9 (first eleven), acceptance 8 (last three) |
| `check` | `join` branch dropped; prior problems not passed to `joinInventory` | acceptance 9 (each) |
| CLI | exit code always 0; `--complete` always on; `join` flag always on | acceptance 9; DoD arm 3 exits 1; DoD arm 3 exits 1 |

R3 decision 1 (block, 4 findings) repair: the fragment header compares length and each field; the name test is a length and suffix test, so U+2028 in a name passes; `join` reports the check, rule 3 and rule 14 problems together and refuses after a rule 1 or 7 problem; acceptances 8 and 9 run `command` and assert its exit code. The repaired tests fail on 5caec14f (acceptances 1, 8, 9) and pass on the repair.

R3 decision 2 (block, 4 findings) repair: `inventory.csv` uses the exact header compare too; the committed-data test counts only regular files named `<name>.csv`; `join` with no fragment prints the check lines first; acceptance 9 runs the CLI in a temporary repository and asserts the process exit status and stdout. The `command` function of decision 1 is gone, so the diff stays within the budget. The new tests fail on 5aea7440 (acceptances 2, 9) and pass on the repair.

equivalent: a `Number.isSafeInteger` test of rule 11 was left out. A digit string with `end <= bytes` is a safe integer, and `start < end` then makes `start` safe, so no input tells the two apart.
