---
id: T1-TEXT-INVENTORY-FRAME
title: "eval/text-ablation holds the audit base and baseline, the list of every agent-facing file with bytes, group, reach and claim-unit count, the empty inventory, and the validator that checks them"
status: todo
branch: T1-TEXT-INVENTORY-FRAME
worktree: D:\wt\AIDLC\T1-TEXT-INVENTORY-FRAME
plan_ref: plans/agent-text-audit.md#order-of-work
allow_paths:
  - eval/text-ablation/STATE.md
  - eval/text-ablation/files.csv
  - eval/text-ablation/inventory.csv
  - eval/text-ablation/scripts/inventory.ts
  - tests/surface/text-inventory.test.ts
  - specs/tasks/T1-TEXT-INVENTORY-FRAME.md
dod_command: npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check
dod_exit: 0
review_gate: codex {verdict:pass}
requirements:
  - R1. `eval/text-ablation/STATE.md` shall record the audit base SHA, the exit code and result line of `npm run check`, `npm run build` and `npm run bench -- --check` at that SHA, and one checklist line for each of the 21 phase steps.
  - R2. `eval/text-ablation/files.csv` shall hold exactly one row, with the columns `file`, `bytes`, `group`, `reach`, `evidence`, `copy_of` and `units`, for each file the scope table selects at the base SHA.
  - R3. The `bytes` of a row shall equal the size of that file's blob at the base SHA.
  - R4. The `group` of a row shall be the first group of the scope table whose rule the file meets, and its `reach` and `evidence` shall be those the reach table gives.
  - R5. When two in-scope files hold the same bytes at the base SHA, the row of the file the copy rule names as the copy shall hold the other file's path in `copy_of`.
  - R6. The `units` of a row shall equal what `segment` returns for that file's text at the base SHA, and shall be empty for a copy row and for a row of group `generated`.
  - R7. `eval/text-ablation/inventory.csv` shall hold the header line `file,lines,start,end,claim,class,evidence,action` and no row.
  - R8. `node eval/text-ablation/scripts/inventory.ts check` shall exit 1 with one line for each problem when a rule of section Validator fails, and exit 0 when none fails.
  - R9. `tests/surface/text-inventory.test.ts` shall fail when `CLAUDE.md`, a file under `.claude/` or a file under `templates/` holds the text `eval/text-ablation`.
  - R10. `tests/surface/text-inventory.test.ts` shall import `eval/text-ablation/scripts/inventory.ts`, so that `npm run typecheck` checks the script with no change to `tsconfig.test.json`.
  - R11. When a module imports `eval/text-ablation/scripts/inventory.ts`, the script shall run no command.
