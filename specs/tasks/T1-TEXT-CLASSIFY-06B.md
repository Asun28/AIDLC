---
id: T1-TEXT-CLASSIFY-06B
title: "eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-06B.csv classifies the claims of the tdd skill at the audit base (issue 912, window 1, batch 6B, recut of batch 6)"
status: merged
branch: T1-TEXT-CLASSIFY-06B
worktree: D:\wt\AIDLC\T1-TEXT-CLASSIFY-06B
plan_ref: plans/agent-text-audit.md#order-of-work
allow_paths:
  - eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-06B.csv
  - specs/tasks/T1-TEXT-CLASSIFY-06B.md
dod_command: npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check && git grep -q -E --untracked --all-match -e "^\.claude/skills/tdd/SKILL\.md,[0-9]+-[0-9]+,0," -e "^\.claude/skills/tdd/SKILL\.md,[0-9]+-[0-9]+,[0-9]+,3461," -- eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-06B.csv
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-06B.csv` shall hold the header line of `inventory.csv` and rows that tile, byte for byte, each span of section Batch in the blob at the base SHA of `eval/text-ablation/STATE.md`.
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
  - 6. Scope. `git diff origin/main...HEAD --stat` names only `eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-06B.csv` and the card file, so `inventory.csv`, the agent-facing files and `src/` do not change. The typecheck is clean, and the test file passes with no line changed. [dod arm 1] [dod arm 2]
depends_on: [T0-TEXT-INVENTORY-FRAGMENTS]
budget: 90
tdd: false
sweep: "Main d28747f2. files.csv rows of the batch, group skill: `.claude/skills/tdd/SKILL.md` 3461 bytes, units 33. Base 183f90d4 (eval/text-ablation/STATE.md); its blobs of these files are ASCII with LF line ends. No file of the batch changed on main after the base. Recut on 2026-12-11 from T1-TEXT-CLASSIFY-06, which the orch ledger held on 2026-12-09: fragments 03, 04 and 05 on main hold 171, 181 and 181 rows, and their cards estimated at most 140, 139 and 133. T0-TEXT-INVENTORY-FRAGMENTS (merged, depends_on) makes `inventory.ts check` read `inventory.d/`: rule 8 header, rule 9 no row in inventory.csv while a fragment exists, rule 10 rules 2, 4, 5 and 6, rule 11 offsets, rule 12 contiguous rows that need not reach the start or end of a file, rule 13 no overlap between fragments. Because of rule 12, DoD arm 4 proves that each span of section Batch has a row that starts at its first byte and one that ends at its end. On 2026-12-09 `git grep -q -E --untracked --all-match` with such anchors exited 0 on a scratch fragment, tracked and untracked, and 1 when one anchor was wrong, in pwsh, cmd and Git Bash; the loop runs the DoD in pwsh (src/loop/card-runner.ts:237). On 2026-12-11 a scratch fragment of one markup row per span of this card passed `inventory.ts check` beside fragments 03 to 05 and the scratch fragments of the other recut cards, and the `git grep` arm of this card exited 0 on it. The test of T0-TEXT-INVENTORY-FRAGMENTS R12 keeps `inventory.csv` at its bare header while a fragment exists, so this card changes no test. The plan asks for no changelog fragment."
forbid: [network, a change to an agent-facing file, a change under src/, a change to eval/text-ablation/inventory.csv, a row outside the spans of section Batch]
non_goals:
  - "phase 2 (issue 913): a check, a deletion, a rewrite or a test retirement for any row; each phase 2 card revalidates its rows against main"
  - "phases 3 and 4 (issue 914): the pre-registration, the conditions, the runs and the report"
  - "the join into `inventory.csv`, `check --complete` and the byte totals of `eval/text-ablation/STATE.md`: the last card of phase 1"
  - "a change to `eval/text-ablation/scripts/inventory.ts`, `files.csv`, `STATE.md` or the `units` count (issue 936)"
  - "rows of any span outside section Batch, among them the spans of T1-TEXT-CLASSIFY-06A"
  - "the rows of issues 982 and 962 in fragments 04 and 05: this card adds one inventory file and changes no other"
hygiene: "Window 1 of issue 912, batch 6B, group skill: card 2 of 2 that replace T1-TEXT-CLASSIFY-06 (batch 6), with T1-TEXT-CLASSIFY-06A. Read every file and every cited path at the base with `git cat-file blob`, never from the working tree; judge a claim against the code at the base, not main. A file added on main after the base cannot be evidence: rule 6 resolves `path:` and `check:` at the base. Compute offsets with a script written to a file outside the worktree, never fed to node on standard input (CLAUDE.md, Hard limits). Class `old-model` does not apply to text that only another tool loads; no file of window 1 is such text. Every added and deleted line of the fragment counts toward the budget, the header line included (lesson T0-FOLLOWUP-SECRET-CHECK); the card file does not count (docs/OPERATIONS.md, Budget count). Before the first R3, read every row against its source at the base (lesson T1-BUG-PROPERTY-INDEX): split a sentence that holds two claims (issue 962, F1), test a `judgment` claim against `enforceable` (issue 962, F36), cite for `restates` the lines that state the whole claim (issue 982), and grep the base `docs/plans/` for a claim before choosing `judgment` (lesson T1-TEXT-CLASSIFY-03)."
---

# T1-TEXT-CLASSIFY-06B

From issue 912, the agent-text audit, phase 1 steps 3 and 4. Window 1, batch 6B: group `skill`. Plan: `plans/agent-text-audit.md`, Order of work step 3. Batches 6A and 6B replace batch 6 (T1-TEXT-CLASSIFY-06), recut on 2026-12-11 so that each high estimate stays under the cap of about 150 rows.

## Deliverable
`eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-06B.csv` holds one row for each claim of the spans of section Batch. It also holds one `markup` row for each span that holds no claim. Each claim row has one class, typed evidence and an action. The card adds this one file, classifies only, and changes no agent-facing text.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check && git grep -q -E --untracked --all-match -e "^\.claude/skills/tdd/SKILL\.md,[0-9]+-[0-9]+,0," -e "^\.claude/skills/tdd/SKILL\.md,[0-9]+-[0-9]+,[0-9]+,3461," -- eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-06B.csv
```
- Expected exit code: 0
- Assertion: the typecheck is clean, the test file passes, `check` prints no problem line, and `git grep` finds the first and the last row of every span of section Batch.

