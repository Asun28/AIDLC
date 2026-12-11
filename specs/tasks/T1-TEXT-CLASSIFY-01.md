---
id: T1-TEXT-CLASSIFY-01
title: "eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-01.csv classifies the claims of CLAUDE.md lines 1 to 114 at the audit base (issue 912, window 1, batch 1 of 10)"
status: merged
branch: T1-TEXT-CLASSIFY-01
worktree: D:\wt\AIDLC\T1-TEXT-CLASSIFY-01
plan_ref: plans/agent-text-audit.md#order-of-work
allow_paths:
  - eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-01.csv
  - specs/tasks/T1-TEXT-CLASSIFY-01.md
dod_command: npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check && git grep -q -E --untracked --all-match -e "^CLAUDE\.md,[0-9]+-[0-9]+,0," -e "^CLAUDE\.md,[0-9]+-[0-9]+,[0-9]+,6663," -- eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-01.csv
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-01.csv` shall hold the header line of `inventory.csv` and rows that tile, byte for byte, each span of section Batch in the blob at the base SHA of `eval/text-ablation/STATE.md`.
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
  - 6. Scope. `git diff origin/main...HEAD --stat` names only `eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-01.csv` and the card file, so `inventory.csv`, the agent-facing files and `src/` do not change. The typecheck is clean, and the test file passes with no line changed. [dod arm 1] [dod arm 2]
depends_on: [T0-TEXT-INVENTORY-FRAGMENTS]
budget: 160
tdd: false
sweep: "Main dcb588f5. files.csv rows of the batch, group instruction: `CLAUDE.md` 11657 bytes, units 49 in bytes 0 to 6663 (segment of that span). Base 183f90d4 (eval/text-ablation/STATE.md); its blobs of these files are ASCII with LF line ends. Changed on main after the base, so rows describe the base blob: `CLAUDE.md`. `CLAUDE.md` is cut at byte 6663, the start of line 115 at the base: line 114 ends a claim, and lines 115 to 117 are a blank line, the heading `## AI-native SDLC (aidlc)` and a blank line. Its two spans are batches 1 and 2. T0-TEXT-INVENTORY-FRAGMENTS (todo, depends_on) makes `inventory.ts check` read `inventory.d/`: rule 8 header, rule 9 no row in inventory.csv while a fragment exists, rule 10 rules 2, 4, 5 and 6, rule 11 offsets, rule 12 contiguous rows that need not reach the start or end of a file, rule 13 no overlap between fragments. Because of rule 12, DoD arm 4 proves that each span of section Batch has a row that starts at its first byte and one that ends at its end. On 2026-12-09 `git grep -q -E --untracked --all-match` with those anchors exited 0 on a scratch fragment, tracked and untracked, and 1 when one anchor was wrong, in pwsh, cmd and Git Bash; the loop runs the DoD in pwsh (src/loop/card-runner.ts:350). The test of T0-TEXT-INVENTORY-FRAGMENTS R12 keeps `inventory.csv` at its bare header while a fragment exists, so this card changes no test. The plan asks for no changelog fragment."
forbid: [network, a change to an agent-facing file, a change under src/, a change to eval/text-ablation/inventory.csv, a row outside the spans of section Batch]
non_goals:
  - "phase 2 (issue 913): a check, a deletion, a rewrite or a test retirement for any row; each phase 2 card revalidates its rows against main"
  - "phases 3 and 4 (issue 914): the pre-registration, the conditions, the runs and the report"
  - "the join into `inventory.csv`, `check --complete` and the byte totals of `eval/text-ablation/STATE.md`: the last card of phase 1"
  - "a change to `eval/text-ablation/scripts/inventory.ts`, `files.csv`, `STATE.md` or the `units` count (issue 936)"
  - "rows of any span outside section Batch"
hygiene: "Window 1 of issue 912, batch 1 of 10, group instruction. Read every file and every cited path at the base with `git cat-file blob`, never from the working tree; judge a claim against the code at the base, not main. A file added on main after the base cannot be evidence: rule 6 resolves `path:` and `check:` at the base. Compute offsets with a script written to a file outside the worktree, never fed to node on standard input (CLAUDE.md, Hard limits). Class `old-model` does not apply to text that only another tool loads; no file of window 1 is such text. Every added and deleted line of the fragment counts toward the budget, the header line included (lesson T0-FOLLOWUP-SECRET-CHECK); the card file does not count (docs/OPERATIONS.md, Budget count)."
---