acceptance:
  - 1. `tests/surface/text-inventory.test.ts`, new file, groups. A fixture list of paths gives each path the group of the scope table, the first match winning, and a path no rule meets gives none; an instruction text that names `docs/a.md` and `specs/tasks/` puts `docs/a.md` in `referenced` and no card; `evals/README.md` in a text does not select the root `README.md`. RED before the script exists. [R2] [R4] [dod arm 2]
  - 2. Same file, reach. Each group gives the `reach` and the `evidence` of the reach table, a `SKILL.md` and another file of a skill directory apart, and a `referenced` row names its first naming file and line. [R4] [dod arm 2]
  - 3. Same file, copies. Two fixture files with equal bytes give `copy_of` on the one the copy rule names; unequal bytes give none. [R5] [dod arm 2]
  - 4. Same file, `segment`. One fixture text with frontmatter of two keys, a heading, a paragraph of two sentences, a list of three items, a fenced block and a table of two body rows gives 10 units, and an empty text gives 0. [R6] [dod arm 2]
  - 5. Same file, the row rules of section Validator on fixture rows. A gap, an overlap, a first row that does not start at 0, a last row that does not end at the file's bytes, an unknown `class`, an unknown `action`, a `lines` value that does not hold the span, and one invalid form of each evidence type each give one problem line that names the file and the rule; a tiling set with one valid form of each evidence type gives none. [R8] [dod arm 2]
  - 6. Same file, the committed data, read without git. `files.csv` parses; every `group` and `reach` is of its set; `file` values are unique; each `copy_of` names a row; `inventory.csv` is the header line of R7. [R2] [R4] [R5] [R7] [dod arm 2]
  - 7. Same file. `STATE.md` holds one base SHA of 40 hexadecimal characters, the three baseline lines of R1 each with an exit code, and 21 checklist lines in the form of section STATE.md. [R1] [dod arm 2]
  - 8. Same file. No file of the three places of R9 holds `eval/text-ablation`; the same function on a fixture text that holds it reports that file. [R9] [dod arm 2]
  - 9. `inventory.ts check` regenerates the discovery from git at the base SHA of `STATE.md` and exits 0 only when it equals `files.csv` byte for byte. Mutation table in the attempt evidence, each change made, the command run, the problem line recorded, then restored - a `bytes` value changed, a row removed, a `copy_of` cleared, a `units` value changed. [R2] [R3] [R5] [R6] [R8] [dod arm 3]
  - 10. Every file under `src/` that a producer pattern matches at the base SHA has a `generated` row whose `evidence` holds the first matching line of each pattern it meets; `check` proves it as part of item 9. [R4] [dod arm 3]
  - 11. Baseline (reviewer-verified against the attempt evidence) - the three result lines of `STATE.md` are the last result lines of the three commands run at the base SHA, pasted in the attempt evidence. [R1]
  - 12. The typecheck is clean and covers the script. Mutation in the attempt evidence - an unused local added to `eval/text-ablation/scripts/inventory.ts` makes `npm run typecheck` fail on that file, then restored; `git diff origin/main...HEAD --stat` names no `tsconfig.test.json`. [R10] [dod arm 1]
  - 13. Same file as item 1. The import of the script at the top of the test file runs no command - the test process prints no problem line and no usage text from the script, and it exits with the result of its tests. [R11] [dod arm 2]
depends_on: []
budget: 2000
tdd: true
sweep: "Planning sweep of 2026-12-08 on main at 8613d202; the lane repeats each search at its base SHA. No file named `AGENTS.md`, `GEMINI.md`, `CLAUDE.local.md`, `.cursorrules` or `copilot-instructions.md` is tracked, and `.claude/` holds no `rules`, `commands` or `output-styles` directory; `CLAUDE.md` exists only at the root. `.claude/skills/` holds 17 files (55,002 bytes) and `.claude/agents/` 6 (16,123 bytes). Producer patterns in `src/` - `additionalContext|permissionDecisionReason` in `src/hooks/index.ts` (:71, :75, :90); `\\[route\\]` in `src/core/router.ts` (:286); `narration` in `src/loop/card-runner.ts`, `src/loop/controller.ts`, `src/loop/release-runner.ts`, `src/cli/main.ts`, `src/core/review-policy.ts`, `src/audit/verifier.ts`, `src/review/repro.ts` and `src/loop/directive.ts`; `buildReviewPrompt|PERSPECTIVES` in `src/review/pre-review.ts` (:382, :397); `readLessons\\(` in `src/artifacts/lessons.ts`, `src/loop/card-runner.ts` and `src/loop/controller.ts`. `tsconfig.test.json` includes `src`, `tests`, `bench` and `scripts` only and stays unchanged, because `tsc` checks every file an included test imports. `tests/surface/check-tree.test.ts` asks a test that reads `src/` or `tests/` whole through `readdirSync` to be in `check:tree`; the new test reads `.claude/` and `templates/` and fixtures, so `package.json` does not change. `tests/surface/layers.test.ts` walks `src`, `tests`, `bench` and `scripts`, not `eval`. No CSV reader exists under `src/`, `tests/`, `bench/` or `scripts/`. `evals/` holds the definitions `aidlc evals run` reads; `eval/text-ablation/` is new and is the path the owner named. The pull-request CI checkout is shallow, so no test of the suite reads git history; only `inventory.ts check` in the DoD does. T1-BASELINE-HARNESS, which the owner deferred on 2026-11-24, lists `tsconfig.test.json`; this card does not, so `aidlc orch` finds the two disjoint."
forbid: [network, a change to an agent-facing file, a change under src/]
non_goals:
  - "classifying any claim; `inventory.csv` gets its rows from the classification batches"
  - "deleting, rewording or adding any agent-facing text"
  - "the pre-registration, the harness and any headless run"
  - "a claim-level decision on the files of group `record` or `template`, which waits for the owner's ruling D2 of the plan"