## Batch
| File | Group | Span: bytes (lines) | `units` | Markup spans | Rows (est.) |
|---|---|---|---|---|---|
| `.claude/skills/tdd/SKILL.md` | `skill` | whole file, 0 to 3461 (1 to 72) | 33 | 9 | 71 to 85 |

A span runs from its first byte up to and not including its end. `Rows (est.)` runs from an expected count to a high count. Each count is the markup spans plus the larger of two claim-row counts, one from `units` and one from bytes. The expected count takes 1.77 claim rows per unit or 17.9 per 1,000 bytes: fragments 03 to 05 on main hold 482 claim rows for 272 units and 26,895 bytes. The high count takes their highest file ratios: 2.29 per unit (`.claude/skills/diagnose/SKILL.md`, 64 claim rows for 28 units) or 20.9 per 1,000 bytes (`.claude/skills/aidlc-loop/card-loop.md`, 136 claim rows for 6,493 bytes). For batches 3 to 5, with their markup spans counted the same way (15, 15 and 21), the expected counts are 188, 182 and 188 rows, and their fragments hold 171, 181 and 181. The markup-span count of a file is the number of runs of blank, heading, fence, frontmatter-delimiter, configuration-key, table-delimiter and thematic-break lines. `units` is approximate (issue 936). The estimate sizes the batch only, and no item compares the row count with `units`.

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
- Row size: issue 912 cuts a batch at about 150 inventory rows (What to card). The high estimate of this batch is 85 rows (section Batch).
- Diff budget: 90 lines of the fragment: the header line and the high estimate, rounded up to the next 10. Fragments 03 to 05 hold 172, 182 and 182 lines for 94, 93 and 85 units, 1.97 lines per unit; this rule gives them 240, 230 and 230. The card file does not count: a card's `budget` counts the added and deleted lines of its lane outside the card file (`docs/OPERATIONS.md`, Budget count).

