---
id: T1-TEXT-CLASSIFY-04
title: "eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-04.csv classifies the claims of card-loop.md and migrate.md of the aidlc-loop skill at the audit base (issue 912, window 1, batch 4 of 10)"
status: merged
branch: T1-TEXT-CLASSIFY-04
worktree: D:\wt\AIDLC\T1-TEXT-CLASSIFY-04
plan_ref: plans/agent-text-audit.md#order-of-work
allow_paths:
  - eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-04.csv
  - specs/tasks/T1-TEXT-CLASSIFY-04.md
dod_command: npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check && git grep -q -E --untracked --all-match -e "^\.claude/skills/aidlc-loop/card-loop\.md,[0-9]+-[0-9]+,0," -e "^\.claude/skills/aidlc-loop/card-loop\.md,[0-9]+-[0-9]+,[0-9]+,6493," -e "^\.claude/skills/aidlc-loop/migrate\.md,[0-9]+-[0-9]+,0," -e "^\.claude/skills/aidlc-loop/migrate\.md,[0-9]+-[0-9]+,[0-9]+,2267," -- eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-04.csv
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-04.csv` shall hold the header line of `inventory.csv` and rows that tile, byte for byte, each span of section Batch in the blob at the base SHA of `eval/text-ablation/STATE.md`.
  - R2. Each row shall hold either one claim of issue 912 (one instruction or one statement of fact) or one maximal span that holds no claim, as class `markup` with evidence `none` and action `none`.
  - R3. Each claim row shall hold the class whose issue 912 definition the claim meets, with the evidence and an action that section Classes gives for that class.
  - R4. When a claim meets more than one class definition, its row shall hold the first of them in the order `stale`, `restates`, `enforceable`, `old-model`, `judgment`.
  - R5. The fragment shall hold one line for each row, the files in the order of section Batch and the rows of each file in `start` order.
acceptance:
  - 1. `node eval/text-ablation/scripts/inventory.ts check` exits 0 and the `git grep` arm exits 0. So the fragment starts with the header of `inventory.csv` (rule 8), `inventory.csv` holds no row (rule 9), and each row passes rules 2, 4, 5, 6 and 11. The rows of each file are contiguous (rule 12) and overlap no other fragment (rule 13). Each span of section Batch has a row that starts at its first byte and a row that ends at its end, so its rows tile it. [R1] [dod arm 3] [dod arm 4]
  - 2. Claims (reviewer-verified against the diff and the blob at the base, every row of the batch). Each claim row holds one instruction or one statement of fact; a sentence that holds two is two rows, split where the second begins. Each `markup` row holds no claim, and no two `markup` rows touch. Spans follow section Spans. [R2]
  - 3. Classes (reviewer-verified against the code, config and docs at the base, every claim row). The class meets its issue 912 definition, the evidence shows what section Classes asks for that class, and the action is one that section Classes allows. [R3]
  - 4. Tie-break (reviewer-verified). A row whose claim meets two class definitions holds the first class of the R4 order. [R4]
  - 5. Form (reviewer-verified against the diff). Every row lies in a span of section Batch, takes one line, and stands in the order of R5. [R5]
  - 6. Scope. `git diff origin/main...HEAD --stat` names only `eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-04.csv` and the card file, so `inventory.csv`, the agent-facing files and `src/` do not change. The typecheck is clean, and the test file passes with no line changed. [dod arm 1] [dod arm 2]
depends_on: [T0-TEXT-INVENTORY-FRAGMENTS]
budget: 200
tdd: false
sweep: "Main dcb588f5. files.csv rows of the batch, group skill: `.claude/skills/aidlc-loop/card-loop.md` 6493 bytes, units 71; `.claude/skills/aidlc-loop/migrate.md` 2267 bytes, units 22. Base 183f90d4 (eval/text-ablation/STATE.md); its blobs of these files are ASCII with LF line ends. No file of the batch changed on main after the base. T0-TEXT-INVENTORY-FRAGMENTS (todo, depends_on) makes `inventory.ts check` read `inventory.d/`: rule 8 header, rule 9 no row in inventory.csv while a fragment exists, rule 10 rules 2, 4, 5 and 6, rule 11 offsets, rule 12 contiguous rows that need not reach the start or end of a file, rule 13 no overlap between fragments. Because of rule 12, DoD arm 4 proves that each span of section Batch has a row that starts at its first byte and one that ends at its end. On 2026-12-09 `git grep -q -E --untracked --all-match` with those anchors exited 0 on a scratch fragment, tracked and untracked, and 1 when one anchor was wrong, in pwsh, cmd and Git Bash; the loop runs the DoD in pwsh (src/loop/card-runner.ts:350). The test of T0-TEXT-INVENTORY-FRAGMENTS R12 keeps `inventory.csv` at its bare header while a fragment exists, so this card changes no test. The plan asks for no changelog fragment."
forbid: [network, a change to an agent-facing file, a change under src/, a change to eval/text-ablation/inventory.csv, a row outside the spans of section Batch]
non_goals:
  - "phase 2 (issue 913): a check, a deletion, a rewrite or a test retirement for any row; each phase 2 card revalidates its rows against main"
  - "phases 3 and 4 (issue 914): the pre-registration, the conditions, the runs and the report"
  - "the join into `inventory.csv`, `check --complete` and the byte totals of `eval/text-ablation/STATE.md`: the last card of phase 1"
  - "a change to `eval/text-ablation/scripts/inventory.ts`, `files.csv`, `STATE.md` or the `units` count (issue 936)"
  - "rows of any span outside section Batch"
hygiene: "Window 1 of issue 912, batch 4 of 10, group skill. Read every file and every cited path at the base with `git cat-file blob`, never from the working tree; judge a claim against the code at the base, not main. A file added on main after the base cannot be evidence: rule 6 resolves `path:` and `check:` at the base. Compute offsets with a script written to a file outside the worktree, never fed to node on standard input (CLAUDE.md, Hard limits). Class `old-model` does not apply to text that only another tool loads; no file of window 1 is such text. Every added and deleted line of the fragment counts toward the budget, the header line included (lesson T0-FOLLOWUP-SECRET-CHECK); the card file does not count (docs/OPERATIONS.md, Budget count)."
---

# T1-TEXT-CLASSIFY-04

From issue 912, the agent-text audit, phase 1 steps 3 and 4. Window 1, batch 4 of 10: group `skill`. Plan: `plans/agent-text-audit.md`, Order of work step 3.

## Deliverable
`eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-04.csv` holds one row for each claim of the spans of section Batch. It also holds one `markup` row for each span that holds no claim. Each claim row has one class, typed evidence and an action. The card adds this one file, classifies only, and changes no agent-facing text.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check && git grep -q -E --untracked --all-match -e "^\.claude/skills/aidlc-loop/card-loop\.md,[0-9]+-[0-9]+,0," -e "^\.claude/skills/aidlc-loop/card-loop\.md,[0-9]+-[0-9]+,[0-9]+,6493," -e "^\.claude/skills/aidlc-loop/migrate\.md,[0-9]+-[0-9]+,0," -e "^\.claude/skills/aidlc-loop/migrate\.md,[0-9]+-[0-9]+,[0-9]+,2267," -- eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-04.csv
```
- Expected exit code: 0
- Assertion: the typecheck is clean, the test file passes, `check` prints no problem line, and `git grep` finds the first and the last row of every span of section Batch.