---

# T1-TEXT-INVENTORY-FRAME

## Deliverable
`eval/text-ablation/` holds the frame of the agent-text audit: the base SHA with the baseline results, one row for every agent-facing file with its bytes, group, reach and claim-unit count, an inventory file with its header, and a validator that every later inventory row must pass. The card classifies nothing and changes no agent-facing text. Plan: `plans/agent-text-audit.md`.

## Acceptance (DoD = command + exit code + assertion; paired with the closed `acceptance:` list)
```powershell
npm run typecheck && node --test tests/surface/text-inventory.test.ts && node eval/text-ablation/scripts/inventory.ts check
```
- Expected exit code: 0
- Assertion: the typecheck is clean, the new test file passes, and `check` prints no problem line.

## Base
The base SHA is `git merge-base origin/main HEAD` when the card run starts. Every size, group, copy and unit count is read from that commit with `git ls-tree` and `git cat-file`, never from the working tree, so a later base sync does not change the data.

## Scope table
A tracked file takes the first group whose rule it meets. A file no rule meets has no row.

| Order | Group | Rule |
|---|---|---|
| 1 | `instruction` | `CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md` or `GEMINI.md` at any depth; `.claude/CLAUDE.md`; a file under `.claude/rules/`, `.claude/commands/` or `.claude/output-styles/`; `.github/copilot-instructions.md`; `.cursorrules`; a file under `.cursor/rules/` |
| 2 | `skill` | a file under `.claude/skills/` |
| 3 | `agent` | a file under `.claude/agents/` |
| 4 | `generated` | a `.ts` file under `src/` that a producer pattern matches |
| 5 | `template` | a `.md` file under `templates/` |
| 6 | `referenced` | a `.md` file that a file of group 1, 2 or 3 names by its repository path, where the path is not preceded by a letter, a digit, `_`, `.`, `/` or `-` |
| 7 | `doc` | `docs/ARCHITECTURE.md`, `docs/OPERATIONS.md`, a `.md` file under `docs/adr/`, a `.md` file directly in `specs/` |
| 8 | `record` | a `.md` file under `specs/tasks/`, directly in `plans/` or `intent/`, or elsewhere under `docs/` |

Producer patterns, read as regular expressions over each `.ts` file under `src/`: `additionalContext|permissionDecisionReason`, `\[route\]`, `narration`, `buildReviewPrompt|PERSPECTIVES`, `readLessons\(`.

Copy rule: of two files with the same bytes, the one under `templates/` is the copy; when both or neither are under `templates/`, the path later in byte order is the copy.

## Reach table
The set of `reach` is `start`, `listing`, `on-demand`, `generated`, `opened`, `other-tool`, `never`.

| Group | `reach` | `evidence` |
|---|---|---|
| `instruction` | `start` for a root `CLAUDE.md`, `CLAUDE.local.md`, `.claude/CLAUDE.md` and a rule without `paths`; `on-demand` for a `CLAUDE.md` below the root and a rule with `paths`; `other-tool` for another tool's rule file and for an `AGENTS.md` beside or below a `CLAUDE.md` | `url:https://code.claude.com/docs/en/memory.md` |
| `skill` | `listing` for a `SKILL.md` (frontmatter at session start, body when the skill runs); `on-demand` for another file | `url:https://code.claude.com/docs/en/skills.md` |
| `agent` | `listing` (description at session start, body when the subagent runs) | `url:https://code.claude.com/docs/en/sub-agents.md` |
| `generated` | `generated` | one `path:<file>:<line>` for each producer pattern the file meets, at the first matching line, separated by one space |
| `referenced` | `opened` | `path:<naming file>:<line>` of the first reference, files in byte order |
| `template`, `doc`, `record` | `opened` | `none` |