## PR summary
### What
This change adds `eval/text-ablation/inventory.d/T1-TEXT-CLASSIFY-06B.csv`. It classifies the claims of `.claude/skills/tdd/SKILL.md` at base 183f90d4.

### Why / Intent
Issue 912, phase 1, needs every claim of the agent-facing text classified. This card is window 1, batch 6B, the second of two cards that replace batch 6.

### How / Behaviour
The fragment holds the header and 83 rows: 74 claim rows and 9 `markup` rows. The claim rows are 36 `restates`, 34 `judgment`, 1 `enforceable` and 3 `stale`.
The `stale` rows are the card-loop.md delta list, the `never Date.now()` rule and the RED receipt command without `--outcome`.

### System impact
No code, test or agent-facing text changes. `inventory.ts check` reads the new fragment.
CLI/API/state compatibility: Not applicable: no command, option, exit code, key or record changes.
Performance and resource lifetime: Not applicable: the change adds one data file.
Concurrency and locking: Not applicable: no lock changes.

### Security
Permissions and trust boundaries: Not applicable: no new path runs.
Untrusted input: Not applicable: no new input.
Secrets and personal data: Not applicable: the file holds no secret or personal data.
Dependency changes: Not applicable: no package changes.

### Tests and review
The DoD runs the typecheck, `tests/surface/text-inventory.test.ts`, `inventory.ts check` and a `git grep` for the first and last row of the file.
Failure cases: Not applicable: the card adds no code path.
Evidence and verification limits: the DoD passed on Windows in the lane worktree. R3 verifies the classes against the base.

### Risk
Low. A wrong class affects only the phase 2 work on that row, and each phase 2 card revalidates its rows.
Failure and detection: `inventory.ts check` exits 1 and names the rule for a malformed row.
Rollback and state recovery: revert the commit. The change leaves no state.

### Ownership
The agent-text audit lane of issue 912 owns this file.

### Docs
Not applicable: the plan asks for no doc change and no changelog fragment.

## Attempt evidence
| Item | Proof | Result |
|---|---|---|
| 1 | `node eval/text-ablation/scripts/inventory.ts check` and the `git grep` arm of the DoD | exit 0, no problem line; a row starts at 0 and a row ends at 3461 |
| 2 | Each row read against its span of the base blob; a claim is split where a second instruction or fact begins | 74 claim rows, 9 `markup` rows, no two `markup` rows touch |
| 3 | Each cited `path:<file>:<line>` read at base 183f90d4 with `git cat-file blob`; specs/, CHANGELOG.md, changelog.d/, intent/ and docs/ searched before `judgment` | each cited line holds the cited text |
| 4 | Order `stale`, `restates`, `enforceable`, `old-model`, `judgment` applied to each claim | the first matching class is taken; the Guards rows, pinned by tests/surface/guard-sweep.test.ts, restate specs/tasks/T0-GUARD-SWEEP.md first |
| 5 | Rows generated in `start` order by one script outside the worktree | one line a row, 84 lines with the header |
| 6 | `git diff origin/main...HEAD --stat`; the DoD typecheck and test arms | only the fragment and the card file; typecheck clean, 23 tests pass |

Guard sweep: none. The card adds data rows only, and `tdd: false`.

Repair after R3 decision 1 (7 findings): the card-loop.md delta list is four rows, and only the never-weaken row is `stale`. The missing-seam row and the wrong-test row are each split in two. The new-units, right-reason and vertical-slice rows are `restates` on the cited spec lines. The no-conditional-mock row is `enforceable` with a proposed syntax-tree check. The GREEN row is also split at `inside allow_paths`, which restates `.claude/agents/implementer.md:20`.

Repair after R3 decision 2 (1 finding): the one-slice-per-cycle row is `restates` on `specs/tasks/T0-CLAUDE-MD-REUSE.md:61`, as the vertical-slice row is.
