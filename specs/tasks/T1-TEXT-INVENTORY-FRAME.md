---
id: T1-TEXT-INVENTORY-FRAME
title: "eval/text-ablation holds the audit base and baseline, the list of every agent-facing file with bytes, group, reach and claim-unit count, the empty inventory, and the validator that checks them"
status: merged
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