# T1-TEXT-CLASSIFY-01

From issue 912, the agent-text audit, phase 1 steps 3 and 4. Window 1, batch 1 of 10: group `instruction`. Plan: `plans/agent-text-audit.md`, Order of work step 3.

## Deliverable
`eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-01.csv` holds one row for each claim of the spans of section Batch. It also holds one `markup` row for each span that holds no claim. Each claim row has one class, typed evidence and an action. The card adds this one file, classifies only, and changes no agent-facing text.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check && git grep -q -E --untracked --all-match -e "^CLAUDE\.md,[0-9]+-[0-9]+,0," -e "^CLAUDE\.md,[0-9]+-[0-9]+,[0-9]+,6663," -- eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-01.csv
```
- Expected exit code: 0
- Assertion: the typecheck is clean, the test file passes, `check` prints no problem line, and `git grep` finds the first and the last row of every span of section Batch.

## Batch
| File | Group | Span: bytes (lines) | `units` | Markup spans | Rows (est.) |
|---|---|---|---|---|---|
| `CLAUDE.md` | `instruction` | 0 to 6663 (1 to 114) | 49 | 12 | 61 to 77 |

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
- Row size: issue 912 cuts a batch at about 150 inventory rows (What to card). The high estimate of this batch is 77 rows (section Batch).
- Diff budget: 160 lines of the fragment, the header line and up to about 150 rows with a margin. The card file does not count: a card's `budget` counts the added and deleted lines of its lane outside the card file (`docs/OPERATIONS.md`, Budget count).

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node eval/text-ablation/scripts/inventory.ts check` and the `git grep` arm of `dod_command` | exit 0, no problem line; grep exit 0 |
| 2 | Each row span printed from the base blob and read: one claim per row, markup rows hold no claim, no two markup rows touch | 112 rows for `CLAUDE.md` bytes 0 to 6663; R3 decision 1 splits applied (rows of lines 8, 18, 20, 42, 43, 62, 74, 88, 89, 96, 104 to 107, 109 to 110) |
| 3 | Each `path:` line printed from `git cat-file blob 183f90d4:<path>` and read against its claim | 77 restates, 10 stale, 3 enforceable (`proposed:`), 10 judgment, 12 markup; entry sweep before decision 4: the sources-directly row now stale (a fresh dist/ runs); R3 decision 3: the three entry-freshness rows now stale (unreadable src/ root selects dist/); R3 decision 2: classifyShipOutput and R2 rows now stale, edit-both row now restates; R3 decision 1: shared fixtures now restates, config-keys row now judgment, session-load row has path evidence |
| 4 | Each claim tested for `stale` first, then `restates`, then `enforceable` | stale: the sources-directly row, the three entry-freshness rows, the precedence list without CI WAIT, the dry-run sentinels, uniform classification, the unconditional R2 pass, the only static gate, every side effect injectable |
| 5 | Offsets computed by a script outside the worktree from `git cat-file blob 183f90d4:CLAUDE.md` | rows in `start` order, one line each |
| 6 | `git diff origin/main...HEAD --stat`; `npm run typecheck`; `node --test tests/surface/text-inventory.test.ts` | two files; fragment 113 lines, budget 160; see the DoD receipt |

Guard sweep: not applicable; the card adds data only and no guard.

## PR summary
### What
This change adds one inventory fragment. It classifies every claim of `CLAUDE.md` lines 1 to 114 at the audit base.

### Why / Intent
Issue 912 phase 1 needs claim rows for each agent-facing file. This is batch 1 of window 1.

### How / Behaviour
Each row gives a byte span, a claim, a class, evidence and an action. Markup rows cover the spans with no claim. Ten rows are stale: they contradict the code at the base.

### System impact
No code or agent-facing text changes. Only `eval/text-ablation/inventory.d/` gets a new file.

### Security
The change adds no secret, endpoint or permission.

### Tests and review
The DoD runs the typecheck, the inventory test, `inventory.ts check` and a `git grep` for the first and last rows. R3 checks the classes against the base.

### Risk
Low. A wrong class affects only the phase 2 plan, and phase 2 revalidates each row against main.

### Ownership
Card T1-TEXT-CLASSIFY-01, issue 912.

### Docs
Not applicable: the card changes no doc. The plan asks for no changelog fragment.