## Batch
| File | Group | Span: bytes (lines) | `units` | Markup spans | Rows (est.) |
|---|---|---|---|---|---|
| `.claude/skills/aidlc-loop/card-loop.md` | `skill` | whole file, 0 to 6493 (1 to 116) | 71 | 10 | 81 to 105 |
| `.claude/skills/aidlc-loop/migrate.md` | `skill` | whole file, 0 to 2267 (1 to 41) | 22 | 5 | 27 to 34 |
| Total | | | 93 | 15 | 108 to 139 |

A span runs from its first byte up to and not including its end. `Rows (est.)` runs from `units` plus the markup spans to four thirds of `units` plus the markup spans, because one sentence can hold several claims. `units` is approximate (issue 936). The estimate sizes the batch only, and no item compares the row count with `units`.

## Base
Every row describes the blob of its file at the base SHA of `eval/text-ablation/STATE.md`, `183f90d40667dae5b35f96d7533526250d279d18`. Read it with `git cat-file blob 183f90d4:<path>`, not from the working tree. `start` and `end` are byte offsets into that blob: `start` is the first byte of the row, and `end` is the byte after its last.

## Row form
- The first line of the fragment is the header line of `inventory.csv`: `file,lines,start,end,claim,class,evidence,action`.
- `file`: the path as in `files.csv`.
- `lines`: `<first>-<last>`, the 1-based lines of bytes `start` and `end - 1`, also when the two are equal (rule 4).
- `claim`: the claim in one line of plain words, with no line break. A `markup` row names what its span holds, for example `heading and blank line`.
- `class`, `evidence` and `action`: section Classes.
- Each field follows RFC 4180, as `toCsv` of the script writes it: a field with a comma or a quote is quoted, and its quotes are doubled.