Loading rules checked on 2026-12-08 for Claude Code 2.1.339 (the card forbids network, so they are given here): a root `CLAUDE.md`, `CLAUDE.local.md`, `.claude/CLAUDE.md` and rules without `paths` load at launch, and a `CLAUDE.md` below the working directory and a rule with `paths` load on demand (memory page); with a `CLAUDE.md` present Claude Code does not read `AGENTS.md` (memory page, section AGENTS.md); a skill's description is in the listing at launch, cut at 1,536 characters, and its body loads when the skill runs (skills page); a subagent's description is listed at launch and its body is its prompt when it runs (sub-agents page); a hook's `additionalContext` enters the context as a system reminder, at most 10,000 characters a string (`https://code.claude.com/docs/en/hooks.md`).

## Segment
`segment(text)` returns the count of claim units of a markdown text. A unit is one sentence of a paragraph or of a list item, one body row of a table, one frontmatter value, or one fenced block. A heading, a blank line, a fence line, a table header or rule line and a frontmatter delimiter are no unit. A sentence ends at `.`, `!` or `?` followed by white space and a capital letter, a backtick or an opening bracket, or at the end of its block. The count sizes the classification batches and is no claim list.

## Validator
`inventory.ts check` reads `STATE.md`, `files.csv` and `inventory.csv` and reports one line for each problem. The script runs a command only when it is the process entry point, in the form `scripts/install-smoke.ts:109` uses, so the import in the test file runs none.
1. `files.csv` equals, byte for byte, the discovery it regenerates from git at the base SHA of `STATE.md`.
2. Every `group`, `reach`, `class` and `action` is of its set. `class` is `restates`, `stale`, `enforceable`, `old-model`, `judgment` or `markup`; `action` is `delete`, `fix`, `convert`, `rewrite`, `keep` or `none`.
3. The rows of one file in `inventory.csv`, sorted by `start`, tile it: the first starts at 0, each next starts where the one before ends, and the last ends at the file's `bytes`.
4. `lines` of a row is the 1-based line range that holds its span.
5. A file with rows has a row in `files.csv` with an empty `copy_of`.
6. Every evidence value is typed. `path:<file>[:<line>]` names a file, and a line, that exist at the base SHA. `absent:<path>` names a path that does not exist there. `check:<file>` names a file that exists there. `url:<address>` starts with `https://`. `proposed:<text>` holds text. `none` stands alone.
7. `STATE.md` holds a base SHA that is an ancestor of `HEAD`, the three baseline lines and the 21 checklist lines.
The validator proves no more than these rules. Whether a claim is atomic and its class right is judged by the review of each classification batch.

## STATE.md
- Line `Base: <40 hex>`.
- Three lines `Baseline: <command> | exit <n> | <result line>`, for `npm run check`, `npm run build` and `npm run bench -- --check`. A command that fails at the base is recorded as it is and is not repaired.
- 21 checklist lines `- [ ] P<phase>.<step> <what the step delivers>`, one for each numbered step of the four phases of the owner's task (4, 7, 6 and 4 steps; plan appendix), with `[x]` on P1.1 and P1.2, which this card delivers.
- No prompt-audit file exists at `eval/text-ablation/prompt-audit.md`; `STATE.md` says so in one line.

## PR summary

### What
`eval/text-ablation/` holds the frame of the agent-text audit. It records the audit base with its baseline results, lists every agent-facing file, and adds a validator for later inventory rows.
Example: `node eval/text-ablation/scripts/inventory.ts check` prints nothing and exits 0. Before this change the file did not exist.

### Why / Intent
The plan `plans/agent-text-audit.md` needs one fixed base and one file list before any claim is classified (issues 912, 913 and 914 follow). A hand-made file list was not taken, because the validator must regenerate it from git and compare it byte for byte.

### How / Behaviour
Read `eval/text-ablation/scripts/inventory.ts`, then `tests/surface/text-inventory.test.ts`, then the data files. `discover` applies the scope table, the reach table and the copy rule to the files of a commit. `segment` counts claim units. `check` regenerates `files.csv` from the base SHA of `STATE.md` and applies the seven rules of the card's section Validator.
`STATE.md` holds the base SHA, three baseline lines and 21 checklist lines. `inventory.csv` holds only its header.

### System impact
Nothing under `src/` and no agent-facing file changes. The script runs only as an entry point or through the test import.
CLI/API/state compatibility: Not applicable: no command, option, exit code, configuration key or stored record of `aidlc` changes.
Performance and resource lifetime: `check` starts `git ls-tree`, one `git cat-file --batch` and a few `git cat-file` calls, and reads about 15 MB of blobs. It writes nothing.
Concurrency and locking: Not applicable: the script takes no lock and writes no file during `check`.

