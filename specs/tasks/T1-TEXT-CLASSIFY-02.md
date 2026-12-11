---
id: T1-TEXT-CLASSIFY-02
title: "eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-02.csv classifies the claims of CLAUDE.md lines 115 to 198 at the audit base (issue 912, window 1, batch 2 of 10)"
status: merged
branch: T1-TEXT-CLASSIFY-02
worktree: D:\wt\AIDLC\T1-TEXT-CLASSIFY-02
plan_ref: plans/agent-text-audit.md#order-of-work
allow_paths:
  - eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-02.csv
  - specs/tasks/T1-TEXT-CLASSIFY-02.md
dod_command: npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check && git grep -q -E --untracked --all-match -e "^CLAUDE\.md,[0-9]+-[0-9]+,6663," -e "^CLAUDE\.md,[0-9]+-[0-9]+,[0-9]+,11657," -- eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-02.csv
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-02.csv` shall hold the header line of `inventory.csv` and rows that tile, byte for byte, each span of section Batch in the blob at the base SHA of `eval/text-ablation/STATE.md`.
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
  - 6. Scope. `git diff origin/main...HEAD --stat` names only `eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-02.csv` and the card file, so `inventory.csv`, the agent-facing files and `src/` do not change. The typecheck is clean, and the test file passes with no line changed. [dod arm 1] [dod arm 2]
depends_on: [T0-TEXT-INVENTORY-FRAGMENTS]
budget: 160
tdd: false
sweep: "Main dcb588f5. files.csv rows of the batch, group instruction: `CLAUDE.md` 11657 bytes, units 53 in bytes 6663 to 11657 (segment of that span). Base 183f90d4 (eval/text-ablation/STATE.md); its blobs of these files are ASCII with LF line ends. Changed on main after the base, so rows describe the base blob: `CLAUDE.md`. `CLAUDE.md` is cut at byte 6663, the start of line 115 at the base: line 114 ends a claim, and lines 115 to 117 are a blank line, the heading `## AI-native SDLC (aidlc)` and a blank line. Its two spans are batches 1 and 2. T0-TEXT-INVENTORY-FRAGMENTS (todo, depends_on) makes `inventory.ts check` read `inventory.d/`: rule 8 header, rule 9 no row in inventory.csv while a fragment exists, rule 10 rules 2, 4, 5 and 6, rule 11 offsets, rule 12 contiguous rows that need not reach the start or end of a file, rule 13 no overlap between fragments. Because of rule 12, DoD arm 4 proves that each span of section Batch has a row that starts at its first byte and one that ends at its end. On 2026-12-09 `git grep -q -E --untracked --all-match` with those anchors exited 0 on a scratch fragment, tracked and untracked, and 1 when one anchor was wrong, in pwsh, cmd and Git Bash; the loop runs the DoD in pwsh (src/loop/card-runner.ts:350). The test of T0-TEXT-INVENTORY-FRAGMENTS R12 keeps `inventory.csv` at its bare header while a fragment exists, so this card changes no test. The plan asks for no changelog fragment."
forbid: [network, a change to an agent-facing file, a change under src/, a change to eval/text-ablation/inventory.csv, a row outside the spans of section Batch]
non_goals:
  - "phase 2 (issue 913): a check, a deletion, a rewrite or a test retirement for any row; each phase 2 card revalidates its rows against main"
  - "phases 3 and 4 (issue 914): the pre-registration, the conditions, the runs and the report"
  - "the join into `inventory.csv`, `check --complete` and the byte totals of `eval/text-ablation/STATE.md`: the last card of phase 1"
  - "a change to `eval/text-ablation/scripts/inventory.ts`, `files.csv`, `STATE.md` or the `units` count (issue 936)"
  - "rows of any span outside section Batch"
  - "rows of `templates/CLAUDE.aidlc.md`, whose text equals this span from line 115 on: a later batch of ruling D2"
hygiene: "Window 1 of issue 912, batch 2 of 10, group instruction. Read every file and every cited path at the base with `git cat-file blob`, never from the working tree; judge a claim against the code at the base, not main. A file added on main after the base cannot be evidence: rule 6 resolves `path:` and `check:` at the base. Compute offsets with a script written to a file outside the worktree, never fed to node on standard input (CLAUDE.md, Hard limits). Class `old-model` does not apply to text that only another tool loads; no file of window 1 is such text. Every added and deleted line of the fragment counts toward the budget, the header line included (lesson T0-FOLLOWUP-SECRET-CHECK); the card file does not count (docs/OPERATIONS.md, Budget count)."
---

# T1-TEXT-CLASSIFY-02

From issue 912, the agent-text audit, phase 1 steps 3 and 4. Window 1, batch 2 of 10: group `instruction`. Plan: `plans/agent-text-audit.md`, Order of work step 3.