## Spans
- A claim row starts at the first byte of the line that holds its claim, or where the row before it ends when that row ends on the same line. Indentation, a list marker, a quote marker and a table pipe before the claim belong to the claim row.
- A claim row ends after the white space that follows its claim, through the line end. When another claim starts on the same line, the row ends where that claim starts.
- A `markup` row covers each maximal run of bytes between claim rows. Blank lines, fence lines, frontmatter delimiters, table delimiter lines and thematic breaks are such bytes. So are a heading and a table header line that hold no claim.
- A heading or a table header line that holds an instruction or a fact is a claim row, and its `#` markers or pipes belong to it. For example, `## Probes (check exits before parsing; an error is not an empty result)` holds claims.
- A frontmatter line that only configures Claude Code (`name`, `tools`, `model`, `effort`) holds no claim. A `description` value holds claims.
- A line in a fenced block that states an instruction or a fact, such as a command with its comment, holds a claim. Other code holds none.

## Classes
The definitions are those of issue 912, taken from the owner's task. The evidence types are those of validator rule 6.

| Class | Evidence | Action |
|---|---|---|
| `restates` | `path:<file>[:<line>]` where the code, types, config or another doc says it | `delete` |
| `stale` | `path:` of what it contradicts; `absent:<path>` of a file it names; for a command or tool it names, `path:` of the file that defines the real ones | `delete`, or `fix` when the instruction is still needed |
| `enforceable` | `check:<file>` when a check already enforces it, else `proposed:<the check>` | `convert` |
| `old-model` | `proposed:<pattern>`, where the pattern is one of the nine of issue 912: think harder or less, written reasoning, generic re-check, standing delegation, token budget, all-caps emphasis, unscoped never, broad approval or stop condition, hard writing-style limit | `delete` or `rewrite` |
| `judgment` | `none` | `keep` when it is short and concrete, else `rewrite` |
| `markup` | `none` | `none` |

Tie-break (R4): test the claim against each definition as issue 912 writes it, then take the first class it meets in the order `stale`, `restates`, `enforceable`, `old-model`, `judgment`. The owner's task gives no order, and without one the lane and R3 can disagree on a class. A claim takes `check:` evidence only when `enforceable` is the class the order selects.

## Budget
- Row size: issue 912 cuts a batch at about 150 inventory rows (What to card). The high estimate of this batch is 139 rows (section Batch).
- Diff budget: 200 lines of the fragment, as the owner amended it on 2026-12-09 (`aidlc card amend`, main commit 4fcf63cd); it was 160. The card file does not count: a card's `budget` counts the added and deleted lines of its lane outside the card file (`docs/OPERATIONS.md`, Budget count).