### Security
Permissions and trust boundaries: the script reads the local repository only. It starts git with an argument array and no shell.
Untrusted input: CSV and `STATE.md` content is parsed as data. A base SHA must match 40 hexadecimal characters before git sees it.
Secrets and personal data: Not applicable: the files hold paths, sizes and counts only.
Dependency changes: Not applicable: no package changes.

### Tests and review
`tests/surface/text-inventory.test.ts` tests groups, reach, copies, `segment` and each validator rule on fixtures, and the committed data without git. It also checks that no instruction file names `eval/text-ablation` and that the import runs no command.
Failure cases: each broken row rule, each invalid evidence form and an unparsable CSV give exactly one problem line in the fixture test.
Evidence and verification limits: the DoD result, the mutation tables and the guard sweep are in the card's Attempt evidence. The full suite runs in CI.

### Risk
Low: the change adds files under `eval/` and one test, and changes no product code.
Failure and detection: a later base that differs from `files.csv` makes `check` exit 1 with one line for each changed row.
Rollback and state recovery: revert the commit; no stored state changes.

### Ownership
Card T1-TEXT-INVENTORY-FRAME, plan `plans/agent-text-audit.md`.

### Docs
Not applicable: the card forbids a change to an agent-facing file, and no command or flag of `aidlc` changes.

## Attempt evidence

Base `183f90d40667dae5b35f96d7533526250d279d18` (`git merge-base origin/main HEAD` at the card start). RED: commit `594b1b56` holds the test file alone; `node --test tests/surface/text-inventory.test.ts` exits 1 with `ERR_MODULE_NOT_FOUND` for `eval/text-ablation/scripts/inventory.ts`.

| Item | Proof | Result |
|---|---|---|
| 1 | `acceptance 1` in `tests/surface/text-inventory.test.ts`: a fixture tree of 33 paths, each with its expected group or no row | RED at 594b1b56 (module not found), pass on the candidate |
| 2 | `acceptance 2`, same fixture: reach and evidence of each group; `docs/b.md` names `.claude/agents/a.md:2`, the first naming file in byte order; `.claude/AGENTS.md` is `other-tool`; a rule with `paths:` only in its body is `start` | pass |
| 3 | `acceptance 3`: `templates/REVIEW.md` and `templates/R.md` are copies of the non-template file; `docs/adr/2.md` is a copy of `docs/adr/1.md`; `specs/s.md` and `specs/t.md` have no `copy_of` | pass |
| 4 | `acceptance 4`: the card's fixture text gives 10 and an empty text 0; a second text gives 6 sentences; 45 more forms (fenced and indented code, code in and around blockquotes, tables with and without outer pipes, unequal cell counts, escaped pipes, tables ended by a following block or quote level, setext and ATX headings, hash-led paragraphs, thematic breaks, ordered and bullet lists, blockquotes and lazy continuation) each give their count | pass |
| 5 | `acceptance 5`: 19 broken cases each give exactly one line `docs/f.md: rule <n>: ...`; the tiling set with all six evidence types gives none; `readCsv` on an unclosed quote gives one line `files.csv: rule 1: does not parse: unclosed quote` | pass |
| 6 | `acceptance 6`: `files.csv` parses with `parseCsv`, 956 rows, sets, unique `file`, `copy_of` targets; `inventory.csv` is the header line | pass |
| 7 | `acceptance 7`: one `Base:` line, three `Baseline:` lines with exit codes, P1.1 to P4.4 with `[x]` on P1.1 and P1.2 | pass |
| 8 | `acceptance 8`: `CLAUDE.md`, `.claude/**` and `templates/**` read from the working tree hold no `eval/text-ablation`; the fixture `b.md` is reported | pass |
| 9 | Mutation table below, each change made, `check` run, output recorded, file restored | each mutation exits 1 with its problem lines and no stack trace; the restored data exits 0 |
| 10 | `check` regenerates the `generated` rows: 13 files under `src/` with `path:<file>:<line>` evidence per pattern (mutation rows "a generated row removed" and "an evidence line changed") | pass (DoD arm 3) |
| 11 | Baseline commands run in the worktree at `183f90d4` before any file of this card existed; output tails below | `npm run check` exit 0, `npm run build` exit 0, `npm run bench -- --check` exit 0 |
| 12 | `const unusedProbe = 1;` added in `segment`: `npm run typecheck` exit 1 with `eval/text-ablation/scripts/inventory.ts(134,9): error TS6133: 'unusedProbe' is declared but its value is never read.`; restored. `git diff origin/main...HEAD --stat` names no `tsconfig.test.json` | pass |
| 13 | `acceptance 13`: a child `node --no-warnings --input-type=module --eval "await import(<script url>)"` exits 0 with empty stdout and stderr; the DoD test run prints no line from the script | pass |