## Deliverable
`eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-02.csv` holds one row for each claim of the spans of section Batch. It also holds one `markup` row for each span that holds no claim. Each claim row has one class, typed evidence and an action. The card adds this one file, classifies only, and changes no agent-facing text.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check && git grep -q -E --untracked --all-match -e "^CLAUDE\.md,[0-9]+-[0-9]+,6663," -e "^CLAUDE\.md,[0-9]+-[0-9]+,[0-9]+,11657," -- eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-02.csv
```
- Expected exit code: 0
- Assertion: the typecheck is clean, the test file passes, `check` prints no problem line, and `git grep` finds the first and the last row of every span of section Batch.

## Batch
| File | Group | Span: bytes (lines) | `units` | Markup spans | Rows (est.) |
|---|---|---|---|---|---|
| `CLAUDE.md` | `instruction` | 6663 to 11657 (115 to 198) | 53 | 9 | 62 to 80 |

A span runs from its first byte up to and not including its end. `Rows (est.)` runs from `units` plus the markup spans to four thirds of `units` plus the markup spans, because one sentence can hold several claims. `units` is approximate (issue 936). The estimate sizes the batch only, and no item compares the row count with `units`. `CLAUDE.md` is cut at byte 6663, the start of line 115: the claim row of line 114 ends batch 1, and the markup row of lines 115 to 117 starts batch 2.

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
- Row size: issue 912 cuts a batch at about 150 inventory rows (What to card). The high estimate of this batch is 80 rows (section Batch).
- Diff budget: 160 lines of the fragment, the header line and up to about 150 rows with a margin. The card file does not count: a card's `budget` counts the added and deleted lines of its lane outside the card file (`docs/OPERATIONS.md`, Budget count).

## PR summary
### What
This change adds `eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-02.csv`. It classifies the claims of `CLAUDE.md` bytes 6663 to 11657 at base 183f90d4.

### Why / Intent
Issue 912, phase 1, needs every claim of the agent-facing text classified. This card is window 1, batch 2 of 10.

### How / Behaviour
The fragment holds the header and 94 rows: 85 claim rows and 9 `markup` rows. The claim rows are 69 `restates`, 8 `judgment`, 5 `enforceable`, 1 `stale` and 2 `old-model`.

### System impact
No code, test or agent-facing text changes. `inventory.ts check` reads the new fragment.

### Security
No secret, credential or network access is involved.

### Tests and review
The DoD runs the typecheck, `tests/surface/text-inventory.test.ts`, `inventory.ts check` and a `git grep` for the first and last row. R3 verifies the classes against the base.

### Risk
Low. A wrong class affects only the phase 2 work on that row, and each phase 2 card revalidates its rows.

### Ownership
The agent-text audit lane of issue 912 owns this file.

### Docs
No doc changes. The plan asks for no changelog fragment.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node eval/text-ablation/scripts/inventory.ts check` and the `git grep` arm of the DoD | exit 0, no problem line; the first row starts at 6663, the last row ends at 11657 |
| 2 | Each row checked against its span of the base blob; a claim is split where a second instruction or fact begins | 85 claim rows, 9 `markup` rows, no two `markup` rows touch |
| 3 | Each cited `path:<file>:<line>` read at base 183f90d4 with `git cat-file blob` | each cited line holds the cited text |
| 4 | Order `stale`, `restates`, `enforceable`, `old-model`, `judgment` applied to each claim | the first matching class is taken |
| 5 | Rows generated in `start` order by one script outside the worktree | one line a row, 95 lines with the header |
| 6 | `git diff origin/main...HEAD --stat`; the DoD typecheck and test arms | only the fragment and the card file; typecheck clean, test file passes |

Guard sweep: none. The card adds data rows only, and `tdd: false`.

Repair after R3 decision 1 (10 findings): five rows split (state and gitignore, board view and truth, cards validate and check-cards, orch and its skill, script file and run). The monitor row became `stale`, the lint row `enforceable`, the fabricate row `old-model`, and the review-ruling and delegation rows `restates`. The same sweep split two more rows: the DoD row and the fan-out row.

Repair after R3 decision 2 (3 findings): the configured-gates row cites CHANGELOG.md:29, the follow-up-issue row cites specs/card-continuation.md:30, and the secrets row is split at "or commit". A sweep of the other `judgment` rows against CHANGELOG.md, changelog.d/ and specs/ at the base moved two more rows to `restates`: run-locally (specs/tasks/T1-EFF-AGENTS-DOD.md:26) and one term per thing (specs/tasks/T0-STE-WRITING-RULE.md:49).

Repair after R3 decision 3 (1 finding): the 25-word row is `restates`, citing specs/tasks/T0-STE-WRITING-RULE.md:48-49. A sweep of the remaining `judgment`, `enforceable` and `old-model` rows against specs/, CHANGELOG.md, changelog.d/, intent/ and docs/ at the base found no other restatement.