## Attempt evidence
Attempt 3 repairs the 19 findings of R3 decision 2 and sweeps every row for the same defect classes. Attempt 4 repairs the 7 findings of R3 decision 3: six evidence citations, and the budget line now shows the recorded amendment to 200. Attempt 6 repairs the finding of R3 decision 5: row 77 cites `docs/plans/PLAN-aidlc-loop.md:224`, which states both the fifth-attempt limit and the reset through another session or card.

Citation sweep of attempt 6 (owner instruction of 2026-12-09). A script outside the worktree printed each `path:` and `absent:` token of the fragment with the cited line of the blob at base 183f90d4. Each claim was then compared with those lines.
- Rows checked: 166, every row with `path:` or `absent:` evidence. The other rows are `markup` with evidence `none`.
- Rows fixed: 48. A cited line held only part of the claim, or no line was named. The new evidence names each line that holds a part of the claim. The tokens are space-separated, because rule 6 takes one line for each token.
- Fixed CSV lines: 4, 6, 14, 15, 16, 18, 19, 20, 22, 23, 30, 31, 38, 44, 45, 46, 53, 54, 57, 58, 62, 63, 72, 75, 76, 77, 81, 89, 103, 104, 105, 110, 111, 116, 117, 119, 120, 121, 122, 124, 126, 127, 132, 134, 144, 151, 154, 159.
- Result: every cited path exists at the base, every cited line exists, and the cited lines together hold the claim. The one `absent:` path (task-loop) is absent at the base.

| Item | Proof | Result |
|---|---|---|
| 1 | `node eval/text-ablation/scripts/inventory.ts check` and the `git grep` arm of the DoD | exit 0 |
| 2 | Reviewer check. Rows that held two or three claims are split at the start of each later claim: lines 9, 13, 31, 51, 74, 78, 86, 98, 99, 106, 113 and 114 of card-loop.md. | sweep: no row holds a second instruction or fact |
| 3 | Reviewer check. Evidence names each line that states a part of the claim; the attempt 6 citation sweep above checked all 166 cited rows against the base. | `check` rule 6 resolves each `path:` at the base; sweep: 48 rows fixed, none left |
| 4 | Reviewer check. Former judgment rows that a source restates are `restates`: directive.ts:3, run-driver.ts:82, OPERATIONS.md:927. The 150-line rule restates implementer.md:21. The PREPARE record row restates PLAN-aidlc-loop.md. | no `judgment` row is left |
| 5 | Reviewer check. Each split row keeps `start` order, and `check` rules 4, 11 and 12 pass. | exit 0 |
| 6 | `git diff origin/main...HEAD --stat` names the fragment and this card only. The typecheck and `tests/surface/text-inventory.test.ts` pass. | 182 lines of the 200 budget |

Input forms the repair handles: a split marker that is absent from its row stops the offset script before it writes, and a split cut always lies inside the row it splits. The attempt 6 edit script changes only the evidence field, and it stops when a target row has no `path:` or `absent:` evidence, so spans and claims stay unchanged. Guard sweep: the card adds no code guard (`tdd: false`).

## PR summary
### What
The fragment classifies each claim of card-loop.md and migrate.md at the audit base. It holds 181 rows.

### Why / Intent
Issue 912 phase 1 needs one classified row for each claim. Phase 2 cards then act on the rows.

### How / Behaviour
Each row holds one claim, with its byte span, class, evidence and action. Spans tile each file.

### System impact
The card adds one data file. No code, test or agent-facing text changes.

### Security
Not applicable: the change holds only classification data and no secret.

### Tests and review
The DoD runs the typecheck, the inventory test and `inventory.ts check`. R3 reviews each row. A sweep checked each cited line against the base.

### Risk
Low. A wrong class misdirects one phase 2 card, and that card revalidates its rows.

### Ownership
The agent-text audit of issue 912 owns the fragment.

### Docs
Not applicable: the plan asks for no doc or changelog change.