Baseline output tails at `183f90d4`:
- `npm run check`: exit 0; `ℹ tests 7875`, `ℹ suites 418`, `ℹ pass 7829`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 46`, `ℹ todo 0`, `ℹ duration_ms 709383.6411`.
- `npm run build`: exit 0; output `> aidlc@0.2.0 build`, `> node scripts/build.ts`, nothing after.
- `npm run bench -- --check`: exit 0; `bench: every count within its ceiling (6 journeys)`, then `bench: 1 ceilings can go down: npm run build && npm run bench -- --ratchet`.

Item 9 mutation table (`node eval/text-ablation/scripts/inventory.ts check` in the worktree, data restored after each row):

| Change | Command | Output |
|---|---|---|
| a bytes value changed (CLAUDE.md) | `node eval/text-ablation/scripts/inventory.ts check` | exit 1: files.csv: rule 1: CLAUDE.md: row is "CLAUDE.md,11658,instruction,start,url:https://code.claude.com/docs/en/memory.md,,102", the discovery gives "CLAUDE.md,11657,instruction,start,url:https://code.claude.com/docs/en/memory.md,,102" |
| a row removed (README.md) | `node eval/text-ablation/scripts/inventory.ts check` | exit 1: files.csv: rule 1: README.md: no row, the discovery gives "README.md,11702,referenced,opened,path:CLAUDE.md:181,,79" |
| a copy_of cleared (templates/REVIEW.md) | `node eval/text-ablation/scripts/inventory.ts check` | exit 1: files.csv: rule 1: templates/REVIEW.md: row is "templates/REVIEW.md,8959,template,opened,none,,", the discovery gives "templates/REVIEW.md,8959,template,opened,none,REVIEW.md," |
| a units value changed (CLAUDE.md) | `node eval/text-ablation/scripts/inventory.ts check` | exit 1: files.csv: rule 1: CLAUDE.md: row is "CLAUDE.md,11657,instruction,start,url:https://code.claude.com/docs/en/memory.md,,103", the discovery gives "CLAUDE.md,11657,instruction,start,url:https://code.claude.com/docs/en/memory.md,,102" |
| a generated row removed (src/core/router.ts) | `node eval/text-ablation/scripts/inventory.ts check` | exit 1: files.csv: rule 1: src/core/router.ts: no row, the discovery gives "src/core/router.ts,16560,generated,generated,path:src/core/router.ts:286,," |
| an evidence line changed (src/hooks/index.ts) | `node eval/text-ablation/scripts/inventory.ts check` | exit 1: files.csv: rule 1: src/hooks/index.ts: row is "src/hooks/index.ts,51153,generated,generated,path:src/hooks/index.ts:72,,", the discovery gives "src/hooks/index.ts,51153,generated,generated,path:src/hooks/index.ts:71,," |
| an unmatched quote (README.md) | `node eval/text-ablation/scripts/inventory.ts check` | exit 1: files.csv: rule 1: README.md: no row, the discovery gives "README.md,11702,referenced,opened,path:CLAUDE.md:181,,79" / files.csv: rule 1: "README.md,11702,referenced,opened,path:CLAUDE.md:181,,79: row ""README.md,11702,referenced,opened,path:CLAUDE.md:181,,79" is not in the discovery / files.csv: rule 1: does not parse: unclosed quote |
| CRLF line ends | `node eval/text-ablation/scripts/inventory.ts check` | exit 1: files.csv: rule 1: rows equal the discovery but not byte for byte |
| inventory.csv header changed | `node eval/text-ablation/scripts/inventory.ts check` | exit 1: inventory.csv: rule 2: header is not file,lines,start,end,claim,class,evidence,action |
| base not an ancestor of HEAD | `node eval/text-ablation/scripts/inventory.ts check` | exit 1: STATE.md: rule 7: base 0000000000000000000000000000000000000000 is not an ancestor of HEAD |

R3 decision 1 (block, 5 findings) and the repair in this candidate:
- Nested fence counted as 3 units: a fence closes only on a line of the same character, at least the opening length, with nothing after it.
- Table without outer pipes counted as a paragraph: a table starts at a line with a pipe followed by a delimiter row with a pipe; each next non-blank line is a body row. Setext headings and thematic breaks are now no unit.
- `paths:` in a rule body gave `on-demand`: only frontmatter lines are read.
- `.claude/AGENTS.md` gave `on-demand`: `AGENTS.md` and `GEMINI.md` give `other-tool` before the `.claude/` fallback.
- An unparsable CSV threw a stack trace: `readCsv` turns the parse error into one problem line and `check` keeps the other lines.
Each new fixture fails on the reviewed commit `3cac891e` (acceptance 2, 4 and 5 fail there) and passes on this candidate. `files.csv` was regenerated: 8 `units` values changed.

R3 decision 2 (block, 3 findings) and the repair in this candidate:
- A table consumed following headings and fences: body rows stop at a blank line, a heading, a fence, a list item or a change of blockquote level.
- Every `#` line was a heading: an ATX heading is 1 to 6 `#` followed by white space or the line end.
- Blockquote markers hid sentence ends: `segment` removes the markers of each line before it reads the blocks.
Each new fixture fails on the reviewed commit `5238e9bc` (acceptance 4 fails there) and passes on this candidate. `files.csv` was regenerated: 1 `units` value changed.

R3 decision 3 (block, 2 findings) and the repair in this candidate:
- A table did not end at a thematic break or at a deeper quote level: body rows also stop at a thematic break and at any change of quote depth.
- Removing every quote marker first lost block ends and changed fenced text: `segment` now reads the quote depth of each line. A change of depth ends a paragraph, except a lazy continuation line. A fence ends when its quote ends, and markers deeper than the fence's own level stay literal text.
Two related forms that the review did not name are also counted now: an indented code block outside a list is one unit, and a table needs equal cell counts in its header and delimiter rows.
Each new fixture fails on the reviewed commit `94f70a8d` (acceptance 4 fails there) and passes on this candidate. `files.csv` was regenerated: 4 `units` values changed.

Guard sweep (`tests/surface/text-inventory.test.ts` run once per loosened guard of `eval/text-ablation/scripts/inventory.ts`, then restored; 110 of 110 caught):

| Guard loosened | Failing tests |
|---|---|
| instruction basename set | acceptance 1, acceptance 2 |
| instruction dirs | acceptance 1, acceptance 2 |
| .cursorrules | acceptance 1, acceptance 2 |
| skill prefix | acceptance 1, acceptance 2 |
| agent prefix | acceptance 1 |
| template md | acceptance 1 |
| boundary / | acceptance 1 |
| boundary . | acceptance 1, acceptance 2 |
| boundary - | acceptance 1 |
| boundary _ | acceptance 1 |
| boundary digit | acceptance 1, acceptance 2 |
| boundary letter | acceptance 1 |
| naming rank < 3 | acceptance 1 |
| discover byte-order sort | acceptance 2 |
| first naming file break | acceptance 2 |
| specs directly | acceptance 1 |
| plans directly | acceptance 1 |
| intent directly | acceptance 1 |
| rule paths reach | acceptance 2 |
| root CLAUDE.md start | acceptance 2 |
| nested CLAUDE.md on-demand | acceptance 2 |
| SKILL.md listing | acceptance 2 |
| producer [route] | acceptance 2 |
| producer hit i >= 0 | acceptance 1, acceptance 2 |
| copy template preference | acceptance 3 |
| copy units empty | acceptance 3 |
| generated units empty | acceptance 3 |
| frontmatter key filter | acceptance 4 |
| list item flush | acceptance 4 |
| list item flag | acceptance 4 |
| list item marker | acceptance 4 |
| AGENTS/GEMINI other-tool | acceptance 2 |
| paths only in frontmatter | acceptance 2 |
| fence closing length | acceptance 4 |
| fence closing char | acceptance 4 |
| fence closing alone | acceptance 4 |
| delimiter has a pipe | acceptance 4 |
| header has a pipe | acceptance 4 |
| delimiter at the same depth | acceptance 4 |
| body rows stop at a depth change | acceptance 4 |
| body rows stop at blank | acceptance 4 |
| body rows stop at a block | acceptance 4 |
| block: thematic break | acceptance 4 |
| block: heading | acceptance 4 |
| block: backtick fence | acceptance 4 |
| block: tilde fence | acceptance 4 |
| block: bullet item | acceptance 4 |
| block: ordered item | acceptance 4 |
| quote markers removed | acceptance 4 |
| quote marker limit in fences | acceptance 4 |
| paragraph flush at a depth change | acceptance 4 |
| lazy continuation | acceptance 4 |
| lazy only into a lower depth | acceptance 4 |
| lazy not before a block | acceptance 4 |
| fence ends with its quote | acceptance 4 |
| heading 1 to 6 hashes | acceptance 4 |
| heading space after hashes | acceptance 4 |
| heading bare hashes | acceptance 4 |
| setext underline | acceptance 4 |
| setext not after item | acceptance 4 |
| thematic break | acceptance 4 |
| readCsv catch | acceptance 5 |
| table cell counts equal | acceptance 4 |
| escaped pipe not a cell border | acceptance 4 |
| indented code: not in a list | acceptance 4 |
| indented code: not inside a paragraph | acceptance 4 |
| indented code: four spaces | acceptance 4 |
| indented code: a blank line opens none | acceptance 4 |
| indented code ends at a depth change | acceptance 4 |
| indented code ends at text | acceptance 4 |
| indented code: lines kept | acceptance 4 |
| list ends at a depth change | acceptance 4 |
| list ends at unindented text | acceptance 4 |
| list end needs no paragraph | acceptance 4 |
| list end needs no indent | acceptance 4 |
| list starts at an item | acceptance 4 |
| heading skip | acceptance 4 |
| sentence backtick | acceptance 4 |
| sentence ( | acceptance 4 |
| sentence [ | acceptance 4 |
| sentence capital | acceptance 3, acceptance 4 |
| sentence ! | acceptance 4 |
| sentence ? | acceptance 4 |
| csv quote doubling | acceptance 6 |
| csv newline quoting | acceptance 6 |
| field count | acceptance 5 |
| class set | acceptance 5 |
| action set | acceptance 5 |
| span start < end | acceptance 5 |
| rule 5 copy_of | acceptance 5 |
| first row at 0 | acceptance 5 |
| gap | acceptance 5 |
| overlap | acceptance 5 |
| last row at bytes | acceptance 5 |
| rule 4 lines | acceptance 5 |
| path line >= 1 | acceptance 5 |
| path line <= last | acceptance 5 |
| path file exists | acceptance 5 |
| absent | acceptance 5 |
| check | acceptance 5 |
| url https | acceptance 5 |
| proposed text | acceptance 5 |
| none alone | acceptance 5 |
| untyped | acceptance 5 |
| files group set | acceptance 5 |
| files reach set | acceptance 5 |
| state one base | acceptance 7 |
| state baseline exit | acceptance 7 |
| state checklist | acceptance 7 |
| entry point guard | acceptance 13 |

Not swept by the test file, and why:
- equivalent: the candidate filter of `readTree` (which blobs git returns). `discover` applies `groupOf` again, so a wider filter gives the same rows.
- The rule 1 comparison, the `inventory.csv` header test and the ancestor test of `check` run only against git; the item 9 mutation table proves each one.
- Three guards were removed, not kept untested: the referenced filter `rank < 5` (equivalent: `groupOf` already puts groups 1 to 5 before `referenced`), the table rule-line test of the first draft, which the delimiter-row rule replaced, and the list-item test of the list reset (equivalent: a list item sets the list state again in the same pass).

Diff size without this card file: about 1,700 lines added, of which 957 are `files.csv` data, within the budget of 2000.
